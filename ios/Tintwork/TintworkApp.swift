import SwiftUI

@main
struct TintworkApp: App {
    var body: some Scene {
        WindowGroup {
            GameWebView()
                .ignoresSafeArea()
                .background(Color(red: 0.98, green: 0.965, blue: 0.937))
                .preferredColorScheme(.light)
        }
    }
}
