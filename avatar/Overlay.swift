// The avatar's window, in LucyAvatarLive.app. For the checks: avatar-overlay X Y WIDTH PAGE_DIR
// For the plugins: avatar-overlay X Y WIDTH PAGE_DIR one   carries their lines to the app and back
// JSON lines in:
//   app (name: of the program she stands beside, as macOS has it; hide: how to show her again; call: from the one without an app, how she is called to one; models: whose models it has; session: its own, if it has a program for each), front (here: the command was typed here, or typed again where she is: false; session, server: in which session), session (id, server: the one she is with, as it changes by itself; kept for after a Reload)
//   show (clip, kind), alarm, lip (level, wide, round), caption (text, silent, alarm: it tells of something wrong), voicing (text, or ""; state, colour: of it; other: the word and the colour of the other of thinking and working, shown while she plays that one; talk; name: of the session; icons: before it, [{ paths: [[d, colour]], line }]), hide and show_window (for the checks), show_order (on), eval (js)
//   voice_start (script: starts her voice, if it does not run yet), voice (say: a command of voice.py)
//   wrong (text): an error, for the window of the app; fell (text): why the model chosen gave way to the usual one, or "" when it answers again
//   chat (id, text or error, voiced), chat_about (title, icons: as of voicing), chat_voice (talk, text, colour, there), chat_hearing, chat_heard (text; keep: it waits in the box of the chat for the user to send, and its window opens), chat_gone (the user emptied that box), chat_said (text: what she added by herself on coming to the private chat; it is told to the model and is no message of the window)
//   hearing (text): what the user has said so far, over her head
//   language (value: Korean, Japanese or English, of the last reply); goes out again to all apps
//   session_model (model: "providerID/id"), write (id, prompt): to the model chosen, which is one of another app
// and out:
//   ready, visibility, error, character (id, name, personality), remark (english, korean, japanese; must: it waits for its turn; shown: what her bubble says, if not the same; alarm: it tells of something wrong), session_model (asks for it), model (app, model, variant), written (id, text, error), voice_speed, voice_volume, voice_models, voice_stop
//   chat (id, text, history), chat_open (open: she is in the private chat, where Talk is on or the user keeps her with the button of its window, and in no session; still: she was there before this app came; ended: Talk is over there, so she goes back without a word), talk, arrived (she came here from another app, and says so), front (on; called: the user wanted her in this app, she did not only come by herself; session, server: where she was, as far as known)
//   voice (told: by voice.py), voice_over (it ended, or another app has it; wrong: why, if it ended by itself)
import AppKit
import AVFoundation
import WebKit

// MARK: One avatar for all windows

// In the app: its folder with all it needs. Without it this is a window for the checks, or carries lines to the app.
let appRoot = Bundle.main.object(forInfoDictionaryKey: "LucyApp") as? Bool == true ? Bundle.main.resourcePath : nil
let alone = appRoot != nil
let pageFolder: String = appRoot.map { $0 + "/build" } ?? (CommandLine.arguments.count > 4 ? CommandLine.arguments[4] : FileManager.default.currentDirectoryPath)

// One for each built page, so that a build under test is another avatar.
let meeting = NSTemporaryDirectory() + "lucy-avatar-" + String(pageFolder.utf8.reduce(UInt32(5381)) { ($0 &* 33) &+ UInt32($1) }, radix: 16) + ".sock"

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

// For the plugin that started this. If the app is not open it ends, and the plugin tries again some seconds later.
func carry() -> Never {
    let line = socket(AF_UNIX, SOCK_STREAM, 0), her = FileHandle(fileDescriptor: line)
    guard reach(connect, line) else { exit(0) }
    Thread.detachNewThread {
        while true {
            let data = FileHandle.standardInput.availableData
            if data.isEmpty { exit(0) }
            her.write(data)
        }
    }
    while true { let data = her.availableData; if data.isEmpty { exit(0) }; FileHandle.standardOutput.write(data) }
}

final class Windows {
    struct One { var input = Data(); let began = Date(); var last: [String: [String: Any]] = [:]; var name = "", hide = "", call = "", models = "", session = "", program: pid_t = 0 }
    var all: [Int32: One] = alone ? [:] : [0: One()] // 0: standard input, for the checks
    var called = true
    var session = (id: "", server: "") // of her app, the one she is with: the app tells it, and is told after a Reload
    // Only the user takes her to an app. But at a Reload or an install the one she was with is back in a moment.
    var away: (app: String, until: Date)?
    var last: (app: String, session: String, server: String)? // where she was before she was with none: Talk takes her back
    private var program: pid_t = 0 // of that app
    var hasQuit: Bool { program > 0 && kill(program, 0) != 0 }
    var awaited: String? { away.flatMap { Date() < $0.until && !hasQuit ? $0.app : nil } }
    var front: Int32 = 0 {
        didSet {
            guard front != oldValue else { return }
            send(["type": "front", "on": false], to: oldValue)
            send(["type": "front", "on": true, "called": called, "session": session.id, "server": session.server], to: front)
        }
    }
    var onLine: (Int32, [String: Any]) -> Void = { _, _ in }
    var onJoin: (Int32) -> Void = { _ in }
    var onLeave: (Int32, String?) -> Void = { _, _ in } // and the app, if she was there
    private var waiting: [DispatchSourceRead] = []

    func open() {
        unlink(meeting)
        let door = socket(AF_UNIX, SOCK_STREAM, 0)
        guard reach(bind, door), listen(door, 8) == 0 else { return }
        watch(door) { [weak self] in
            let line = accept(door, nil, nil)
            guard line >= 0, let self else { return }
            self.all[line] = One(program: self.program(of: line))
            self.watch(line) { [weak self] in self?.take(line) }
            self.onJoin(line)
        }
    }

    // The app itself: it started what is at the other end of the line.
    private func program(of line: Int32) -> pid_t {
        var peer: pid_t = 0, size = socklen_t(MemoryLayout<pid_t>.size), about = proc_bsdinfo()
        getsockopt(line, SOL_LOCAL, LOCAL_PEERPID, &peer, &size)
        let all = Int32(MemoryLayout<proc_bsdinfo>.size)
        return proc_pidinfo(peer, PROC_PIDTBSDINFO, 0, &about, all) == all ? pid_t(about.pbi_ppid) : 0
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
        let was = app(line)
        guard let gone = all.removeValue(forKey: line) else { return }
        if line != 0 { waiting.removeAll { if $0.handle == UInt(line) { $0.cancel(); return true }; return false }; close(line) }
        let hers = front == line
        if hers {
            if !gone.name.isEmpty { last = (was, session.id, session.server) }
            let same = all.filter { app($0.key) == was }, others = gone.name.isEmpty ? [:] : all.filter { !$0.value.name.isEmpty }
            if same.isEmpty, !gone.name.isEmpty { (called, away, program) = (false, (was, Date() + 10), gone.program) }
            session = ("", "") // last has it: the app she goes to now is not told it
            front = (same.isEmpty ? others : same).min { $0.value.began < $1.value.began }?.key ?? 0
        }
        onLeave(line, hers ? was : nil)
    }

    func send(_ message: [String: Any], only: Bool = false, to one: Int32? = nil) {
        guard var data = try? JSONSerialization.data(withJSONObject: message) else { return }
        data.append(10)
        for line in all.keys where one.map({ $0 == line }) ?? (!only || line == front) {
            if line == 0 { FileHandle.standardOutput.write(data) } else { data.withUnsafeBytes { _ = Darwin.write(line, $0.baseAddress, data.count) } }
        }
    }

    func app(_ line: Int32) -> String { all[line].map { "\($0.name)|\($0.models)" } ?? "" }

    // Of her app: they share her voice.
    func isHers(_ line: Int32) -> Bool {
        guard let one = all[line], let hers = all[front] else { return false }
        return one.name == hers.name && one.models == hers.models
    }
}

