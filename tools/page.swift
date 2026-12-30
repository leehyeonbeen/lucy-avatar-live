// Runs the page out of sight for record.py, and takes pictures of all that is on it: also her buttons and captions, which are not on the canvas.
// page BUILD WIDTH HEIGHT; takes {"type":"eval","js":"..."} lines, prints what the page tells, and a "shot" with its picture as "png".
import AppKit
import WebKit

final class Page: NSObject, WKScriptMessageHandler {
    let web: WKWebView, window: NSWindow

    init(_ folder: String, _ size: NSRect) {
        web = WKWebView(frame: size)
        window = NSWindow(contentRect: size, styleMask: .borderless, backing: .buffered, defer: false)
        super.init()
        web.configuration.userContentController.add(self, name: "avatar")
        window.contentView = web
        let page = URL(fileURLWithPath: folder).appendingPathComponent("index.html")
        web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    func tell(_ message: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: message) else { return }
        print(String(decoding: data, as: UTF8.self))
        fflush(stdout)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard var told = message.body as? [String: Any] else { return }
        guard told["type"] as? String == "shot" else { return tell(told) }
        web.takeSnapshot(with: nil) { image, error in
            guard let data = image?.tiffRepresentation, let png = NSBitmapImageRep(data: data)?.representation(using: .png, properties: [:]) else {
                return self.tell(["type": "error", "message": "no picture: \(String(describing: error))"])
            }
            told["png"] = "data:image/png;base64," + png.base64EncodedString()
            self.tell(told)
        }
    }
}

let given = CommandLine.arguments
NSApplication.shared.setActivationPolicy(.prohibited)
let page = Page(given[1], NSRect(x: 0, y: 0, width: Double(given[2])!, height: Double(given[3])!))
Thread.detachNewThread {
    while let line = readLine() {
        guard let told = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any], let js = told["js"] as? String else { continue }
        DispatchQueue.main.async { page.web.evaluateJavaScript(js) }
    }
    exit(0)
}
NSApplication.shared.run()
