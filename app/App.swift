// LucyAvatarLive: its place in the Dock and its window. Only the user opens it, never a plugin.
import AppKit
import Combine
import ServiceManagement
import SwiftUI

// MARK: Starting

private func open(_ app: String, after seconds: Int = 0) {
    let program = Process()
    program.executableURL = URL(fileURLWithPath: "/bin/sh")
    program.arguments = ["-c", "sleep \(seconds); exec open -g \"$0\" --args --quiet", app]
    try? program.run()
}

// Before there was an app, the program had them.
func keepOldSettings() {
    let kept = UserDefaults.standard
    guard !kept.bool(forKey: "moved") else { return }
    for (key, value) in kept.persistentDomain(forName: "avatar-overlay") ?? [:] { kept.set(value, forKey: key) }
    kept.set(true, forKey: "moved")
}

// MARK: Dock and menus

final class Desk: NSObject, NSApplicationDelegate, NSMenuDelegate {
    private let overlay: Overlay
    private var settings: NSWindow?
    private let began = Date()
    private var company: Alone?
    private let connection = Connection()
    private let installer = Installer()

    init(_ overlay: Overlay) { self.overlay = overlay }

    func applicationDidFinishLaunching(_ notification: Notification) {
        overlay.applicationDidFinishLaunching(notification)
        let how = CommandLine.arguments.last
        guard alone, how != "--unseen" else { return }
        overlay.onRenewed = { [weak self] in if self?.installer.doing != "update" { self?.renew() } } // else once all of it is there
        installer.onUpdated = { [weak self] in
            UserDefaults.standard.set(true, forKey: "updated")
            self?.renew()
        }
        installer.updated = UserDefaults.standard.bool(forKey: "updated")
        UserDefaults.standard.set(false, forKey: "updated")
        installer.onLooked = { [weak self] in DispatchQueue.main.asyncAfter(deadline: .now() + 6) { self?.tellOfUpdate() } } // at the start she is not there yet
        installer.lookForUpdate()
        Timer.scheduledTimer(withTimeInterval: 3600, repeats: true) { [weak self, installer] _ in if installer.looked.timeIntervalSinceNow < -86400 { installer.lookForUpdate() } else { self?.tellOfUpdate() } }
        company = Alone()
        overlay.askModels = { then in
            askApps("--models", [:]) { told in then((try? JSONSerialization.jsonObject(with: Data(told.utf8))) as? [[String: String]] ?? []) }
        }
        overlay.askWords = { asked, then in
            askApps("--words", asked) { told in
                let got = (try? JSONSerialization.jsonObject(with: Data(told.utf8))) as? [String: String]
                then(got?["text"] ?? "", got == nil ? told : got?["error"] ?? "")
            }
        }
        NotificationCenter.default.addObserver(forName: .pluginsChanged, object: nil, queue: .main) { [overlay] _ in overlay.lookForModels() }
        NotificationCenter.default.addObserver(forName: .lucyChanged, object: nil, queue: .main) { [weak self] _ in self?.checkConnection(again: false) }
        overlay.lookForModels()
        let item = NSMenuItem(), menu = NSMenu(title: "LucyAvatarLive")
        menu.delegate = self
        item.submenu = menu
        NSApp.mainMenu?.insertItem(item, at: 0)
        let login = NSAppleEventManager.shared().currentAppleEvent?.paramDescriptor(forKeyword: keyAEPropData)?.enumCodeValue == keyAELaunchedAsLogInItem
        if installer.updated || (how != "--quiet" && !login) { showSettings() }
    }

    // Once for each new version.
    private func tellOfUpdate() {
        let kept = UserDefaults.standard, told = kept.integer(forKey: "told")
        guard let count = Int(installer.behind) else { return }
        if count < told || (count > told && overlay.say(["A new version is here. Open Lucy Avatar Live to update.", "새 버전이 나왔어. 루시 아바타 라이브에서 업데이트해.", "新しいバージョンが出たわ。ルーシーアバターライブで更新して。"], shown: ["A new version is here. Open LucyAvatarLive to update.", "새 버전이 나왔어. LucyAvatarLive에서 업데이트해.", "新しいバージョンが出たわ。LucyAvatarLiveで更新して。"], seen: true)) { kept.set(count, forKey: "told") }
    }

    private func renew() {
        open(Bundle.main.bundlePath, after: 1)
        NSApp.terminate(nil)
    }

