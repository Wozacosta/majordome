package expo.modules.majordomeloopback

import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.InetAddress
import java.net.ServerSocket
import java.util.concurrent.CompletableFuture
import kotlin.concurrent.thread

/** Waits for one page load on 127.0.0.1 and answers it with a redirect back to the app. */
class MajordomeLoopbackModule : Module() {
  private val lock = Any()
  private var server: ServerSocket? = null
  private var answer: CompletableFuture<String?>? = null

  override fun definition() = ModuleDefinition {
    Name("MajordomeLoopback")

    // Returns once the port is taken, so the browser is only opened with somewhere to return to.
    AsyncFunction("start") { port: Int, path: String, location: String ->
      stop()
      val socket = ServerSocket(port, 4, InetAddress.getByName("127.0.0.1"))
      val result = CompletableFuture<String?>()
      synchronized(lock) {
        server = socket
        answer = result
      }
      thread(name = "majordome-loopback", isDaemon = true) {
        result.complete(serve(socket, path, location))
        runCatching { socket.close() }
      }
      // The thread itself is nothing JavaScript can be handed.
      Unit
    }

    // Resolves with the request's path and query, or null once `stop` is called.
    AsyncFunction("waitForRequest") { promise: Promise ->
      val result = synchronized(lock) { answer }
      if (result == null) promise.resolve(null) else result.thenAccept { promise.resolve(it) }
    }

    Function("stop") { stop() }

    OnDestroy { stop() }
  }

  private fun stop() {
    val current = synchronized(lock) { server.also { server = null } }
    runCatching { current?.close() }
  }

  /** The wanted request's target, or null when the socket was closed first. */
  private fun serve(socket: ServerSocket, path: String, location: String): String? {
    while (true) {
      val client = try {
        socket.accept()
      } catch (_: Exception) {
        return null
      }
      val target =
        runCatching {
          client.use {
            it.soTimeout = 5_000
            val parts = it.getInputStream().bufferedReader().readLine().orEmpty().split(" ")
            val target = if (parts.size >= 2 && parts[0] == "GET") parts[1] else ""
            val wanted = target == path || target.startsWith("$path?")
            val head =
              if (wanted) {
                "HTTP/1.1 303 See Other\r\nLocation: $location\r\n"
              } else {
                "HTTP/1.1 404 Not Found\r\n"
              }
            val rest = "Cache-Control: no-store\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
            it.getOutputStream().apply {
              write((head + rest).toByteArray())
              flush()
            }
            if (wanted) target else null
          }
        }.getOrNull()
      if (target != null) return target
    }
  }
}
