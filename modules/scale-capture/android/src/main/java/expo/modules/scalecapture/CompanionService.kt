package expo.modules.scalecapture

import android.companion.AssociationInfo
import android.companion.CompanionDeviceService
import android.os.Build
import androidx.annotation.RequiresApi

/**
 * Android binds this when the associated scale comes into range, so the app process is alive
 * while the scale is awake. It hands over to the capture worker.
 */
@RequiresApi(Build.VERSION_CODES.S)
class CompanionService : CompanionDeviceService() {

  // Android 13 and later.
  @RequiresApi(Build.VERSION_CODES.TIRAMISU)
  override fun onDeviceAppeared(associationInfo: AssociationInfo) {
    val address = associationInfo.deviceMacAddress?.toString()?.uppercase() ?: return
    appeared(address)
  }

  // Android 12.
  @Deprecated("Deprecated in Android 13")
  override fun onDeviceAppeared(address: String) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) appeared(address.uppercase())
  }

  private fun appeared(address: String) {
    CaptureStore.event(this, "companion: scale appeared $address")
    CaptureWorker.enqueue(this, address, "companion")
  }
}