let windows = Windows()
// The model that writes what she says. Of the session, unless one is chosen.
struct Writer {
    var models: [[String: String]] = [] // of all apps: [{ app, appName, provider, providerID, name, id, variants: "low,high" }]
    var chosen = "", session = "", alone = false, effort = ""
    var lasts: [String: String] = [:] // what was chosen last: the model by app and by "app/provider", the reasoning by "effort " and the key of the model

    static func key(_ one: [String: String]) -> String { "\(one["app"] ?? "")/\(one["providerID"] ?? "")/\(one["id"] ?? "")" }
    private var used: [String] { (chosen.isEmpty ? session : chosen).split(separator: "/", maxSplits: 2, omittingEmptySubsequences: false).map(String.init) + ["", "", ""] }
    // The model chosen last in an app or in one of its providers ("app/provider"), if it is still there, or the first of it.
    func last(_ part: String) -> String {
        let its = models.map(Self.key).filter { $0.hasPrefix(part + "/") }
        return lasts[part].flatMap { its.contains($0) ? $0 : nil } ?? its.first ?? ""
    }
    func effort(of model: String) -> String { lasts["effort " + model] ?? "" }
    private var found: [String: String]? { models.first { Self.key($0) == used.prefix(3).joined(separator: "/") } }
    var app: String { used[0] }
    var model: String { used[2] }
    var isKnown: Bool { found != nil }
    var usual: String { // what the model is without a choice
        let its = name(of: String(session.prefix { $0 != "/" })), word = alone ? "Default" : "Session"
        return its.isEmpty ? word : "\(word) (\(its))"
    }
    private func name(of app: String) -> String { models.first { $0["app"] == app }?["appName"] ?? app }
    var provider: String { used[1] }
    var providerName: String { models.first { $0["app"] == app && $0["providerID"] == provider }?["provider"] ?? (provider.isEmpty ? "Default" : provider) }
    var modelName: String { found?["name"] ?? (used[2].isEmpty ? "Default" : used[2]) }
    var efforts: [String] { (found?["variants"] ?? "").split(separator: ",").map(String.init) } // from the least to the most
    var reasoning: String { efforts.contains(effort) ? effort : efforts.first ?? "" }
}
extension Notification.Name { static let lucyChanged = Notification.Name("lucyChanged") }

// MARK: Her voice

let voiceModes = ["english", "english-ja", "japanese", "korean", "adaptive"] // as in buttons.js

// One program for all apps, because its model takes 5.5 GB. Only the app she is in may use it: who used it last hears what it tells.
final class Voice {
    private var program: Process?, input: FileHandle?, rest = Data()
    private var users: Set<Int32> = [], owner: Int32?
    private var status = ""
    private(set) var privately = false
    private var talking = false
    var left: Int32? // the app that quits with Talk on
    private var said = Data() // its last words, on what went wrong
    private var later: DispatchWorkItem?

    func start(_ script: String, for line: Int32) {
        users.insert(line)
        if program == nil { run(script) }
        if owner == nil, windows.isHers(line) { owner = line }
        greet(line)
    }

    private func run(_ script: String) {
        let new = Process(), into = Pipe(), out = Pipe()
        new.executableURL = URL(fileURLWithPath: "/bin/sh")
        new.arguments = ["-c", script]
        new.environment = ProcessInfo.processInfo.environment.merging(["LUCY_EARS": pageFolder + "/ears"]) { $1 }
        new.standardInput = into
        new.standardOutput = out
        let wrong = Pipe()
        new.standardError = wrong
        said = Data()
        wrong.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil }
            DispatchQueue.main.async { if let self, self.program === new { self.said = (self.said + data).suffix(4000) } }
        }
        out.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil }
            DispatchQueue.main.async { if self?.program === new { self?.read(data) } }
        }
        new.terminationHandler = { [weak self] _ in DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { if self?.program === new { self?.over() } } } // its last words come first
        (program, input, rest, status, talking) = (new, into.fileHandleForWriting, Data(), "loading", false)
        do { try new.run() } catch { over() }
        tellEars()
    }

    // echo: what this Mac plays is taken out of the microphone, see Ears.swift.
    func tellEars() { write(["do": "ears", "played": UserDefaults.standard.object(forKey: "echo") as? Bool ?? true]) }

    private func over() {
        let all = users, last = String(decoding: said, as: UTF8.self).split(separator: "\n").last { !$0.trimmingCharacters(in: .whitespaces).isEmpty }
        (program, input, users, owner) = (nil, nil, [], nil)
        for line in all { windows.send(["type": "voice_over", "wrong": String((last ?? "it ended by itself").prefix(300))], to: line) }
    }

    private func write(_ command: [String: Any]) {
        guard let input, var data = try? JSONSerialization.data(withJSONObject: command) else { return }
        data.append(10)
        data.withUnsafeBytes { _ = Darwin.write(input.fileDescriptor, $0.baseAddress, data.count) }
    }

    private func greet(_ line: Int32) { windows.send(["type": "voice", "told": ["status": status == "loading" ? status : "ready"]], to: line) }

    private func read(_ data: Data) {
        rest.append(data)
        while let end = rest.firstIndex(of: 10) {
            let text = rest.subdata(in: rest.startIndex..<end)
            rest.removeSubrange(rest.startIndex...end)
            guard let told = try? JSONSerialization.jsonObject(with: text) as? [String: Any] else { continue }
            let was = status
            status = told["status"] as? String ?? status
            if status != was, status == "loading" || was == "loading" { for line in users where line != owner { greet(line) } }
            if let owner { windows.send(["type": "voice", "told": told], to: owner) }
        }
    }

    func talks(_ line: Int32) -> Bool { talking && owner == line }

    // She went to another app. The program stays a while: if she was called there to talk, it is wanted at once.
    func moved() {
        guard let old = owner, !windows.isHers(old) else { return }
        drop(old)
        hush()
        owner = nil
        endLater()
    }

    private func endLater() {
        later?.cancel()
        let work = DispatchWorkItem { [self] in if users.isEmpty, program != nil { end() } }
        later = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 10, execute: work)
    }

    private func end() {
        write(["do": "leave"])
        (program, input) = (nil, nil)
    }

    func say(_ command: [String: Any], from line: Int32) {
        guard users.contains(line), let what = command["do"] as? String else { return }
        if what == "leave" { leave(line); return }
        if what == "quits" { left = line; return }
        if line != owner, !["speed", "pause", "volume", "models"].contains(what) {
            // Talk elsewhere goes on, and so does what she says there while she is only clicked.
            let free = windows.isHers(line) && (owner == nil || what == "talk" || (what == "read" ? !talking : what == "remark" && status == "ready"))
            guard free else { if what == "read" { drop(line) }; return }
            if let owner { drop(owner); hush() }
            owner = line
            users.insert(line)
            greet(line)
        }
        if what == "turns" { privately = command["private"] as? Bool ?? command["on"] as? Bool ?? false }
        if what == "talk" { talking = true } else if ["quiet", "deaf"].contains(what) { talking = false }
        write(command)
    }

    private func drop(_ line: Int32) {
        users.remove(line)
        windows.send(["type": "voice_over"], to: line)
    }

    private func hush() {
        talking = false
        write(["do": "quiet"])
        write(["do": "stop"])
    }

    func leave(_ line: Int32) {
        guard users.remove(line) != nil else { return }
        if owner == line {
            if talking { left = line }
            owner = nil
            hush()
        }
        guard users.isEmpty else { return }
        endLater() // she goes on in another app or alone
    }
}

let herVoice = Voice()

func emit(_ message: [String: Any]) {
    let type = message["type"] as? String ?? ""
    windows.send(message, only: ["chat", "chat_gone", "remark", "talk", "session_model", "voice_stop"].contains(type))
}

