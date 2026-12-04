import AppKit
import WebKit

// Offline DOM acceptance only. No AssistantBridge, host, vault, permissions or
// browser launcher is instantiated; every page message terminates in this sink.
final class BrowserSettingsCheck: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    var web: WKWebView!
    var saves = 0
    var finished = false
    func finish(_ success: Bool) {
        guard !finished else { return }; finished = true
        print(success ? "BROWSER_SETTINGS_WEBVIEW PASS" : "BROWSER_SETTINGS_WEBVIEW FAIL")
        fflush(stdout); exit(success ? 0 : 1)
    }
    func start(_ root: URL) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "assistant")
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 960, height: 720), configuration: config)
        web.navigationDelegate = self
        DispatchQueue.main.asyncAfter(deadline: .now() + 30) { self.finish(false) }
        web.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let action = body["action"] as? String else { finish(false); return }
        if action == "save" {
            guard let settings = body["settings"] as? [String: Any],
                  settings["browserVoiceEnabled"] as? Bool == (saves == 0),
                  settings["name"] as? String == "Synthetic", saves < 2 else { finish(false); return }
            saves += 1
        } else if action == "fixtureDone" { finish(saves == 2) }
        else if action != "ready" && action != "dictationRefresh" && action != "tasks" { print("UNEXPECTED_ACTION ", action); finish(false) }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let script = """
        (() => {
          const check = v => { if (!v) throw new Error('settings check failed'); };
          const control = document.getElementById('set-browserVoiceEnabled');
          check(control && control.disabled && !control.checked);
          const settings = {name:'Synthetic',wakeWord:'沐言',browserVoiceEnabled:false,voice:'system',petEnabled:false};
          const configure = value => window.receive({type:'configured',settings:value});
          configure(settings); check(!control.disabled && !control.checked);
          for (const enabled of [true,false]) {
            control.checked = enabled;
            document.getElementById('settings-form').dispatchEvent(new Event('submit',{cancelable:true}));
            settings.browserVoiceEnabled = enabled; configure(settings);
            check(control.checked === enabled);
          }
          delete settings.browserVoiceEnabled; configure(settings);
          check(control.disabled && !control.checked);
          window.webkit.messageHandlers.assistant.postMessage({action:'fixtureDone'});
        })()
        """
        webView.evaluateJavaScript(script) { _, error in if let error { print("JS_CHECK_ERROR ", error); self.finish(false) } }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(false) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { finish(false) }
}

@main struct Main {
    static func main() {
        guard CommandLine.arguments.count == 2 else { exit(2) }
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        let check = BrowserSettingsCheck()
        check.start(URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true))
        withExtendedLifetime(check) { app.run() }
    }
}
