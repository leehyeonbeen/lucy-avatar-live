// The avatar's window. Usage: avatar-overlay X Y WIDTH PAGE_DIR [one]   one: shared by all windows of OpenCode
// JSON lines in:
//   show (clip, kind), alarm, lip (level, wide, round), caption (text), voicing (text, talk), hide, show_window, eval (js), window (x, y, width, height)
//   chat (id, text or error, voiced), chat_about, chat_models, chat_voice, chat_hearing, chat_heard
// and out:
//   ready, visibility, error, character (id, name, personality), remark (english, korean), voice_speed, voice_volume, voice_models, voice_stop
//   chat (id, text, history), chat_open, chat_setting (model, variant), chat_voice (what), chat_focus (on), talk
import AppKit
import WebKit

// MARK: One avatar for all windows

// One for each built page, so that a build under test is another avatar.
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

func carry() -> Never {
    let line = socket(AF_UNIX, SOCK_STREAM, 0)
    var tries = 0
    while !reach(connect, line) { tries += 1; if tries > 50 { exit(1) }; usleep(100_000) }
    let her = FileHandle(fileDescriptor: line)
    Thread.detachNewThread { while true { let data = FileHandle.standardInput.availableData; if data.isEmpty { exit(0) }; her.write(data) } }
    while true { let data = her.availableData; if data.isEmpty { exit(0) }; FileHandle.standardOutput.write(data) }
}

// 0 is the one that started her.
final class Windows {
    struct One { var input = Data(); var frame: NSRect?; var shown: [String: Any]? }
    var all: [Int32: One] = [0: One()]
    var front: Int32 = 0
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

    func send(_ message: [String: Any], only: Bool = false, to one: Int32? = nil) {
        guard var data = try? JSONSerialization.data(withJSONObject: message) else { return }
        data.append(10)
        for line in all.keys where one.map({ $0 == line }) ?? (!only || line == front) {
            if line == 0 { FileHandle.standardOutput.write(data) } else { data.withUnsafeBytes { _ = Darwin.write(line, $0.baseAddress, data.count) } }
        }
    }

    func lookForFront() -> Bool {
        guard all.count > 1, let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return false }
        for entry in list where (entry[kCGWindowLayer as String] as? Int) == 0 && (entry[kCGWindowOwnerName as String] as? String ?? "").contains("OpenCode") {
            guard let box = entry[kCGWindowBounds as String] as? [String: CGFloat], let x = box["X"], let wide = box["Width"], let high = box["Height"] else { continue }
            let found = all.first { $0.value.frame.map { abs($0.minX - x) < 4 && abs($0.width - wide) < 4 && abs($0.height - high) < 60 } ?? false }?.key
            if let found, found != front { front = found; return true }
            return false
        }
        return false
    }
}

let windows = Windows()

func emit(_ message: [String: Any]) {
    let type = message["type"] as? String ?? ""
    windows.send(message, only: ["chat", "chat_voice", "remark", "talk"].contains(type))
}

// Larger than her box, so raised hands and screens are not cut off.
let boxAspect: CGFloat = 320.0 / 928.0
let narrowest: CGFloat = 135
let padSide: CGFloat = 0.85, padTop: CGFloat = 0.22, padBottom: CGFloat = 0.03

func windowFrame(box: NSRect) -> NSRect {
    NSRect(x: box.minX - box.width * padSide, y: box.minY - box.height * padBottom, width: box.width * (1 + 2 * padSide), height: box.height * (1 + padTop + padBottom))
}

func box(window f: NSRect) -> NSRect {
    let w = f.width / (1 + 2 * padSide), h = f.height / (1 + padTop + padBottom)
    return NSRect(x: f.minX + w * padSide, y: f.minY + h * padBottom, width: w, height: h)
}

let usedTop: CGFloat = 0.12, emptyBottom: CGFloat = 0

func widest(on screen: NSScreen?) -> CGFloat {
    ((screen ?? NSScreen.main)?.visibleFrame.height ?? 1400) / (1 + usedTop - emptyBottom) * boxAspect
}

// Negative: down.
func lift(box: NSRect, on visible: NSRect) -> CGFloat {
    max(0, visible.minY - (box.minY + box.height * emptyBottom)) - max(0, box.maxY + box.height * usedTop - visible.maxY)
}

