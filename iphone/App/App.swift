import UIKit
import UserNotifications

@main
final class AppStart: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        Erinnerung.arten()
        return true
    }

    func application(_ a: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: s.role)
        c.delegateClass = Szene.self
        return c
    }

    // Meldungen auch zeigen, wenn die App gerade offen ist
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification, withCompletionHandler f: @escaping (UNNotificationPresentationOptions) -> Void) {
        f([.banner, .list, .sound])
    }

    // Knopf „Gegeben“ in der Meldung, klappt auch ohne die App zu öffnen
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse, withCompletionHandler f: @escaping () -> Void) {
        let i = r.notification.request.content.userInfo
        guard r.actionIdentifier == Erinnerung.gegeben, let m = i["m"] as? String, let slot = i["slot"] as? NSNumber else { return f() }
        Erinnerung.abhaken(wer: i["wer"] as? String ?? "", m: m, slot: slot.int64Value, tag: i["tag"] as? String ?? "") {
            DispatchQueue.main.async { Haupt.offen?.auffrischen(); f() }
        }
    }
}

final class Szene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ s: UIScene, willConnectTo: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = s as? UIWindowScene else { return }
        let w = UIWindow(windowScene: s)
        w.rootViewController = Haupt()
        w.makeKeyAndVisible()
        window = w
    }
    func sceneDidBecomeActive(_ s: UIScene) { Haupt.offen?.vorne() }
    func sceneDidEnterBackground(_ s: UIScene) { Haupt.offen?.hinten() }
}