    func applicationDidBecomeActive(_ notification: Notification) {
        guard company != nil else { return }
        overlay.lookForModels()
        checkConnection(again: true)
    }

    // Only while the user can see it: each time it asks the model.
    private func checkConnection(again: Bool) { if settings?.isVisible == true { connection.check(overlay.writer, again: again) } }

    // A click in the Dock.
    func applicationShouldHandleReopen(_ app: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if Date().timeIntervalSince(began) > 5 { showSettings() }
        return false
    }

    func applicationDockMenu(_ app: NSApplication) -> NSMenu? {
        let menu = NSMenu()
        add(overlay.hidden ? "Show Lucy" : "Hide Lucy", #selector(toggle), "", to: menu)
        return menu
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        add("Settings…", #selector(showSettings), ",", to: menu)
        add(overlay.hidden ? "Show Lucy" : "Hide Lucy", #selector(toggle), "", to: menu)
        menu.addItem(.separator())
        menu.addItem(withTitle: "Quit LucyAvatarLive", action: #selector(NSApplication.terminate), keyEquivalent: "q")
    }

    private func add(_ title: String, _ action: Selector, _ key: String, to menu: NSMenu) {
        let one = NSMenuItem(title: title, action: action, keyEquivalent: key)
        one.target = self
        menu.addItem(one)
    }

    @objc private func toggle() { overlay.setVisible(overlay.hidden) }

    @objc private func showSettings() {
        if settings == nil {
            let new = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 480, height: 100), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
            new.title = "LucyAvatarLive"
            let page = NSHostingView(rootView: SettingsView(installer: self.installer, lucy: Lucy(hidden: { [overlay] in overlay.hidden }, talking: { [overlay] in overlay.talking }, inChat: { [overlay] in overlay.inChat }, chatOpen: { [overlay] in overlay.chatOpen }, writer: { [overlay] in overlay.writer }, connection: { [connection] in connection.now },
                wrong: { [weak self] in [self?.overlay.wrong, self?.company?.wrong].compactMap { $0 }.first { !$0.isEmpty } ?? "" },
                toggle: { [overlay] in overlay.setVisible(overlay.hidden) },
                talk: { [overlay] in
                    if overlay.hidden { overlay.setVisible(true) }
                    overlay.press("talk")
                },
                privately: { [overlay] in
                    if overlay.hidden { overlay.setVisible(true) }
                    overlay.press("private")
                },
                openChat: { [overlay] in
                    if overlay.hidden { overlay.setVisible(true) }
                    overlay.press("chat")
                }, choose: { [overlay] in overlay.chooseModel($0, $1) }, check: { [overlay, connection] in
                    overlay.retryModel()
                    connection.check(overlay.writer, again: true, anew: true)
                }, fell: { [overlay] in overlay.fell })))
            page.sizingOptions = [.minSize, .maxSize] // as high as what is in it, as nothing scrolls
            new.contentView = page
            new.isReleasedWhenClosed = false
            new.center()
            new.setFrameAutosaveName("window")
            settings = new
        }
        NSApp.activate(ignoringOtherApps: true)
        settings?.makeKeyAndOrderFront(nil)
    }
}

// MARK: With no app

// Then a small program of her own takes the place of one: see apps/alone/.
final class Alone {
    private(set) var wrong = "" // why it did not start
    private var program: Process?, input: FileHandle?, tried = Date.distantPast

    init() {
        Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { [weak self] _ in self?.look() }
        NotificationCenter.default.addObserver(forName: .pluginsChanged, object: nil, queue: .main) { [weak self] _ in self?.stop() }
    }

    private func look() {
        if windows.all[windows.front]?.name.isEmpty == false {
            wrong = ""
            stop()
        } else if program == nil, windows.awaited == nil, Date().timeIntervalSince(tried) > 10 { start() }
    }

    private func stop() {
        try? input?.close()
        (program, input, tried) = (nil, nil, .distantPast)
    }

    private func start() {
        let new = Process(), into = Pipe(), errors = Pipe()
        new.executableURL = URL(fileURLWithPath: "/bin/bash")
        new.arguments = [(appRoot ?? "") + "/install.sh", "--alone"]
        (new.standardInput, new.standardOutput, new.standardError) = (into, FileHandle.nullDevice, errors)
        errors.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            if data.isEmpty { handle.readabilityHandler = nil }
            guard let last = String(decoding: data, as: UTF8.self).split(separator: "\n").last else { return }
            DispatchQueue.main.async { if self?.program === new { self?.wrong = String(last.prefix(300)) } }
        }
        new.terminationHandler = { [weak self] _ in DispatchQueue.main.async { if let self, self.program === new { (self.program, self.input) = (nil, nil) } } }
        (program, input, tried, wrong) = (new, into.fileHandleForWriting, Date(), "")
        do { try new.run() } catch { (program, input) = (nil, nil) }
    }
}

// Whether the model answers, and how soon: it is asked for a line as Lucy says them. One word comes much sooner, as most models think before a line.
final class Connection {
    struct Now { var good: Bool?, text = "Checking…" }
    private(set) var now = Now()
    private var asked = "", at = Date.distantPast

    // again: also the one asked before, if that failed or is long ago; anew: at any rate
    func check(_ writer: Writer, again: Bool, anew: Bool = false) {
        let one = [writer.app, writer.provider, writer.model, writer.effort].joined(separator: "/")
        guard !writer.app.isEmpty, !writer.models.isEmpty else { return }
        if one == asked, !anew { guard again, let good = now.good, !good || Date().timeIntervalSince(at) > 600 else { return } }
        let began = Date()
        (asked, at) = (one, began)
        if writer.chosen.isEmpty, !writer.provider.isEmpty, !writer.isKnown { return tell(Now(good: nil, text: "On the server of the session")) }
        tell(Now())
        var words: [String: Any] = ["app": writer.app, "variant": writer.effort]
        if !writer.model.isEmpty { words["model"] = ["providerID": writer.provider, "id": writer.model] }
        askApps("--words", words) { [weak self] told in
            guard let self, asked == one, at == began else { return }
            let got = (try? JSONSerialization.jsonObject(with: Data(told.utf8))) as? [String: String], good = got?["text"]?.isEmpty == false
            tell(good ? Now(good: true, text: String(format: "Connected · %.1f s", Date().timeIntervalSince(began))) : Now(good: false, text: got == nil ? told : got?["error"] ?? "No answer"))
        }
    }

    private func tell(_ new: Now) {
        now = new
        NotificationCenter.default.post(name: .lucyChanged, object: nil)
    }
}

// The last line of what `install.sh --models` or `--words` says: JSON, or what is wrong.
private func askApps(_ what: String, _ input: [String: Any], _ then: @escaping (String) -> Void) {
    let program = Process(), into = Pipe(), out = Pipe(), asked = (try? JSONSerialization.data(withJSONObject: input)) ?? Data()
    program.executableURL = URL(fileURLWithPath: "/bin/bash")
    program.arguments = [(appRoot ?? "") + "/install.sh", what]
    (program.standardInput, program.standardOutput, program.standardError) = (into, out, out)
    DispatchQueue.global().async {
        var told = ""
        do {
            try program.run()
            try? into.fileHandleForWriting.write(contentsOf: asked)
            try? into.fileHandleForWriting.close()
            told = String(decoding: out.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
        } catch { told = error.localizedDescription }
        let last = told.split(separator: "\n").last.map(String.init) ?? ""
        DispatchQueue.main.async { then(last) }
    }
}

extension Notification.Name { static let pluginsChanged = Notification.Name("pluginsChanged") }

// MARK: Settings

// What the window shows of her and can do.
struct Lucy {
    var hidden = { false }, talking = { false }, inChat = { false }, chatOpen = { false }, writer = { Writer() }, connection = { Connection.Now() }, wrong = { "" }
    var toggle = {}, talk = {}, privately = {}, openChat = {}, choose: (String, String) -> Void = { _, _ in }, check = {}, fell = { "" } // fell: why the model chosen gave way to the usual one
}

// One line of `install.sh --list`.
struct Supported: Identifiable {
    let id, name: String, found: Bool, state: String // "" or installed

    static func called(_ one: Windows.One) -> String {
        switch (one.models, one.name) {
        case (_, ""): return "Private chat"
        case ("claude", "Claude"): return "Claude (Mac app)"
        case ("claude", _): return "Claude Code in \(one.name)"
        case (_, "OpenCode"): return "OpenCode (Mac app)"
        default: return "OpenCode in \(one.name)"
        }
    }

    static func id(_ one: Windows.One) -> String { one.models == "claude" ? (["Claude", ""].contains(one.name) ? "claude-app" : "claude") : ["OpenCode", ""].contains(one.name) ? "desktop" : "cli" }
    private var connected: Bool { windows.all.values.contains { !$0.name.isEmpty && Supported.id($0) == id } }

    // What is shown under its name, and whether all is well.
    var now: (text: String, good: Bool) {
        if !found { return ("Not on this Mac", false) }
        if state.isEmpty { return ("Plugin not installed", false) }
        return (connected ? "Plugin installed · Connected" : "Plugin installed", true)
    }
}

// One line of `install.sh --parts`: what comes from elsewhere.
struct Part: Identifiable {
    let kind, name, what, size, path, state, note: String
    var id: String { kind + name }
    var there: Bool { !state.isEmpty }
    var good: Bool { state == "installed" }
    var missing: Bool { state.isEmpty }
}

final class Installer: ObservableObject {
    @Published var apps: [Supported] = []
    @Published var parts: [Part] = []
    @Published var doing: String? // the app at work, or voice
    @Published var line = ""
    @Published var wrong = ""
    @Published var tab = "Plugins"
    @Published var behind = "" // what `install.sh --behind` says; "": not known yet, "?": GitHub did not answer
    @Published var updated = false // just now
    private(set) var looked = Date()
    var onUpdated = {}, onLooked = {}
    var login: Bool {
        get { SMAppService.mainApp.status == .enabled }
        set {
            do { if newValue { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() } } catch { wrong = error.localizedDescription }
            objectWillChange.send()
        }
    }
    var echo: Bool {
        get { UserDefaults.standard.object(forKey: "echo") as? Bool ?? true }
        set {
            UserDefaults.standard.set(newValue, forKey: "echo")
            herVoice.tellEars()
            objectWillChange.send()
        }
    }
    private let script = (appRoot ?? "") + "/install.sh"

    func look() {
        read("--list") { [weak self] rows in self?.apps = rows.filter { $0.count == 4 }.map { Supported(id: $0[0], name: $0[1], found: !$0[2].isEmpty, state: $0[3]) } }
        read("--parts") { [weak self] rows in self?.parts = rows.filter { $0.count == 7 }.map { Part(kind: $0[0], name: $0[1], what: $0[2], size: $0[3], path: $0[4], state: $0[5], note: $0[6]) } }
    }

    private func read(_ what: String, _ then: @escaping ([[String]]) -> Void) {
        var text = ""
        run([what], heard: { text += $0 }) { _ in then(text.split(separator: "\n").map { $0.split(separator: "\t", omittingEmptySubsequences: false).map(String.init) }) }
    }

    func lookForUpdate() {
        var text = ""
        (looked, behind) = (Date(), "")
        run(["--behind"], heard: { text += $0 }) { [weak self] good in
            let told = good ? text.trimmingCharacters(in: .whitespacesAndNewlines) : "?"
            self?.behind = told
            NSApp.dockTile.badgeLabel = (Int(told) ?? 0) > 0 ? "1" : nil
            self?.onLooked()
        }
    }

    func change(_ id: String, _ arguments: [String], then: @escaping () -> Void = {}) {
        (doing, line, wrong) = (id, "", "")
        var last: [String] = []
        run(arguments, heard: { [weak self] text in
            let new = text.split(whereSeparator: \.isNewline).map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
            last = (last + new).suffix(6)
            self?.line = last.last ?? ""
        }) { [weak self] good in
            self?.doing = nil
            NotificationCenter.default.post(name: .pluginsChanged, object: nil)
            if !good { self?.wrong = last.joined(separator: "\n") }
            self?.look()
            if good { then() }
        }
    }

    private func run(_ arguments: [String], heard: @escaping (String) -> Void, then: @escaping (Bool) -> Void) {
        let program = Process(), out = Pipe()
        program.executableURL = URL(fileURLWithPath: "/bin/bash")
        program.arguments = [script] + arguments
        program.standardInput = FileHandle.nullDevice
        program.standardOutput = out
        program.standardError = out
        DispatchQueue.global().async {
            do { try program.run() } catch {
                DispatchQueue.main.async { heard(error.localizedDescription); then(false) }
                return
            }
            while true {
                let data = out.fileHandleForReading.availableData
                if data.isEmpty { break }
                DispatchQueue.main.async { heard(String(decoding: data, as: UTF8.self)) }
            }
            program.waitUntilExit()
            DispatchQueue.main.async { then(program.terminationStatus == 0) }
        }
    }
}

// The icon of an app on this Mac. In a terminal: with that of the terminal in its corner.
// A title too long for the button is drawn 7 points further left by AppKit, which takes the room before it: here it begins where the others do.
// Only a cell with a drawTitle of its own is asked for titleRect at all.
final class EvenCell: NSPopUpButtonCell {
    private func even(_ rect: NSRect) -> NSRect {
        let short = max(0, 12 - rect.minX)
        return NSRect(x: rect.minX + short, y: rect.minY, width: rect.width - short, height: rect.height)
    }
    override func titleRect(forBounds bounds: NSRect) -> NSRect { even(super.titleRect(forBounds: bounds)) }
    override func drawTitle(_ title: NSAttributedString, withFrame frame: NSRect, in controlView: NSView) -> NSRect { super.drawTitle(title, withFrame: even(frame), in: controlView) }
}
final class EvenPopUp: NSPopUpButton { override class var cellClass: AnyClass? { get { EvenCell.self } set {} } }

// A Picker is only as wide as what is chosen in it.
struct PopUp: NSViewRepresentable {
    let now: String, all: [(String, String)], chosen: (String) -> Void

    final class Taker: NSObject {
        var one: PopUp?
        @objc func take(_ button: NSPopUpButton) { if let one, one.all.indices.contains(button.indexOfSelectedItem) { one.chosen(one.all[button.indexOfSelectedItem].0) } }
    }

    func makeCoordinator() -> Taker { Taker() }
    func makeNSView(context: Context) -> NSPopUpButton {
        let button = EvenPopUp(frame: .zero, pullsDown: false)
        (button.target, button.action) = (context.coordinator, #selector(Taker.take))
        button.setContentHuggingPriority(.init(1), for: .horizontal)
        button.setContentCompressionResistancePriority(.init(1), for: .horizontal)
        return button
    }

    func updateNSView(_ button: NSPopUpButton, context: Context) {
        context.coordinator.one = self
        if button.itemArray.map(\.title) != all.map(\.1) {
            button.removeAllItems()
            for one in all { button.menu?.addItem(withTitle: one.1, action: nil, keyEquivalent: "") } // addItem(withTitle:) drops one of the same name
        }
        button.selectItem(at: all.firstIndex { $0.0 == now } ?? -1)
    }
}

struct AppIcon: View {
    let id: String, size: CGFloat

    var body: some View {
        let app = id.hasPrefix("claude") ? "Claude" : "OpenCode", cli = id == "cli" || id == "claude", there = place(app) != nil
        icon(there || !cli ? app : "Utilities/Terminal").frame(width: size, height: size).overlay(alignment: .bottomTrailing) {
            if cli, there { icon("Utilities/Terminal").frame(width: size * 0.5, height: size * 0.5).offset(x: size * 0.1, y: size * 0.06) }
        }
    }

    private func place(_ name: String) -> String? {
        ["/Applications", NSHomeDirectory() + "/Applications", "/System/Applications"].map { "\($0)/\(name).app" }.first { FileManager.default.fileExists(atPath: $0) }
            ?? ["OpenCode": "ai.opencode.desktop", "Claude": "com.anthropic.claudefordesktop"][name].flatMap { NSWorkspace.shared.urlForApplication(withBundleIdentifier: $0)?.path }
    }

    @ViewBuilder private func icon(_ name: String) -> some View {
        if let there = place(name) { Image(nsImage: NSWorkspace.shared.icon(forFile: there)).resizable().scaledToFit() } else {
            Image(systemName: "app.dashed").resizable().scaledToFit().padding(size * 0.1).foregroundStyle(.secondary)
        }
    }
}

struct SettingsView: View {
    @StateObject var installer = Installer()
    var lucy = Lucy()
    private let clock = Timer.publish(every: 1, on: .main, in: .default).autoconnect()

    var body: some View {
        VStack(spacing: 12) {
            Picker("", selection: $installer.tab) { ForEach(["Plugins", "Status"], id: \.self) { Text($0) } }.pickerStyle(.segmented).labelsHidden().frame(width: 220)
            ZStack(alignment: .top) { // both are laid out, so that the window keeps its size
                page("Plugins") {
                    banner
                    card("") { ForEach(installer.apps) { app in row(app).padding(.vertical, 6); if app.id != installer.apps.last?.id { Divider() } } }
                    card("Language model") { writer }
                    card("General") {
                        HStack { Text("Open at login"); Spacer(); Toggle("", isOn: $installer.login).toggleStyle(.switch).controlSize(.small).labelsHidden() }.padding(.vertical, 6)
                        Divider()
                        HStack {
                            VStack(alignment: .leading, spacing: 2) { Text("Echo cancellation"); Text("Removes this Mac's audio from the microphone during Talk.").font(.callout).foregroundStyle(.secondary) }
                            Spacer()
                            Toggle("", isOn: $installer.echo).toggleStyle(.switch).controlSize(.small).labelsHidden().disabled(!FileManager.default.isExecutableFile(atPath: pageFolder + "/ears"))
                        }.padding(.vertical, 6)
                        Divider()
                        update.padding(.vertical, 6)
                    }
                }
                page("Status") {
                    if installer.parts.contains(where: { $0.kind == "voice" && $0.missing }) {
                        card("") { line("Not all of the voice is installed", "5.5 GB to download. Runs on this Mac's GPU, with 5.5 GB of memory.", good: false, id: "voice") { Button("Install") { installer.change("voice", ["--only-voice"]) } }.padding(.vertical, 8) }
                    }
                    parts("voice", "Voice and Talk")
                    parts("avatar", "Avatar")
                    card("") {
                        line("Reinstall dependencies", "Freshly reinstalls everything under Voice and Talk above, except Hex.", good: false, id: "reinstall") { Button("Reinstall…") { reinstall() } }.padding(.vertical, 8)
                    }
                }
            }
            if !installer.wrong.isEmpty { Text(installer.wrong).font(.caption.monospaced()).foregroundStyle(.red).lineLimit(6).textSelection(.enabled).frame(maxWidth: .infinity, alignment: .leading) }
        }
        .padding(.horizontal, 20).padding(.vertical, 14)
        .frame(minWidth: 460, maxWidth: .infinity)
        .fixedSize(horizontal: false, vertical: true)
        .onAppear { installer.look() }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in if installer.doing == nil { installer.look() } }
        .onReceive(NotificationCenter.default.publisher(for: .lucyChanged)) { _ in installer.objectWillChange.send() }
        .onReceive(clock) { _ in installer.objectWillChange.send() } // what is connected changes
    }

    private var banner: some View {
        VStack(spacing: 6) {
            Text("To attach Lucy to a session, type there").font(.title3)
            HStack(spacing: 10) {
                Text("/lucy-avatar-toggle").font(.system(size: 34, weight: .bold, design: .monospaced)).lineLimit(1).minimumScaleFactor(0.5).textSelection(.enabled)
                Button {
                    NSPasteboard.general.clearContents()
                    NSPasteboard.general.setString("/lucy-avatar-toggle", forType: .string)
                } label: { Image(systemName: "doc.on.doc") }.help("Copy")
            }
            Text("Type it again to detach Lucy.").font(.callout).foregroundStyle(.secondary)
            HStack(spacing: 12) {
                big(lucy.hidden() ? "Show Lucy" : "Hide Lucy", "", lucy.hidden() ? "eye" : "eye.slash", lucy.hidden() ? Self.teal : Self.grey, lucy.toggle)
                big(withApp ? "Talk on" : "Talk off", attached ?? "Not with an app", withApp ? "mic.fill" : "mic.slash.fill", withApp ? Self.teal : Self.grey, app: attached == nil ? nil : windows.all[windows.front], lucy.talk)
                    .disabled(!canTalk && attached != nil).opacity(canTalk && attached != nil ? 1 : 0.35)
            }.padding(.top, 4)
            big(alone ? "Private talk on" : "Private talk off", "With Lucy alone, not with the app", alone ? "lock.fill" : "lock", alone ? Self.purple : Self.grey, wide: 392, lucy.privately)
                .disabled(!canTalk).opacity(canTalk ? 1 : 0.35).padding(.top, 4)
            Button {
                lucy.openChat()
                installer.objectWillChange.send()
            } label: { Label(lucy.chatOpen() ? "Close private chat log" : "Open private chat log", systemImage: "bubble.left.and.bubble.right") }
                .padding(.top, 2)
            if !wrong.isEmpty {
                Label(wrong, systemImage: "exclamationmark.triangle.fill").font(.callout).foregroundStyle(Color(red: 0.93, green: 0.36, blue: 0.36)).lineLimit(5).fixedSize(horizontal: false, vertical: true).textSelection(.enabled).padding(.top, 4)
            }
        }
        .multilineTextAlignment(.center)
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity)
    }

    private static let teal = Color(red: 0.05, green: 0.54, blue: 0.48), grey = Color(white: 0.42), purple = Color(red: 0.47, green: 0.33, blue: 0.75)
    private var attached: String? { windows.all[windows.front].flatMap { $0.name.isEmpty ? nil : Supported.called($0) } }
    private var withApp: Bool { lucy.talking() && !lucy.inChat() }
    private var alone: Bool { lucy.talking() && lucy.inChat() }
    @ViewBuilder private var writer: some View {
        let now = lucy.writer(), link = lucy.connection(), its = now.models.filter { $0["app"] == now.app }, ofSession = now.chosen.isEmpty
        let ofProvider = its.filter { $0["providerID"] == now.provider }
        let fell = lucy.fell(), good = fell.isEmpty ? link.good : false
        VStack(spacing: 4) {
            pick("App", ofSession ? "" : now.app, [("", now.usual)] + unique(now.models, "app", "appName")) { app in
                let model = app.isEmpty ? "" : now.last(app)
                lucy.choose(model, now.effort(of: model))
            }
            pick("Provider", now.provider, ofSession ? [(now.provider, now.providerName)] : unique(its, "providerID", "provider")) { provider in
                let model = now.last("\(now.app)/\(provider)")
                lucy.choose(model, now.effort(of: model))
            }
            pick("Model", now.chosen, ofSession ? [("", now.modelName)] : ofProvider.map { one in
                let name = one["name"] ?? "", twice = ofProvider.filter { $0["name"] == name }.count > 1
                return (Writer.key(one), twice ? "\(name) (\(one["id"] ?? ""))" : name)
            }) { lucy.choose($0, now.effort(of: $0)) }
            pick("Reasoning", now.reasoning, now.efforts.isEmpty ? [("", "None")] : now.efforts.map { ($0, $0.capitalized) }) { lucy.choose(now.chosen, $0) }
            HStack(alignment: .firstTextBaseline) {
                Text("Connection")
                Spacer()
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Circle().fill(good.map { $0 ? Color.green : .red } ?? .gray).frame(width: 8, height: 8)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(fell.isEmpty ? link.text : fell).foregroundStyle(good.map { $0 ? Color.green : .red } ?? .secondary).lineLimit(4).fixedSize(horizontal: false, vertical: true).textSelection(.enabled)
                        if !ofSession, good == false { Text("Falls back to \(now.usual)").font(.caption).foregroundStyle(.secondary) }
                    }
                    Spacer(minLength: 4)
                    Button("Check", action: lucy.check).controlSize(.small).disabled(link.good == nil).help("Asks the model for one line: how long its answer takes")
                }.padding(.leading, 12).frame(width: 230, alignment: .leading).frame(minHeight: 24)
            }
        }.padding(.vertical, 6)
    }

