package de.babytakt.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/** Plant Erinnerungen und merkt sie sich, damit sie auch ohne geöffnete App und nach einem Neustart kommen. */
object Erinnerung {
    private const val STUNDE = 3600000L
    private fun prefs(c: Context) = c.getSharedPreferences("erinnerung", Context.MODE_PRIVATE)
    private fun liste(c: Context): MutableList<JSONObject> {
        val a = JSONArray(prefs(c).getString("liste", "[]"))
        return MutableList(a.length()) { a.getJSONObject(it) }
    }
    private fun merken(c: Context, l: List<JSONObject>) {
        prefs(c).edit().putString("liste", JSONArray(l).toString()).commit()
    }
    private fun absicht(c: Context, id: String): PendingIntent = PendingIntent.getBroadcast(
        c, 0, Intent(c, Wecker::class.java).setData(Uri.fromParts("babytakt", id, null)),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    private fun stellen(c: Context, id: String, at: Long) {
        val am = c.getSystemService(AlarmManager::class.java)
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms())
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, absicht(c, id))
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, absicht(c, id))
    }

    fun planen(c: Context, json: String) {
        synchronized(this) {
            val neu = JSONArray(json)
            val l = List(neu.length()) { neu.getJSONObject(it) }
            val am = c.getSystemService(AlarmManager::class.java)
            liste(c).forEach { am.cancel(absicht(c, it.getString("id"))) }
            merken(c, l)
            l.forEach { stellen(c, it.getString("id"), it.getLong("at")) }
        }
    }

    /** Zeigt Fälliges an, stellt Wiederholungen weiter und plant alles Übrige neu. */
    fun pruefen(c: Context, allesNeu: Boolean) {
        synchronized(this) {
            val jetzt = System.currentTimeMillis()
            val bleibt = ArrayList<JSONObject>()
            for (r in liste(c)) {
                var at = r.getLong("at")
                if (at > jetzt + 1000) {
                    bleibt.add(r)
                    if (allesNeu) stellen(c, r.getString("id"), at)
                    continue
                }
                // Nach langem Ausgeschaltetsein nur noch melden, was höchstens 12 Stunden (Medikament) bzw. 1 Stunde her ist.
                val grenze = if (r.getString("ch") == "med") 12 * STUNDE else STUNDE
                if (jetzt - at < grenze) zeigen(c, r.getString("tag"), r.getString("title"), r.getString("body"), r.getString("ch"), r, at - r.optLong("sv", 0L))
                val rep = r.optInt("rep", 0)
                if (rep > 0) {
                    val k = Calendar.getInstance()
                    k.timeInMillis = at
                    while (k.timeInMillis <= jetzt + 1000) k.add(Calendar.DAY_OF_MONTH, rep)
                    at = k.timeInMillis
                    val bis = r.optLong("until", 0L)
                    if (bis == 0L || at < bis) {
                        r.put("at", at)
                        bleibt.add(r)
                        stellen(c, r.getString("id"), at)
                    }
                }
            }
            merken(c, bleibt)
        }
        Widget.zeichnen(c)
    }

    // In der Benachrichtigung abgehakte Gaben warten hier, bis die App sie in ihre Einträge übernimmt.
    fun gaben(c: Context): String = prefs(c).getString("gaben", "[]") ?: "[]"

    fun offeneGaben(c: Context): Set<String> {
        val a = JSONArray(gaben(c))
        return (0 until a.length()).map { a.getJSONObject(it).let { g -> g.getString("m") + "|" + g.getLong("slot") } }.toSet()
    }

    fun gabenWeg(c: Context, bis: Long) {
        synchronized(this) {
            val a = JSONArray(gaben(c))
            val rest = (0 until a.length()).map { a.getJSONObject(it) }.filter { it.getLong("a") > bis }
            prefs(c).edit().putString("gaben", JSONArray(rest).toString()).commit()
        }
    }

    fun abhaken(c: Context, wer: String, m: String, slot: Long) {
        synchronized(this) {
            if ((m + "|" + slot) !in offeneGaben(c)) {
                val a = JSONArray(gaben(c))
                a.put(JSONObject().put("wer", wer).put("m", m).put("slot", slot).put("a", System.currentTimeMillis()))
                prefs(c).edit().putString("gaben", a.toString()).commit()
            }
            // Die zweite Erinnerung für genau diese Gabe auf das nächste Mal verschieben
            val l = ArrayList<JSONObject>()
            for (r in liste(c)) {
                val rep = r.optInt("rep", 0)
                if (rep > 0 && r.optString("m") == m && r.optString("wer") == wer && r.getLong("at") - r.optLong("sv", 0L) == slot) {
                    val k = Calendar.getInstance()
                    k.timeInMillis = r.getLong("at")
                    k.add(Calendar.DAY_OF_MONTH, rep)
                    val bis = r.optLong("until", 0L)
                    if (bis != 0L && k.timeInMillis >= bis) {
                        c.getSystemService(AlarmManager::class.java).cancel(absicht(c, r.getString("id")))
                        continue
                    }
                    r.put("at", k.timeInMillis)
                    stellen(c, r.getString("id"), k.timeInMillis)
                }
                l.add(r)
            }
            merken(c, l)
        }
        Widget.zeichnen(c)
    }

    fun kanaele(c: Context) {
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("med", "Medikamente", NotificationManager.IMPORTANCE_HIGH).apply { enableVibration(true) })
        nm.createNotificationChannel(NotificationChannel("baby", "Schlaf, Essen und Windel", NotificationManager.IMPORTANCE_HIGH).apply { enableVibration(true) })
    }

    fun zeigen(c: Context, tag: String, titel: String, text: String, kanal: String, r: JSONObject? = null, slot: Long = 0L) {
        kanaele(c)
        val auf = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = Notification.Builder(c, kanal).setSmallIcon(R.drawable.ic_mond).setColor(0xFF4353BD.toInt())
            .setContentTitle(titel).setContentText(text).setStyle(Notification.BigTextStyle().bigText(text))
            .setCategory(Notification.CATEGORY_REMINDER).setContentIntent(auf).setAutoCancel(true)
        val m = r?.optString("m") ?: ""
        if (r != null && m.isNotEmpty()) {
            val wer = r.optString("wer")
            val i = Intent(c, Abhaken::class.java).setData(Uri.fromParts("babytakt", "gabe-$wer-$m-$slot", null))
                .putExtra("wer", wer).putExtra("m", m).putExtra("slot", slot).putExtra("tag", tag).putExtra("name", r.optString("name"))
            val pi = PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            b.addAction(Notification.Action.Builder(null, if (wer == "ich") "Genommen" else "Gegeben", pi).build())
        }
        val n = b.build()
        c.getSystemService(NotificationManager::class.java).notify(tag, 1, n)
    }
}

class Wecker : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.data?.schemeSpecificPart == "probe") Erinnerung.zeigen(c, "probe", "Erinnerungen funktionieren", "So sehen die Meldungen von JustBaby aus.", "baby")
        else Erinnerung.pruefen(c, false)
    }
}

/** Knopf „Gegeben“ in der Benachrichtigung */
class Abhaken : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val m = i.getStringExtra("m") ?: return
        Erinnerung.abhaken(c, i.getStringExtra("wer") ?: "", m, i.getLongExtra("slot", 0L))
        c.getSystemService(NotificationManager::class.java).cancel(i.getStringExtra("tag"), 1)
        Toast.makeText(c, (i.getStringExtra("name") ?: "Medikament") + " eingetragen", Toast.LENGTH_SHORT).show()
        MainActivity.offen?.auffrischen()
    }
}

class Neustart : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Erinnerung.pruefen(c, true)
    }
}
