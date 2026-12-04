import Foundation

@main struct BrowserDefaultMain {
    static func main() {
        guard CommandLine.arguments == [CommandLine.arguments[0], "--resolve-default-browser"],
              let browser = BrowserDefault.resolve() else { exit(1) }
        print(browser)
    }
}