// Larger than her box, so raised hands and screens are not cut off.
let boxAspect: CGFloat = 320.0 / 928.0
let narrowest: CGFloat = 135
let padSide: CGFloat = 0.85, padTop: CGFloat = 0.22, padBottom: CGFloat = 0.03
let signsTop: CGFloat = 170 // points: the name, the sign and what she says are as high over a small Lucy

func windowFrame(box: NSRect) -> NSRect {
    NSRect(x: box.minX - box.width * padSide, y: box.minY - box.height * padBottom, width: box.width * (1 + 2 * padSide), height: box.height * (1 + padBottom) + max(box.height * padTop, signsTop))
}

func box(window f: NSRect) -> NSRect {
    let w = f.width / (1 + 2 * padSide), h = min(f.height / (1 + padTop + padBottom), (f.height - signsTop) / (1 + padBottom))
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

// macOS would push the window back. A panel, so that a click on her leaves the app in use in front: an app may draw at
// 30 pictures a second when it is not (UNFOCUSED_FPS).
final class FreeWindow: NSPanel {
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

// Blurs what is under the window, and no more: the dark fill of its material hid all of that.
// The parts are named as AppKit has them in macOS 27; where they are not found, the material stays as it is.
final class Haze: NSVisualEffectView {
    override func updateLayer() {
        super.updateLayer()
        for material in layer?.sublayers ?? [] {
            for part in material.sublayers ?? [] {
                if part.name == "backdrop" { part.setValue(10, forKeyPath: "filters.gaussianBlur.inputRadius"); part.setValue(1, forKeyPath: "filters.colorSaturate.inputAmount") } else { part.isHidden = true }
            }
        }
    }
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
    var slider = false, button = false // under the mouse

    private var startMouse = NSPoint.zero, startFrame = NSRect.zero, lastMouse = NSPoint.zero
    private var pressed = false, onButton = false, moved = false, resizing = false, sliding = false
    private var goal: CGFloat = 0, width: CGFloat = 0, feet = NSPoint.zero, outside: CGFloat = 0, zooming: Timer? // outside: how far her head was over the top

    private var swipe = NSPoint.zero, sideways: Bool?, turned = 0.0

    var holding: Bool { NSEvent.pressedMouseButtons != 0 || CACurrentMediaTime() - turned < 0.3 }
    override var acceptsFirstResponder: Bool { true }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    // On the screen. NSEvent.mouseLocation tells where the mouse is by now, which may be far from the click.
    private func place(of event: NSEvent) -> NSPoint {
        guard let at = event.cgEvent?.location, let first = NSScreen.screens.first else { return NSEvent.mouseLocation }
        return NSPoint(x: at.x, y: first.frame.maxY - at.y)
    }

    // MARK: Left button

    override func mouseDown(with event: NSEvent) {
        guard let window else { return }
        sliding = slider
        pressed = !sliding
        onButton = button
        if pressed { stopZooming() }
        let b = box(window: window.frame)
        if sliding { onStand?(b.minY); onSlide?(convert(event.locationInWindow, from: nil), false); return }
        startMouse = place(of: event)
        startFrame = window.frame
        moved = false
        lastMouse = startMouse
        resizing = !onButton && abs(startMouse.x - b.maxX) < 20 && abs(startMouse.y - b.minY) < 20
    }

    override func mouseDragged(with event: NSEvent) {
        if sliding { onSlide?(convert(event.locationInWindow, from: nil), false); return }
        guard pressed, !onButton else { return } // pressed: or the menu took it; a hand seldom keeps still on a button
        let now = place(of: event), dx = now.x - startMouse.x, dy = now.y - startMouse.y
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
        guard pressed else { return }
        pressed = false
        if resizing { onSized?() } else if moved { onMoved?() } else if !onButton || button { onClick?(place) } // let go beside the button: it is not meant
        resizing = false
    }

    // MARK: Right button

    override func rightMouseDown(with event: NSEvent) {
        pressed = false
        startMouse = place(of: event)
        lastMouse = startMouse
        moved = false
    }

    override func rightMouseDragged(with event: NSEvent) {
        let now = place(of: event)
        moved = moved || abs(now.x - startMouse.x) > 4
        if moved, let window { onRotate?((now.x - lastMouse.x) / box(window: window.frame).width) }
        lastMouse = now
    }

    override func rightMouseUp(with event: NSEvent) { if !moved { onMenu?(convert(event.locationInWindow, from: nil)) } }

    // MARK: Two fingers or the wheel: sideways she turns, up and down is her size

    override func scrollWheel(with event: NSEvent) {
        guard let window, event.momentumPhase == [] else { return }
        let way: CGFloat = event.isDirectionInvertedFromDevice ? 1 : -1, fine = event.hasPreciseScrollingDeltas
        let right = event.scrollingDeltaX * way, up = -event.scrollingDeltaY * way
        if event.phase == [] || event.phase == .began { swipe = .zero; sideways = nil }
        swipe.x += right
        swipe.y += up
        if sideways == nil {
            if event.phase != [], max(abs(swipe.x), abs(swipe.y)) < 4 { return }
            sideways = abs(swipe.x) > abs(swipe.y) // until the fingers are lifted
        }
        if sideways == true {
            turned = CACurrentMediaTime()
            onRotate?(right * (fine ? 1 : 10) / box(window: window.frame).width)
        } else {
            zoom(exp(up * (fine ? 0.004 : 0.05)))
        }
    }

    override func magnify(with event: NSEvent) { zoom(1 + event.magnification) }

    func limited(_ width: CGFloat) -> CGFloat { max(narrowest, min(widest(on: window?.screen), width)) }

    func zoom(_ by: CGFloat) {
        guard let window, !pressed else { return }
        resize(to: (zooming == nil ? box(window: window.frame).width : goal) * by)
    }

    private func stopZooming() {
        guard let timer = zooming else { return }
        timer.invalidate()
        zooming = nil
        onSized?()
    }

    private func over(_ box: NSRect) -> CGFloat { window?.screen.map { max(0, -lift(box: box, on: $0.visibleFrame)) } ?? 0 }

    func resize(to wanted: CGFloat) {
        guard let window else { return }
        goal = limited(wanted)
        if zooming != nil { return }
        let now = box(window: window.frame)
        width = now.width
        feet = NSPoint(x: now.midX, y: now.minY)
        outside = over(now)
        zooming = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] timer in
            guard let self, let window = self.window else { timer.invalidate(); return }
            let done = abs(self.goal - self.width) < 0.6
            self.width = done ? self.goal : self.width + (self.goal - self.width) * 0.28
            var box = NSRect(x: self.feet.x - self.width / 2, y: self.feet.y, width: self.width, height: self.width / boxAspect)
            box.origin.y -= max(0, self.over(box) - self.outside)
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
    private var folder = URL(fileURLWithPath: "/"), character = "", about = "", aboutIcons: [[String: Any]] = [], talk: [[String: String]] = [], number = 0
    private var ready = false
    private var held: [String] = [] // heard for its box before its page was there
    private let bar = DragBar()
    private let kept = 1000 // of what was said; the notes between do not count
    private var lately: [[String: String]] {
        var said = 0, from = talk.count
        while from > 0 {
            if talk[from - 1]["who"] != "note" {
                if said == kept { break }
                said += 1
            }
            from -= 1
        }
        return Array(talk[from...])
    }
    var doing: (() -> [(name: String, at: Date)])? // what she did by herself in the last minutes

    private var file: URL { folder.appendingPathComponent("chat.jsonl") }

    func use(folder: URL, character: String) {
        self.folder = folder
        self.character = character
        talk = ((try? String(contentsOf: file, encoding: .utf8)) ?? "").split(separator: "\n").compactMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [String: String] }
        number += 1
        fill()
    }

    func open(beside box: NSRect, page: URL) {
        if panel == nil { build(beside: box, page: page) }
        if !isOpen { fill() } // it was not told what was said meanwhile
        isOpen = true
        changed()
        panel?.makeKeyAndOrderFront(nil)
        web?.evaluateJavaScript("document.getElementById('box').focus()", completionHandler: nil)
    }

    private func build(beside box: NSRect, page: URL) {
        let size = NSSize(width: 330, height: 556), screen = (NSScreen.screens.first { $0.frame.intersects(box) } ?? NSScreen.main ?? NSScreen.screens[0]).visibleFrame
        let left = box.minX - size.width - 30, place = NSPoint(x: left > screen.minX ? left : min(box.maxX + 30, screen.maxX - size.width), y: max(screen.minY, min(box.midY - size.height / 2, screen.maxY - size.height)))
        let made = NSPanel(contentRect: NSRect(origin: place, size: size), styleMask: [.titled, .closable, .resizable, .fullSizeContentView, .nonactivatingPanel], backing: .buffered, defer: false) // it takes the keys without the app: the window of the app stays where it is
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
        config.websiteDataStore = .nonPersistent() // or it keeps files in ~/Library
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

    // She is in the private chat while Talk is on there, else in the app she is attached to. Its window only shows what was said.
    var isPrivate: Bool { alone || pinned }
    private(set) var isOpen = false
    private(set) var alone = false
    private(set) var pinned = false // the user keeps her here with the button of the window, with Talk or without
    var onTalk: (() -> Void)? // Talk in its window
    var keeps = false // while Talk is on its way to another app
    private var was = false
    var onChange: (() -> Void)?

    private func changed(ended: Bool = false) {
        if isPrivate != was {
            was = isPrivate
            if !was { onState?("", 0) }
            emit(["type": "chat_open", "open": was, "ended": ended])
        }
        call("here", isPrivate)
        onChange?()
    }

    // Before Talk is turned on. If it does not come on, she goes back.
    func begin() {
        guard voiced.3 else { return }
        alone = true
        changed()
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in if let self, alone, !voiced.0, !keeps { alone = false; changed(ended: true) } }
    }

    func leave() {
        (alone, pinned) = (false, false)
        changed()
    }

    private func act(_ state: String, _ seconds: Double) { if isPrivate { onState?(state, seconds) } }

    func windowWillClose(_ notification: Notification) {
        (isOpen, pinned) = (false, false) // its button is gone with it
        changed()
    }

    private func call(_ function: String, _ values: Any...) {
        guard ready, let data = try? JSONSerialization.data(withJSONObject: values), let text = String(data: data, encoding: .utf8) else { return }
        web?.evaluateJavaScript("chat.\(function)(...\(text))", completionHandler: nil)
    }

    private func fill() {
        call("open", character.capitalized, talk.filter { $0["who"] != "note" }, character)
        call("about", about, aboutIcons)
        call("voice", voiced.0, voiced.1, voiced.2, voiced.3)
        call("here", isPrivate)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        switch body["type"] as? String {
        case "ready":
            ready = true
            fill()
            for text in held { call("heard", text, true) }
            held = []
        case "gone": emit(["type": "chat_gone"])
        case "attach": // Talk goes with her, either way
            if isPrivate { leave() } else { pinned = true; changed() }
        case "close": panel?.close()
        case "bar":
            if let all = panel?.contentView?.bounds, let left = body["left"] as? Double, let height = body["height"] as? Double { bar.frame = NSRect(x: 0, y: all.height - height, width: left, height: height) }
        case "say":
            if let text = body["text"] as? String { ask(text) }
        case "voice": onTalk?()
        case "new":
            try? FileManager.default.trashItem(at: file, resultingItemURL: nil)
            talk = []
            number += 1 // an answer that is still on its way is not kept
            fill()
        default: break
        }
    }

    private func ask(_ text: String) {
        number += 1
        for one in doing?() ?? [] { keep("note", "you did this by yourself: \"\(one.name)\"", at: one.at) }
        emit(["type": "chat", "id": number, "text": text, "history": lately])
        keep("you", text)
        act("thinking", 120)
        let asked = number
        if windows.all.isEmpty { return answer(asked, nil, "No app is connected.") }
        DispatchQueue.main.asyncAfter(deadline: .now() + 125) { [weak self] in self?.answer(asked, nil, "No answer came.") }
    }

    private var voiced = (false, "Talk", "", true)
    func voice(talk: Bool, text: String, colour: String, there: Bool) {
        let ended = alone && voiced.0 && !talk && !keeps
        if ended { alone = false }
        voiced = (talk, text, colour, there)
        call("voice", talk, text, colour, there)
        changed(ended: ended)
    }
    func hearing(_ text: String) { if isOpen { call("hearing", text) } }
    // keep: the user sends it, so it waits in the box of the window, which was opened for it
    func heard(_ text: String, keep: Bool = false) {
        if keep, !ready { held.append(text); return }
        if ready, isOpen { call("heard", text, keep) } else { ask(text) } // the page asks, with what is in its box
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

    func tell(title: String, icons: [[String: Any]]) {
        about = title
        aboutIcons = icons
        call("about", title, icons)
    }

    // What happens between them besides the talk is told to the model with it, and not shown in the window.
    func touched(_ part: String, _ reaction: String, said: String) {
        guard isOpen || isPrivate, !part.isEmpty else { return }
        keep("note", "the user touched your \(part); you reacted: \"\(reaction)\"" + (said.isEmpty ? "" : "; you said: \"\(said)\""), kind: "touch")
    }

    // What she adds by herself on coming here is talk: the user answers it. One that got no answer gives way to the next.
    // aside: the talk goes on, so it is told to the model and is no second message under her last one.
    func said(_ text: String) {
        let was = talk.last, again = was?["greeting"] != nil
        if again {
            talk.removeLast()
            var lines = ((try? String(contentsOf: file, encoding: .utf8)) ?? "").split(separator: "\n")
            if lines.last?.contains("\"greeting\"") == true {
                lines.removeLast()
                try? (lines.joined(separator: "\n") + (lines.isEmpty ? "" : "\n")).write(to: file, atomically: true, encoding: .utf8)
            }
        }
        keep("note", "you came over to this chat and said: \"\(text)\"", greeting: true)
        if again, was?["who"] == "her" { fill() } // one of before, when it was a message
    }

    private func keep(_ who: String, _ text: String, greeting: Bool = false, at: Date = Date(), kind: String = "") {
        var said = ["who": who, "text": text, "at": ISO8601DateFormatter().string(from: at)]
        if greeting { said["greeting"] = "1" }
        if !kind.isEmpty { said["kind"] = kind }
        talk.append(said)
        guard var line = try? JSONSerialization.data(withJSONObject: said) else { return }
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
    private var hazes: [(view: Haze, round: CGFloat)] = []
    private let usual: CGFloat = 236

    func applicationDidFinishLaunching(_ notification: Notification) {
        let args = CommandLine.arguments, number = { (i: Int, other: Double) in args.count > i ? Double(args[i]) ?? other : other }
        page = URL(fileURLWithPath: pageFolder).appendingPathComponent("index.html")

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

        NSApp.setActivationPolicy(alone && CommandLine.arguments.last != "--unseen" ? .regular : .accessory)
        // Copy and paste need a menu, although none is shown.
        let bar = NSMenu(), edit = NSMenuItem(), keys = NSMenu(title: "Edit")
        for (title, action, key) in [("Undo", "undo:", "z"), ("Cut", "cut:", "x"), ("Copy", "copy:", "c"), ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a"), ("Close", "performClose:", "w")] { keys.addItem(NSMenuItem(title: title, action: Selector(action), keyEquivalent: key)) }
        edit.submenu = keys
        bar.addItem(edit)
        NSApp.mainMenu = bar
        chat.onChange = { [weak self] in
            self?.tellChat()
            NotificationCenter.default.post(name: .lucyChanged, object: nil)
        }
        chat.onTalk = { [weak self] in self?.set("private", nil) }
        chat.onState = { [weak self] state, seconds in self?.call("talkTo('\(state)',\(seconds))") }
        chat.doing = { [weak self] in
            guard let self else { return [] }
            let lately = did.filter { Date().timeIntervalSince($0.at) < Self.lately }
            did = []
            return lately
        }
        window = FreeWindow(contentRect: windowFrame(box: place), styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.hidesOnDeactivate = false
        window.canHide = false // by "Hide Others" of any app
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        window.isReleasedWhenClosed = false

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent() // or it keeps files in ~/Library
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
        let under = NSView(frame: web.frame) // the blur of read(_:) lies in it, under the page
        under.wantsLayer = true
        under.addSubview(web)
        window.contentView = under
        if CommandLine.arguments.last != "--unseen" { window.orderFrontRegardless() }
        load()

        Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in if self?.inSight == true { self?.call("pump()") } } // the page's own timer sleeps when it is covered
        NotificationCenter.default.addObserver(forName: NSWindow.didChangeOcclusionStateNotification, object: window, queue: .main) { [weak self] _ in self?.drawWhenSeen() }
        // An app that is not in front is told late unless it asks to be told at once.
        for (name, told) in [("Locked", #selector(locks)), ("Unlocked", #selector(unlocks))] {
            DistributedNotificationCenter.default().addObserver(self, selector: told, name: .init(Self.lockOf + name), object: nil, suspensionBehavior: .deliverImmediately)
        }
        Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in self?.followCursor() }
        Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in self?.reloadIfChanged() }
        windows.onLine = { [weak self] line, message in self?.handle(message, from: line) }
        windows.onJoin = { [weak self] line in
            windows.send(["type": "ready"], to: line)
            windows.send(["type": "front", "on": false], to: line)
            self?.told = ""
            self?.introduce()
        }
        windows.onLeave = { [weak self] line, app in
            herVoice.leave(line)
            if windows.all.isEmpty, !alone { NSApp.terminate(nil); return }
            guard let self else { return }
            if app != nil, talk == nil, herVoice.left == line {
                talk = Talk(alone: herVoice.privately)
                if herVoice.privately { chat.begin() }
            }
            if herVoice.left == line { herVoice.left = nil } // another window of that app may go first
            follow()
            if app != nil { settle(left: true) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.goOn() } // the other windows of an app that quits go at the same time
        }
        takeTalk()
        if alone {
            windows.open()
            return
        }
        FileHandle.standardInput.readabilityHandler = { handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil } // or it is called without end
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

    private var quality: String { UserDefaults.standard.string(forKey: "quality") ?? "best" }
    private var frames: Int { UserDefaults.standard.object(forKey: "frames") as? Int ?? -1 } // -1: Auto
    private lazy var voice: String = {
        let kept = UserDefaults.standard, saved = kept.string(forKey: "voice") ?? ""
        if saved == "off" || voiceModes.contains(saved) { return saved }
        kept.set(lastVoice, forKey: "voice")
        return lastVoice
    }() // one of voiceModes, or off
    private var lastVoice: String {
        let saved = UserDefaults.standard.string(forKey: "lastVoice") ?? "english"
        return voiceModes.contains(saved) ? saved : "english"
    }
    // Talk works with the voice off too, in the language of the reply.
    private var voices: [String: Any] { ["type": "voice_models", "on": voice != "off", "mode": voice == "off" ? lastVoice : voice, "tone": adaptive == "english-ja", "translate": translate, "language": UserDefaults.standard.string(forKey: "language") ?? ""] }
    private var adaptive: String { UserDefaults.standard.string(forKey: "adaptive") == "english-ja" ? "english-ja" : "english" } // the English of Adaptive
    private var translate: Bool { UserDefaults.standard.bool(forKey: "translate") }
    private var chosen: String { UserDefaults.standard.string(forKey: "model") ?? "" } // "app/provider/model", or "" for the session's
    private var effort: String { UserDefaults.standard.string(forKey: "effort") ?? "" }
    private func tellModel() { for line in windows.all.keys { windows.send(model, to: line) } }
    private var model: [String: Any] {
        let parts = chosen.split(separator: "/", maxSplits: 2, omittingEmptySubsequences: false).map(String.init)
        guard parts.count == 3, isThere else { return ["type": "model", "variant": effort] }
        return ["type": "model", "app": parts[0], "model": ["providerID": parts[1], "id": parts[2]], "variant": effort]
    }
    private var speed: Double { min(1.2, max(0.8, UserDefaults.standard.object(forKey: "speed") as? Double ?? 1)) } // one for all voices
    private let pauses = [1, 3, 5, 10, 0] // as in buttons.js: seconds of silence after which Talk sends; 0: only Enter does
    private var pause: Int { (UserDefaults.standard.object(forKey: "pause") as? Int).flatMap { pauses.contains($0) ? $0 : nil } ?? 3 }

    private let volumes = [0, 1, 1.6] // as in buttons.js
    private var volume: Double { min(volumes[2], max(volumes[0], UserDefaults.standard.object(forKey: "voiceVolume") as? Double ?? 1)) }
    private var sizes: [Double] { [0.65, 1, 1.9].map { Double(web.limited(usual * $0) / usual) } }

    private func load() {
        let scripts = web.configuration.userContentController
        scripts.removeAllUserScripts()
        scripts.addUserScript(WKUserScript(source: "window.CHARACTER_ID = \"\(character)\"; window.QUALITY = \"\(quality)\"; window.FRAMES = \(frames)", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        pageDate = changed(page.path)
        web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        try? FileManager.default.createDirectory(at: kept, withIntermediateDirectories: true)
        chat.use(folder: kept, character: character)
        introduce()
    }

    private var root: URL { appRoot.map { URL(fileURLWithPath: $0) } ?? page.deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent() }
    private var home: URL { root.appendingPathComponent("characters").appendingPathComponent(character) }
    private var kept: URL { // LOCAL in install.sh
        let ours = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/\(ProcessInfo.processInfo.processName)")
        return (alone ? ours : root.appendingPathComponent("local")).appendingPathComponent(character)
    }
    private var told = ""

    private func introduce() {
        let text = (try? String(contentsOf: home.appendingPathComponent("personality.md"), encoding: .utf8)) ?? "", now = character + text
        guard now != told else { return }
        told = now
        tellModel()
        emit(["type": "character", "id": character, "name": character.capitalized, "personality": text])
        emit(["type": "voice_speed", "value": speed])
        emit(["type": "voice_pause", "value": pause])
        emit(["type": "voice_volume", "value": volume])
        emit(voices)
    }

    private func changed(_ path: String) -> Date? { (try? FileManager.default.attributesOfItem(atPath: path)[.modificationDate]) as? Date }
    private lazy var built = changed(CommandLine.arguments[0])

    private func reloadIfChanged() {
        if let old = built, let date = changed(CommandLine.arguments[0]), date > old { keepTalk(); onRenewed() }
        if let date = changed(page.path), let old = pageDate, date > old { load() }
        introduce()
    }

    private func tellChat() { call("inChat(\(chat.isOpen), \(inChat))") }
    // What is under the window is blurred behind all that is read over her, so that it is read over any app.
    // boxes: each left, top, width, height, radius of its corners, in points from the top left of the page
    private func read(_ boxes: [[Double]]) {
        guard let under = web.superview else { return }
        while hazes.count < boxes.count {
            let one = Haze()
            (one.blendingMode, one.material, one.state, one.appearance) = (.behindWindow, .hudWindow, .active, NSAppearance(named: .vibrantDark))
            under.addSubview(one, positioned: .below, relativeTo: web)
            hazes.append((one, -1))
        }
        for n in hazes.indices {
            let one = hazes[n].view
            guard n < boxes.count, boxes[n].count == 5 else { one.isHidden = true; continue }
            let box = boxes[n], round = CGFloat(min(box[4], box[2] / 2, box[3] / 2))
            one.frame = NSRect(x: box[0], y: Double(under.bounds.height) - box[1] - box[3], width: box[2], height: box[3])
            if round != hazes[n].round { // a layer's own corners do not cut what is blurred behind the window
                let side = round * 2 + 1, mask = NSImage(size: NSSize(width: side, height: side), flipped: false) { all in NSBezierPath(roundedRect: all, xRadius: round, yRadius: round).fill(); return true }
                (mask.capInsets, mask.resizingMode) = (NSEdgeInsets(top: round, left: round, bottom: round, right: round), .stretch)
                one.maskImage = mask
                hazes[n].round = round
            }
            one.isHidden = false
        }
    }

    private func call(_ code: String) { web.evaluateJavaScript("window.avatar && window.avatar.\(code)", completionHandler: nil) }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        switch body["type"] as? String {
        case "solid": solid = body["on"] as? Bool ?? true
        case "slider": web.slider = body["on"] as? Bool ?? false
        case "on_button": web.button = body["on"] as? Bool ?? false
        case "button": if let name = body["name"] as? String { set(name, body["value"]) }
        case "read": read(body["boxes"] as? [[Double]] ?? [])
        case "touched": chat.touched(body["part"] as? String ?? "", body["reaction"] as? String ?? "", said: body["said"] as? String ?? "")
        case "doing": if let name = body["motion"] as? String { did = did.filter { Date().timeIntervalSince($0.at) < Self.lately } + [(name: name, at: Date())] }
        case "menu": actions = (body["groups"] as? [[Any]] ?? []).compactMap { group in // [title, [[label, name], ...]]
            guard group.count == 2, let title = group[0] as? String, let items = group[1] as? [[String]] else { return nil }
            return (title, items.filter { $0.count == 2 })
        }
        default: emit(body)
        }
    }

    // MARK: Messages

    private func follow() {
        let last = windows.all[windows.front]?.last ?? [:]
        handle(last["show"] ?? ["type": "show", "clip": "standby", "kind": ""])
        handle(last["voicing"] ?? ["type": "voicing", "text": ""])
        handle(last["chat_voice"] ?? ["type": "chat_voice"])
        if let about = last["chat_about"] { handle(about) }
        emit(["type": "visibility", "visible": !hidden && !locked])
        let theirs = windows.all[windows.front]?.models ?? ""
        guard theirs != modelsOf else { return }
        (modelsOf, own) = (theirs, "")
        emit(["type": "session_model"])
    }

    private func handle(_ message: [String: Any], from line: Int32) {
        switch message["type"] as? String {
        case "app":
            windows.all[line]?.name = message["name"] as? String ?? ""
            windows.all[line]?.hide = message["hide"] as? String ?? ""
            windows.all[line]?.call = message["call"] as? String ?? ""
            windows.all[line]?.models = message["models"] as? String ?? ""
            windows.send(model, to: line)
            if chat.isPrivate { windows.send(["type": "chat_open", "open": true, "still": true], to: line) }
            let isApp = windows.all[line]?.name != ""
            let told = message["session"] as? String ?? ""
            windows.all[line]?.session = told
            let kept = windows.last.flatMap { $0.app == windows.app(line) ? $0 : nil }
            let same = told.isEmpty || (kept?.session ?? "").isEmpty || told == kept?.session // an app with a program for each session
            if isApp ? windows.app(line) == windows.awaited && same && !windows.isHers(line) : !attached {
                if herVoice.talks(windows.front) { talk = Talk(alone: chat.isPrivate) }
                windows.called = isApp
                if isApp { (windows.away, windows.session) = (nil, (kept?.session ?? "", kept?.server ?? "")) }
                windows.front = line
                herVoice.moved()
                settle(left: false)
            }
            if line == windows.front { follow() }
            if attached, wrong == asked { wrong = "" }
        case "session": if line == windows.front { windows.session = (message["id"] as? String ?? "", message["server"] as? String ?? "") }
        case "voice_start": herVoice.start(message["script"] as? String ?? "", for: line)
        case "voice": herVoice.say(message["say"] as? [String: Any] ?? [:], from: line)
        case "language": // of the last reply in any app, for a session that has none yet
            UserDefaults.standard.set(message["value"] as? String, forKey: "language")
            windows.send(["type": "language", "value": message["value"] ?? ""])
        case "voice_language":
            if let word = message["value"] as? String, voiceModes.contains(word) {
                let kept = UserDefaults.standard
                kept.set(word, forKey: "voice")
                kept.set(word, forKey: "lastVoice")
                voice = word
                emit(voices)
                tellSettings()
            }
        case "front": // only the command sends it
            if message["here"] as? Bool == true { come(to: line, session: (message["session"] as? String ?? "", message["server"] as? String ?? "")) }
            else if line == windows.front, attached { part() }
        case let type? where ["show", "voicing", "chat_voice", "chat_about"].contains(type):
            windows.all[line]?.last[type] = message
            if ["voicing", "chat_voice"].contains(type) { NotificationCenter.default.post(name: .lucyChanged, object: nil) }
            if line == windows.front { handle(message); goOn() }
        case "write":
            var asked = model
            asked["prompt"] = message["prompt"]
            askWords(asked) { text, error in windows.send(["type": "written", "id": message["id"] ?? 0, "text": text, "error": error], to: line) }
        case "alarm", "session_model": if line == windows.front { handle(message) }
        case "wrong":
            guard line == windows.front else { return }
            let text = message["text"] as? String ?? ""
            let new = text != wrong // else an error of her voice would be said for ever
            wrong = text
            DispatchQueue.main.asyncAfter(deadline: .now() + 120) { [weak self] in if self?.wrong == text { self?.wrong = "" } }
            if windows.all[line]?.name == "", new { _ = say(["Something went wrong.", "문제가 생겼어.", "問題が起きたわ。"], shown: [text, text, text], alarm: true) } // an app shows it itself
        case "fell":
            guard line == windows.front else { return }
            fell = message["text"] as? String ?? ""
            NotificationCenter.default.post(name: .lucyChanged, object: nil)
        default: handle(message)
        }
    }

    private func handle(_ message: [String: Any]) {
        let number = { (key: String) in message[key] as? Double ?? 0 }
        switch message["type"] as? String {
        case "show":
            let clip = message["clip"] as? String ?? "", kind = message["kind"] as? String ?? ""
            if (clip + kind).allSatisfy({ $0.isLetter }) { call("show('\(clip)','\(kind)',\(message["agents"] as? Bool == true))") }
        case "alarm": call("alarm()")
        case "chat":
            if message["text"] is String { wrong = "" }
            chat.answer(Int(number("id")), message["text"] as? String, message["error"] as? String, voiced: message["voiced"] as? Bool ?? false)
        case "chat_voice": chat.voice(talk: message["talk"] as? Bool ?? false, text: message["text"] as? String ?? "", colour: message["colour"] as? String ?? "", there: message["there"] as? Bool ?? true)
        case "chat_hearing": chat.hearing(message["text"] as? String ?? "")
        case "chat_said": if let text = message["text"] as? String, !text.isEmpty { chat.said(text) }
        case "chat_heard":
            let keep = message["keep"] as? Bool ?? false
            if keep, !chat.isOpen { chat.open(beside: box(window: window.frame), page: page) } // there is no other box to send it from
            chat.heard(message["text"] as? String ?? "", keep: keep)
        case "chat_about": chat.tell(title: message["title"] as? String ?? "", icons: message["icons"] as? [[String: Any]] ?? [])
        case "session_model":
            own = message["model"] as? String ?? ""
            NotificationCenter.default.post(name: .lucyChanged, object: nil)
        case "lip": call("lip(\(number("level")),\(number("wide")),\(number("round")))")
        case "show_order": call("show_(\(message["on"] as? Bool ?? false))")
        case "caption", "voicing": // the second: silent, talk; the rest: only voicing
            if let data = try? JSONSerialization.data(withJSONObject: [message["text"] as? String ?? "", (message["silent"] ?? message["talk"]) as? Bool ?? false, message["name"] as? String ?? "", message["state"] as? String ?? "", message["colour"] as? String ?? "", message["icons"] as? [[String: Any]] ?? [], message["alarm"] as? Bool ?? false, message["other"] as? [String] ?? []]), let list = String(data: data, encoding: .utf8) { call("\(message["type"] as? String ?? "")(...\(list))") }
        case "hearing":
            if let data = try? JSONSerialization.data(withJSONObject: [message["text"] as? String ?? ""]) { call("hears(...\(String(decoding: data, as: UTF8.self)))") }
        case "show_window": setVisible(true)
        case "hide": setVisible(false)
        case "eval": if let code = message["js"] as? String { web.evaluateJavaScript(code, completionHandler: nil) }
        default: break
        }
    }

    var onRenewed: () -> Void = { NSApp.terminate(nil) } // installed anew
    private(set) var hidden = false
    func setVisible(_ visible: Bool) {
        hidden = !visible
        if visible { window.orderFrontRegardless() } else { window.orderOut(nil) }
        drawWhenSeen()
        emit(["type": "visibility", "visible": visible && !locked])
        if !visible { chat.close() }
    }

    // While the Mac is locked she neither speaks nor listens nor moves, as if hidden. Talk that was on goes on after it.
    // A check locks it by itself: the lock of the Mac is not its own.
    private static let checked = CommandLine.arguments.last == "--unseen", lockOf = checked ? "app.lucyavatarlive.check.screenIs" : "com.apple.screenIs"
    private var locked = !checked && ((CGSessionCopyCurrentDictionary() as? [String: Any])?["CGSSessionScreenIsLocked"] as? Bool ?? false)
    @objc private func locks() { lock(true) }
    @objc private func unlocks() { lock(false) }
    private func lock(_ on: Bool) {
        guard on != locked else { return }
        if on, herVoice.talks(windows.front) { talk = Talk(alone: chat.isPrivate) }
        locked = on
        drawWhenSeen()
        emit(["type": "visibility", "visible": !hidden && !locked])
        if !on { goOn() }
    }

    private var inSight: Bool { !locked && window.isVisible && window.occlusionState.contains(.visible) }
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

    private func add(_ title: String, _ value: Any, _ action: Selector, to menu: NSMenu, on: Bool = false) {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: "")
        item.target = self
        item.representedObject = value
        item.state = on ? .on : .off
        menu.addItem(item)
    }

    // Near the lower edge of the screen macOS would cut it off and let it scroll: it goes up instead.
    private func open(_ menu: NSMenu, at point: NSPoint) {
        guard let window = web.window else { return }
        var top = window.convertPoint(toScreen: web.convert(point, to: nil))
        if let screen = (NSScreen.screens.first { $0.frame.contains(top) } ?? window.screen)?.visibleFrame { top.y = min(screen.maxY, max(top.y, screen.minY + menu.size.height + 4)) }
        menu.popUp(positioning: nil, at: top, in: nil)
    }

    private func submenu(_ title: String, of menu: NSMenu) -> NSMenu {
        let item = NSMenuItem(title: title, action: nil, keyEquivalent: ""), sub = NSMenu()
        item.submenu = sub
        menu.addItem(item)
        return sub
    }

    private var models: [[String: String]] = [], modelsOf = "", own = ""
    var askModels: (@escaping ([[String: String]]) -> Void) -> Void = { _ in }, askWords: ([String: Any], @escaping (String, String) -> Void) -> Void = { _, then in then("", "") }
    // A model that is no longer there gives way to that of the session.
    private var isThere: Bool { !chosen.isEmpty && (models.isEmpty || models.contains { Writer.key($0) == chosen }) }
    var writer: Writer { Writer(models: models, chosen: isThere ? chosen : "", session: "\(modelsOf)/\(own)", alone: windows.all[windows.front]?.name == "", effort: effort, lasts: UserDefaults.standard.dictionary(forKey: "lastModels") as? [String: String] ?? [:]) }

    func lookForModels() {
        emit(["type": "session_model"])
        askModels { [weak self] list in
            guard let self, !list.isEmpty else { return }
            models = list
            tellModel()
            NotificationCenter.default.post(name: .lucyChanged, object: nil)
        }
    }

    // What she tells the user herself. spoken, shown: in English, Korean and Japanese; shown: what her bubble says, if not the same.
    // With no program that could say it, it is a bubble without her voice. seen: only if she is in sight. Returns whether it was told.
    // alarm: it tells of something wrong, in a red bubble.
    func say(_ spoken: [String], shown: [String]? = nil, seen: Bool = false, alarm: Bool = false) -> Bool {
        guard !hidden, !locked, !seen || inSight else { return false }
        let at = ["Korean": 1, "Japanese": 2][UserDefaults.standard.string(forKey: "language") ?? ""] ?? 0
        if windows.all[windows.front] == nil { handle(["type": "caption", "text": (shown ?? spoken)[at], "silent": true, "alarm": alarm]) }
        else { emit(["type": "remark", "must": true, "english": spoken[0], "korean": spoken[1], "japanese": spoken[2], "shown": shown?[at] ?? "", "alarm": alarm]) }
        return true
    }

    // For the window of the app.
    var talking: Bool { windows.all[windows.front]?.last["voicing"]?["talk"] as? Bool ?? false }
    var attached: Bool { windows.all[windows.front].map { !$0.name.isEmpty } ?? false }
    var inChat: Bool { chat.isPrivate || !attached }
    var chatOpen: Bool { chat.isOpen }
    func press(_ button: String) { set(button, nil) }

    // Only the user ends Talk: when she goes to another app, or one starts again, it goes on there.
    private struct Talk { var alone: Bool } // alone: the user wanted it private
    private var talk: Talk? { didSet { chat.keeps = talk?.alone ?? false } }

    // The user takes her to an app, with the command there or with Talk.
    private func come(to line: Int32, session: (id: String, server: String)) {
        let same = windows.isHers(line) // from session to session of one app she says nothing
        windows.called = true
        windows.away = nil
        windows.session = session
        if !same { place = windows.app(line) } // else settle() may still have to say where she went by herself
        if wrong == asked { wrong = "" }
        chat.leave()
        if line != windows.front, herVoice.talks(windows.front) { talk = Talk(alone: false) }
        windows.front = line
        follow()
        herVoice.moved()
        goOn()
        if !same { windows.send(["type": "arrived"], to: line) }
    }

    // The command typed where she is: she is with no session, and Talk goes on in private.
    private func part() {
        if herVoice.talks(windows.front) { talk = Talk(alone: false) }
        (windows.called, windows.away, windows.session, windows.last) = (false, nil, ("", ""), nil)
        windows.front = windows.all.first { $0.value.name.isEmpty }?.key ?? 0
        follow()
        herVoice.moved()
        settle(left: false)
        goOn()
    }

    private func goOn() {
        guard !locked, talk != nil, let one = windows.all[windows.front], one.last["chat_voice"]?["there"] as? Bool == true else { return }
        talk = nil
        if !talking { windows.send(["type": "talk"], to: windows.front) }
    }

    // She went to another app by herself, and says where she is.
    private var place = "", settling: Timer?
    private let began = Date()
    private func settle(left: Bool) {
        let since = Date()
        settling?.invalidate()
        settling = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { [weak self] timer in
            guard let self, let one = windows.all[windows.front] else { return }
            let waited = Date().timeIntervalSince(since), there = one.last["chat_voice"]?["there"] as? Bool == true
            guard waited > 0.7, waited > 5 || there && (!left || windows.hasQuit) else { return } // goOn() is first
            guard Date().timeIntervalSince(began) > 10 else { return } // at first all apps come, in any order
            timer.invalidate()
            let was = place
            place = windows.app(windows.front)
            guard !was.isEmpty, place != was, !chat.isPrivate else { return }
            windows.send(["type": "arrived"], to: windows.front)
        }
    }

    // Also over an install, which starts this app again. Quit by the user, it begins anew.
    func keepTalk() {
        if attached { UserDefaults.standard.set(["app": windows.app(windows.front), "session": windows.session.id, "server": windows.session.server, "at": Date()], forKey: "with") }
        guard let now = herVoice.talks(windows.front) ? Talk(alone: chat.isPrivate) : talk else { return }
        UserDefaults.standard.set(["alone": now.alone, "at": Date()], forKey: "talk")
    }

    private func takeTalk() {
        let kept = UserDefaults.standard
        if let with = kept.dictionary(forKey: "with"), let app = with["app"] as? String, let at = with["at"] as? Date, Date().timeIntervalSince(at) < 60 {
            windows.away = (app, Date() + 10)
            windows.last = (app, with["session"] as? String ?? "", with["server"] as? String ?? "")
        }
        kept.removeObject(forKey: "with")
        if let was = kept.dictionary(forKey: "talk"), let at = was["at"] as? Date, Date().timeIntervalSince(at) < 60 {
            talk = Talk(alone: was["alone"] as? Bool ?? true)
            if talk?.alone == true { chat.begin() }
        }
        kept.removeObject(forKey: "talk")
    }

    private var noApp: String { windows.all.values.first { !$0.call.isEmpty }?.call ?? "I'm not in any session right now." }
    private var asked = "" // noApp as it was shown
    private var did: [(name: String, at: Date)] = [] // what she did by herself, until the private chat is told
    private static let lately = 180.0 // seconds of it that are told
    private(set) var wrong = "" // until Talk is pressed again or an answer comes
    private(set) var fell = "" // why the model chosen gave way to the usual one

    // The model chosen is asked again at once.
    func retryModel() {
        fell = ""
        tellModel()
    }

    // model: as Writer.key, or "" for the session's
    func chooseModel(_ model: String, _ effort: String) {
        UserDefaults.standard.set(model, forKey: "model")
        UserDefaults.standard.set(effort, forKey: "effort")
        let parts = model.split(separator: "/", maxSplits: 2, omittingEmptySubsequences: false).map(String.init)
        if parts.count == 3 { // kept for the next time its app or its provider is chosen: else the first model came back each time
            var lasts = UserDefaults.standard.dictionary(forKey: "lastModels") as? [String: String] ?? [:]
            (lasts[parts[0]], lasts["\(parts[0])/\(parts[1])"], lasts["effort " + model]) = (model, model, effort)
            UserDefaults.standard.set(lasts, forKey: "lastModels")
        }
        retryModel()
        NotificationCenter.default.post(name: .lucyChanged, object: nil)
    }

    private func showMenu(at point: NSPoint) {
        let menu = NSMenu()
        for (title, items) in actions.sorted(by: { $0.0.localizedCaseInsensitiveCompare($1.0) == .orderedAscending }) {
            let group = submenu(title, of: menu)
            for item in items { add(item[0], item[1], #selector(ask), to: group) }
        }
        if characters.count > 1 {
            menu.addItem(.separator())
            let list = submenu("Character", of: menu)
            for id in characters { add(id.capitalized, id, #selector(choose), to: list, on: id == character) }
        }
        open(menu, at: point)
    }

    @objc private func ask(_ item: NSMenuItem) { if let name = item.representedObject as? String { call("menu('\(name)')") } }

    // Whether she may use the microphone. If macOS has not asked the user yet, it does now, and again runs after the answer.
    private func mayListen(_ again: @escaping () -> Void) -> Bool {
        let allowed = AVCaptureDevice.authorizationStatus(for: .audio)
        if allowed == .notDetermined { // asked here: what listens would not wait for the answer
            AVCaptureDevice.requestAccess(for: .audio) { _ in DispatchQueue.main.async(execute: again) }
            return false
        }
        if [.denied, .restricted].contains(allowed) {
            wrong = "macOS does not let Lucy use the microphone: System Settings > Privacy & Security > Microphone"
            _ = say(["I cannot use the microphone.", "마이크를 쓸 수 없어.", "マイクが使えないわ。"], alarm: true)
            return false
        }
        return true
    }

    // From the buttons beside her, see buttons.js.
    private func set(_ name: String, _ value: Any?) {
        let kept = UserDefaults.standard, number = (value as? NSNumber)?.doubleValue ?? 0, word = value as? String ?? ""
        switch name {
        case "talk" where !attached:
            if let last = windows.last, let line = windows.all.first(where: { windows.app($0.key) == last.app && [last.session, ""].contains($0.value.session) })?.key {
                guard mayListen({ [weak self] in self?.set(name, value) }) else { return }
                talk = Talk(alone: false)
                come(to: line, session: (last.session, last.server))
                return
            }
            (asked, wrong) = (noApp, noApp)
            DispatchQueue.main.asyncAfter(deadline: .now() + 10) { [weak self] in
                guard let self, wrong == asked else { return }
                wrong = ""
                NotificationCenter.default.post(name: .lucyChanged, object: nil)
            }
            _ = say(["I'm not in any session right now. Attach me to one with the toggle command.", "지금은 어느 세션에도 없어. 토글 명령어로 세션에 붙여 줘.", "今はどのセッションにもいないわ。トグルコマンドでセッションにつないで。"], shown: [asked, asked, asked], alarm: true)
            NotificationCenter.default.post(name: .lucyChanged, object: nil)
            return
        case "talk", "private": // with the app, or with her alone; pressed for the other, it goes over there
            (wrong, talk) = ("", nil)
            if !talking, !mayListen({ [weak self] in self?.set(name, value) }) { return }
            let on = talking, alone = name == "private" || chat.pinned, ends = on && alone == inChat // kept in the chat, Talk is there too
            if !ends { if alone { chat.begin() } else { chat.leave() } }
            if ends || !on { emit(["type": "talk"]) }
        case "chat": if chat.isOpen { chat.close() } else { chat.open(beside: box(window: window.frame), page: page) }
        case "hide": setVisible(false)
        case "front": call("menu('front')")
        case "size": web.resize(to: usual * number); return // onSized tells
        case "volume": kept.set(number, forKey: "voiceVolume"); emit(["type": "voice_volume", "value": volume])
        case "fps": kept.set(Int(number), forKey: "frames"); call("quality({ rate: \(Int(number)) })")
        case "quality": kept.set(word, forKey: "quality"); call("quality('\(word)')")
        case "pause": kept.set(Int(number), forKey: "pause"); emit(["type": "voice_pause", "value": pause])
        case "speed":
            let value = min(1.2, max(0.8, number))
            kept.set(value, forKey: "speed")
            emit(["type": "voice_speed", "value": value])
        case "voice":
            if word == "off" || voiceModes.contains(word) {
                kept.set(word, forKey: "voice")
                if word != "off" { kept.set(word, forKey: "lastVoice") }
                voice = word
            }
            emit(voices)
        case "adaptive": kept.set(word, forKey: "adaptive"); emit(voices)
        case "translate": kept.set(number != 0, forKey: "translate"); emit(voices)
        default: break // "settings": the buttons come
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
        tellChat()
        let now: [String: Any] = ["fps": frames, "quality": quality, "pause": pause, "speed": speed, "volume": volume, "size": Double(box(window: window.frame).width / usual), "sizes": sizes, "voice": voice, "adaptive": adaptive, "translate": translate, "hide": windows.all[windows.front]?.hide ?? ""]
        if let data = try? JSONSerialization.data(withJSONObject: now), let text = String(data: data, encoding: .utf8) { call("settings(\(text))") }
    }

    @objc private func choose(_ item: NSMenuItem) {
        UserDefaults.standard.set(item.representedObject as? String, forKey: "character")
        load()
    }
}
