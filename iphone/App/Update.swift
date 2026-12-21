import Foundation
import Security

/// Holt neue Oberflächen von GitHub. 1. Zeile Unterschrift (Base64), danach die HTML-Seite. Angenommen wird nur, was richtig unterschrieben ist.
enum Update {
    static let nativ = 2
    private static let groesse = 3_000_000
    private static var datei: URL { Ablage.ordner.appendingPathComponent("oberflaeche.update") }
    private static var werte: UserDefaults { .standard }

    static let eingebaut: String = Bundle.main.url(forResource: "JustBaby", withExtension: "html").flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? ""

    static func meta(_ h: String, _ n: String) -> String? {
        guard let a = h.range(of: "<meta name=\"\(n)\" content=\""), let e = h[a.upperBound...].firstIndex(of: "\"") else { return nil }
        return String(h[a.upperBound..<e])
    }

    static func neuer(_ a: String, _ b: String) -> Bool {
        let x = a.split(separator: ".").map { Int($0) ?? 0 }, y = b.split(separator: ".").map { Int($0) ?? 0 }
        for i in 0..<max(x.count, y.count) {
            let d = (i < x.count ? x[i] : 0) - (i < y.count ? y[i] : 0)
            if d != 0 { return d > 0 }
        }
        return false
    }

    static func geprueft(_ d: Data) -> String? {
        guard let e = d.firstIndex(of: 10), let s = Data(base64Encoded: d[d.startIndex..<e]), let k = Data(base64Encoded: Schluessel.oeffentlich),
              let p = SecKeyCreateWithData(k as CFData, [kSecAttrKeyType: kSecAttrKeyTypeRSA, kSecAttrKeyClass: kSecAttrKeyClassPublic] as CFDictionary, nil) else { return nil }
        let inhalt = Data(d[d.index(after: e)...])
        guard SecKeyVerifySignature(p, .rsaSignatureMessagePKCS1v15SHA256, inhalt as CFData, s as CFData, nil),
              let h = String(data: inhalt, encoding: .utf8), let n = meta(h, "app-native").flatMap({ Int($0) }), n <= nativ else { return nil }
        return h
    }

    static func gespeichert() -> String? {
        guard let d = try? Data(contentsOf: datei) else { return nil }
        if let h = geprueft(d), let v = meta(h, "app-version"), neuer(v, meta(eingebaut, "app-version") ?? "0") { return h }
        try? FileManager.default.removeItem(at: datei)
        return nil
    }

    static func verwerfen() {
        if let h = gespeichert() { werte.set(meta(h, "app-version"), forKey: "updateKaputt") }
        try? FileManager.default.removeItem(at: datei)
    }

    /// Antwort: "neu", "aktuell" oder "fehler". Von selbst höchstens einmal pro Stunde.
    static func suchen(vonHand: Bool, fertig: @escaping (String) -> Void) {
        let seit = Date().timeIntervalSince(werte.object(forKey: "updateZuletzt") as? Date ?? .distantPast)
        guard vonHand || !(0..<3600).contains(seit) else { return fertig("aktuell") }
        let r = URLRequest(url: URL(string: Schluessel.adresse)!, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        URLSession.shared.dataTask(with: r) { d, a, _ in
            guard let d, (a as? HTTPURLResponse)?.statusCode == 200, d.count <= groesse, let h = geprueft(d), let v = meta(h, "app-version") else { return fertig("fehler") }
            werte.set(Date(), forKey: "updateZuletzt")
            let jetzige = meta(gespeichert() ?? eingebaut, "app-version") ?? "0"
            guard neuer(v, jetzige), v != werte.string(forKey: "updateKaputt") else { return fertig("aktuell") }
            fertig((try? d.write(to: datei, options: .atomic)) != nil ? "neu" : "fehler")
        }.resume()
    }
}
