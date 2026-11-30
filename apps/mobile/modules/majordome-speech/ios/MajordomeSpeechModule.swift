import CryptoKit
import ExpoModulesCore
import Foundation
import MediaPlayer

struct SpeechLoadOptions: Record {
  @Field var threads: Int?
}

struct SpeechSpeakOptions: Record {
  @Field var voice: Int = 0
  @Field var lang: String = "en"
  @Field var speed: Double?

  var native: SpeakOptions { SpeakOptions(voice: voice, lang: lang, speed: speed) }
}

/// What Android's ongoing notification says; the iPhone shows none.
struct KeepRunningNotice: Record {
  @Field var title: String = ""
  @Field var stop: String = ""
  @Field var channel: String = ""
}

public class MajordomeSpeechModule: Module {
  private lazy var engine: SpeechEngine = {
    let engine = SpeechEngine()
    engine.onSentenceStarted = { [weak self] id in self?.sendEvent("sentenceStarted", ["id": id]) }
    engine.onDrained = { [weak self] in self?.sendEvent("drained", [:]) }
    engine.onError = { [weak self] message in self?.sendEvent("error", ["message": message]) }
    engine.onInterrupted = { [weak self] in self?.sendEvent("interrupted", [:]) }
    return engine
  }()

  private var headsetTargets: [(MPRemoteCommand, Any)] = []
  private let silence = SilentOutput()

  /// While a conversation is open, the headset's play/pause button reaches JavaScript.
  private func listenForHeadsetButton(_ enabled: Bool) {
    for (command, target) in headsetTargets { command.removeTarget(target) }
    headsetTargets.removeAll()
    // The system sends the button to the app it shows as playing.
    MPNowPlayingInfoCenter.default().nowPlayingInfo = enabled
      ? [MPMediaItemPropertyTitle: Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? ""]
      : nil
    guard enabled else { return }
    let center = MPRemoteCommandCenter.shared()
    for command in [center.togglePlayPauseCommand, center.pauseCommand, center.playCommand] {
      command.isEnabled = true
      let target = command.addTarget { [weak self] _ in
        self?.sendEvent("headsetButton", [:])
        return .success
      }
      headsetTargets.append((command, target))
    }
  }

  public func definition() -> ModuleDefinition {
    Name("MajordomeSpeech")

    Events("sentenceStarted", "drained", "error", "interrupted", "headsetButton", "stopRequested")

    Function("isAvailable") { true }

    AsyncFunction("load") { (directoryUri: URL, options: SpeechLoadOptions) throws -> [String: Int] in
      try self.engine.load(directory: directoryUri, threads: options.threads)
    }

    AsyncFunction("unload") { self.engine.unload() }

    Function("speak") { (text: String, options: SpeechSpeakOptions) -> Int in
      self.engine.speak(text, options.native)
    }

    Function("stop") { self.engine.stop() }

    // Runs on the main queue: the silent engine's route observer does too.
    AsyncFunction("keepRunning") { (notice: KeepRunningNotice?) -> Bool in
      do {
        try self.silence.set(notice != nil)
        return true
      } catch {
        try? self.silence.set(false)
        return false
      }
    }.runOnQueue(.main)

    Function("listenForHeadsetButton") { (enabled: Bool) in
      DispatchQueue.main.async { self.listenForHeadsetButton(enabled) }
    }

    AsyncFunction("measure") { (text: String, options: SpeechSpeakOptions) throws -> [String: Double] in
      try self.engine.measure(text, options.native)
    }

    // The download is verified here: hashing 145 MB in JavaScript takes most of a minute.
    AsyncFunction("sha256") { (uri: URL) throws -> String in
      let handle = try FileHandle(forReadingFrom: uri)
      defer { try? handle.close() }
      var hasher = SHA256()
      while let chunk = try handle.read(upToCount: 1 << 20), !chunk.isEmpty {
        hasher.update(data: chunk)
      }
      return hasher.finalize().map { String(format: "%02x", $0) }.joined()
    }

    OnDestroy {
      self.engine.stop()
      DispatchQueue.main.async { try? self.silence.set(false) }
      DispatchQueue.main.async { self.listenForHeadsetButton(false) }
    }
  }
}
