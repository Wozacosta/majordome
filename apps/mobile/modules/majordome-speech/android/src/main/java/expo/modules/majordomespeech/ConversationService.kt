package expo.modules.majordomespeech

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

private const val CHANNEL_ID = "majordome-voice-mode"
private const val NOTIFICATION_ID = 7_301
private const val ACTION_STOP = "expo.modules.majordomespeech.STOP_CONVERSATION"
private const val EXTRA_TITLE = "title"
private const val EXTRA_STOP = "stop"
private const val EXTRA_CHANNEL = "channel"

/**
 * Keeps the microphone and the app alive while a conversation goes on with the screen off:
 * Android silences, then freezes, a background app without a foreground service.
 */
class ConversationService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      onStopRequested?.invoke()
      return START_NOT_STICKY
    }
    val notification = runCatching { build(intent ?: Intent()) }.getOrNull()
    val started = notification != null && runCatching {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        startForeground(
          NOTIFICATION_ID,
          notification,
          ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
        )
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
    }.isSuccess
    if (!started) stopSelf()
    return START_NOT_STICKY
  }

  private fun build(intent: Intent): Notification {
    val manager = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val name = intent.getStringExtra(EXTRA_CHANNEL).orEmpty().ifEmpty { "Voice mode" }
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, name, NotificationManager.IMPORTANCE_LOW)
      )
    }
    val immutable = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, immutable)
    }
    val stop = PendingIntent.getService(
      this,
      0,
      Intent(this, ConversationService::class.java).setAction(ACTION_STOP),
      immutable
    )
    // expo-notifications' monochrome icon when the app has one; the launcher icon otherwise.
    val icon = resources.getIdentifier("notification_icon", "drawable", packageName)
      .takeIf { it != 0 } ?: applicationInfo.icon
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setSmallIcon(icon)
      .setContentTitle(intent.getStringExtra(EXTRA_TITLE).orEmpty())
      .setContentIntent(open)
      .setOngoing(true)
      .setShowWhen(false)
      .addAction(
        Notification.Action.Builder(null, intent.getStringExtra(EXTRA_STOP).orEmpty(), stop).build()
      )
      .build()
  }

  companion object {
    /** The notification's Stop button was pressed. */
    @Volatile
    var onStopRequested: (() -> Unit)? = null

    /** Starts the service while the app is on screen; false when the system refuses. */
    fun start(context: Context, title: String, stop: String, channel: String): Boolean =
      runCatching {
        val intent = Intent(context, ConversationService::class.java)
          .putExtra(EXTRA_TITLE, title)
          .putExtra(EXTRA_STOP, stop)
          .putExtra(EXTRA_CHANNEL, channel)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      }.isSuccess

    fun end(context: Context) {
      runCatching { context.stopService(Intent(context, ConversationService::class.java)) }
    }
  }
}
