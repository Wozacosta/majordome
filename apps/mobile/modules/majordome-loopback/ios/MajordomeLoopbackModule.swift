import ExpoModulesCore
import Network

/// Waits for one page load on 127.0.0.1 and answers it with a redirect back to the app.
public final class MajordomeLoopbackModule: Module {
  private let queue = DispatchQueue(label: "majordome.loopback")
  private var listener: NWListener?
  private var pending: Promise?
  private var answered: String?

  public func definition() -> ModuleDefinition {
    Name("MajordomeLoopback")

    // Resolves once the port is taken, so the browser is only opened with somewhere to return to.
    AsyncFunction("start") { (port: Int, path: String, location: String, promise: Promise) in
      self.queue.async { self.listen(port: port, path: path, location: location, promise: promise) }
    }

    // Resolves with the request's path and query, or null once `stop` is called.
    AsyncFunction("waitForRequest") { (promise: Promise) in
      self.queue.async {
        if let answered = self.answered {
          promise.resolve(answered)
        } else if self.listener == nil {
          promise.resolve(nil)
        } else {
          self.pending = promise
        }
      }
    }

    // Keeps what was answered: this call is synchronous and can overtake a `waitForRequest`
    // made just before it, which would otherwise find the answer already erased.
    Function("stop") {
      self.queue.async { self.close() }
    }

    OnDestroy {
      self.queue.async { self.finish(nil) }
    }
  }

  private func listen(port: Int, path: String, location: String, promise: Promise) {
    finish(nil)
    guard let number = UInt16(exactly: port), let endpointPort = NWEndpoint.Port(rawValue: number) else {
      promise.reject("ERR_LOOPBACK_PORT", "Not a port: \(port)")
      return
    }
    let parameters = NWParameters.tcp
    parameters.allowLocalEndpointReuse = true
    parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: endpointPort)
    let listener: NWListener
    do {
      listener = try NWListener(using: parameters)
    } catch {
      promise.reject("ERR_LOOPBACK_LISTEN", error.localizedDescription)
      return
    }
    self.listener = listener
    var starting: Promise? = promise
    listener.stateUpdateHandler = { [weak self] state in
      guard let self, self.listener === listener else { return }
      switch state {
      case .ready:
        starting?.resolve(nil)
        starting = nil
      case .failed(let error):
        starting?.reject("ERR_LOOPBACK_LISTEN", error.localizedDescription)
        starting = nil
        self.finish(nil)
      default:
        break
      }
    }
    listener.newConnectionHandler = { [weak self] connection in
      guard let self else { return }
      connection.start(queue: self.queue)
      connection.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { data, _, _, _ in
        let line = data.flatMap { String(data: $0, encoding: .utf8) }?
          .split(separator: "\r\n", maxSplits: 1).first.map(String.init) ?? ""
        let parts = line.split(separator: " ")
        let target = parts.count >= 2 && parts[0] == "GET" ? String(parts[1]) : ""
        let wanted = target == path || target.hasPrefix(path + "?")
        let head = wanted
          ? "HTTP/1.1 303 See Other\r\nLocation: \(location)\r\n"
          : "HTTP/1.1 404 Not Found\r\n"
        let response = head + "Cache-Control: no-store\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
        connection.send(content: response.data(using: .utf8), completion: .contentProcessed { _ in
          connection.cancel()
          if wanted, self.listener === listener { self.finish(target) }
        })
      }
    }
    listener.start(queue: queue)
  }

  private func finish(_ target: String?) {
    answered = target
    close()
  }

  private func close() {
    listener?.cancel()
    listener = nil
    pending?.resolve(answered)
    pending = nil
  }
}
