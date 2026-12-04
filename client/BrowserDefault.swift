import AppKit

// Query only. Application metadata is a capability check, not publisher trust.
enum BrowserDefault {
    static func choice(http: String?, https: String?) -> String? {
        guard let http, http == https else { return nil }
        return ["com.apple.Safari": "safari", "com.google.Chrome": "chrome",
                "org.mozilla.firefox": "firefox", "com.microsoft.edgemac": "edge"][http]
    }
    static func candidate(http: URL?, https: URL?, info: [String: Any]?) -> URL? {
        guard let http, let https, http.isFileURL, https.isFileURL,
              http.pathExtension == "app", http == https,
              let info, info["CFBundlePackageType"] as? String == "APPL",
              let id = info["CFBundleIdentifier"] as? String, !id.isEmpty,
              let entries = info["CFBundleURLTypes"] as? [[String: Any]] else { return nil }
        let schemes = Set(entries.flatMap { $0["CFBundleURLSchemes"] as? [String] ?? [] }.map { $0.lowercased() })
        guard schemes.isSuperset(of: ["http", "https"]) else { return nil }
        return http
    }
    static func application() -> URL? {
        func handler(_ scheme: String) -> URL? {
            NSWorkspace.shared.urlForApplication(toOpen: URL(string: "\(scheme)://browser-selection.invalid/")!)?.resolvingSymlinksInPath()
        }
        let http = handler("http"), https = handler("https")
        return candidate(http: http, https: https, info: http.flatMap { Bundle(url: $0)?.infoDictionary })
    }
    static func resolve() -> String? {
        guard let app = application(), let id = Bundle(url: app)?.bundleIdentifier else { return nil }
        return choice(http: id, https: id) ?? "system"
    }
}
