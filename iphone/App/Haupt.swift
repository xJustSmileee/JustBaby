import UIKit
import WebKit
import PhotosUI
import UniformTypeIdentifiers

/// Zeigt die Oberfläche (JustBaby.html) und verbindet sie mit dem iPhone.
final class Haupt: UIViewController, WKUIDelegate, WKNavigationDelegate, PHPickerViewControllerDelegate, UIDocumentPickerDelegate {
    static weak var offen: Haupt?
    /// Feste Adresse, damit der Speicher der Seite über Updates hinweg gleich bleibt. Es wird nie etwas von dort geladen.
    static let adresse = URL(string: "https://justbaby.invalid/")!
    private(set) var web: WKWebView!
    private(set) var bereit = false
    private var ausUpdate = false
    private var updateWartet = false
    private var fotoId = ""
    private var ordnerWahl = false
    private var dunkel = false

    override var preferredStatusBarStyle: UIStatusBarStyle { dunkel ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        Haupt.offen = self
        view.backgroundColor = UIColor { $0.userInterfaceStyle == .dark ? Haupt.farbe("#12162a")! : Haupt.farbe("#e9edf5")! }
        let k = WKWebViewConfiguration()
        k.userContentController.addUserScript(WKUserScript(source: Bruecke.skript, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        k.dataDetectorTypes = []
        web = WKWebView(frame: view.bounds, configuration: k)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        let s = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: s.topAnchor), web.leadingAnchor.constraint(equalTo: s.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: s.trailingAnchor), web.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor)
        ])
        seiteLaden()
    }

    static func farbe(_ s: String) -> UIColor? {
        guard s.range(of: "^#[0-9a-fA-F]{6}$", options: .regularExpression) != nil, let z = Int(s.dropFirst(), radix: 16) else { return nil }
        return UIColor(red: CGFloat(z >> 16) / 255, green: CGFloat(z >> 8 & 255) / 255, blue: CGFloat(z & 255) / 255, alpha: 1)
    }

    // MARK: Seite und Updates

    func seiteLaden() {
        bereit = false
        updateWartet = false
        let neu = Update.gespeichert()
        ausUpdate = neu != nil
        web.loadHTMLString(neu ?? Update.eingebaut, baseURL: Haupt.adresse)
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler f: @escaping (WKNavigationActionPolicy) -> Void) {
        // Nur die eigene Seite, nie ins Internet
        f(a.navigationType == .other && a.request.url == Haupt.adresse ? .allow : .cancel)
    }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        w.evaluateJavaScript("typeof babyResume") { t, _ in
            if t as? String == "function" { self.bereit = true }
            // Startet ein Update nicht richtig, geht es mit der eingebauten Version weiter.
            else if self.ausUpdate { Update.verwerfen(); self.seiteLaden() }
        }
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { seiteLaden() }

    func vorne() { auffrischen(); updateSuchen(vonHand: false) }

    /// Ein geladenes Update wird erst übernommen, wenn die App im Hintergrund und kein Fenster offen ist.
    func hinten() {
        guard updateWartet, bereit else { return }
        web.evaluateJavaScript("!!B") { b, _ in if b as? Bool == false, self.updateWartet { self.seiteLaden() } }
    }

    func auffrischen() { js("babyResume()") }

    private func js(_ s: String) { if bereit { web.evaluateJavaScript(s + ";0") } }

    private func text(_ s: String) -> String { Bruecke.json(s) }

    func updateSuchen(vonHand: Bool) {
        Update.suchen(vonHand: vonHand) { s in
            DispatchQueue.main.async {
                if s == "neu" { self.updateWartet = true }
                guard vonHand else { return }
                if self.updateWartet { self.seiteLaden() } else { self.js("babyUpdate('\(s)')") }
            }
        }
    }

    // MARK: Brücke. prompt() ist der einzige Weg, auf dem die Seite sofort eine Antwort bekommt.

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText t: String?, initiatedByFrame f: WKFrameInfo, completionHandler fertig: @escaping (String?) -> Void) {
        guard f.isMainFrame, p.hasPrefix(Bruecke.zeichen) else { return fertig(nil) }
        let a = (try? JSONSerialization.jsonObject(with: Data((t ?? "[]").utf8))) as? [Any] ?? []
        fertig(Bruecke.json(rufen(String(p.dropFirst(Bruecke.zeichen.count)), a) ?? NSNull()))
    }

    private func rufen(_ n: String, _ a: [Any]) -> Any? {
        let s = a.first as? String ?? ""
        switch n {
        case "laden": return Ablage.laden("daten.json")
        case "ladenAlt": return Ablage.laden("daten_alt.json")
        case "speichern": return Ablage.speichern(s)
        case "gaben": return Erinnerung.gaben()
        case "gabenWeg": Erinnerung.gabenWeg(bis: Int64(s) ?? 0)
        case "planen": Erinnerung.planen(s)
        case "wegraeumen": Erinnerung.wegraeumen(s)
        case "darfMelden": return Erinnerung.darf()
        case "erlauben": Erinnerung.erlauben { DispatchQueue.main.async { self.auffrischen() } }
        case "probe": Erinnerung.probe()
        case "thema": dunkel = a.first as? Bool ?? false; setNeedsStatusBarAppearanceUpdate()
        case "farbe": if let f = Haupt.farbe(s) { view.backgroundColor = f }
        case "updateSuchen": updateSuchen(vonHand: true)
        case "sichern": return Sicherung.schreiben(s, a.count > 1 ? a[1] as? String ?? "" : "")
        case "autoSichern": Sicherung.taeglich(s)
        case "sicherStand": return Sicherung.stand()
        case "sicherOrtWeg": Sicherung.ortVergessen()
        case "sicherOrt": waehlen(ordner: true)
        case "oeffnen": waehlen(ordner: false)
        case "foto": return Fotos.holen(s, klein: a.count > 1 && a[1] as? Bool == true)
        case "fotosAufraeumen": Fotos.aufraeumen(s)
        case "fotoWaehlen":
            fotoId = s
            var k = PHPickerConfiguration()
            k.filter = .images
            let p = PHPickerViewController(configuration: k)
            p.delegate = self
            zeigen(p)
        default: break
        }
        return nil
    }

    // MARK: Auswahlfenster

    /// Erst nach der Antwort an die Seite öffnen
    private func zeigen(_ v: UIViewController) { DispatchQueue.main.async { if self.presentedViewController == nil { self.present(v, animated: true) } } }

    private func waehlen(ordner: Bool) {
        ordnerWahl = ordner
        let p = UIDocumentPickerViewController(forOpeningContentTypes: ordner ? [.folder] : [.json, .plainText, .data])
        p.delegate = self
        zeigen(p)
    }

    func documentPicker(_ c: UIDocumentPickerViewController, didPickDocumentsAt l: [URL]) {
        guard let u = l.first else { return }
        if ordnerWahl {
            let j = Ablage.laden("daten.json")
            DispatchQueue.global().async {
                let ok = Sicherung.ortSetzen(u, j)
                DispatchQueue.main.async { self.js("babySicher(\(ok))") }
            }
            return
        }
        DispatchQueue.global().async {
            let frei = u.startAccessingSecurityScopedResource()
            let t = (try? String(contentsOf: u, encoding: .utf8)) ?? ""
            if frei { u.stopAccessingSecurityScopedResource() }
            DispatchQueue.main.async { self.js("babyImport(\(self.text(t)))") }
        }
    }

    func picker(_ p: PHPickerViewController, didFinishPicking l: [PHPickerResult]) {
        p.dismiss(animated: true)
        guard let g = l.first?.itemProvider else { return }
        let id = fotoId
        g.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { d, _ in
            let ok = d.map { Fotos.speichern($0, id) } ?? false
            DispatchQueue.main.async { self.js("babyFoto(\(self.text(id)),\(ok))") }
        }
    }
}

