package expo.modules.scalecapture

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** Settings and log files shared by the module, the scan receiver, the companion service and the worker. */
object CaptureStore {
  private const val PREFS = "scale_capture"
  private const val EVENTS = "scale_capture_events.log"
  private const val CAPTURES = "scale_capture_captures.jsonl"
  private const val MAX_BYTES = 512 * 1024L

  fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun address(ctx: Context): String? = prefs(ctx).getString("address", null)
  fun serviceUuid(ctx: Context): String? = prefs(ctx).getString("serviceUuid", null)
  fun notifyUuid(ctx: Context): String? = prefs(ctx).getString("notifyUuid", null)
  fun listenSeconds(ctx: Context): Int = prefs(ctx).getInt("listenSeconds", 30)

  fun setConfig(ctx: Context, address: String?, serviceUuid: String?, notifyUuid: String?, listenSeconds: Int) {
    prefs(ctx).edit()
      .putString("address", address)
      .putString("serviceUuid", serviceUuid)
      .putString("notifyUuid", notifyUuid)
      .putInt("listenSeconds", listenSeconds)
      .apply()
  }

  @Synchronized
  fun event(ctx: Context, text: String) {
    append(File(ctx.filesDir, EVENTS), "${System.currentTimeMillis()} $text\n")
  }

  @Synchronized
  fun capture(ctx: Context, source: String, address: String, packets: List<Pair<Long, Pair<String, ByteArray>>>) {
    val arr = JSONArray()
    for ((t, p) in packets) {
      arr.put(JSONObject().put("t", t).put("char", p.first).put("hex", hex(p.second)))
    }
    val line = JSONObject()
      .put("t", System.currentTimeMillis())
      .put("source", source)
      .put("address", address)
      .put("packets", arr)
    append(File(ctx.filesDir, CAPTURES), line.toString() + "\n")
  }

  fun readEvents(ctx: Context): String = read(File(ctx.filesDir, EVENTS))
  fun readCaptures(ctx: Context): String = read(File(ctx.filesDir, CAPTURES))

  @Synchronized
  fun clear(ctx: Context) {
    File(ctx.filesDir, EVENTS).delete()
    File(ctx.filesDir, CAPTURES).delete()
  }

  fun hex(bytes: ByteArray): String = bytes.joinToString("") { "%02x".format(it) }

  private fun read(f: File): String = if (f.exists()) f.readText() else ""

  private fun append(f: File, text: String) {
    if (f.exists() && f.length() > MAX_BYTES) {
      // Keep the newest half so the log never grows without bound.
      val keep = f.readText().takeLast((MAX_BYTES / 2).toInt())
      f.writeText(keep)
    }
    f.appendText(text)
  }
}
