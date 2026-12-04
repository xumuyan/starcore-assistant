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
        print("BROWSER_DEFAULT_POLICY_OK")
    }
}