    private func unique(_ list: [[String: String]], _ id: String, _ name: String) -> [(String, String)] {
        var seen = Set<String>()
        return list.filter { seen.insert($0[id] ?? "").inserted }.map { ($0[id] ?? "", $0[name] ?? "") }
    }

    private func pick(_ title: String, _ now: String, _ all: [(String, String)], _ chosen: @escaping (String) -> Void) -> some View {
        HStack {
            Text(title)
            Spacer()
            if all.count < 2 { Text(all.first?.1 ?? "").foregroundStyle(.secondary).lineLimit(1).padding(.leading, 12).frame(width: 230, height: 24, alignment: .leading) }
            else { PopUp(now: now, all: all, chosen: chosen).frame(width: 230, height: 24) }
        }
    }
    private var voiceThere: Bool { installer.parts.isEmpty || !installer.parts.contains { $0.kind == "voice" && $0.missing } }
    private var canTalk: Bool { windows.all[windows.front] != nil && voiceThere }
    private var wrong: String { voiceThere ? lucy.wrong() : "Talk needs the voice: see Status" }

    private func big(_ title: String, _ under: String, _ icon: String, _ colour: Color, wide: CGFloat = 190, app: Windows.One? = nil, _ act: @escaping () -> Void) -> some View {
        Button {
            act()
            installer.objectWillChange.send()
        } label: {
            VStack(spacing: 1) {
                Label(title, systemImage: icon).font(.title3.weight(.semibold))
                if !under.isEmpty {
                    HStack(spacing: 5) {
                        if let app {
                            Circle().fill(Color(red: 0.35, green: 0.95, blue: 0.45)).frame(width: 8, height: 8)
                            AppIcon(id: Supported.id(app), size: 18)
                        }
                        Text(under).font(.callout).opacity(0.9).lineLimit(1)
                    }
                }
            }.foregroundStyle(.white).frame(width: wide, height: 54).background(colour, in: RoundedRectangle(cornerRadius: 10)).contentShape(Rectangle())
        }.buttonStyle(.plain)
    }

