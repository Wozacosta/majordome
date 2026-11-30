import AVFoundation

/// Plays silence for a whole conversation. iOS suspends a background app whose audio session
/// neither plays nor records, which is what the phone does while the assistant thinks.
final class SilentOutput {
  private var engine: AVAudioEngine?
  private var observer: NSObjectProtocol?
  private var running = false

  func set(_ enabled: Bool) throws {
    running = enabled
    guard enabled else {
      engine?.stop()
      return
    }
    try (engine ?? build()).start()
  }

  private func build() -> AVAudioEngine {
    let engine = AVAudioEngine()
    let format = AVAudioFormat(standardFormatWithSampleRate: 24_000, channels: 1)
    let source = AVAudioSourceNode(format: format!) { _, _, _, buffers in
      for buffer in UnsafeMutableAudioBufferListPointer(buffers) {
        if let data = buffer.mData { memset(data, 0, Int(buffer.mDataByteSize)) }
      }
      return noErr
    }
    engine.attach(source)
    engine.connect(source, to: engine.mainMixerNode, format: format)
    // A route change (headphones in or out) stops the engine.
    observer = NotificationCenter.default.addObserver(
      forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main
    ) { [weak self] _ in
      guard let self, self.running else { return }
      try? self.engine?.start()
    }
    self.engine = engine
    return engine
  }

  deinit {
    if let observer { NotificationCenter.default.removeObserver(observer) }
    engine?.stop()
  }
}
