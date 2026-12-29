package expo.modules.scalecapture

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.Context
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import kotlinx.coroutines.withTimeout
import kotlinx.coroutines.withTimeoutOrNull
import java.util.UUID

/**
 * Connects to the scale, switches on notifications and records every packet for one weigh-in.
 * It does not decode anything: the TypeScript driver decodes the saved packets, so open-app and
 * closed-app readings go through the same code.
 */
class CaptureWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {

  companion object {
    private const val WORK = "scale-capture"
    private const val CHANNEL = "scale_capture"
    private val CCCD: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

    fun enqueue(ctx: Context, address: String, source: String) {
      val req = OneTimeWorkRequestBuilder<CaptureWorker>()
        .setInputData(workDataOf("address" to address, "source" to source))
        .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
        .build()
      WorkManager.getInstance(ctx).enqueueUniqueWork(WORK, ExistingWorkPolicy.KEEP, req)
      CaptureStore.event(ctx, "queued capture ($source) $address")
    }
  }

  override suspend fun getForegroundInfo(): ForegroundInfo {
    val nm = applicationContext.getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(NotificationChannel(CHANNEL, "Reading your scale", NotificationManager.IMPORTANCE_LOW))
    }
    val n = NotificationCompat.Builder(applicationContext, CHANNEL)
      .setContentTitle("Reading your scale")
      .setSmallIcon(R.drawable.ic_stat_reading)
      .setColor(0xFFD3420A.toInt())
      .setOngoing(true)
      .build()
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      ForegroundInfo(42, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
    } else {
      ForegroundInfo(42, n)
    }
  }

  @SuppressLint("MissingPermission")
  override suspend fun doWork(): Result {
    val ctx = applicationContext
    val address = inputData.getString("address") ?: CaptureStore.address(ctx) ?: return Result.failure()
    val source = inputData.getString("source") ?: "manual"
    CaptureStore.event(ctx, "capture start ($source) $address")

    val adapter = ctx.getSystemService(BluetoothManager::class.java)?.adapter
    if (adapter == null || !adapter.isEnabled) {
      CaptureStore.event(ctx, "capture skipped: Bluetooth off")
      return Result.success()
    }

    val session = GattSession()
    val device = adapter.getRemoteDevice(address)
    val gatt: BluetoothGatt = device.connectGatt(ctx, false, session, BluetoothDevice.TRANSPORT_LE)
      ?: return Result.failure().also { CaptureStore.event(ctx, "capture failed: connectGatt returned null") }
    val packets = mutableListOf<Pair<Long, Pair<String, ByteArray>>>()

    try {
      withTimeout(15_000) {
        while (true) {
          val ev = session.events.receive()
          if (ev is GattEvent.Connection) {
            if (ev.state == BluetoothProfile.STATE_CONNECTED) break
            if (ev.state == BluetoothProfile.STATE_DISCONNECTED) throw IllegalStateException("disconnected, status ${ev.status}")
          }
        }
      }
      CaptureStore.event(ctx, "connected")

      gatt.discoverServices()
      withTimeout(10_000) {
        while (true) {
          val ev = session.events.receive()
          if (ev is GattEvent.Discovered) break
        }
      }

      val wanted = CaptureStore.notifyUuid(ctx)?.let { runCatching { UUID.fromString(it) }.getOrNull() }
      val targets = gatt.services.flatMap { it.characteristics }.filter { c ->
        val canNotify = c.properties and (BluetoothGattCharacteristic.PROPERTY_NOTIFY or BluetoothGattCharacteristic.PROPERTY_INDICATE) != 0
        canNotify && (wanted == null || c.uuid == wanted)
      }
      CaptureStore.event(ctx, "subscribing to ${targets.size} characteristic(s): ${targets.joinToString { it.uuid.toString() }}")

      for (c in targets) {
        gatt.setCharacteristicNotification(c, true)
        val d = c.getDescriptor(CCCD) ?: continue
        val value = if (c.properties and BluetoothGattCharacteristic.PROPERTY_NOTIFY != 0) {
          BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
        } else {
          BluetoothGattDescriptor.ENABLE_INDICATION_VALUE
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          gatt.writeDescriptor(d, value)
        } else {
          @Suppress("DEPRECATION")
          d.value = value
          @Suppress("DEPRECATION")
          gatt.writeDescriptor(d)
        }
        withTimeoutOrNull(3_000) {
          while (true) {
            when (val ev = session.events.receive()) {
              is GattEvent.DescriptorWritten -> return@withTimeoutOrNull
              is GattEvent.Packet -> packets.add(System.currentTimeMillis() to (ev.uuid.toString() to ev.value))
              else -> {}
            }
          }
        }
      }

      val end = System.currentTimeMillis() + CaptureStore.listenSeconds(ctx) * 1000L
      var lastPacket = System.currentTimeMillis()
      while (System.currentTimeMillis() < end) {
        val ev = withTimeoutOrNull(1_000) { session.events.receive() }
        when (ev) {
          is GattEvent.Packet -> {
            packets.add(System.currentTimeMillis() to (ev.uuid.toString() to ev.value))
            lastPacket = System.currentTimeMillis()
          }
          is GattEvent.Connection -> if (ev.state == BluetoothProfile.STATE_DISCONNECTED) break
          else -> {}
        }
        if (packets.isNotEmpty() && System.currentTimeMillis() - lastPacket > 8_000) break
      }
      CaptureStore.event(ctx, "capture done: ${packets.size} packet(s)")
    } catch (e: Exception) {
      CaptureStore.event(ctx, "capture error: ${e.javaClass.simpleName} ${e.message}")
    } finally {
      runCatching { gatt.disconnect() }
      runCatching { gatt.close() }
      if (packets.isNotEmpty()) CaptureStore.capture(ctx, source, address, packets)
    }
    return Result.success()
  }
}