    @ViewBuilder private var update: some View {
        if let count = Int(installer.behind), count > 0 {
            line("Update available", "\(count) commit\(count == 1 ? "" : "s") behind. Takes about a minute.", good: false, id: "update") {
                Button("Update") { installer.change("update", ["--update"], then: installer.onUpdated) }.buttonStyle(.borderedProminent)
            }
        } else if installer.updated {
            line("Updated", "Now press Reload for Lucy in OpenCode, begin a new session in Claude, and start the CLIs again.", good: true, id: "update") {}
        } else if installer.behind == "own" {
            line("Updates", "Off: this copy was built from your own files.", good: false, id: "update") {}
        } else {
            line("Updates", ["": "Checking…", "?": "GitHub did not answer"][installer.behind] ?? "Up to date", good: installer.behind == "0", id: "update") {
                Button("Check") { installer.lookForUpdate() }.disabled(installer.behind.isEmpty)
            }
        }
    }

    private func reinstall() {
        let ask = NSAlert()
        ask.messageText = "Reinstall dependencies?"
        ask.informativeText = "Everything under Voice and Talk, except Hex, is downloaded again: about 5.5 GB. Lucy has no voice until it is done."
        ask.addButton(withTitle: "Reinstall")
        ask.addButton(withTitle: "Cancel")
        if ask.runModal() == .alertFirstButtonReturn { installer.change("reinstall", ["--reinstall"]) }
    }

