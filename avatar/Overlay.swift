// The avatar's window: transparent, always on top, no frame. Draws page/ and passes messages both ways.
// Usage: avatar-overlay X Y WIDTH PAGE_DIR [one]  (X, Y: lower left corner of the character's box on the screen)
// one: there is one avatar for the whole app. Every window of OpenCode starts this program; the first becomes her, and each later one
// only passes the lines of its window on to her and hers back. She shows what the window in front asks for.
//
// stdin, one JSON per line:  {"type":"show","clip":STATE,"kind":WORK}  {"type":"alarm"}  {"type":"lip","level":0..1,"wide":0..1,"round":0..1}  {"type":"caption","text":SENTENCE}
//                            {"type":"chat","id":N,"text":ANSWER or "error":TEXT,"voiced":BOOL}  {"type":"chat_about","title":TEXT,"model":TEXT}  {"type":"chat_models","models":[{"id","providerID","name","provider"}]}
//                            {"type":"chat_voice","read":BOOL,"talk":BOOL,"state":TEXT,"there":BOOL}  {"type":"chat_hearing","text":TEXT}  {"type":"chat_heard","text":TEXT}
//                            {"type":"hide"}  {"type":"show_window"}  {"type":"eval","js":CODE}
//                            {"type":"window","x":N,"y":N,"width":N,"height":N}   where the window of OpenCode is that sends these lines
// stdout:                    {"type":"ready"}  {"type":"visibility","visible":BOOL}  {"type":"error","message":TEXT}
//                            {"type":"character","id":ID,"name":TEXT,"personality":TEXT}   at the start and when it changes
//                            {"type":"chat_open","open":BOOL}  {"type":"chat","id":N,"text":TEXT,"history":[{"who":"you" or "her","text":TEXT}]}  {"type":"chat_setting","model":{"id","providerID"} if one is chosen,"variant":EFFORT if one is}  {"type":"chat_voice","what":"read" or "talk"}
//                            {"type":"remark","english":TEXT,"korean":TEXT}   what she would say at a click, in the language that fits
//                            {"type":"chat_focus","on":BOOL}   the user went to the chat window, or back to OpenCode
//                            {"type":"voice_speed","value":0.8..1.2}   how fast she speaks, at the start and when it changes
//                            {"type":"voice_models","english":BOOL,"korean":BOOL}   which voice models are kept in memory, at the start and when it changes
import AppKit
import WebKit

// MARK: One avatar for all windows

// Where they meet: a place of its own for each built page, so that another build, as one under test, is another avatar.
let meeting: String = {
    let folder = CommandLine.arguments.count > 4 ? CommandLine.arguments[4] : ""
    return NSTemporaryDirectory() + "opencode-avatar-" + String(folder.utf8.reduce(UInt32(5381)) { ($0 &* 33) &+ UInt32($1) }, radix: 16) + ".sock"
}()

func meetingPlace() -> sockaddr_un {
    var place = sockaddr_un()
    place.sun_family = sa_family_t(AF_UNIX)
    withUnsafeMutableBytes(of: &place.sun_path) { room in meeting.utf8CString.withUnsafeBytes { room.copyMemory(from: UnsafeRawBufferPointer(rebasing: $0.prefix(room.count - 1))) } }
    return place
}

func reach(_ call: (Int32, UnsafePointer<sockaddr>, socklen_t) -> Int32, _ socket: Int32) -> Bool {
    var place = meetingPlace()
    return withUnsafePointer(to: &place) { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { call(socket, $0, socklen_t(MemoryLayout<sockaddr_un>.size)) } } == 0
}

// She is there already: this program only carries lines, and ends when she or its window does.
func carry() -> Never {
    let line = socket(AF_UNIX, SOCK_STREAM, 0)
    var tries = 0
    while !reach(connect, line) { tries += 1; if tries > 50 { exit(1) }; usleep(100_000) } // she may only just be starting
    let her = FileHandle(fileDescriptor: line)
    Thread.detachNewThread { while true { let data = FileHandle.standardInput.availableData; if data.isEmpty { exit(0) }; her.write(data) } }
    while true { let data = her.availableData; if data.isEmpty { exit(0) }; FileHandle.standardOutput.write(data) }
}

// The windows of OpenCode that speak to her: 0 is the one that started her, the others come through carry().
final class Windows {
    struct One { var input = Data(); var frame: NSRect?; var shown: [String: Any]? }
    var all: [Int32: One] = [0: One()]
    var front: Int32 = 0 // the one whose state she shows
    var onLine: (Int32, [String: Any]) -> Void = { _, _ in }
    var onJoin: (Int32) -> Void = { _ in }
    var onLeave: (Int32) -> Void = { _ in }
    private var waiting: [DispatchSourceRead] = []

    func open() {
        unlink(meeting)
        let door = socket(AF_UNIX, SOCK_STREAM, 0)
        guard reach(bind, door), listen(door, 8) == 0 else { return }
        watch(door) { [weak self] in
            let line = accept(door, nil, nil)
            guard line >= 0, let self else { return }
            self.all[line] = One()
            self.watch(line) { [weak self] in self?.take(line) }
            self.onJoin(line)
        }
    }

