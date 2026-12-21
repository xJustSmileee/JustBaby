package de.babytakt.app

import android.content.Context
import android.content.pm.PackageManager
import android.util.Base64
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.PublicKey
import java.security.Signature
import java.security.cert.CertificateFactory

/**
 * Holt neue Oberflächen von GitHub. Aufbau der Datei: 1. Zeile Unterschrift (Base64), danach die HTML-Seite.
 * Angenommen wird nur, was mit demselben Schlüssel unterschrieben ist wie die installierte APK.
 */
object Update {
    private const val NATIV = 2
    private const val STUNDE = 3600000L
    private const val MAX = 3000000
    private fun datei(c: Context) = File(c.filesDir, "oberflaeche.update")
    private fun prefs(c: Context) = c.getSharedPreferences("update", Context.MODE_PRIVATE)
    private fun meta(html: String, name: String) = Regex("<meta name=\"" + name + "\" content=\"([0-9.]+)\">").find(html)?.groupValues?.get(1)

    private fun neuer(a: String, b: String): Boolean {
        val x = a.split(".").map { it.toIntOrNull() ?: 0 }
        val y = b.split(".").map { it.toIntOrNull() ?: 0 }
        for (i in 0 until maxOf(x.size, y.size)) {
            val d = x.getOrElse(i) { 0 } - y.getOrElse(i) { 0 }
            if (d != 0) return d > 0
        }
        return false
    }

    private fun schluessel(c: Context): PublicKey {
        val info = c.packageManager.getPackageInfo(c.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
        val roh = info.signingInfo!!.apkContentsSigners[0].toByteArray()
        return CertificateFactory.getInstance("X.509").generateCertificate(ByteArrayInputStream(roh)).publicKey
    }

    /** Liefert die HTML-Seite, wenn die Unterschrift stimmt, sonst null. */
    private fun geprueft(c: Context, roh: ByteArray): String? {
        val ende = roh.indexOf(10)
        if (ende <= 0) return null
        val s = Signature.getInstance("SHA256withRSA")
        s.initVerify(schluessel(c))
        s.update(roh, ende + 1, roh.size - ende - 1)
        if (!s.verify(Base64.decode(String(roh, 0, ende, Charsets.US_ASCII).trim(), Base64.DEFAULT))) return null
        val html = String(roh, ende + 1, roh.size - ende - 1, Charsets.UTF_8)
        val nativ = meta(html, "app-native")?.toIntOrNull() ?: return null
        return if (nativ <= NATIV) html else null
    }

    private fun eingebaut(c: Context): String = c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: "0"

    fun gespeichert(c: Context): String? = synchronized(this) {
        try {
            val f = datei(c)
            val html = if (f.exists()) geprueft(c, f.readBytes()) else null
            val v = if (html != null) meta(html, "app-version") else null
            if (v != null && neuer(v, eingebaut(c))) html else { f.delete(); null }
        } catch (e: Exception) { null }
    }

    fun verwerfen(c: Context) {
        val html = gespeichert(c)
        val v = if (html != null) meta(html, "app-version") else null
        if (v != null) prefs(c).edit().putString("kaputt", v).commit()
        datei(c).delete()
    }

    /** Antwort: "neu", "aktuell" oder "fehler". Von selbst höchstens einmal pro Stunde. */
    fun suchen(c: Context, vonHand: Boolean): String {
        val p = prefs(c)
        val jetzt = System.currentTimeMillis()
        if (!vonHand && jetzt - p.getLong("zuletzt", 0L) in 0 until STUNDE) return "aktuell"
        try {
            val v = URL(BuildConfig.UPDATE_URL).openConnection() as HttpURLConnection
            v.connectTimeout = 10000
            v.readTimeout = 15000
            v.useCaches = false
            val roh = try {
                if (v.responseCode != 200) return "fehler"
                val aus = ByteArrayOutputStream()
                v.inputStream.use { ein ->
                    val b = ByteArray(16384)
                    while (true) {
                        val n = ein.read(b)
                        if (n < 0) break
                        aus.write(b, 0, n)
                        if (aus.size() > MAX) return "fehler"
                    }
                }
                aus.toByteArray()
            } finally { v.disconnect() }
            val html = geprueft(c, roh) ?: return "fehler"
            val version = meta(html, "app-version") ?: return "fehler"
            p.edit().putLong("zuletzt", jetzt).apply()
            val alt = gespeichert(c)
            val jetzige = (if (alt != null) meta(alt, "app-version") else null) ?: eingebaut(c)
            if (!neuer(version, jetzige) || version == p.getString("kaputt", "")) return "aktuell"
            synchronized(this) {
                val t = File(c.filesDir, "oberflaeche.neu")
                t.writeBytes(roh)
                if (!t.renameTo(datei(c))) return "fehler"
            }
            return "neu"
        } catch (e: Exception) { return "fehler" }
    }
}
