package de.babytakt.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** Zeigt die nächsten Zeiten auf dem Startbildschirm. Die Werte rechnet die App aus und legt sie hier ab. */
class Widget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) = zeichnen(c)

    companion object {
        private fun prefs(c: Context) = c.getSharedPreferences("widget", Context.MODE_PRIVATE)
        private fun name(c: Context) = ComponentName(c, Widget::class.java)

        fun daten(c: Context, json: String) {
            val an = JSONObject(json).optBoolean("an", true)
            prefs(c).edit().putString("daten", json).commit()
            val soll = if (an) PackageManager.COMPONENT_ENABLED_STATE_DEFAULT else PackageManager.COMPONENT_ENABLED_STATE_DISABLED
            if (c.packageManager.getComponentEnabledSetting(name(c)) != soll)
                c.packageManager.setComponentEnabledSetting(name(c), soll, PackageManager.DONT_KILL_APP)
            if (an) zeichnen(c)
        }

        fun anlegen(c: Context): Boolean {
            val m = c.getSystemService(AppWidgetManager::class.java)
            return m.isRequestPinAppWidgetSupported && m.requestPinAppWidget(name(c), null, null)
        }

        private fun zeit(at: Long): String {
            val jetzt = Calendar.getInstance()
            val dann = Calendar.getInstance().apply { timeInMillis = at }
            val s = SimpleDateFormat("HH:mm", Locale.GERMANY).format(Date(at))
            fun gleich(a: Calendar, b: Calendar) = a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR)
            if (gleich(jetzt, dann)) return s
            jetzt.add(Calendar.DAY_OF_YEAR, 1)
            return if (gleich(jetzt, dann)) "morgen $s" else SimpleDateFormat("EE HH:mm", Locale.GERMANY).format(Date(at))
        }

        private fun wert(z: JSONObject): String {
            val at = z.optLong("at", 0L)
            return when {
                at == 0L -> "–"
                z.optBoolean("seit") -> SimpleDateFormat("HH:mm", Locale.GERMANY).format(Date(at))
                at <= System.currentTimeMillis() -> "jetzt"
                else -> zeit(at)
            }
        }

        fun zeichnen(c: Context) {
            try {
                val m = AppWidgetManager.getInstance(c) ?: return
                val ids = m.getAppWidgetIds(name(c))
                if (ids.isEmpty()) return
                val v = RemoteViews(c.packageName, R.layout.widget)
                val d = JSONObject(prefs(c).getString("daten", "{}") ?: "{}")
                v.setTextViewText(R.id.w_name, d.optString("name").ifEmpty { "JustBaby öffnen" })
                val zeilen = d.optJSONArray("zeilen")
                val felder = listOf(R.id.w_t1 to R.id.w_z1, R.id.w_t2 to R.id.w_z2, R.id.w_t3 to R.id.w_z3)
                felder.forEachIndexed { i, (t, z) ->
                    val e = zeilen?.optJSONObject(i)
                    v.setTextViewText(t, e?.optString("t") ?: "")
                    v.setTextViewText(z, if (e != null) wert(e) else "")
                }
                val schon = Erinnerung.offeneGaben(c)
                val meds = d.optJSONArray("meds")
                var med: JSONObject? = null
                for (i in 0 until (meds?.length() ?: 0)) {
                    val e = meds!!.getJSONObject(i)
                    if ((e.optString("m") + "|" + e.optLong("at")) !in schon) { med = e; break }
                }
                v.setViewVisibility(R.id.w_med, if (med == null) View.GONE else View.VISIBLE)
                if (med != null) v.setTextViewText(R.id.w_med, med.optString("l") + ": " + wert(med))
                val andere = d.optJSONArray("andere")
                val text = (0 until (andere?.length() ?: 0)).joinToString("\n") { i ->
                    val k = andere!!.getJSONObject(i)
                    val z = k.getJSONArray("zeilen")
                    k.optString("name") + ": " + (0 until minOf(2, z.length())).joinToString(", ") { j -> z.getJSONObject(j).let { e -> e.optString("t") + " " + wert(e) } }
                }
                v.setViewVisibility(R.id.w_andere, if (text.isEmpty()) View.GONE else View.VISIBLE)
                v.setTextViewText(R.id.w_andere, text)
                v.setOnClickPendingIntent(R.id.w_alles, PendingIntent.getActivity(c, 1, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
                m.updateAppWidget(ids, v)
            } catch (e: Exception) { }
        }
    }
}