    private func watch(_ descriptor: Int32, _ run: @escaping () -> Void) {
        let source = DispatchSource.makeReadSource(fileDescriptor: descriptor, queue: .main)
        source.setEventHandler(handler: run)
        source.resume()
        waiting.append(source)
    }

    private func take(_ line: Int32) {
        var bytes = [UInt8](repeating: 0, count: 65536)
        let count = Darwin.read(line, &bytes, bytes.count)
        if count <= 0 { leave(line); return }
        read(Data(bytes[0..<count]), from: line)
    }

    func read(_ data: Data, from line: Int32) {
        guard all[line] != nil else { return }
        all[line]!.input.append(data)
        while let end = all[line]?.input.firstIndex(of: 10) {
            let text = all[line]!.input.subdata(in: all[line]!.input.startIndex..<end)
            all[line]!.input.removeSubrange(all[line]!.input.startIndex...end)
            if let message = try? JSONSerialization.jsonObject(with: text) as? [String: Any] { onLine(line, message) }
        }
    }

    func leave(_ line: Int32) {
        guard all.removeValue(forKey: line) != nil else { return }
        if line != 0 { waiting.removeAll { if $0.handle == UInt(line) { $0.cancel(); return true }; return false }; close(line) }
        if front == line { front = all.keys.min() ?? 0 }
        onLeave(line)
    }

    // only: to the window in front alone, as for a question that one of them shall answer
    func send(_ message: [String: Any], only: Bool = false, to one: Int32? = nil) {
        guard var data = try? JSONSerialization.data(withJSONObject: message) else { return }
        data.append(10)
        for line in all.keys where one.map({ $0 == line }) ?? (!only || line == front) {
            if line == 0 { FileHandle.standardOutput.write(data) } else { data.withUnsafeBytes { _ = Darwin.write(line, $0.baseAddress, data.count) } }
        }
    }

    // The window of OpenCode that is in front of the others, if it is one of those that speak to her.
    func lookForFront() -> Bool {
        guard all.count > 1, let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return false }
        for entry in list where (entry[kCGWindowLayer as String] as? Int) == 0 && (entry[kCGWindowOwnerName as String] as? String ?? "").contains("OpenCode") {
            guard let box = entry[kCGWindowBounds as String] as? [String: CGFloat], let x = box["X"], let wide = box["Width"], let high = box["Height"] else { continue }
            let found = all.first { $0.value.frame.map { abs($0.minX - x) < 4 && abs($0.width - wide) < 4 && abs($0.height - high) < 60 } ?? false }?.key
            if let found, found != front { front = found; return true }
            return false // the one in front is the one she follows already, or one she does not know
        }
        return false
    }
}

let windows = Windows()

func emit(_ message: [String: Any]) {
    let type = message["type"] as? String ?? ""
    windows.send(message, only: ["chat", "chat_voice", "remark"].contains(type))
}

// The window is larger than the character's own box, so raised hands and screens are not cut off.
let boxAspect: CGFloat = 320.0 / 928.0
let narrowest: CGFloat = 135
let padSide: CGFloat = 0.85, padTop: CGFloat = 0.22, padBottom: CGFloat = 0.03 // parts of the width and height of the box; top and bottom as in main.js

func windowFrame(box: NSRect) -> NSRect {
    NSRect(x: box.minX - box.width * padSide, y: box.minY - box.height * padBottom, width: box.width * (1 + 2 * padSide), height: box.height * (1 + padTop + padBottom))
}

func box(window f: NSRect) -> NSRect {
    let w = f.width / (1 + 2 * padSide), h = f.height / (1 + padTop + padBottom)
    return NSRect(x: f.minX + w * padSide, y: f.minY + h * padBottom, width: w, height: h)
}

// At her largest all that is ever drawn of her is on the screen. Of the room over her box only this part is used (a thought of
// someone reaches 11.7% of the box's height, a stretch 7.6%). Under her boots nothing of the box is spare: with her legs crossed
// they come down to 0.3% of its lower edge.
let usedTop: CGFloat = 0.12, emptyBottom: CGFloat = 0

func widest(on screen: NSScreen?) -> CGFloat {
    ((screen ?? NSScreen.main)?.visibleFrame.height ?? 1400) / (1 + usedTop - emptyBottom) * boxAspect
}

// How far a box must move up (or, negative, down) for all that is drawn of her to be on the screen.
func lift(box: NSRect, on visible: NSRect) -> CGFloat {
    max(0, visible.minY - (box.minY + box.height * emptyBottom)) - max(0, box.maxY + box.height * usedTop - visible.maxY)
}

// Lets the empty margin around the character reach past the screen; macOS would push the window back.
final class FreeWindow: NSWindow {
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

final class AvatarView: WKWebView {
    var onClick: ((NSPoint) -> Void)?
    var onRotate: ((CGFloat) -> Void)?
    var onCarry: ((CGFloat, CGFloat) -> Void)? // how far she was moved since the last time, in widths of her box
    var onMenu: ((NSPoint) -> Void)?

