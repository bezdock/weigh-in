package expo.modules.scalecapture

import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.os.Build
import kotlinx.coroutines.channels.Channel
import java.util.UUID

sealed class GattEvent {
  data class Connection(val status: Int, val state: Int) : GattEvent()
  data class Discovered(val status: Int) : GattEvent()
  data class DescriptorWritten(val status: Int) : GattEvent()
  data class Packet(val uuid: UUID, val value: ByteArray) : GattEvent()
}

/** Turns Android's GATT callbacks into a channel the worker can wait on. */
class GattSession : BluetoothGattCallback() {
  val events = Channel<GattEvent>(Channel.UNLIMITED)

  override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
    events.trySend(GattEvent.Connection(status, newState))
  }

  override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
    events.trySend(GattEvent.Discovered(status))
  }

  override fun onDescriptorWrite(gatt: BluetoothGatt, descriptor: BluetoothGattDescriptor, status: Int) {
    events.trySend(GattEvent.DescriptorWritten(status))
  }

  // Android 13 and later.
  override fun onCharacteristicChanged(
    gatt: BluetoothGatt,
    characteristic: BluetoothGattCharacteristic,
    value: ByteArray
  ) {
    events.trySend(GattEvent.Packet(characteristic.uuid, value.copyOf()))
  }

  // Android 12 and earlier.
  @Deprecated("Deprecated in Android 13")
  @Suppress("DEPRECATION")
  override fun onCharacteristicChanged(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      val v = characteristic.value ?: ByteArray(0)
      events.trySend(GattEvent.Packet(characteristic.uuid, v.copyOf()))
    }
  }
}
