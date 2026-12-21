import UIKit
import UserNotifications

/// Plant die Erinnerungen. Das iPhone merkt sich höchstens 64 Meldungen, deshalb werden immer nur die nächsten geplant.
enum Erinnerung {
    static let gegeben = "gegeben"
    static let platz = 60
    private static var zentrale: UNUserNotificationCenter { .current() }
    private static var werte: UserDefaults { .standard }
    private static let faden = DispatchQueue(label: "erinnerung")

    struct Meldung: Equatable {
        var id, tag, titel, text, m, wer: String
        var at: Double
        var slot: Int64
        var knopf: Bool { !m.isEmpty }
    }

    static func arten() {
        func a(_ id: String, _ t: String) -> UNNotificationCategory {
            UNNotificationCategory(identifier: id, actions: [UNNotificationAction(identifier: gegeben, title: t, options: [])], intentIdentifiers: [], options: [])
        }
        zentrale.setNotificationCategories([a("gabe", "Gegeben"), a("gabe-ich", "Genommen")])
    }

    /// Macht aus „alle x Tage“ einzelne Meldungen, sortiert und auf den Platz gekürzt.
    static func ausrollen(_ l: [[String: Any]], jetzt: Double, platz: Int = platz) -> [Meldung] {
        var alle: [Meldung] = []
        var weiter = false
        for r in l {
            guard let id = r["id"] as? String, let at = (r["at"] as? NSNumber)?.doubleValue else { continue }
            let rep = (r["rep"] as? NSNumber)?.intValue ?? 0, bis = (r["until"] as? NSNumber)?.doubleValue ?? 0, sv = (r["sv"] as? NSNumber)?.doubleValue ?? 0
            let start = Date(timeIntervalSince1970: at / 1000)
            for k in 0..<(rep > 0 ? platz + 1 : 1) {
                guard let d = Calendar.current.date(byAdding: .day, value: rep * k, to: start) else { break }
                let t = (d.timeIntervalSince1970 * 1000).rounded()
                if k > 0, bis > 0, t >= bis { break }
                if t <= jetzt { continue }
                alle.append(Meldung(id: "\(id)@\(Int64(t))", tag: r["tag"] as? String ?? "", titel: r["title"] as? String ?? "", text: r["body"] as? String ?? "",
                                    m: r["m"] as? String ?? "", wer: r["wer"] as? String ?? "", at: t, slot: Int64(t - sv)))
            }
        }
        alle.sort { ($0.at, $0.id) < ($1.at, $1.id) }
        weiter = alle.count > platz
        guard weiter else { return alle }
        var kurz = Array(alle.prefix(platz))
        // Wird die App lange nicht geöffnet, sagt sie Bescheid, bevor die Erinnerungen ausgehen.
        kurz.append(Meldung(id: "weiter", tag: "weiter", titel: "Öffne JustBaby kurz", text: "Dann erinnert dich die App auch in den nächsten Tagen weiter.", m: "", wer: "", at: kurz[platz - 1].at + 60_000, slot: 0))
        return kurz
    }

    static func planen(_ json: String) {
        guard let l = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [[String: Any]] else { return }
        faden.async {
            let neu = ausrollen(l, jetzt: Date().timeIntervalSince1970 * 1000)
            let ids = Set(neu.map(\.id)), alt = werte.stringArray(forKey: "geplant") ?? []
            zentrale.removePendingNotificationRequests(withIdentifiers: alt.filter { !ids.contains($0) })
            werte.set(Array(ids), forKey: "geplant")
            for x in neu { stellen(x) }
        }
    }

    private static func stellen(_ x: Meldung) {
        let c = UNMutableNotificationContent()
        c.title = x.titel
        c.body = x.text
        c.sound = .default
        c.threadIdentifier = x.tag
        c.userInfo = ["tag": x.tag, "m": x.m, "wer": x.wer, "slot": NSNumber(value: x.slot)]
        if x.knopf { c.categoryIdentifier = x.wer == "ich" ? "gabe-ich" : "gabe" }
        let t = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: Date(timeIntervalSince1970: x.at / 1000))
        zentrale.add(UNNotificationRequest(identifier: x.id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: t, repeats: false)))
    }

    static func wegraeumen(_ tag: String, fertig: @escaping () -> Void = {}) {
        zentrale.getDeliveredNotifications { l in
            zentrale.removeDeliveredNotifications(withIdentifiers: l.filter { $0.request.content.userInfo["tag"] as? String == tag }.map(\.request.identifier))
            fertig()
        }
    }

    // MARK: In der Meldung abgehakte Gaben warten hier, bis die App sie in ihre Einträge übernimmt.

    private static func gabenListe() -> [[String: Any]] { (try? JSONSerialization.jsonObject(with: Data(gaben().utf8))) as? [[String: Any]] ?? [] }
    static func gaben() -> String { werte.string(forKey: "gaben") ?? "[]" }
    static func gabenWeg(bis: Int64) {
        faden.sync { werte.set(Bruecke.json(gabenListe().filter { ($0["a"] as? NSNumber)?.int64Value ?? 0 > bis }), forKey: "gaben") }
    }

    static func abhaken(wer: String, m: String, slot: Int64, tag: String, fertig: @escaping () -> Void) {
        func gleich(_ i: [AnyHashable: Any]) -> Bool { i["m"] as? String == m && i["wer"] as? String == wer && (i["slot"] as? NSNumber)?.int64Value == slot }
        faden.sync {
            var l = gabenListe()
            if !l.contains(where: gleich) {
                l.append(["wer": wer, "m": m, "slot": NSNumber(value: slot), "a": NSNumber(value: Int64(Date().timeIntervalSince1970 * 1000))])
                werte.set(Bruecke.json(l), forKey: "gaben")
            }
        }
        // Die zweite Erinnerung für genau diese Gabe entfällt
        zentrale.getPendingNotificationRequests { l in
            zentrale.removePendingNotificationRequests(withIdentifiers: l.filter { gleich($0.content.userInfo) }.map(\.identifier))
            wegraeumen(tag, fertig: fertig)
        }
    }

    // MARK: Erlaubnis

    private static func status() -> UNAuthorizationStatus {
        let s = DispatchSemaphore(value: 0)
        var r = UNAuthorizationStatus.notDetermined
        zentrale.getNotificationSettings { r = $0.authorizationStatus; s.signal() }
        _ = s.wait(timeout: .now() + 1)
        return r
    }

    static func darf() -> Bool { [.authorized, .provisional, .ephemeral].contains(status()) }

    static func erlauben(fertig: @escaping () -> Void) {
        switch status() {
        case .notDetermined: zentrale.requestAuthorization(options: [.alert, .sound]) { _, _ in fertig() }
        case .denied:
            guard let u = URL(string: UIApplication.openNotificationSettingsURLString) else { return }
            DispatchQueue.main.async { UIApplication.shared.open(u) }
        default: break
        }
    }

    static func probe() {
        let c = UNMutableNotificationContent()
        c.title = "Erinnerungen funktionieren"
        c.body = "So sehen die Meldungen von JustBaby aus."
        c.sound = .default
        zentrale.add(UNNotificationRequest(identifier: "probe", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 10, repeats: false)))
    }
}
