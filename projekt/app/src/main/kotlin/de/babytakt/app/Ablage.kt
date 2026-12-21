package de.babytakt.app

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Calendar
import java.util.concurrent.Executors

/** Tägliche Sicherung: 7 wechselnde Dateien unter Dokumente/JustBaby und auf Wunsch eine Datei an einem zweiten Ort. */
object Sicherung {
    private val faden = Executors.newSingleThreadExecutor()
    private fun prefs(c: Context) = c.getSharedPreferences("sicherung", Context.MODE_PRIVATE)
    private fun heute(t: Long): Int = Calendar.getInstance().run { timeInMillis = t; get(Calendar.YEAR) * 1000 + get(Calendar.DAY_OF_YEAR) }

    fun taeglich(c: Context, json: String) {
        faden.execute {
            val p = prefs(c)
            val jetzt = System.currentTimeMillis()
            if (heute(p.getLong("lokal", 0L)) != heute(jetzt) && lokal(c, json)) p.edit().putLong("lokal", jetzt).apply()
            if (p.getString("ort", null) != null && heute(p.getLong("ortTs", 0L)) != heute(jetzt)) zweiter(c, json)
        }
    }

    private fun lokal(c: Context, json: String): Boolean = try {
        val tag = arrayOf("", "Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag")[Calendar.getInstance().get(Calendar.DAY_OF_WEEK)]
        val name = "JustBaby-Auto-$tag.json"
        val alle = MediaStore.Files.getContentUri("external")
        // Findet nur Dateien, die diese Installation selbst angelegt hat
        val alt = c.contentResolver.query(
            alle, arrayOf(MediaStore.MediaColumns._ID),
            MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?", arrayOf(name, "Documents/JustBaby/"), null
        )?.use { if (it.moveToFirst()) ContentUris.withAppendedId(alle, it.getLong(0)) else null }
        val uri = alt ?: c.contentResolver.insert(alle, ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, "application/json")
            put(MediaStore.MediaColumns.RELATIVE_PATH, "Documents/JustBaby")
        })!!
        c.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(json.toByteArray()) }
        true
    } catch (e: Exception) { false }

    private fun zweiter(c: Context, json: String): Boolean {
        val p = prefs(c)
        val ok = try {
            c.contentResolver.openOutputStream(Uri.parse(p.getString("ort", "")), "wt")!!.use { it.write(json.toByteArray()) }
            true
        } catch (e: Exception) { false }
        val e = p.edit().putBoolean("fehler", !ok)
        if (ok) e.putLong("ortTs", System.currentTimeMillis())
        e.apply()
        return ok
    }

    fun ortSetzen(c: Context, uri: Uri, json: String, fertig: (Boolean) -> Unit) {
        faden.execute {
            ortVergessen(c)
            try {
                c.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            } catch (e: Exception) { }
            val dauerhaft = c.contentResolver.persistedUriPermissions.any { it.uri == uri && it.isWritePermission }
            val name = try {
                c.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
            } catch (e: Exception) { null }
            val ort = if (uri.authority?.contains("google.android.apps.docs") == true) "Google Drive, " else ""
            prefs(c).edit().putString("ort", uri.toString()).putString("ortName", ort + (name ?: "Datei")).apply()
            val ok = dauerhaft && zweiter(c, json)
            if (!ok) ortVergessen(c)
            fertig(ok)
        }
    }

    fun ortVergessen(c: Context) {
        val alt = prefs(c).getString("ort", null)
        if (alt != null) try {
            c.contentResolver.releasePersistableUriPermission(Uri.parse(alt), Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        } catch (e: Exception) { }
        prefs(c).edit().remove("ort").remove("ortName").remove("ortTs").remove("fehler").commit()
    }

    fun stand(c: Context): String {
        val p = prefs(c)
        return JSONObject().put("lokal", p.getLong("lokal", 0L)).put("ort", p.getString("ortName", "")).put("ortTs", p.getLong("ortTs", 0L)).put("fehler", p.getBoolean("fehler", false)).toString()
    }
}

/** Verkleinerte Kopien der ausgewählten Fotos, nur im privaten Ordner der App. */
object Fotos {
    private val erlaubt = Regex("[a-z0-9]{4,30}")
    private fun ordner(c: Context) = File(c.filesDir, "fotos").apply { mkdirs() }

    fun speichern(c: Context, uri: Uri, id: String): Boolean {
        if (!erlaubt.matches(id)) return false
        return try {
            val gross = lesen(c, uri, 1280)
            File(ordner(c), "$id.jpg").outputStream().use { gross.compress(Bitmap.CompressFormat.JPEG, 82, it) }
            val f = 240f / maxOf(gross.width, gross.height)
            val klein = if (f < 1f) Bitmap.createScaledBitmap(gross, maxOf(1, (gross.width * f).toInt()), maxOf(1, (gross.height * f).toInt()), true) else gross
            File(ordner(c), "${id}_k.jpg").outputStream().use { klein.compress(Bitmap.CompressFormat.JPEG, 80, it) }
            true
        } catch (e: Exception) { false }
    }

    private fun lesen(c: Context, uri: Uri, max: Int): Bitmap =
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.contentResolver, uri)) { d, info, _ ->
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val f = max.toFloat() / maxOf(info.size.width, info.size.height)
            if (f < 1f) d.setTargetSize(maxOf(1, (info.size.width * f).toInt()), maxOf(1, (info.size.height * f).toInt()))
        }

    fun holen(c: Context, id: String, klein: Boolean): String {
        if (!erlaubt.matches(id)) return ""
        return try {
            val f = File(ordner(c), if (klein) "${id}_k.jpg" else "$id.jpg")
            if (f.exists()) "data:image/jpeg;base64," + Base64.encodeToString(f.readBytes(), Base64.NO_WRAP) else ""
        } catch (e: Exception) { "" }
    }

    fun aufraeumen(c: Context, json: String) {
        val a = JSONArray(json)
        val da = (0 until a.length()).map { a.getString(it) }.toSet()
        ordner(c).listFiles()?.forEach { if (it.name.removeSuffix(".jpg").removeSuffix("_k") !in da) it.delete() }
    }
}