    private var startMouse = NSPoint.zero, startFrame = NSRect.zero, lastMouse = NSPoint.zero
    private var moved = false, resizing = false
    private var goal: CGFloat = 0, width: CGFloat = 0, feet = NSPoint.zero, zooming: Timer?

    var holding: Bool { NSEvent.pressedMouseButtons != 0 }
    override var acceptsFirstResponder: Bool { true }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    // MARK: Left button: drag moves, the lower right corner resizes, a click is a click.

    override func mouseDown(with event: NSEvent) {
        guard let window else { return }
        let b = box(window: window.frame)
        startMouse = NSEvent.mouseLocation
        startFrame = window.frame
        moved = false
        lastMouse = startMouse
        resizing = abs(startMouse.x - b.maxX) < 20 && abs(startMouse.y - b.minY) < 20
    }

    override func mouseDragged(with event: NSEvent) {
        let now = NSEvent.mouseLocation, dx = now.x - startMouse.x, dy = now.y - startMouse.y
        if resizing {
            let old = box(window: startFrame), width = limited(old.width + max(dx, -dy * boxAspect))
            window?.setFrame(windowFrame(box: NSRect(x: old.minX, y: old.maxY - width / boxAspect, width: width, height: width / boxAspect)), display: true)
            return
        }
        moved = moved || hypot(dx, dy) > 3
        if moved, let window {
            window.setFrameOrigin(NSPoint(x: startFrame.minX + dx, y: startFrame.minY + dy))
            let wide = box(window: window.frame).width
            onCarry?((now.x - lastMouse.x) / wide, (now.y - lastMouse.y) / wide)
        }
        lastMouse = now
    }

    override func mouseUp(with event: NSEvent) {
        if !resizing && !moved { onClick?(convert(event.locationInWindow, from: nil)) }
        resizing = false
    }

    // MARK: Right button: drag turns the character around, a click opens the menu.

    override func rightMouseDown(with event: NSEvent) {
        startMouse = NSEvent.mouseLocation
        lastMouse = startMouse
        moved = false
    }

    override func rightMouseDragged(with event: NSEvent) {
        let now = NSEvent.mouseLocation
        moved = moved || abs(now.x - startMouse.x) > 4
        if moved, let window { onRotate?((now.x - lastMouse.x) / box(window: window.frame).width) }
        lastMouse = now
    }

    override func rightMouseUp(with event: NSEvent) { if !moved { onMenu?(event.locationInWindow) } }

    // MARK: Size: scroll or pinch over the character.

    override func scrollWheel(with event: NSEvent) {
        guard event.momentumPhase == [] else { return } // stops with the fingers
        let up = event.isDirectionInvertedFromDevice ? -event.scrollingDeltaY : event.scrollingDeltaY // fingers up: larger
        zoom(exp(up * (event.hasPreciseScrollingDeltas ? 0.004 : 0.05)))
    }

    override func magnify(with event: NSEvent) { zoom(1 + event.magnification) }

    func limited(_ width: CGFloat) -> CGFloat { max(narrowest, min(widest(on: window?.screen), width)) }

    func zoom(_ by: CGFloat) {
        guard let window else { return }
        resize(to: (zooming == nil ? box(window: window.frame).width : goal) * by)
    }

    // Glides to a new width; the feet stay where they are.
    func resize(to wanted: CGFloat) {
        guard let window else { return }
        goal = limited(wanted)
        if zooming != nil { return }
        let now = box(window: window.frame)
        width = now.width
        feet = NSPoint(x: now.midX, y: now.minY)
        zooming = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] timer in
            guard let self, let window = self.window else { timer.invalidate(); return }
            let done = abs(self.goal - self.width) < 0.6
            self.width = done ? self.goal : self.width + (self.goal - self.width) * 0.28
            var box = NSRect(x: self.feet.x - self.width / 2, y: self.feet.y, width: self.width, height: self.width / boxAspect)
            if let visible = window.screen?.visibleFrame { box.origin.y -= max(0, -lift(box: box, on: visible)) } // grown past the top of the screen, she comes down
            window.setFrame(windowFrame(box: box), display: true)
            if done { timer.invalidate(); self.zooming = nil }
        }
    }
}

// The page fills the whole chat window and takes every click, so the window is dragged by this strip over its top.
final class DragBar: NSView {
    override func mouseDown(with event: NSEvent) {
        if event.clickCount == 2 { window?.performZoom(nil) } else { window?.performDrag(with: event) }
    }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

// The window for talking with her. It only shows and keeps the talk; the answers come from whoever reads stdout.
// The talk is kept in chat.jsonl beside the character's model.
final class Chat: NSObject, WKScriptMessageHandler, NSWindowDelegate {
    var onState: ((String, Double) -> Void)? // what she does meanwhile: a state and for how many seconds, or "" for what she did before
    private var panel: NSPanel?, web: WKWebView?
    private var folder = URL(fileURLWithPath: "/"), name = "", about = ["", ""], talk: [[String: String]] = [], number = 0
    private var ready = false
    private var models: [[String: String]] = [] // what OpenCode has to offer
    private var chosen: String { UserDefaults.standard.string(forKey: "chatModel") ?? "" } // "provider/model", or "" for the session's
    private var effort: String { UserDefaults.standard.string(forKey: "chatEffort") ?? "" } // how hard that model thinks, one of its variants, or "" for the least
    // What is chosen here is one setting for all she says: it answers in this window and words what she reads aloud of sessions.
    var setting: [String: Any] {
        var message: [String: Any] = ["type": "chat_setting"]
        if let cut = chosen.firstIndex(of: "/") { message["model"] = ["providerID": String(chosen[..<cut]), "id": String(chosen[chosen.index(after: cut)...])] } // a model's name may have a / too
        if !effort.isEmpty { message["variant"] = effort }
        return message
    }
    private let bar = DragBar()
    private let kept = 30 // messages that are sent along