// macOS would push the window back.
final class FreeWindow: NSWindow {
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

final class AvatarView: WKWebView {
    var onClick: ((NSPoint) -> Void)?
    var onRotate: ((CGFloat) -> Void)?
    var onCarry: ((CGFloat, CGFloat) -> Void)? // in widths of her box
    var onMenu: ((NSPoint) -> Void)?
    var onSlide: ((NSPoint, Bool) -> Void)? // and whether it is let go
    var onStand: ((CGFloat) -> Void)? // the bottom of her box on the screen
    var onSized: (() -> Void)?
    var onMoved: (() -> Void)?
    var slider = false // under the mouse

    private var startMouse = NSPoint.zero, startFrame = NSRect.zero, lastMouse = NSPoint.zero
    private var moved = false, resizing = false, sliding = false
    private var goal: CGFloat = 0, width: CGFloat = 0, feet = NSPoint.zero, zooming: Timer?

    var holding: Bool { NSEvent.pressedMouseButtons != 0 }
    override var acceptsFirstResponder: Bool { true }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    // MARK: Left button

    override func mouseDown(with event: NSEvent) {
        guard let window else { return }
        sliding = slider
        let b = box(window: window.frame)
        if sliding { onStand?(b.minY); onSlide?(convert(event.locationInWindow, from: nil), false); return }
        startMouse = NSEvent.mouseLocation
        startFrame = window.frame
        moved = false
        lastMouse = startMouse
        resizing = abs(startMouse.x - b.maxX) < 20 && abs(startMouse.y - b.minY) < 20
    }

    override func mouseDragged(with event: NSEvent) {
        if sliding { onSlide?(convert(event.locationInWindow, from: nil), false); return }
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
        let place = convert(event.locationInWindow, from: nil)
        if sliding { sliding = false; onSlide?(place, true); return }
        if resizing { onSized?() } else if moved { onMoved?() } else { onClick?(place) }
        resizing = false
    }

    // MARK: Right button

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

    override func rightMouseUp(with event: NSEvent) { if !moved { onMenu?(convert(event.locationInWindow, from: nil)) } }

    // MARK: Size

    override func scrollWheel(with event: NSEvent) {
        guard event.momentumPhase == [] else { return }
        let up = event.isDirectionInvertedFromDevice ? -event.scrollingDeltaY : event.scrollingDeltaY
        zoom(exp(up * (event.hasPreciseScrollingDeltas ? 0.004 : 0.05)))
    }

    override func magnify(with event: NSEvent) { zoom(1 + event.magnification) }

    func limited(_ width: CGFloat) -> CGFloat { max(narrowest, min(widest(on: window?.screen), width)) }

    func zoom(_ by: CGFloat) {
        guard let window else { return }
        resize(to: (zooming == nil ? box(window: window.frame).width : goal) * by)
    }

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
            if let visible = window.screen?.visibleFrame { box.origin.y -= max(0, -lift(box: box, on: visible)) }
            window.setFrame(windowFrame(box: box), display: true)
            self.onStand?(box.minY)
            if done { timer.invalidate(); self.zooming = nil; self.onSized?() }
        }
    }
}

// The page takes every click, so the window is dragged by this strip.
final class DragBar: NSView {
    override func mouseDown(with event: NSEvent) {
        if event.clickCount == 2 { window?.performZoom(nil) } else { window?.performDrag(with: event) }
    }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

// The talk, kept in chat.jsonl.
final class Chat: NSObject, WKScriptMessageHandler, NSWindowDelegate {
    var onState: ((String, Double) -> Void)? // a state and its seconds; "" for what she did before
    private var panel: NSPanel?, web: WKWebView?
    private var folder = URL(fileURLWithPath: "/"), name = "", about = ["", ""], talk: [[String: String]] = [], number = 0
    private var ready = false
    private var models: [[String: String]] = []
    private var chosen: String { UserDefaults.standard.string(forKey: "chatModel") ?? "" } // "provider/model", or "" for the session's
    private var effort: String { UserDefaults.standard.string(forKey: "chatEffort") ?? "" }
    var setting: [String: Any] {
        var message: [String: Any] = ["type": "chat_setting"]
        if let cut = chosen.firstIndex(of: "/") { message["model"] = ["providerID": String(chosen[..<cut]), "id": String(chosen[chosen.index(after: cut)...])] }
        if !effort.isEmpty { message["variant"] = effort }
        return message
    }
    private let bar = DragBar()
    private let kept = 30

