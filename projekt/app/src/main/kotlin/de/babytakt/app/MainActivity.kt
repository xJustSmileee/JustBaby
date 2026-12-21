package de.babytakt.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.provider.Settings
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebResourceRequest
import android.widget.FrameLayout
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var rahmen: FrameLayout
    @Volatile private var bereit = false
    private var ausUpdate = false
    private var fotoId = ""
    @Volatile private var updateWartet = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Erinnerung.kanaele(this)
        window.setDecorFitsSystemWindowsKompatibel()
        rahmen = FrameLayout(this)
        web = WebView(this)
        web.setBackgroundColor(Color.TRANSPARENT)
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.blockNetworkLoads = true // Die Oberfläche selbst darf nie ins Internet, nur Update.kt
        web.addJavascriptInterface(Bruecke(), "BabyNative")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
            override fun onPageFinished(v: WebView, url: String) {
                bereit = true
                // Startet ein Update nicht richtig, geht es mit der eingebauten Version weiter.
                if (ausUpdate) v.evaluateJavascript("typeof babyResume") {
                    if (it != "\"function\"" && ausUpdate) { Update.verwerfen(this@MainActivity); seiteLaden() }
                }
            }
        }
        rahmen.addView(web)
        setContentView(rahmen)
        rahmen.setOnApplyWindowInsetsListener { v, i ->
            if (Build.VERSION.SDK_INT >= 30) {
                val s = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime() or WindowInsets.Type.displayCutout())
                v.setPadding(s.left, s.top, s.right, s.bottom)
                WindowInsets.CONSUMED
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(i.systemWindowInsetLeft, i.systemWindowInsetTop, i.systemWindowInsetRight, i.systemWindowInsetBottom)
                @Suppress("DEPRECATION")
                i.consumeSystemWindowInsets()
            }
        }
        seiteLaden()
    }

    private fun seiteLaden() {
        bereit = false
        updateWartet = false
        val neu = Update.gespeichert(this)
        ausUpdate = neu != null
        if (neu != null) web.loadDataWithBaseURL(START, neu, "text/html", "utf-8", null)
        else web.loadUrl(START)
    }

    private fun updateSuchen(vonHand: Boolean) {
        Thread {
            val s = Update.suchen(applicationContext, vonHand)
            if (s == "neu") updateWartet = true
            runOnUiThread {
                if (isDestroyed || !vonHand) return@runOnUiThread
                if (updateWartet) seiteLaden()
                else if (bereit) web.evaluateJavascript("babyUpdate('" + s + "')", null)
            }
        }.start()
    }

    /** Ein geladenes Update wird erst übernommen, wenn die App im Hintergrund und kein Fenster offen ist. */
    override fun onStop() {
        super.onStop()
        if (updateWartet && bereit) web.evaluateJavascript("!!B") { if (it == "false" && updateWartet) seiteLaden() }
    }

    private fun android.view.Window.setDecorFitsSystemWindowsKompatibel() {
        if (Build.VERSION.SDK_INT >= 30) setDecorFitsSystemWindows(false)
    }

    override fun onResume() {
        super.onResume()
        offen = this
        if (bereit) web.evaluateJavascript("babyResume()", null)
        updateSuchen(false)
    }

    override fun onPause() {
        offen = null
        super.onPause()
    }

    override fun onDestroy() {
        rahmen.removeAllViews()
        web.destroy()
        super.onDestroy()
    }

    @Deprecated("Einfacher Weg ohne Zusatzbibliothek")
    override fun onBackPressed() {
        web.evaluateJavascript("babyBack()") { if (it != "true") moveTaskToBack(true) }
    }

    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) {
        if (bereit) web.evaluateJavascript("babyResume()", null)
    }

    @Deprecated("Einfacher Weg ohne Zusatzbibliothek")
    override fun onActivityResult(code: Int, ergebnis: Int, daten: Intent?) {
        val uri = daten?.data
        if (code == 8 && ergebnis == RESULT_OK && uri != null) {
            val id = fotoId
            Thread {
                val ok = Fotos.speichern(applicationContext, uri, id)
                runOnUiThread { if (!isDestroyed) web.evaluateJavascript("babyFoto(" + JSONObject.quote(id) + "," + ok + ")", null) }
            }.start()
            return
        }
        if (code == 9 && ergebnis == RESULT_OK && uri != null) {
            val json = try { File(filesDir, "daten.json").readText() } catch (e: Exception) { "" }
            Sicherung.ortSetzen(applicationContext, uri, json) { ok ->
                runOnUiThread { if (!isDestroyed) web.evaluateJavascript("babySicher(" + ok + ")", null) }
            }
            return
        }
        if (code != 7 || ergebnis != RESULT_OK || uri == null) return
        val text = try {
            contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) } ?: ""
        } catch (e: Exception) { "" }
        web.evaluateJavascript("babyImport(" + JSONObject.quote(text) + ")", null)
    }

    fun auffrischen() {
        runOnUiThread { if (bereit) web.evaluateJavascript("babyResume()", null) }
    }

    companion object {
        private const val START = "file:///android_asset/index.html"
        /** Nur gesetzt, solange die App im Vordergrund ist */
        @Volatile var offen: MainActivity? = null
    }

    inner class Bruecke {
        private val datei = File(filesDir, "daten.json")
        private val alt = File(filesDir, "daten_alt.json")
        private fun lesen(f: File): String = try { if (f.exists()) f.readText() else "" } catch (e: Exception) { "" }

        @JavascriptInterface fun laden(): String = lesen(datei)
        @JavascriptInterface fun ladenAlt(): String = lesen(alt)

        @JavascriptInterface fun speichern(j: String): Boolean = try {
            val neu = File(filesDir, "daten.neu")
            FileOutputStream(neu).use { it.write(j.toByteArray()); it.fd.sync() }
            if (datei.exists()) datei.copyTo(alt, true)
            neu.renameTo(datei)
        } catch (e: Exception) { false }

        @JavascriptInterface fun gaben(): String = Erinnerung.gaben(applicationContext)
        @JavascriptInterface fun gabenWeg(bis: String) = Erinnerung.gabenWeg(applicationContext, bis.toLongOrNull() ?: 0L)
        @JavascriptInterface fun widget(j: String) = Widget.daten(applicationContext, j)
        @JavascriptInterface fun widgetAnlegen(): Boolean = Widget.anlegen(applicationContext)
        @JavascriptInterface fun autoSichern(j: String) = Sicherung.taeglich(applicationContext, j)
        @JavascriptInterface fun sicherStand(): String = Sicherung.stand(applicationContext)
        @JavascriptInterface fun sicherOrtWeg() = Sicherung.ortVergessen(applicationContext)
        @JavascriptInterface fun foto(id: String, klein: Boolean): String = Fotos.holen(applicationContext, id, klein)
        @JavascriptInterface fun fotosAufraeumen(j: String) = Fotos.aufraeumen(applicationContext, j)

        @JavascriptInterface fun fotoWaehlen(id: String) {
            runOnUiThread {
                fotoId = id
                val i = if (Build.VERSION.SDK_INT >= 33) Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*")
                else Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                @Suppress("DEPRECATION")
                startActivityForResult(i, 8)
            }
        }

        @JavascriptInterface fun sicherOrt() {
            runOnUiThread {
                @Suppress("DEPRECATION")
                startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, "JustBaby-Sicherung.json"), 9)
            }
        }

        @JavascriptInterface fun updateSuchen() = this@MainActivity.updateSuchen(true)
        @JavascriptInterface fun planen(j: String) = Erinnerung.planen(applicationContext, j)
        @JavascriptInterface fun wegraeumen(tag: String) = getSystemService(NotificationManager::class.java).cancel(tag, 1)
        @JavascriptInterface fun darfMelden(): Boolean = getSystemService(NotificationManager::class.java).areNotificationsEnabled()

        @JavascriptInterface fun erlauben() {
            runOnUiThread {
                val p = getSharedPreferences("app", MODE_PRIVATE)
                val recht = Manifest.permission.POST_NOTIFICATIONS
                if (darfMelden()) return@runOnUiThread
                if (Build.VERSION.SDK_INT >= 33 && (!p.getBoolean("gefragt", false) || shouldShowRequestPermissionRationale(recht))) {
                    p.edit().putBoolean("gefragt", true).apply()
                    requestPermissions(arrayOf(recht), 1)
                } else startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
            }
        }

        @JavascriptInterface fun probe() {
            val i = Intent(applicationContext, Wecker::class.java).setData(Uri.fromParts("babytakt", "probe", null))
            val pi = PendingIntent.getBroadcast(applicationContext, 0, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val am = getSystemService(AlarmManager::class.java)
            val at = System.currentTimeMillis() + 10000
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        }

        @JavascriptInterface fun thema(dunkel: Boolean) {
            runOnUiThread {
                rahmen.setBackgroundColor(Color.parseColor(if (dunkel) "#12162A" else "#E9EDF5"))
                if (Build.VERSION.SDK_INT >= 30) {
                    val m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                    window.insetsController?.setSystemBarsAppearance(if (dunkel) 0 else m, m)
                } else {
                    @Suppress("DEPRECATION")
                    window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                        (if (dunkel) 0 else View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR)
                }
            }
        }

        /** Hintergrund hinter Status- und Navigationsleiste passend zum gewählten Design */
        @JavascriptInterface fun farbe(f: String) {
            if (Regex("#[0-9a-fA-F]{6}").matches(f)) runOnUiThread { rahmen.setBackgroundColor(Color.parseColor(f)) }
        }

        @JavascriptInterface fun sichern(name: String, text: String): Boolean = try {
            val w = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, "application/json")
                put(MediaStore.MediaColumns.RELATIVE_PATH, "Documents/JustBaby")
            }
            val uri = contentResolver.insert(MediaStore.Files.getContentUri("external"), w)!!
            contentResolver.openOutputStream(uri)!!.use { it.write(text.toByteArray()) }
            true
        } catch (e: Exception) { false }

        @JavascriptInterface fun oeffnen() {
            runOnUiThread {
                @Suppress("DEPRECATION")
                startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 7)
            }
        }
    }
}