    private func page(_ name: String, @ViewBuilder _ inside: () -> some View) -> some View {
        let shown = installer.tab == name
        return VStack(spacing: 14) { inside() }.opacity(shown ? 1 : 0).allowsHitTesting(shown).disabled(!shown).accessibilityHidden(!shown)
    }

    private func card(_ title: String, @ViewBuilder _ rows: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            if !title.isEmpty { Text(title).font(.headline) }
            VStack(spacing: 0) { rows() }.padding(.horizontal, 12).background(Color.primary.opacity(0.05), in: RoundedRectangle(cornerRadius: 10))
        }
    }

    private func parts(_ kind: String, _ title: String) -> some View {
        let these = installer.parts.filter { $0.kind == kind }
        return card(title) {
            ForEach(these) { part in
                HStack(spacing: 10) {
                    Image(systemName: part.good ? "checkmark.circle.fill" : "xmark.circle").foregroundStyle(part.good ? Color.green : .red)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(part.name)
                        if part.there, !part.note.isEmpty { Text(part.note).font(.caption).foregroundStyle(part.good ? Color.secondary : .red).fixedSize(horizontal: false, vertical: true) }
                        if part.there { Text((part.path as NSString).abbreviatingWithTildeInPath).font(.caption).foregroundStyle(.secondary).lineLimit(2).truncationMode(.middle).fixedSize(horizontal: false, vertical: true) }
                    }.help(part.what)
                    Spacer(minLength: 8)
                    Text(part.there ? part.size : "Not installed").font(.callout).foregroundStyle(.secondary).fixedSize()
                    Button { NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: part.path)]) } label: { Image(systemName: "folder") }.buttonStyle(.borderless).help(part.path).opacity(part.there ? 1 : 0).disabled(!part.there)
                }
                .padding(.vertical, 7)
                if part.id != these.last?.id { Divider() }
            }
        }
    }

    private func row(_ app: Supported) -> some View {
        let now = app.now
        return line(app.name, now.text, good: now.good, id: app.id, icon: true) {
            if !app.state.isEmpty { Button("Remove") { installer.change(app.id, ["--remove", app.id]) } }
            else if app.found { Button("Install") { installer.change(app.id, ["--add", app.id]) } }
        }
    }

    private func line(_ title: String, _ text: String, good: Bool, id: String, icon: Bool = false, @ViewBuilder buttons: () -> some View) -> some View {
        HStack(spacing: 10) {
            if icon { AppIcon(id: id, size: 34) }
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                Text(installer.doing == id ? installer.line : text).font(.callout).foregroundStyle(good ? Color.green : .secondary).fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 8)
            if installer.doing == id { ProgressView().controlSize(.small) } else { HStack { buttons() }.fixedSize().disabled(installer.doing != nil) }
        }
    }
}