    private var file: URL { folder.appendingPathComponent("chat.jsonl") }

    func use(folder: URL, name: String) {
        self.folder = folder
        self.name = name
        talk = ((try? String(contentsOf: file, encoding: .utf8)) ?? "").split(separator: "\n").compactMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [String: String] }
        number += 1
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
        made.minSize = NSSize(width: 320, height: 280)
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
        if made.frame.width < made.minSize.width || made.frame.height < made.minSize.height {
            made.setContentSize(NSSize(width: max(made.frame.width, made.minSize.width), height: max(made.frame.height, made.minSize.height)))
        }
        panel = made
        web = view
        view.loadFileURL(page.deletingLastPathComponent().appendingPathComponent("chat.html"), allowingReadAccessTo: page.deletingLastPathComponent())
    }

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
        call("voice", voiced.0, voiced.1, voiced.2)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        switch body["type"] as? String {
        case "ready": ready = true; fill()
        case "close": panel?.close()
        case "bar":
            if let all = panel?.contentView?.bounds, let left = body["left"] as? Double, let height = body["height"] as? Double { bar.frame = NSRect(x: 0, y: all.height - height, width: left, height: height) }
        case "typing": act("listening", 7)
        case "say":
            if let text = body["text"] as? String { ask(text) }
        case "voice": emit(["type": "chat_voice", "what": body["what"] as? String ?? ""])
        case "model":
            UserDefaults.standard.set(body["value"] as? String ?? "", forKey: "chatModel")
            UserDefaults.standard.set("", forKey: "chatEffort")
            emit(setting)
        case "effort":
            UserDefaults.standard.set(body["value"] as? String ?? "", forKey: "chatEffort")
            emit(setting)
        case "new":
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

    private var voiced: (Bool, String, Bool) = (false, "", true)
    func voice(talk: Bool, state: String, there: Bool) {
        voiced = (talk, state, there)
        call("voice", talk, state, there)
    }
    func hearing(_ text: String) { call("hearing", text) }
    func heard(_ text: String) {
        if ready { call("heard", text) } else { ask(text) } // the page asks, with what is in its box
    }

    func close() { panel?.close() }

    private var answered = 0

    func answer(_ id: Int, _ text: String?, _ error: String?, voiced: Bool = false) {
        guard id == number, id != answered else { return }
        answered = id
        if let text {
            keep("her", text)
            if voiced { act("", 0) } else { act("speaking", max(1.6, min(14, Double(text.count) * 0.11))) }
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
    private var solid = true
    private let usual: CGFloat = 236

    func applicationDidFinishLaunching(_ notification: Notification) {
        let args = CommandLine.arguments, number = { (i: Int, other: Double) in args.count > i ? Double(args[i]) ?? other : other }
        let folder = args.count > 4 ? args[4] : FileManager.default.currentDirectoryPath
        page = URL(fileURLWithPath: folder).appendingPathComponent("index.html")

        let width = number(3, Double(usual))
        var place = NSRect(x: number(1, 200), y: number(2, 200), width: width, height: width / Double(boxAspect))
        if !NSScreen.screens.contains(where: { $0.visibleFrame.contains(NSPoint(x: place.midX, y: place.midY)) }) {
            let visible = (NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) } ?? NSScreen.main ?? NSScreen.screens[0]).visibleFrame
            place.origin = NSPoint(x: visible.maxX - place.width - 90, y: visible.midY - place.height / 2)
        }
        let kept = UserDefaults.standard, size = alone ? kept.object(forKey: "size") as? Double ?? 1 : 1
        if alone, let at = kept.array(forKey: "feet") as? [Double], at.count == 2, NSScreen.screens.contains(where: { $0.frame.insetBy(dx: 0, dy: -40).contains(NSPoint(x: at[0], y: at[1])) }) {
            place.origin = NSPoint(x: at[0] - place.width / 2, y: at[1])
        }
        if let screen = NSScreen.screens.first(where: { $0.frame.contains(NSPoint(x: place.midX, y: place.midY)) }) {
            let fits = min(place.width * size, widest(on: screen)), feet = NSPoint(x: place.midX, y: place.minY)
            place = NSRect(x: feet.x - fits / 2, y: feet.y, width: fits, height: fits / boxAspect)
            place.origin.y += lift(box: place, on: screen.visibleFrame)
        }

        NSApp.setActivationPolicy(.accessory)
        // Copy and paste need a menu, although none is shown.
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
        allowFastScreens(config.preferences)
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
        web.onSlide = { [weak self] p, done in
            guard let self else { return }
            self.call(String(format: "slide(%.1f,%.4f,%@)", p.x - self.web.bounds.midX, p.y / self.web.bounds.height, done ? "true" : "false"))
        }
        web.onStand = { [weak self] at in self?.call(String(format: "stand(%.1f)", at)) }
        web.onSized = { [weak self] in self?.keepPlace(); self?.tellSettings() }
        web.onMoved = { [weak self] in self?.keepPlace() }
        web.onMenu = { [weak self] point in self?.showMenu(at: point) }
        window.contentView = web
        window.orderFrontRegardless()
        load()

        Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in if self?.inSight == true { self?.call("pump()") } } // the page's own timer sleeps when it is covered
        NotificationCenter.default.addObserver(forName: NSWindow.didChangeOcclusionStateNotification, object: window, queue: .main) { [weak self] _ in self?.drawWhenSeen() }
        Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in self?.followCursor() }
        Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in self?.reloadIfChanged() }
        windows.onLine = { [weak self] line, message in self?.handle(message, from: line) }
        windows.onJoin = { [weak self] line in
            windows.send(["type": "ready"], to: line)
            self?.told = ""
            self?.introduce()
        }
        windows.onLeave = { [weak self] _ in if windows.all.isEmpty { NSApp.terminate(nil) } else { self?.follow() } }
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

    private var quality: String { UserDefaults.standard.string(forKey: "quality") ?? "medium" }
    private var frames: Int { UserDefaults.standard.object(forKey: "frames") as? Int ?? 60 } // -1: Auto
    private var voice: String { UserDefaults.standard.string(forKey: "voice") ?? "off" } // english, korean, adaptive
    // Talk works with the voice off too, in the language of the reply.
    private var voices: [String: Any] { ["type": "voice_models", "on": voice != "off", "english": voice != "korean", "korean": voice != "english"] }
    private var speed: Double { let saved = UserDefaults.standard.double(forKey: "voiceSpeed"); return saved >= 0.8 && saved <= 1.2 ? saved : 1.1 }

    private let volumes = [0.5, 1, 1.6] // the most that is not cut off, as in buttons.js
    private var volume: Double { min(volumes[2], max(volumes[0], UserDefaults.standard.object(forKey: "voiceVolume") as? Double ?? 1)) }
    private var sizes: [Double] { [0.65, 1, 1.9].map { Double(web.limited(usual * $0) / usual) } }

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
        emit(["type": "voice_volume", "value": volume])
        emit(voices)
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
        case "slider": web.slider = body["on"] as? Bool ?? false
        case "button": if let name = body["name"] as? String { set(name, body["value"]) }
        case "menu": actions = (body["groups"] as? [[Any]] ?? []).compactMap { group in // [title, [[label, name], ...]]
            guard group.count == 2, let title = group[0] as? String, let items = group[1] as? [[String]] else { return nil }
            return (title, items.filter { $0.count == 2 })
        }
        default: emit(body)
        }
    }

    // MARK: Messages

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
        case "chat_voice": chat.voice(talk: message["talk"] as? Bool ?? false, state: message["state"] as? String ?? "", there: message["there"] as? Bool ?? true)
        case "chat_hearing": chat.hearing(message["text"] as? String ?? "")
        case "chat_heard": chat.heard(message["text"] as? String ?? "")
        case "chat_about": chat.tell(title: message["title"] as? String ?? "", model: message["model"] as? String ?? "")
        case "chat_models": chat.offer(message["models"] as? [[String: String]] ?? [])
        case "lip": call("lip(\(number("level")),\(number("wide")),\(number("round")))")
        case "caption", "voicing":
            if let data = try? JSONSerialization.data(withJSONObject: [message["text"] as? String ?? "", message["talk"] as? Bool ?? false]), let list = String(data: data, encoding: .utf8) { call("\(message["type"] as? String ?? "")(...\(list))") }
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

    private var inSight: Bool { window.isVisible && window.occlusionState.contains(.visible) }
    private func drawWhenSeen() { call("shown(\(inSight))") }

    // Private: without it WebKit keeps a page at 60 pictures a second.
    private func allowFastScreens(_ preferences: WKPreferences) {
        let list = NSSelectorFromString("_features"), set = NSSelectorFromString("_setEnabled:forFeature:")
        guard WKPreferences.responds(to: list), preferences.responds(to: set),
              let all = (WKPreferences.self as AnyObject).perform(list)?.takeUnretainedValue() as? [NSObject] else { return }
        typealias Set = @convention(c) (NSObject, Selector, Bool, NSObject) -> Void
        for feature in all where feature.responds(to: NSSelectorFromString("key")) && feature.value(forKey: "key") as? String == "PreferPageRenderingUpdatesNear60FPSEnabled" {
            unsafeBitCast(preferences.method(for: set), to: Set.self)(preferences, set, false, feature)
        }
    }

    private func followCursor() {
        guard inSight else { return }
        let mouse = NSEvent.mouseLocation, all = window.frame, b = box(window: all)
        // Clicks beside her go to what is behind.
        let corner = abs(mouse.x - b.maxX) < 20 && abs(mouse.y - b.minY) < 20
        if !web.holding { window.ignoresMouseEvents = !(solid || corner) }
        let look = { (v: CGFloat) in max(-1, min(1, v / 360)) }
        let gap = hypot(max(b.minX - mouse.x, 0, mouse.x - b.maxX), max(b.minY - mouse.y, 0, mouse.y - b.maxY))
        call(String(format: "gaze(%.3f,%.3f,%@,%.4f,%.4f)", look(mouse.x - b.midX), look(mouse.y - (b.maxY - b.height * 0.13)), gap < 260 ? "true" : "false", (mouse.x - all.minX) / all.width, 1 - (mouse.y - all.minY) / all.height))
    }

    // MARK: Menu

    private var actions: [(String, [[String]])] = []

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
        for (title, items) in actions.sorted(by: { $0.0.localizedCaseInsensitiveCompare($1.0) == .orderedAscending }) {
            let group = submenu(title)
            for item in items { add(item[0], item[1], #selector(ask), to: group) }
        }
        if characters.count > 1 {
            menu.addItem(.separator())
            let list = submenu("Character")
            for id in characters { add(id.capitalized, id, #selector(choose), to: list, on: id == character) }
        }
        menu.popUp(positioning: nil, at: point, in: web)
    }

    @objc private func ask(_ item: NSMenuItem) { if let name = item.representedObject as? String { call("menu('\(name)')") } }

    // From the buttons beside her, see buttons.js.
    private func set(_ name: String, _ value: Any?) {
        let kept = UserDefaults.standard, number = (value as? NSNumber)?.doubleValue ?? 0, word = value as? String ?? ""
        switch name {
        case "talk": emit(["type": "talk"])
        case "chat": chat.open(beside: box(window: window.frame), page: page)
        case "hide": setVisible(false)
        case "front": call("menu('front')")
        case "size": web.resize(to: usual * number); return // onSized tells
        case "volume": kept.set(number, forKey: "voiceVolume"); emit(["type": "voice_volume", "value": volume])
        case "fps": kept.set(Int(number), forKey: "frames"); call("quality({ rate: \(Int(number)) })")
        case "quality": kept.set(word, forKey: "quality"); call("quality('\(word)')")
        case "speed": kept.set(number, forKey: "voiceSpeed"); emit(["type": "voice_speed", "value": number])
        case "voice":
            kept.set(word, forKey: "voice")
            emit(voices)
        default: break // "settings": only asks for them
        }
        tellSettings()
    }

    // For the next time. The windows of the checks, which are not alone, keep nothing.
    private func keepPlace() {
        guard alone else { return }
        let now = box(window: window.frame)
        UserDefaults.standard.set(Double(now.width / usual), forKey: "size")
        UserDefaults.standard.set([Double(now.midX), Double(now.minY)], forKey: "feet")
    }

    private func tellSettings() {
        let now: [String: Any] = ["fps": frames, "quality": quality, "speed": speed, "volume": volume, "size": Double(box(window: window.frame).width / usual), "sizes": sizes, "voice": voice]
        if let data = try? JSONSerialization.data(withJSONObject: now), let text = String(data: data, encoding: .utf8) { call("settings(\(text))") }
    }

    @objc private func choose(_ item: NSMenuItem) {
        UserDefaults.standard.set(item.representedObject as? String, forKey: "character")
        load()
    }
}

// The first program with "one" holds a lock; the others carry lines to it.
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