    private var file: URL { folder.appendingPathComponent("chat.jsonl") }

    func use(folder: URL, name: String) {
        self.folder = folder
        self.name = name
        talk = ((try? String(contentsOf: file, encoding: .utf8)) ?? "").split(separator: "\n").compactMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [String: String] }
        number += 1 // an answer to the character before is not for this one
        fill()
    }

    func open(beside box: NSRect, page: URL) {
        if panel == nil { build(beside: box, page: page) }
        NSApp.activate(ignoringOtherApps: true)
        panel?.makeKeyAndOrderFront(nil)
        web?.evaluateJavaScript("document.getElementById('box').focus()", completionHandler: nil)
        emit(["type": "chat_open", "open": true])
    }

    private func build(beside box: NSRect, page: URL) {
        let size = NSSize(width: 330, height: 440), screen = (NSScreen.screens.first { $0.frame.intersects(box) } ?? NSScreen.main ?? NSScreen.screens[0]).visibleFrame
        let left = box.minX - size.width - 30, place = NSPoint(x: left > screen.minX ? left : min(box.maxX + 30, screen.maxX - size.width), y: max(screen.minY, min(box.midY - size.height / 2, screen.maxY - size.height)))
        let made = NSPanel(contentRect: NSRect(origin: place, size: size), styleMask: [.titled, .closable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        made.titleVisibility = .hidden
        made.titlebarAppearsTransparent = true
        made.level = .floating
        made.hidesOnDeactivate = false
        made.isReleasedWhenClosed = false
        made.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        made.appearance = NSAppearance(named: .darkAqua)
        made.isOpaque = false
        made.backgroundColor = .clear
        made.minSize = NSSize(width: 320, height: 280) // narrower, her name has no room beside a button that says what it does
        made.delegate = self
        let blur = NSVisualEffectView(frame: NSRect(origin: .zero, size: size))
        blur.material = .hudWindow
        blur.state = .active
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "chat")
        let view = WKWebView(frame: blur.bounds, configuration: config)
        view.autoresizingMask = [.width, .height]
        view.setValue(false, forKey: "drawsBackground")
        blur.addSubview(view)
        bar.frame = NSRect(x: 0, y: size.height - 44, width: size.width - 150, height: 44)
        bar.autoresizingMask = [.width, .minYMargin]
        blur.addSubview(bar)
        made.contentView = blur
        made.setFrameAutosaveName("chat")
        if made.frame.width < made.minSize.width || made.frame.height < made.minSize.height { // a size kept from before may be smaller
            made.setContentSize(NSSize(width: max(made.frame.width, made.minSize.width), height: max(made.frame.height, made.minSize.height)))
        }
        panel = made
        web = view
        view.loadFileURL(page.deletingLastPathComponent().appendingPathComponent("chat.html"), allowingReadAccessTo: page.deletingLastPathComponent())
    }

    // The user is in the chat from the moment its window is in front until OpenCode is. Another program in between changes nothing.
    private var inFront = false { didSet {
        guard inFront != oldValue else { return }
        if !inFront { onState?("", 0) }
        emit(["type": "chat_focus", "on": inFront])
    } }

    func windowDidBecomeKey(_ notification: Notification) { inFront = true }

    func watch() {
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] note in
            let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
            if (app?.bundleIdentifier ?? app?.localizedName ?? "").lowercased().contains("opencode") { self?.inFront = false }
        }
    }

    private func act(_ state: String, _ seconds: Double) { if inFront { onState?(state, seconds) } }

    func windowWillClose(_ notification: Notification) {
        inFront = false
        emit(["type": "chat_open", "open": false])
    }

    private func call(_ function: String, _ values: Any...) {
        guard ready, let data = try? JSONSerialization.data(withJSONObject: values), let text = String(data: data, encoding: .utf8) else { return }
        web?.evaluateJavaScript("chat.\(function)(...\(text))", completionHandler: nil)
    }

    private func fill() {
        call("open", name, talk)
        call("about", about[0], about[1])
        call("models", models, chosen, effort)
        call("voice", voiced.0, voiced.1, voiced.2, voiced.3)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        switch body["type"] as? String {
        case "ready": ready = true; fill()
        case "close": panel?.close()
        case "bar": // it ends where the buttons begin
            if let all = panel?.contentView?.bounds, let left = body["left"] as? Double, let height = body["height"] as? Double { bar.frame = NSRect(x: 0, y: all.height - height, width: left, height: height) }
        case "typing": act("listening", 7)
        case "say":
            if let text = body["text"] as? String { ask(text) }
        case "voice": emit(["type": "chat_voice", "what": body["what"] as? String ?? ""])
        case "model": // another model has other efforts
            UserDefaults.standard.set(body["value"] as? String ?? "", forKey: "chatModel")
            UserDefaults.standard.set("", forKey: "chatEffort")
            emit(setting)
        case "effort":
            UserDefaults.standard.set(body["value"] as? String ?? "", forKey: "chatEffort")
            emit(setting)
        case "new": // there is one chat; what is cleared goes to the Trash
            try? FileManager.default.trashItem(at: file, resultingItemURL: nil)
            talk = []
            fill()
        default: break
        }
    }

    private func ask(_ text: String) {
        number += 1
        emit(["type": "chat", "id": number, "text": text, "history": Array(talk.suffix(kept))])
        keep("you", text)
        act("thinking", 120)
        let asked = number
        DispatchQueue.main.asyncAfter(deadline: .now() + 125) { [weak self] in self?.answer(asked, nil, "No answer came.") }
    }

    func offer(_ models: [[String: String]]) {
        self.models = models
        call("models", models, chosen, effort)
    }

    // Read and Talk of this window: which one is on, and what it does.
    // there: the voice is installed at all
    private var voiced: (Bool, Bool, String, Bool) = (false, false, "", true) // Read and Talk as last told, for a page that was not ready yet
    func voice(read: Bool, talk: Bool, state: String, there: Bool) {
        voiced = (read, talk, state, there)
        call("voice", read, talk, state, there)
    }
    func hearing(_ text: String) { call("hearing", text) }
    func heard(_ text: String) {
        call("heard", text)
        ask(text)
    }

    func close() { panel?.close() }

    private var answered = 0

    func answer(_ id: Int, _ text: String?, _ error: String?, voiced: Bool = false) {
        guard id == number, id != answered else { return }
        answered = id
        if let text {
            keep("her", text)
            if voiced { act("", 0) } else { act("speaking", max(1.6, min(14, Double(text.count) * 0.11))) } // her lips follow the voice, if there is one
            call("reply", text, false)
        } else {
            act("", 0)
            call("reply", error ?? "No answer", true)
        }
    }

    func tell(title: String, model: String) {
        about = [title, model]
        call("about", title, model)
    }

    private func keep(_ who: String, _ text: String) {
        talk.append(["who": who, "text": text])
        guard var line = try? JSONSerialization.data(withJSONObject: ["who": who, "text": text, "at": ISO8601DateFormatter().string(from: Date())]) else { return }
        line.append(10)
        if let handle = try? FileHandle(forWritingTo: file) {
            handle.seekToEndOfFile()
            handle.write(line)
            try? handle.close()
        } else { try? line.write(to: file) }
    }
}

