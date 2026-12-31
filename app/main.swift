import AppKit

signal(SIGPIPE, SIG_IGN)

if alone {
    // Held as long as the app runs. The one before it may just be leaving.
    let lock = Darwin.open(meeting + ".lock", O_CREAT | O_RDWR, 0o600)
    var tries = 0
    while flock(lock, LOCK_EX | LOCK_NB) != 0 {
        tries += 1
        if tries > 50 { exit(0) }
        usleep(100_000)
    }
    keepOldSettings()
} else if CommandLine.arguments.last == "one" {
    carry { startApp(pageFolder + "/../../..") }
}

let overlay = Overlay()
let desk = Desk(overlay)
NSApplication.shared.delegate = desk
NSApplication.shared.run()