enum Bruecke {
    static let zeichen = "justbaby:"
    static let namen = ["laden", "ladenAlt", "speichern", "gaben", "gabenWeg", "planen", "wegraeumen", "darfMelden", "erlauben", "probe", "thema", "farbe", "updateSuchen", "sichern",
                        "autoSichern", "sicherStand", "sicherOrtWeg", "sicherOrt", "oeffnen", "foto", "fotosAufraeumen", "fotoWaehlen"]

    static func json(_ w: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: w, options: .fragmentsAllowed) else { return "null" }
        // Diese zwei Zeichen sind in älterem JavaScript Zeilenenden
        return String(decoding: d, as: UTF8.self).replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }

    static var skript: String {
        """
        (() => {
          const b = {ios:true};
          for (const n of \(json(namen))) b[n] = (...a) => { const r = prompt('\(zeichen)' + n, JSON.stringify(a)); return r === null ? null : JSON.parse(r); };
          window.BabyNative = b;
          document.addEventListener('DOMContentLoaded', () => {
            const v = document.querySelector('meta[name=viewport]'); if (v) v.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no';
            const s = document.createElement('style');
            s.textContent = 'html{-webkit-text-size-adjust:100%}body{-webkit-touch-callout:none}#dunkel{cursor:pointer}input[type=date],input[type=time],input[type=datetime-local]{-webkit-appearance:none;appearance:none;min-height:50px;text-align:left}input::-webkit-date-and-time-value{text-align:left}';
            document.head.append(s);
          });
        })();
        """
    }
}
