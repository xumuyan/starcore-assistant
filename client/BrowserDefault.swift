import AppKit

// Query only: no open, registration changes, browser activation or network I/O.
enum BrowserDefault {
    static func choice(http: String?, https: String?) -> String? {
        guard let http, http == https else { return nil }
        return ["com.apple.Safari": "safari", "com.google.Chrome": "chrome",
                "org.mozilla.firefox": "firefox", "com.microsoft.edgemac": "edge"][http]
    }
    static func resolve() -> String? {
        func handler(_ scheme: String) -> String? {
            guard let app = NSWorkspace.shared.urlForApplication(toOpen: URL(string: "\(scheme)://browser-selection.invalid/")!) else { return nil }
            return Bundle(url: app)?.bundleIdentifier
        }
        return choice(http: handler("http"), https: handler("https"))
    }
}
