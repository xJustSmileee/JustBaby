import XCTest
import WebKit
import UserNotifications
@testable import JustBaby

final class Tests: XCTestCase {
    var h: Haupt { Haupt.offen! }

    override func setUp() async throws {
        _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .provisional])
        for _ in 0..<200 where !(await MainActor.run { h.bereit }) { try await Task.sleep(nanoseconds: 100_000_000) }
        let b = await MainActor.run { h.bereit }
        XCTAssertTrue(b, "Oberfläche startet nicht")
    }

    @MainActor @discardableResult func js(_ s: String) async throws -> Any? {
        try await h.web.callAsyncJavaScript(s, arguments: [:], in: nil, contentWorld: .page)
    }

    func geplant() async -> [UNNotificationRequest] { await UNUserNotificationCenter.current().pendingNotificationRequests() }

    let baby = "D=LEER();D.baby={name:'Mia',geb:iso(Date.now()-200*864e5)};D.cfg.thema='hell';speichern();"

    func testBrueckeUndSpeicher() async throws {
        let r = try await js(baby + "return [N.ios, JSON.parse(N.laden()).baby.name, N.darfMelden(), N.speichern(JSON.stringify(D)), localStorage.getItem('babytakt').length > 10]") as? [Any]
        XCTAssertEqual(r?[0] as? Bool, true)
        XCTAssertEqual(r?[1] as? String, "Mia")
        XCTAssertEqual(r?[2] as? Bool, true)
        XCTAssertEqual(r?[3] as? Bool, true)
        XCTAssertEqual(r?[4] as? Bool, true)
        // Umlaute, Emojis und Sonderzeichen kommen heil zurück
        let t = try await js("const t='Ä \\u2028 \"x\" 👶 \\\\ <b>'; N.speichern(t); const e=N.laden()===t; speichern(); return e")
        XCTAssertEqual(t as? Bool, true)
        await MainActor.run { h.seiteLaden() }
        try await setUp()
        let n = try await js("return D.baby && D.baby.name")
        XCTAssertEqual(n as? String, "Mia", "Einträge fehlen nach Neustart")
    }

    func testErinnerungen() async throws {
        try await js(baby + "D.meds=[{id:'vita',n:1,name:'Vitamin D',dosis:'1 Tropfen',art:'fest',zeiten:[uhr(Date.now()+120*6e4)],alle:1,start:iso(Date.now()),ende:'',neu:Date.now()}];speichern();return 0")
        try await Task.sleep(nanoseconds: 2_000_000_000)
        var l = await geplant()
        XCTAssertGreaterThan(l.count, 40)
        XCTAssertLessThanOrEqual(l.count, 64)
        let g = l.filter { $0.content.categoryIdentifier == "gabe" }
        XCTAssertGreaterThan(g.count, 40)
        XCTAssertTrue(l.contains { $0.identifier == "weiter" })
        // „Gegeben“ antippen: Eintrag da, beide Meldungen für diese Gabe weg
        let i = g.min { ($0.trigger as! UNCalendarNotificationTrigger).nextTriggerDate()! < ($1.trigger as! UNCalendarNotificationTrigger).nextTriggerDate()! }!.content.userInfo
        let slot = (i["slot"] as! NSNumber).int64Value
        await withCheckedContinuation { c in Erinnerung.abhaken(wer: i["wer"] as! String, m: i["m"] as! String, slot: slot, tag: i["tag"] as! String) { c.resume() } }
        try await Task.sleep(nanoseconds: 1_000_000_000)
        l = await geplant()
        XCTAssertFalse(l.contains { ($0.content.userInfo["slot"] as? NSNumber)?.int64Value == slot && $0.content.userInfo["m"] as? String == "vita" })
        let da = try await js("babyResume();return [D.ev.filter(e=>e.t==='m'&&e.m==='vita').length, N.gaben()]") as? [Any]
        XCTAssertEqual(da?[0] as? Int, 1)
        XCTAssertEqual(da?[1] as? String, "[]")
    }

    func testAusrollen() {
        let jetzt = 1_800_000_000_000.0, tag = 86_400_000.0
        let r: [String: Any] = ["id": "a", "tag": "t", "title": "x", "body": "y", "at": jetzt + 1000, "rep": 2, "until": jetzt + 5 * tag]
        let l = Erinnerung.ausrollen([r, ["id": "alt", "at": jetzt - 5, "rep": 0]], jetzt: jetzt)
        XCTAssertEqual(l.count, 3)
        XCTAssertEqual(Set(l.map(\.id)).count, 3)
        XCTAssertEqual(Erinnerung.ausrollen([["id": "b", "at": jetzt + 1, "rep": 1]], jetzt: jetzt, platz: 5).last?.id, "weiter")
    }

    func testUpdate() throws {
        let d = try Data(contentsOf: Bundle(for: Tests.self).url(forResource: "justbaby", withExtension: "update")!)
        XCTAssertNotNil(Update.geprueft(d), "Echtes Update abgelehnt")
        var f = d
        f[f.count - 5] ^= 1
        XCTAssertNil(Update.geprueft(f), "Verändertes Update angenommen")
        XCTAssertTrue(Update.neuer("2.10", "2.9"))
        XCTAssertFalse(Update.neuer("2.4", "2.4"))
    }

    func testFotosUndSicherung() async throws {
        let b = UIGraphicsImageRenderer(size: CGSize(width: 2000, height: 1000)).jpegData(withCompressionQuality: 0.9) { UIColor.orange.setFill(); $0.fill(CGRect(x: 0, y: 0, width: 2000, height: 1000)) }
        XCTAssertTrue(Fotos.speichern(b, "test1"))
        XCTAssertFalse(Fotos.speichern(b, "../x"))
        let w = try await js("FOTOS.clear();const i=new Image();i.src=foto('test1',true);await i.decode();return i.naturalWidth")
        XCTAssertEqual(w as? Int, 240)
        Fotos.aufraeumen("[]")
        XCTAssertEqual(Fotos.holen("test1", klein: false), "")
        XCTAssertTrue(Sicherung.schreiben("probe.json", "{}"))
        let o = FileManager.default.temporaryDirectory.appendingPathComponent("zweit")
        try FileManager.default.createDirectory(at: o, withIntermediateDirectories: true)
        XCTAssertTrue(Sicherung.ortSetzen(o, "{\"v\":1}"))
        XCTAssertEqual(try String(contentsOf: o.appendingPathComponent("JustBaby-Sicherung.json"), encoding: .utf8), "{\"v\":1}")
        let s = try await js("return JSON.parse(N.sicherStand()).ort")
        XCTAssertEqual(s as? String, "zweit")
        Sicherung.ortVergessen()
        XCTAssertNil(UserDefaults.standard.data(forKey: "ort"))
    }

    /// Bilder von allen Designs, zum Ansehen
    func testZBilder() async throws {
        let z = URL(fileURLWithPath: "/tmp/justbaby-bilder")
        try FileManager.default.createDirectory(at: z, withIntermediateDirectories: true)
        try await js(baby + "dazu({t:'e',a:Date.now()-36e5,k:'fl',ml:120},'x');return 0")
        for (n, s) in [("mond", "D.cfg.design='mond';tab='heute'"), ("teddy", "D.cfg.design='teddy';tab='medizin'"), ("stern", "D.cfg.design='stern';D.cfg.thema='dunkel';tab='verlauf'"),
                       ("baby", "D.cfg.design='baby';D.cfg.thema='hell';tab='mehr'"), ("einst", "fEinst();$('#blatt').scrollTop=0"), ("einst2", "$('#blatt').scrollTop=1150")] {
            try await js((n.hasPrefix("einst") ? s : "zu();seite=null;" + s + ";speichern()") + ";$('#meld').style.display='none';const h=$('#haupt');return h.scrollWidth>h.clientWidth")
            try await Task.sleep(nanoseconds: 700_000_000)
            let b = await MainActor.run { UIGraphicsImageRenderer(bounds: h.view.bounds, format: { let f = UIGraphicsImageRendererFormat(); f.scale = 1; return f }()).pngData { _ in h.view.drawHierarchy(in: h.view.bounds, afterScreenUpdates: true) } }
            try b.write(to: z.appendingPathComponent(n + ".png"))
        }
        try await js("zu();D.cfg.design='mond';D.cfg.thema='hell';tab='heute';speichern();return 0")
    }
}
