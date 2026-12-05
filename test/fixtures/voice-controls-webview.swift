import AppKit
import WebKit

// Offline DOM acceptance only. No AssistantBridge, host, vault, permissions or
// browser launcher is instantiated; every page message terminates in this sink.
final class VoiceControlsCheck: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    var web: WKWebView!
    var saves = 0
    var finished = false
    func finish(_ success: Bool) {
        guard !finished else { return }; finished = true
        print(success ? "VOICE_CONTROLS_WEBVIEW PASS" : "VOICE_CONTROLS_WEBVIEW FAIL")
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
        void (async () => {
          const check = v => { if (!v) throw new Error('voice DOM failed'); };
          const settle=()=>new Promise(r=>setTimeout(r,40));
          const button=name=>document.querySelector('[data-voice-command="'+name+'"]');
          const phase=()=>document.querySelector('[data-voice-phase]').dataset.voicePhase;
          await settle();
          check(phase()==='disabled' && window.voiceCalls.length===0);
          button('voice_open').click();await settle();
          check(button('voice_close').disabled);
          window.voiceResolve({type:'status',active:false,microphone:false});await settle();
          check(phase()==='ready' && document.body.textContent.includes('尚未收音'));
          button('voice_status').click();window.voiceReject(new Error('synthetic'));await settle();
          check(phase()==='uncertain' && document.body.textContent.includes('不代表辅助程序已关闭'));
          button('voice_close').click();window.voiceResolve({open:false});await settle();
          check(phase()==='disabled');
          check(JSON.stringify(window.voiceCalls)===JSON.stringify(['voice_open','voice_status','voice_close']));
          window.webkit.messageHandlers.assistant.postMessage({action:'fixtureDone'});
        })().catch(()=>window.webkit.messageHandlers.assistant.postMessage({action:'failed'}));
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
        let check = VoiceControlsCheck()
        check.start(URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true))
        withExtendedLifetime(check) { app.run() }
    }
}
