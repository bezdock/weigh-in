package expo.modules.scalecapture

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanSettings
import android.companion.CompanionDeviceManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.ParcelUuid
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ScaleCaptureModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun scanIntent(): PendingIntent {
    val intent = Intent(ctx, ScanReceiver::class.java).setAction("expo.modules.scalecapture.SCAN")
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or
      (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0)
    return PendingIntent.getBroadcast(ctx, 7, intent, flags)
  }

  override fun definition() = ModuleDefinition {
    Name("ScaleCapture")

    Function("setConfig") { address: String?, serviceUuid: String?, notifyUuid: String?, listenSeconds: Int ->
      CaptureStore.setConfig(ctx, address?.uppercase(), serviceUuid, notifyUuid, listenSeconds)
    }

    // Way 1: a filtered scan that Android keeps running with the app closed.
    Function("startScanWake") {
      startScanWake()
    }

    Function("stopScanWake") {
      @SuppressLint("MissingPermission")
      val scanner = ctx.getSystemService(BluetoothManager::class.java)?.adapter?.bluetoothLeScanner
      runCatching { scanner?.stopScan(scanIntent()) }
      CaptureStore.event(ctx, "background scan stopped")
    }

    // Way 2: companion device presence. The scale must be associated first (companionScan in ble-manager).
    Function("startPresence") { address: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
        CaptureStore.event(ctx, "presence needs Android 12 or later")
        return@Function false
      }
      val cdm = ctx.getSystemService(CompanionDeviceManager::class.java)
      @Suppress("DEPRECATION")
      val ok = runCatching { cdm.startObservingDevicePresence(address.uppercase()) }
      CaptureStore.event(ctx, if (ok.isSuccess) "presence observing $address" else "presence failed: ${ok.exceptionOrNull()?.message}")
      ok.isSuccess
    }

    Function("stopPresence") { address: String ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val cdm = ctx.getSystemService(CompanionDeviceManager::class.java)
        @Suppress("DEPRECATION")
        runCatching { cdm.stopObservingDevicePresence(address.uppercase()) }
      }
      CaptureStore.event(ctx, "presence stopped $address")
    }

    // Runs the same capture the background paths run, but right now. Handy to test the connection.
    Function("captureNow") { address: String ->
      CaptureWorker.enqueue(ctx, address.uppercase(), "manual")
    }

    Function("readEvents") { CaptureStore.readEvents(ctx) }
    Function("readCaptures") { CaptureStore.readCaptures(ctx) }
    Function("clearLogs") { CaptureStore.clear(ctx) }

    Function("isIgnoringBatteryOptimizations") {
      ctx.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(ctx.packageName)
    }

    Function("requestIgnoreBatteryOptimizations") {
      @SuppressLint("BatteryLife")
      val i = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${ctx.packageName}"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      runCatching { ctx.startActivity(i) }.isSuccess
    }

    // Samsung's documented link to the "Never sleeping apps" list. Falls back to battery settings.
    Function("openNeverSleepingApps") {
      val samsung = Intent("com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY")
        .putExtra("activity_type", 2)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      val ok = runCatching { ctx.startActivity(samsung) }.isSuccess
      if (!ok) {
        runCatching {
          ctx.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
      }
      ok
    }
  }

  @SuppressLint("MissingPermission")
  private fun startScanWake(): Boolean {
    val scanner = ctx.getSystemService(BluetoothManager::class.java)?.adapter?.bluetoothLeScanner
    if (scanner == null) {
      CaptureStore.event(ctx, "background scan: no scanner, Bluetooth may be off")
      return false
    }
    val address = CaptureStore.address(ctx)
    val service = CaptureStore.serviceUuid(ctx)
    val filter = ScanFilter.Builder().apply {
      when {
        address != null -> setDeviceAddress(address)
        service != null -> setServiceUuid(ParcelUuid.fromString(service))
      }
    }.build()
    if (address == null && service == null) {
      CaptureStore.event(ctx, "background scan refused: set an address or service first")
      return false
    }
    val settings = ScanSettings.Builder()
      .setScanMode(ScanSettings.SCAN_MODE_LOW_POWER)
      .build()
    val code = scanner.startScan(listOf(filter), settings, scanIntent())
    CaptureStore.event(ctx, "background scan started for ${address ?: service}, result $code")
    return code == 0
  }
}