final class Overlay: NSObject, NSApplicationDelegate, WKScriptMessageHandler {
    private let chat = Chat()
    private var window: NSWindow!
    private var web: AvatarView!
    private var page = URL(fileURLWithPath: "/"), pageDate: Date?
    private var solid = true // whether something of the character is under the cursor
    private let usual: CGFloat = 236

    func applicationDidFinishLaunching(_ notification: Notification) {
        let args = CommandLine.arguments, number = { (i: Int, other: Double) in args.count > i ? Double(args[i]) ?? other : other }
        let folder = args.count > 4 ? args[4] : FileManager.default.currentDirectoryPath
        page = URL(fileURLWithPath: folder).appendingPathComponent("index.html")

        let width = number(3, Double(usual)) // her normal size at every start, whatever it was before
        var place = NSRect(x: number(1, 200), y: number(2, 200), width: width, height: width / Double(boxAspect))
        if !NSScreen.screens.contains(where: { $0.visibleFrame.contains(NSPoint(x: place.midX, y: place.midY)) }) {
            let visible = (NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) } ?? NSScreen.main ?? NSScreen.screens[0]).visibleFrame
            place.origin = NSPoint(x: visible.maxX - place.width - 90, y: visible.midY - place.height / 2)
        }
        if let screen = NSScreen.screens.first(where: { $0.frame.contains(NSPoint(x: place.midX, y: place.midY)) }) { // a screen may be too low for it
            let fits = min(place.width, widest(on: screen)), feet = NSPoint(x: place.midX, y: place.minY)
            place = NSRect(x: feet.x - fits / 2, y: feet.y, width: fits, height: fits / boxAspect)
            place.origin.y += lift(box: place, on: screen.visibleFrame)
        }

        NSApp.setActivationPolicy(.accessory)
        // Copy and paste in the chat go through a menu, although none is shown.
        let bar = NSMenu(), edit = NSMenuItem(), keys = NSMenu(title: "Edit")
        for (title, action, key) in [("Undo", "undo:", "z"), ("Cut", "cut:", "x"), ("Copy", "copy:", "c"), ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a"), ("Close", "performClose:", "w")] { keys.addItem(NSMenuItem(title: title, action: Selector(action), keyEquivalent: key)) }
        edit.submenu = keys
        bar.addItem(edit)
        NSApp.mainMenu = bar
        chat.watch()
        chat.onState = { [weak self] state, seconds in self?.call("talkTo('\(state)',\(seconds))") }
        window = FreeWindow(contentRect: windowFrame(box: place), styleMask: [.borderless], backing: .buffered, defer: false)
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        window.isReleasedWhenClosed = false

        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "avatar")
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")
        web = AvatarView(frame: NSRect(origin: .zero, size: window.frame.size), configuration: config)
        web.autoresizingMask = [.width, .height]
        web.setValue(false, forKey: "drawsBackground")
        web.underPageBackgroundColor = .clear
        web.onClick = { [weak self] p in
            guard let self else { return }
            self.call(String(format: "click(%.3f,%.3f)", p.x / self.web.bounds.width, p.y / self.web.bounds.height))
        }
        web.onRotate = { [weak self] turn in self?.call(String(format: "rotate(%.4f)", turn)) }
        web.onCarry = { [weak self] x, y in self?.call(String(format: "carry(%.4f,%.4f)", x, y)) }
        web.onMenu = { [weak self] point in self?.showMenu(at: point) }
        window.contentView = web
        window.orderFrontRegardless()
        load()

        Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in if self?.window.isVisible == true { self?.call("pump()") } } // the page's own timer sleeps when it is covered
        NotificationCenter.default.addObserver(forName: NSWindow.didChangeOcclusionStateNotification, object: window, queue: .main) { [weak self] _ in self?.drawWhenSeen() }
        Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in self?.followCursor() }
        Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in self?.reloadIfChanged() }
        windows.onLine = { [weak self] line, message in self?.handle(message, from: line) }
        windows.onJoin = { [weak self] line in // what the others were told at the start
            windows.send(["type": "ready"], to: line)
            self?.told = ""
            self?.introduce()
        }
        windows.onLeave = { [weak self] _ in if windows.all.isEmpty { NSApp.terminate(nil) } else { self?.follow() } } // she stays for as long as one window is left
        if alone {
            windows.open()
            Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in if windows.lookForFront() { self?.follow() } }
        }
        FileHandle.standardInput.readabilityHandler = { handle in
            let data = handle.availableData
            DispatchQueue.main.async { if data.isEmpty { windows.leave(0) } else { windows.read(data, from: 0) } }
        }
    }

    // MARK: Page

    private var characters: [String] {
        let files = (try? FileManager.default.contentsOfDirectory(atPath: page.deletingLastPathComponent().appendingPathComponent("characters").path)) ?? []
        return files.filter { $0.hasSuffix(".js") }.map { String($0.dropLast(3)) }.sorted()
    }

    private var character: String {
        let chosen = UserDefaults.standard.string(forKey: "character") ?? "lucy"
        return characters.contains(chosen) ? chosen : characters.first ?? chosen
    }

    // How much the page draws: low, medium or best, see QUALITY in main.js.
    private var quality: String { UserDefaults.standard.string(forKey: "quality") ?? "medium" }
    private var frames: Int { UserDefaults.standard.integer(forKey: "frames") } // pictures a second as chosen in the menu; 0: as the quality has it
    // Which voice models are kept in memory: English alone unless chosen otherwise, and never none.
    private var voices: (english: Bool, korean: Bool) { (UserDefaults.standard.object(forKey: "voiceEnglish") as? Bool ?? true, UserDefaults.standard.bool(forKey: "voiceKorean")) }
    private var speed: Double { let saved = UserDefaults.standard.double(forKey: "voiceSpeed"); return saved >= 0.8 && saved <= 1.2 ? saved : 1.1 }

    private func load() {
        let scripts = web.configuration.userContentController
        scripts.removeAllUserScripts()
        scripts.addUserScript(WKUserScript(source: "window.CHARACTER_ID = \"\(character)\"; window.QUALITY = \"\(quality)\"; window.FRAMES = \(frames)", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        pageDate = changed()
        web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        try? FileManager.default.createDirectory(at: kept, withIntermediateDirectories: true)
        chat.use(folder: kept, name: character.capitalized)
        introduce()
    }

    // The page is built into local/build of the repository. Who she is lies in characters/<name>, and what is said in her chat is
    // kept in local/<name>, which is not in git.
    private var root: URL { page.deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent() }
    private var home: URL { root.appendingPathComponent("characters").appendingPathComponent(character) }
    private var kept: URL { root.appendingPathComponent("local").appendingPathComponent(character) }
    private var told = ""

    private func introduce() {
        let text = (try? String(contentsOf: home.appendingPathComponent("personality.md"), encoding: .utf8)) ?? "", now = character + text
        guard now != told else { return }
        told = now
        emit(chat.setting)
        emit(["type": "character", "id": character, "name": character.capitalized, "personality": text])
        emit(["type": "voice_speed", "value": speed])
        emit(["type": "voice_models", "english": voices.english, "korean": voices.korean])
    }

    private func changed() -> Date? { (try? FileManager.default.attributesOfItem(atPath: page.path)[.modificationDate]) as? Date }

    private func reloadIfChanged() {
        if let date = changed(), let old = pageDate, date > old { load() }
        introduce()
    }

    private func call(_ code: String) { web.evaluateJavaScript("window.avatar && window.avatar.\(code)", completionHandler: nil) }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        switch body["type"] as? String {
        case "solid": solid = body["on"] as? Bool ?? true
        case "menu": actions = (body["groups"] as? [[Any]] ?? []).compactMap { group in // [title, [[label, name], ...]]
            guard group.count == 2, let title = group[0] as? String, let items = group[1] as? [[String]] else { return nil }
            return (title, items.filter { $0.count == 2 })
        }
        default: emit(body)
        }
    }

    // MARK: Messages

    // She shows what the window in front last asked for.
    private func follow() {
        let shown = windows.all[windows.front]?.shown ?? ["type": "show", "clip": "standby", "kind": ""]
        handle(shown, from: windows.front)
    }

    private func handle(_ message: [String: Any], from line: Int32) {
        switch message["type"] as? String {
        case "window":
            let number = { (key: String) in message[key] as? Double ?? 0 }
            windows.all[line]?.frame = NSRect(x: number("x"), y: number("y"), width: number("width"), height: number("height"))
        case "show":
            windows.all[line]?.shown = message
            if line == windows.front { handle(message) }
        case "alarm": if line == windows.front { handle(message) }
        default: handle(message)
        }
    }

    private func handle(_ message: [String: Any]) {
        let number = { (key: String) in message[key] as? Double ?? 0 }
        switch message["type"] as? String {
        case "show":
            let clip = message["clip"] as? String ?? "", kind = message["kind"] as? String ?? ""
            if (clip + kind).allSatisfy({ $0.isLetter }) { call("show('\(clip)','\(kind)')") }
        case "alarm": call("alarm()")
        case "chat": chat.answer(Int(number("id")), message["text"] as? String, message["error"] as? String, voiced: message["voiced"] as? Bool ?? false)
        case "chat_voice": chat.voice(read: message["read"] as? Bool ?? false, talk: message["talk"] as? Bool ?? false, state: message["state"] as? String ?? "", there: message["there"] as? Bool ?? true)
        case "chat_hearing": chat.hearing(message["text"] as? String ?? "")
        case "chat_heard": chat.heard(message["text"] as? String ?? "")
        case "chat_about": chat.tell(title: message["title"] as? String ?? "", model: message["model"] as? String ?? "")
        case "chat_models": chat.offer(message["models"] as? [[String: String]] ?? [])
        case "lip": call("lip(\(number("level")),\(number("wide")),\(number("round")))")
        case "caption": // as JSON, so that any text is a safe piece of JavaScript
            if let data = try? JSONSerialization.data(withJSONObject: [message["text"] as? String ?? ""]), let list = String(data: data, encoding: .utf8) { call("caption(\(list)[0])") }
        case "show_window": setVisible(true)
        case "hide": setVisible(false)
        case "eval": if let code = message["js"] as? String { web.evaluateJavaScript(code, completionHandler: nil) }
        default: break
        }
    }

    private func setVisible(_ visible: Bool) {
        if visible { window.orderFrontRegardless() } else { window.orderOut(nil); chat.close() }
        drawWhenSeen()
        emit(["type": "visibility", "visible": visible])
    }

    // Hidden, covered, or on a locked or sleeping screen, she is not drawn: the page skips its work while it is told so.
    private func drawWhenSeen() { call("shown(\(window.isVisible && window.occlusionState.contains(.visible)))") }

    private func followCursor() {
        guard window.isVisible else { return }
        let mouse = NSEvent.mouseLocation, all = window.frame, b = box(window: all)
        // Clicks beside the character go to whatever is behind the window.
        let corner = abs(mouse.x - b.maxX) < 20 && abs(mouse.y - b.minY) < 20
        if !web.holding { window.ignoresMouseEvents = !(solid || corner) }
        let look = { (v: CGFloat) in max(-1, min(1, v / 360)) }
        let gap = hypot(max(b.minX - mouse.x, 0, mouse.x - b.maxX), max(b.minY - mouse.y, 0, mouse.y - b.maxY)) // near anywhere along the body
        call(String(format: "gaze(%.3f,%.3f,%@,%.4f,%.4f)", look(mouse.x - b.midX), look(mouse.y - (b.maxY - b.height * 0.13)), gap < 260 ? "true" : "false", (mouse.x - all.minX) / all.width, 1 - (mouse.y - all.minY) / all.height))
    }

    // MARK: Menu

    private var actions: [(String, [[String]])] = [] // what she can be asked for; the page sends it, see MENU in motions.js

    private func showMenu(at point: NSPoint) {
        NSApp.activate(ignoringOtherApps: true)
        let menu = NSMenu()
        func add(_ title: String, _ value: Any, _ action: Selector, to menu: NSMenu, on: Bool = false) {
            let item = NSMenuItem(title: title, action: action, keyEquivalent: "")
            item.target = self
            item.representedObject = value
            item.state = on ? .on : .off
            menu.addItem(item)
        }
        func submenu(_ title: String) -> NSMenu {
            let item = NSMenuItem(title: title, action: nil, keyEquivalent: ""), sub = NSMenu()
            item.submenu = sub
            menu.addItem(item)
            return sub
        }
        add("Talk to her", "", #selector(talk), to: menu)
        menu.addItem(.separator())
        for (title, items) in actions {
            let group = submenu(title)
            for item in items { add(item[0], item[1], #selector(ask), to: group) }
        }
        menu.addItem(.separator())
        add("Face front", "front", #selector(ask), to: menu)
        let now = box(window: window.frame).width, sizes = submenu("Size (or scroll over her)")
        // Large is the largest that fits the screen: limited() cuts it down to that.
        for (title, by) in [("Small", 0.65), ("Normal", 1.0), ("Large", 1.9)] { add(title, usual * by, #selector(size), to: sizes, on: abs(now - web.limited(usual * by)) < 4) }
        let levels = submenu("Quality")
        for level in ["low", "medium", "best"] { add(level.capitalized, level, #selector(draw), to: levels, on: level == quality) }
        let rates = submenu("Frames per second"), preset = ["low": 20, "medium": 30, "best": 60][quality] ?? 30
        for each in [15, 30, 60, 90, 120] { add("\(each)", each, #selector(rate), to: rates, on: each == (frames > 0 ? frames : preset)) }
        let kinds = submenu("Voice languages")
        add("English: Qwen3-TTS 1.7B (8-bit)", "voiceEnglish", #selector(voiceModel), to: kinds, on: voices.english) // the models named in VOICES in plugin/speak.py
        add("Korean: Qwen3-TTS 0.6B (bf16)", "voiceKorean", #selector(voiceModel), to: kinds, on: voices.korean)
        let speeds = submenu("Voice speed")
        for tenths in 8...12 { add(String(format: "%.1fx", Double(tenths) / 10) + (tenths == 11 ? " (Default)" : ""), Double(tenths) / 10, #selector(pace), to: speeds, on: abs(Double(tenths) / 10 - speed) < 0.01) }
        if characters.count > 1 {
            let list = submenu("Character")
            for id in characters { add(id.capitalized, id, #selector(choose), to: list, on: id == character) }
        }
        menu.addItem(.separator())
        add("Hide avatar", "", #selector(hide), to: menu)
        // Between two dividers the entries go by the alphabet, so that one is found by its name.
        var sorted: [NSMenuItem] = []
        for part in menu.items.split(omittingEmptySubsequences: false, whereSeparator: { $0.isSeparatorItem }) {
            if !sorted.isEmpty { sorted.append(.separator()) }
            sorted += part.sorted { $0.title.localizedCaseInsensitiveCompare($1.title) == .orderedAscending }
        }
        menu.removeAllItems()
        for item in sorted { menu.addItem(item) }
        menu.popUp(positioning: nil, at: point, in: web)
    }

    @objc private func ask(_ item: NSMenuItem) { if let name = item.representedObject as? String { call("menu('\(name)')") } }
    @objc private func size(_ item: NSMenuItem) { if let width = item.representedObject as? CGFloat { web.resize(to: width) } }
    @objc private func talk(_ item: NSMenuItem) { chat.open(beside: box(window: window.frame), page: page) }
    @objc private func hide(_ item: NSMenuItem) { setVisible(false) }
    @objc private func rate(_ item: NSMenuItem) {
        guard let chosen = item.representedObject as? Int else { return }
        UserDefaults.standard.set(chosen, forKey: "frames")
        call("quality({ rate: \(chosen) })")
    }
    @objc private func draw(_ item: NSMenuItem) {
        guard let level = item.representedObject as? String else { return }
        UserDefaults.standard.set(level, forKey: "quality")
        call("quality('\(level)')")
    }
    @objc private func voiceModel(_ item: NSMenuItem) {
        guard let key = item.representedObject as? String else { return }
        let english = key == "voiceEnglish" ? !voices.english : voices.english, korean = key == "voiceKorean" ? !voices.korean : voices.korean
        guard english || korean else { return } // one of them stays
        UserDefaults.standard.set(english, forKey: "voiceEnglish")
        UserDefaults.standard.set(korean, forKey: "voiceKorean")
        emit(["type": "voice_models", "english": english, "korean": korean])
    }
    @objc private func pace(_ item: NSMenuItem) {
        guard let value = item.representedObject as? Double else { return }
        UserDefaults.standard.set(value, forKey: "voiceSpeed")
        emit(["type": "voice_speed", "value": value])
    }
    @objc private func choose(_ item: NSMenuItem) {
        UserDefaults.standard.set(item.representedObject as? String, forKey: "character")
        load()
    }
}

// With "one", the first of these programs holds a lock for as long as it runs; whoever does not get it carries lines to it.
let alone = CommandLine.arguments.last == "one"
signal(SIGPIPE, SIG_IGN)
if alone {
    let lock = Darwin.open(meeting + ".lock", O_CREAT | O_RDWR, 0o600)
    if lock < 0 || flock(lock, LOCK_EX | LOCK_NB) != 0 { carry() }
}

let app = NSApplication.shared
let overlay = Overlay()
app.delegate = overlay
app.run()
