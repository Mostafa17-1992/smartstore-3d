import SwiftUI
import WebKit

struct ContentView: View {
    // Bound Store ID — automatically updated per store in the exported bundle
    private let boundStoreId = "ST-1001"
    private let baseUrl = "https://Mostafa17-1992.github.io/smartstore-3d/web-github-pages/index.html"

    var body: some View {
        StoreWebView(url: URL(string: "\(baseUrl)?store=\(boundStoreId)")!)
            .ignoresSafeArea(.container, edges: .bottom)
    }
}

struct StoreWebView: UIViewRepresentable {
    let url: URL

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.scrollView.bounces = false
        let cacheTypes: Set<String> = [WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache]
        WKWebsiteDataStore.default().removeData(ofTypes: cacheTypes, modifiedSince: Date(timeIntervalSince1970: 0)) {
            let sep = url.absoluteString.contains("?") ? "&" : "?"
            let liveUrl = URL(string: "\(url.absoluteString)\(sep)_t=\(Int(Date().timeIntervalSince1970))") ?? url
            webView.load(URLRequest(url: liveUrl, cachePolicy: .reloadIgnoringLocalAndRemoteCacheData, timeoutInterval: 30))
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    class Coordinator: NSObject, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let u = navigationAction.request.url {
                let s = u.absoluteString
                if s.hasPrefix("tel:") || s.hasPrefix("mailto:") || s.hasPrefix("whatsapp:") ||
                   s.contains("wa.me") || s.contains("api.whatsapp.com") ||
                   (u.host != nil && !(u.host!.contains("github.io"))) {
                    UIApplication.shared.open(u)
                    decisionHandler(.cancel)
                    return
                }
            }
            decisionHandler(.allow)
        }
    }
}
