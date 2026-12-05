import AppKit
import WebKit

// Offline DOM acceptance only. No AssistantBridge, host, vault, permissions or
// browser launcher is instantiated; every page message terminates in this sink.
final class DictationControlsCheck: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    var web: WKWebView!
    var saves = 0
    var finished = false
    func finish(_ success: Bool) {
        guard !finished else { return }; finished = true
        print(success ? "DICTATION_CONTROLS_WEBVIEW PASS" : "DICTATION_CONTROLS_WEBVIEW FAIL")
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
        if action == "fixtureDone" { finish(true) } else { finish(false) }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let script = """
        (() => {
          const check = v => { if (!v) throw new Error('dictation DOM failed'); };
          document.querySelector('details').open=true;
          check(document.querySelector('[data-dictation-phase]').dataset.dictationPhase==='disabled');
          check(document.querySelector('[data-dictation-prepare]').disabled);
          document.querySelector('[data-dictation-enable]').click();
          check(document.querySelector('[data-dictation-phase]').dataset.dictationPhase==='idle');
          document.querySelector('[data-dictation-prepare]').click();
          check(window.fixtureID && document.querySelector('[data-dictation-phase]').textContent.includes('尚未收音'));
          window.fixtureEvent({type:'dictationResult',id:window.fixtureID,text:'<img src=x onerror=alert(1)>合成结果',revision:8});
          const result=document.querySelector('[data-dictation-result]');
          check(result.dataset.dictationRevision==='8' && result.textContent.includes('<img src=x onerror=alert(1)>合成结果'));
          check(!result.querySelector('img') && !document.querySelector('[data-dictation-copy]').disabled);
          window.fixtureEvent({type:'dictationResult',id:'foreign',text:'wrong',revision:9});
          check(result.dataset.dictationRevision==='8' && !result.textContent.includes('wrong'));
          window.fixtureEvent({type:'dictationError',id:window.fixtureID,code:'dictation-error'});
          check(result.textContent.includes('合成结果'));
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
        let check = DictationControlsCheck()
        check.start(URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true))
        withExtendedLifetime(check) { app.run() }
    }
}
