import UIKit
import ImageIO
import UniformTypeIdentifiers

/// Alle Einträge liegen in einer Datei im privaten Ordner der App, die Vorversion daneben.
enum Ablage {
    static let ordner: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()

    static func laden(_ n: String) -> String { (try? String(contentsOf: ordner.appendingPathComponent(n), encoding: .utf8)) ?? "" }

    static func speichern(_ j: String) -> Bool {
        guard !j.isEmpty else { return false }
        let alt = laden("daten.json")
        if !alt.isEmpty, alt != j { try? Data(alt.utf8).write(to: ordner.appendingPathComponent("daten_alt.json"), options: .atomic) }
        return (try? Data(j.utf8).write(to: ordner.appendingPathComponent("daten.json"), options: .atomic)) != nil
    }
}

/// Tägliche Sicherung: 7 wechselnde Dateien in der App „Dateien“ und auf Wunsch eine Datei in einem zweiten Ordner.
enum Sicherung {
    private static var werte: UserDefaults { .standard }
    private static let faden = DispatchQueue(label: "sicherung")
    static let dokumente = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    private static func heute(_ k: String) -> Bool { (werte.object(forKey: k) as? Date).map(Calendar.current.isDateInToday) ?? false }

    static func schreiben(_ name: String, _ text: String) -> Bool {
        guard !name.isEmpty, !name.contains("/") else { return false }
        return (try? Data(text.utf8).write(to: dokumente.appendingPathComponent(name), options: .atomic)) != nil
    }

    static func taeglich(_ j: String) {
        faden.async {
            if !heute("sicherLokal") {
                let t = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][Calendar.current.component(.weekday, from: Date()) - 1]
                if schreiben("JustBaby-Auto-\(t).json", j) { werte.set(Date(), forKey: "sicherLokal") }
            }
            if werte.data(forKey: "ort") != nil, !heute("ortTs") { zweiter(j) }
        }
    }

    @discardableResult private static func zweiter(_ j: String) -> Bool {
        var ok = false, alt = false
        if let d = werte.data(forKey: "ort"), let u = try? URL(resolvingBookmarkData: d, bookmarkDataIsStale: &alt) {
            let frei = u.startAccessingSecurityScopedResource()
            if alt, let neu = try? u.bookmarkData() { werte.set(neu, forKey: "ort") }
            var fehler: NSError?
            NSFileCoordinator().coordinate(writingItemAt: u.appendingPathComponent("JustBaby-Sicherung.json"), options: .forReplacing, error: &fehler) {
                ok = (try? Data(j.utf8).write(to: $0)) != nil
            }
            if frei { u.stopAccessingSecurityScopedResource() }
        }
        werte.set(!ok, forKey: "ortFehler")
        if ok { werte.set(Date(), forKey: "ortTs") }
        return ok
    }

    static func ortSetzen(_ u: URL, _ j: String) -> Bool {
        faden.sync {
            ortVergessen()
            let frei = u.startAccessingSecurityScopedResource()
            defer { if frei { u.stopAccessingSecurityScopedResource() } }
            guard let d = try? u.bookmarkData() else { return false }
            werte.set(d, forKey: "ort")
            werte.set((u.path.contains("CloudDocs") ? "iCloud Drive, " : "") + u.lastPathComponent, forKey: "ortName")
            let ok = zweiter(j)
            if !ok { ortVergessen() }
            return ok
        }
    }

    static func ortVergessen() { for k in ["ort", "ortName", "ortTs", "ortFehler"] { werte.removeObject(forKey: k) } }

    static func stand() -> String {
        func t(_ k: String) -> NSNumber { NSNumber(value: Int64(((werte.object(forKey: k) as? Date)?.timeIntervalSince1970 ?? 0) * 1000)) }
        return Bruecke.json(["lokal": t("sicherLokal"), "ort": werte.string(forKey: "ortName") ?? "", "ortTs": t("ortTs"), "fehler": werte.bool(forKey: "ortFehler")])
    }
}

/// Verkleinerte Kopien der ausgewählten Fotos, nur im privaten Ordner der App.
enum Fotos {
    private static let ordner: URL = {
        let u = Ablage.ordner.appendingPathComponent("fotos")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    private static func datei(_ id: String, _ klein: Bool) -> URL? {
        id.range(of: "^[a-z0-9]{4,30}$", options: .regularExpression) == nil ? nil : ordner.appendingPathComponent(id + (klein ? "_k" : "") + ".jpg")
    }

    static func speichern(_ d: Data, _ id: String) -> Bool {
        guard let q = CGImageSourceCreateWithData(d as CFData, nil), let g = datei(id, false), let k = datei(id, true) else { return false }
        func bild(_ max: Int, _ u: URL) -> Bool {
            let o: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true, kCGImageSourceThumbnailMaxPixelSize: max]
            guard let b = CGImageSourceCreateThumbnailAtIndex(q, 0, o as CFDictionary), let j = UIImage(cgImage: b).jpegData(compressionQuality: 0.82) else { return false }
            return (try? j.write(to: u, options: .atomic)) != nil
        }
        return bild(1280, g) && bild(240, k)
    }

    static func holen(_ id: String, klein: Bool) -> String {
        guard let u = datei(id, klein), let d = try? Data(contentsOf: u) else { return "" }
        return "data:image/jpeg;base64," + d.base64EncodedString()
    }

    static func aufraeumen(_ json: String) {
        guard let da = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [String] else { return }
        for f in (try? FileManager.default.contentsOfDirectory(at: ordner, includingPropertiesForKeys: nil)) ?? [] {
            let n = f.deletingPathExtension().lastPathComponent
            if !da.contains(n.hasSuffix("_k") ? String(n.dropLast(2)) : n) { try? FileManager.default.removeItem(at: f) }
        }
    }
}
