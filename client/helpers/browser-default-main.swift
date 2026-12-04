import AppKit

@main struct BrowserDefaultMain {
    static func main() {
        guard CommandLine.arguments.count == 2 else { exit(1) }
        switch CommandLine.arguments[1] {
        case "--resolve-default-browser":
            guard let browser = BrowserDefault.resolve() else { exit(1) }
            print(browser)
        case "--open-default-browser":
            // Re-query in this process. No app path, bundle ID, URL or arguments
            // are accepted from the caller. No guessed page or default changes.
            guard let app = BrowserDefault.application() else { exit(1) }
            let configuration = NSWorkspace.OpenConfiguration()
            configuration.activates = true
            configuration.addsToRecentItems = false
            NSWorkspace.shared.openApplication(at: app, configuration: configuration) { application, error in
                guard application != nil, error == nil else { exit(1) }
                print("opened")
                exit(0)
            }
            RunLoop.main.run()
        default: exit(1)
        }
    }
}
