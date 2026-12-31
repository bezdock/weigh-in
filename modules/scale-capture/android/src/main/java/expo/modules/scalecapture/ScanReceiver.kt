package expo.modules.scalecapture

import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanResult
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

/** Android starts this when the filtered background scan hears the scale, even with the app closed. */
class ScanReceiver : BroadcastReceiver() {
  override fun onReceive(ctx: Context, intent: Intent) {
    val error = intent.getIntExtra(BluetoothLeScanner.EXTRA_ERROR_CODE, 0)
    if (error != 0) {
      CaptureStore.event(ctx, "background scan error $error")
      return
    }
    val results: List<ScanResult> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      intent.getParcelableArrayListExtra(BluetoothLeScanner.EXTRA_LIST_SCAN_RESULT, ScanResult::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableArrayListExtra(BluetoothLeScanner.EXTRA_LIST_SCAN_RESULT)
    } ?: emptyList()
    val first = results.firstOrNull() ?: return
    val adv = first.scanRecord?.bytes?.let { CaptureStore.hex(it) } ?: ""
    CaptureStore.event(ctx, "woke from background scan: ${first.device.address} rssi ${first.rssi} adv $adv")
    CaptureWorker.enqueue(ctx, first.device.address, "scan-wake")
  }
}
