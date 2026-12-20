import SwiftUI
import UIKit
import WebKit

/// Hosts the game, which is the web app bundled with the target.
///
/// The page is loaded from `app://tintwork/index.html`. `BundleFiles` answers
/// every request on that scheme with the matching file from the app bundle, so
/// the ES modules load with a proper origin and `localStorage` keeps progress
/// between launches.
///
/// The page talks back through two message handlers:
/// - `haptic`: the page posts a message when the player fills a cell, and the
///   coordinator plays a light tap.
/// - `share`: the page posts the finished picture as a PNG data URL, and the
///   coordinator opens the system share sheet with it.
struct GameWebView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundleFiles(), forURLScheme: "app")
        config.userContentController.add(context.coordinator, name: "haptic")
        config.userContentController.add(context.coordinator, name: "share")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        context.coordinator.webView = web
        web.load(URLRequest(url: URL(string: "app://tintwork/index.html")!))
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler {
        weak var webView: WKWebView?
        private let tapFeedback = UIImpactFeedbackGenerator(style: .light)

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            switch message.name {
            case "haptic":
                tapFeedback.impactOccurred()
            case "share":
                guard let dataURL = message.body as? String,
                      let comma = dataURL.firstIndex(of: ","),
                      let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])),
                      let image = UIImage(data: data) else { return }
                share(image)
            default:
                break
            }
        }

        private func share(_ image: UIImage) {
            guard let web = webView, let host = web.window?.rootViewController else { return }
            let sheet = UIActivityViewController(activityItems: [image], applicationActivities: nil)
            // On iPad the sheet is a popover and needs an anchor. It points at
            // the button row at the bottom of the finished screen.
            sheet.popoverPresentationController?.sourceView = web
            sheet.popoverPresentationController?.sourceRect =
                CGRect(x: web.bounds.midX, y: web.bounds.maxY - 70, width: 1, height: 1)
            host.present(sheet, animated: true)
        }
    }
}

/// Serves the bundled web files for the `app://` scheme.
final class BundleFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.standardizedFileURL
    private let mimeTypes = [
        "html": "text/html", "js": "text/javascript", "css": "text/css",
        "svg": "image/svg+xml", "png": "image/png", "json": "application/json",
        "webmanifest": "application/manifest+json",
    ]

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            urlSchemeTask.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let headers = [
            "Content-Type": mimeTypes[file.pathExtension.lowercased()] ?? "application/octet-stream",
            "Content-Length": String(data.count),
            "Cache-Control": "no-cache",
        ]
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}
