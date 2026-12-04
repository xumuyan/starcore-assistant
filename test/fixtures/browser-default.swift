import Foundation

@main struct BrowserDefaultFixture {
    static func main() {
        for (bundle, expected) in [("com.apple.Safari","safari"),("com.google.Chrome","chrome"),("org.mozilla.firefox","firefox"),("com.microsoft.edgemac","edge")] {
            precondition(BrowserDefault.choice(http: bundle, https: bundle) == expected)
            precondition(BrowserDefault.choice(http: bundle, https: "unknown") == nil)
            precondition(BrowserDefault.choice(http: nil, https: bundle) == nil)
        }
        precondition(BrowserDefault.choice(http: nil, https: nil) == nil)
        for value in ["", "com.apple.Terminal", "/Applications/Safari.app", "com.apple.safari"] {
            precondition(BrowserDefault.choice(http: value, https: value) == nil)
        }
        let app = URL(fileURLWithPath: "/Synthetic/Browser.app")
        let info: [String: Any] = ["CFBundlePackageType": "APPL", "CFBundleIdentifier": "example.custom.browser",
                                  "CFBundleURLTypes": [["CFBundleURLSchemes": ["HTTP", "https"]]]]
        precondition(BrowserDefault.candidate(http: app, https: app, info: info) == app)
        for pair in [(nil, app), (app, nil), (app, URL(fileURLWithPath: "/Other/Browser.app")),
                     (URL(string: "https://example.org/Browser.app"), URL(string: "https://example.org/Browser.app")),
                     (URL(fileURLWithPath: "/Synthetic/tool"), URL(fileURLWithPath: "/Synthetic/tool"))] as [(URL?, URL?)] {
            precondition(BrowserDefault.candidate(http: pair.0, https: pair.1, info: info) == nil)
        }
        for key in ["CFBundlePackageType", "CFBundleIdentifier", "CFBundleURLTypes"] {
            var bad = info; bad.removeValue(forKey: key)
            precondition(BrowserDefault.candidate(http: app, https: app, info: bad) == nil)
        }
        for schemes in [["http"], ["https"], ["file", "javascript"], []] {
            var bad = info; bad["CFBundleURLTypes"] = [["CFBundleURLSchemes": schemes]]
            precondition(BrowserDefault.candidate(http: app, https: app, info: bad) == nil)
        }
        print("BROWSER_DEFAULT_POLICY_OK")
    }
}
