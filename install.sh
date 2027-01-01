#!/usr/bin/env bash
# Installs Lucy Avatar into the apps you choose. Run it again after every change.
#   (nothing)      asks which apps and whether to add the voice, then builds and installs
#   --apps LIST    for these, without asking: desktop, cli, claude, claude-app, or several as desktop,claude
#   --voice        with the voice, without asking: about 5.5 GB
#   --no-voice     without the voice, without asking
#   --build        only the app with the 3D avatar; a running one starts again by itself
#   --list         what is installed, for the settings of the app: id, name, "found", "installed"
#   --parts        what comes from elsewhere, for the settings of the app: voice or avatar, name, what for, size, path, "installed" or "unfinished", a note
#   --alone        runs Lucy without an app, for LucyAvatarLive; ends with its input
#   --models, --words   the models of the apps, and words from one of them, for LucyAvatarLive, see apps/alone/ask.mjs
#   --add APP, --remove APP, --only-voice   one thing alone, for the settings of the app
#   --reinstall    downloads all of the voice again, but for Hex; if that fails, what was there comes back
#   --behind       how many commits the app is behind GitHub, for its window: a number, or "own" if it was not built from there
#   --update       gets the newest from GitHub and installs it, for what is installed now
#   --model        makes characters/lucy/lucy.vrm again, see avatar/README.md
#   --config DIR   the folder with OpenCode's settings, if it is not the usual one
set -Eeuo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
ID=opencode-lucy-avatar
APP=LucyAvatarLive
# The app holds a copy of this script and of all it needs, so that it runs without the folder it was built in.
case "$HERE" in
    *.app/Contents/Resources) INSIDE=yes THE_APP="${HERE%/Contents/Resources}" BUILD="$HERE/build" ;;
    *)
        INSIDE="" THE_APP="/Applications/$APP.app" BUILD="$HERE/local/build"
        [ -w /Applications ] || THE_APP="$HOME/Applications/$APP.app" ;;
esac
INSTALLED="$THE_APP/Contents/Resources"
LOCAL="$HOME/Library/Application Support/$APP" # what is downloaded and kept
VOICE="$LOCAL/voice"
LOG="$LOCAL/install.log"
REPO=leehyeonbeen/lucy-avatar-live
VOICE_MODEL="mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"
VAD_MODEL="mlx-community/silero-vad"
VOICE_VERSION=a6eb4f68e4b056f1215157bb696209bc82a6db48
UV_VERSION=0.11.21
VAD_VERSION=7bc17f22d3c0451bd3a6cd71e759b009271ff49a
# A new Mac has Homebrew, but its terminal may not know where.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.opencode/bin:/Applications/Hex.app/Contents/MacOS:$HOME/Applications/Hex.app/Contents/MacOS"
PATH="$PATH:$HOME/.claude/local:$HOME/.bun/bin"
NODE_HOME=""
# shellcheck disable=SC1091
[ -z "$INSIDE" ] || . "$HERE/terminal.sh"
# shellcheck disable=SC1091
. "$HERE/apps/common/node.sh"
[ "${NODE:-node}" = node ] || PATH="$(dirname "$NODE"):$PATH"
node_home() { node -p 'require("path").dirname(process.execPath)' 2>/dev/null || true; }

bold="" dim="" green="" red="" plain=""
if [ -t 1 ]; then bold=$'\033[1m' dim=$'\033[2m' green=$'\033[32m' red=$'\033[31m' plain=$'\033[0m'; fi

step=0 steps=4
step() { step=$((step + 1)); printf '\n%s%s of %s  %s%s\n' "$bold" "$step" "$steps" "$1" "$plain"; }
about() { printf '        %s\n' "$@"; }
part() { printf '        %-16s%-41s%s%s%s\n' "$1" "$2" "$dim" "$3" "$plain"; } # name, what it is for, whether it is there
line() { printf '%s%s%s  %s  %s\n' "$dim" "$(date +%T)" "$plain" "$1" "$2"; }
ok() { line "${green}✓${plain}" "$1"; }
fail() { printf '\n%s✗ %s%s\n' "$red" "$1" "$plain" >&2; [ $# -eq 1 ] || printf '  %s\n' "${@:2}" >&2; exit 1; }
# Not in $(...) and the like: what fails there is often meant to.
trap '[ "$BASH_SUBSHELL" -gt 0 ] || fail "The installer stopped at line $LINENO: $BASH_COMMAND" "All it did is in $LOG"' ERR

# Runs a command, with all it says in the log.
work() { # WHAT COMMAND...
    local what=$1 began=$SECONDS from
    shift
    echo "== $(date +%T) $what: $*" >> "$LOG"
    from=$(wc -l < "$LOG")
    line "…" "$what"
    if ! "$@" >> "$LOG" 2>&1 < /dev/null; then # a question in the log would wait for ever
        tail -n "+$((from + 1))" "$LOG" | tail -n 8 | sed 's/^/             /' >&2
        fail "This did not work: $what" "The lines above say why; all of it is in $LOG" "You can run ./install.sh again: it goes on from here."
    fi
    if [ -t 1 ]; then printf '\033[1A\033[K'; fi
    ok "$what$dim  $((SECONDS - began)) s$plain"
}
quoted() { printf "'"; printf %s "$1" | sed "s/'/'\\\\''/g"; printf "'"; } # as a shell reads it
within() { (cd "$1" && shift && "$@"); }

job="" # what runs in counted()
# Runs a command and tells how much has come into a folder meanwhile.
counted() { # FOLDER MB COMMAND...
    local folder=$1 all=$2 before now shown=-1 code=0
    shift 2
    mkdir -p "$folder"
    before=$(du -sm "$folder" | cut -f1)
    "$@" &
    job=$!
    trap 'pkill -P "$job" 2>/dev/null; kill "$job" 2>/dev/null; exit 130' INT # its children first: they would go on without it
    while kill -0 "$job" 2>/dev/null; do
        sleep 1
        now=$(($(du -sm "$folder" | cut -f1) - before))
        if [ -t 3 ]; then printf '\r             %d of about %d MB ' "$now" "$all" >&3
        elif [ $((now * 10 / all)) -gt "$shown" ]; then shown=$((now * 10 / all)); echo "             $now of about $all MB" >&3; fi
    done
    trap - INT
    if [ -t 3 ]; then printf '\r\033[K' >&3; fi
    wait "$job" || code=$?
    job=""
    return "$code"
}
exec 3>&1

voice=ask only="" config="" apps=ask
while [ $# -gt 0 ]; do
    case "$1" in
        --voice) voice=yes ;;
        --no-voice) voice=no ;;
        --build | --model | --list | --parts | --only-voice | --reinstall | --alone | --models | --words | --behind | --update) only=$1 ;;
        --add | --remove) [ $# -ge 2 ] || fail "$1 needs an app, such as desktop"; only=$1; apps=$2; shift ;;
        --apps) [ $# -ge 2 ] || fail "--apps needs a list, such as desktop,claude"; apps=$2; shift ;;
        --config) [ $# -ge 2 ] && [ -d "$2" ] || fail "--config needs a folder that is there"; config=$2; shift ;;
        -h | --help) sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        *) fail "There is no option $1" "./install.sh --help lists them" ;;
    esac
    shift
done

# WHAT IS NEEDED, WHAT IS THERE
older() { [ "$(printf '%s\n' "$1" "$2" | sort -V | head -1)" != "$1" ]; }

missing=()
need() { command -v "$1" >/dev/null 2>&1 || missing+=("  $2"); }
checked() {
    [ ${#missing[@]} -gt 0 ] || return 0
    command -v brew >/dev/null 2>&1 || missing=("  Homebrew, which installs the rest: see https://brew.sh" "${missing[@]}")
    fail "Something is missing on this Mac" "Copy these lines into the terminal one by one, then run ./install.sh again:" "${missing[@]}"
}

# The 3D avatar

get_three() {
    npm_config_cache="$HERE/local/.cache/npm" work "Download three.js, the 3D library (40 MB)" within "$HERE/avatar/page" npm ci --include=optional --no-audit --no-fund
    rm -rf "$HERE/local/.cache/npm"
}

build_avatar() {
    [ "$(uname)" = Darwin ] || fail "Lucy Avatar needs a Mac"
    ! older 13 "$(sw_vers -productVersion)" || fail "Lucy Avatar needs macOS 13 or later" "This Mac has $(sw_vers -productVersion)"
    # /usr/bin/swiftc is there without the tools too.
    { xcode-select -p && xcrun --find swiftc; } >/dev/null 2>&1 || missing+=("  xcode-select --install")
    need node "brew install node"
    checked
    ! older 18 "$(node -p process.versions.node)" || fail "Node is too old: $(node -v)" "Lucy Avatar needs Node 18 or later: brew install node, or brew upgrade node"
    ls "$HERE"/characters/*/*.vrm >/dev/null 2>&1 || fail "The 3D model file is missing" "Restore it with: git checkout -- characters/lucy"
    mkdir -p "$BUILD"
    local page="$HERE/avatar/page"
    if [ ! -d "$page/node_modules" ] || [ "$page/package-lock.json" -nt "$page/node_modules/.package-lock.json" ]; then
        get_three
    fi
    rm -f "$BUILD"/characters/*.js
    work "Build the 3D model and motions" within "$page" node build.mjs "$BUILD"
    node -p 'require(process.argv[1]).version' "$page/node_modules/three/package.json" > "$BUILD/three-version"
    work "Build the plugin for OpenCode (CLI)" within "$HERE" "$page/node_modules/.bin/esbuild" "$HERE/apps/opencode-cli/tui.js" --bundle --format=esm --platform=node --target=esnext '--external:@opencode/*' '--external:@opentui/*' --external:solid-js --log-level=warning --outfile="$BUILD/tui.js"
    copy_alone
    # OpenCode refuses a plugin with a file over 2 MiB.
    if [ ! -x "$BUILD/avatar-overlay" ] || [ -n "$(find "$HERE/avatar/Overlay.swift" "$HERE/app" -newer "$BUILD/avatar-overlay")" ]; then
        work "Build $APP" swiftc -O "$HERE/avatar/Overlay.swift" "$HERE"/app/*.swift -o "$BUILD/avatar-overlay.new"
        mv "$BUILD/avatar-overlay.new" "$BUILD/avatar-overlay"
    fi
    # Talk needs macOS 15, and older ones cannot build this.
    if older 15 "$(sw_vers -productVersion)"; then rm -f "$BUILD/ears"
    elif [ ! -x "$BUILD/ears" ] || [ "$HERE/avatar/Ears.swift" -nt "$BUILD/ears" ]; then
        # Without it Talk listens with the plain microphone, so this may fail.
        echo "== $(date +%T) Build the microphone for Talk" >> "$LOG"
        if swiftc -O "$HERE/avatar/Ears.swift" -o "$BUILD/ears.new" >> "$LOG" 2>&1 < /dev/null; then
            mv "$BUILD/ears.new" "$BUILD/ears"
            ok "Build the microphone for Talk"
        else
            rm -f "$BUILD/ears" "$BUILD/ears.new"
            line "-" "The microphone for Talk was not built: Lucy cannot be interrupted while speaking. Why is in $LOG"
        fi
    fi
    make_app
}

# The Dock starts the app without what a terminal knows.
of_terminal() {
    local one
    [ -z "$config" ] || OPENCODE_CONFIG_DIR=$(cd "$config" && pwd)
    printf 'PATH="$PATH":%s\nNODE_HOME=%s\n' "$(quoted "$PATH")" "$(quoted "$(node_home)")"
    for one in OPENCODE_CONFIG_DIR XDG_CONFIG_HOME CLAUDE_CONFIG_DIR; do
        [ -z "${!one:-}" ] || printf '[ -n "${%s:-}" ] || export %s=%s\n' "$one" "$one" "$(quoted "${!one}")"
    done
}

# The commit on GitHub this is, or nothing if it was changed here.
from_github() {
    [ -e "$HERE/.git" ] && [ -z "$(git -C "$HERE" status --porcelain 2>/dev/null)" ] || return 0
    if git -C "$HERE" merge-base --is-ancestor HEAD origin/main 2>/dev/null; then git -C "$HERE" rev-parse HEAD; fi
}

make_app() {
    local new="$HERE/local/$APP.new" inside
    inside="$new/Contents/Resources"
    rm -rf "$new" "$BUILD/$APP.app"
    mkdir -p "$new/Contents/MacOS" "$inside" "$(dirname "$THE_APP")"
    cp "$BUILD/avatar-overlay" "$new/Contents/MacOS/$APP" # its new date tells the running one to start again
    cp "$HERE/app/Info.plist" "$new/Contents/"
    cp "$HERE/app/icon.icns" "$HERE/install.sh" "$HERE/README.md" "$inside/"
    cp -R "$HERE/apps" "$HERE/characters" "$BUILD" "$inside/"
    of_terminal > "$inside/terminal.sh"
    from_github > "$inside/commit"
    find "$inside" \( -name .DS_Store -o -name __pycache__ \) -prune -exec rm -rf {} +
    xattr -cr "$new" # what the Finder adds to a download would be refused
    # Known by its name alone, or macOS would ask for the microphone again after each build.
    codesign --force --sign - -r="designated => identifier \"$(plutil -extract CFBundleIdentifier raw "$new/Contents/Info.plist")\"" "$new" >> "$LOG" 2>&1
    rm -rf "${THE_APP:?}"
    mv "$new" "$THE_APP"
    ok "Installed $THE_APP"
}

# The 3D model file

make_model() {
    local from="$HERE/local/lucy" fbx blender
    fbx=$(ls "$from"/source/*.fbx 2>/dev/null | head -1 || true)
    [ -n "$fbx" ] && [ -d "$from/textures" ] && [ -f "$from/hands.vrm" ] || fail "Two downloads are missing" "Put those named in avatar/README.md into $from first"
    need uv "brew install uv"
    checked
    export UV_CACHE_DIR="$HERE/local/.cache/uv"
    if [ ! -f "$from/parts.npz" ]; then
        blender=$(command -v blender || true)
        [ -n "$blender" ] || blender=/Applications/Blender.app/Contents/MacOS/Blender
        [ -x "$blender" ] || fail "Blender is missing" "brew install --cask blender"
        (cd "$from" && "$blender" -b --factory-startup -P "$HERE/tools/export_parts.py" -- "$fbx" parts.npz | grep parts)
    fi
    (cd "$from" && uv run --quiet --no-project --python 3.12 --with numpy==2.5.5 --with pillow==13.0.0 python "$HERE/tools/build_rig.py" . | tail -1)
    mv "$from/lucy.vrm" "$HERE/characters/lucy/lucy.vrm"
    rm -rf "$UV_CACHE_DIR"
    ok "Made characters/lucy/lucy.vrm"
}

# The voice

there() { if "${@:2}" >/dev/null 2>&1; then echo "installed"; else echo "$1"; fi; } # WHAT IS TOLD IF NOT, TEST
downloaded() { ls "$VOICE/.cache/huggingface/hub/models--${1/\//--}"/snapshots/*/model.safetensors >/dev/null 2>&1; }

about_voice() {
    local memory=$(($(sysctl -n hw.memsize) / 1073741824))
    about "With it, Lucy reads answers aloud, and you can speak instead of typing." \
        "Without it, all else works." "" \
        "The voice is made by the GPU of this Mac, not in the cloud." \
        "Memory:   5.5 GB while it runs, shared by GPU and CPU. This Mac has $memory GB." \
        "Download: 5.5 GB, all of it now:" ""
    part "Qwen3-TTS 1.7B" "turns text into speech" "$(there "4.2 GB" downloaded "$VOICE_MODEL")"
    part "Silero VAD" "notices when you stop talking" "$(there "2 MB" downloaded "$VAD_MODEL")"
    part "mlx-audio" "runs these two models, with Python" "$(there "1.2 GB" test -x "$VOICE/.venv/bin/hf")"
    part "uv" "installs that Python" "$(there "20 MB" test -x "$VOICE/bin/uv")"
    part "Hex" "turns what you say into text, for Talk" "$(there "to install" command -v hex)"
    echo
}

get_model() { # NAME VERSION
    # Both are public. A token of the user that has run out would be refused.
    HF_HUB_DISABLE_IMPLICIT_TOKEN=1 HF_HUB_OFFLINE=0 python -m huggingface_hub.cli.hf download "$1" --revision "$2" || return 1 # set -e does not count within work()
    # The voice asks for "main", without the network.
    mkdir -p "$HF_HOME/hub/models--${1/\//--}/refs"
    printf %s "$2" > "$HF_HOME/hub/models--${1/\//--}/refs/main"
}

get_uv() { curl -LsSf "https://astral.sh/uv/$UV_VERSION/install.sh" | UV_UNMANAGED_INSTALL="$VOICE/bin" sh; }

prepare_voice() {
    mkdir -p "$VOICE"
    cat > "$VOICE/env.sh" <<ENV
# Source this first. Keeps every cache and model inside this folder, and other Pythons out.
unset PYTHONHOME PYTHONPATH UV_PYTHON UV_PYTHON_PREFERENCE UV_NO_MANAGED_PYTHON UV_PROJECT_ENVIRONMENT
export VOICE_HOME=$(quoted "$VOICE")
export UV_CACHE_DIR="\$VOICE_HOME/.cache/uv"
export UV_PYTHON_INSTALL_DIR="\$VOICE_HOME/.python"
export HF_HOME="\$VOICE_HOME/.cache/huggingface"
export VIRTUAL_ENV="\$VOICE_HOME/.venv"
export PATH="\$VIRTUAL_ENV/bin:\$VOICE_HOME/bin:\$PATH"
ENV
    # For trying the voice alone: speak "Hello there."
    cat > "$VOICE/speak" <<SPEAK
#!/bin/sh
. $(quoted "$VOICE/env.sh")
export HF_HUB_OFFLINE=1 PYTHONDONTWRITEBYTECODE=1
exec python $(quoted "$INSTALLED/apps/common/speak.py") "\$@" >/dev/null 2>&1
SPEAK
    chmod +x "$VOICE/speak"
    # shellcheck disable=SC1091
    . "$VOICE/env.sh"
    [ -x "$VOICE/bin/uv" ] || work "Get uv" get_uv
    # Not this folder's own, or it no longer runs as the folder was moved. What is installed in it stays.
    "$VIRTUAL_ENV/bin/python" -c 'import os, sys; sys.exit(not os.path.realpath(sys.executable).startswith(os.path.realpath(os.environ["UV_PYTHON_INSTALL_DIR"]) + "/"))' 2>/dev/null || work "Install Python 3.12" uv venv --allow-existing --managed-python --python 3.12 "$VIRTUAL_ENV"
}

no_voice() { # Tells why this Mac cannot have it, or nothing.
    local free want=0
    [ "$(uname -m)" = arm64 ] || { echo "The voice needs a Mac with an Apple chip (M1 or later)."; return; }
    ! older 15 "$(sw_vers -productVersion)" || { echo "The voice needs macOS 15 or later. This Mac has $(sw_vers -productVersion)."; return; }
    [ -d "$VOICE/.venv" ] || want=$((want + 1500))
    downloaded "$VOICE_MODEL" || want=$((want + 4500))
    free=$(df -Pm "$LOCAL" | awk 'NR == 2 { print $4 }')
    [ "$free" -ge "$want" ] || echo "The voice needs $((want / 1000)) GB on this disk, and $((free / 1000)) GB are free."
}

install_voice() {
    local why
    why=$(no_voice)
    [ -z "$why" ] || fail "$why" "To install without the voice: ./install.sh --no-voice"
    if command -v brew >/dev/null 2>&1; then
        command -v hex >/dev/null 2>&1 || work "Install Hex" brew install --cask anomalyco/tap/hex
    fi
    need hex "brew install --cask anomalyco/tap/hex"
    checked
    prepare_voice
    work "Install mlx-audio" uv pip install -r "$HERE/apps/common/requirements.txt"
    rm -rf "$UV_CACHE_DIR"
    if downloaded "$VOICE_MODEL"; then
        work "Check the voice model" get_model "$VOICE_MODEL" "$VOICE_VERSION"
    else
        work "Download the voice model, Qwen3-TTS 1.7B (takes a while)" counted "$HF_HOME" 4300 get_model "$VOICE_MODEL" "$VOICE_VERSION"
    fi
    work "Get Silero VAD" get_model "$VAD_MODEL" "$VAD_VERSION"
}

# All of it anew. The old ones wait in a folder until the new ones are there.
OLD="$LOCAL/before-reinstall"
FROM_ELSEWHERE=(voice/.venv voice/.python voice/bin voice/.cache/huggingface/hub)

bring_back() {
    [ -d "$OLD" ] || return 0
    local one
    [ -z "$job" ] || { pkill -P "$job"; kill "$job"; } 2>/dev/null || true # it would go on writing there
    for one in "${FROM_ELSEWHERE[@]}"; do
        [ -e "$OLD/$one" ] || continue
        rm -rf "${LOCAL:?}/$one"
        mkdir -p "$(dirname "$LOCAL/$one")"
        mv "$OLD/$one" "$LOCAL/$one"
    done
    rm -rf "$OLD"
}

# All of it was in local/ before the app had a folder of its own.
move_in() {
    local one moved=""
    for one in "${FROM_ELSEWHERE[@]}" voice/spoken lucy/chat.jsonl; do
        [ -e "$HERE/local/$one" ] && [ ! -e "$LOCAL/$one" ] || continue
        mkdir -p "$(dirname "$LOCAL/$one")"
        mv "$HERE/local/$one" "$LOCAL/$one"
        moved=yes
    done
    [ -n "$moved" ] || return 0
    ok "Moved what was downloaded to $LOCAL"
    if [ -d "$VOICE/.venv" ]; then
        find "$VOICE/.python" -maxdepth 1 -type l -exec rm {} + 2>/dev/null || true # to the old folder
        (prepare_voice)
    fi
}

reinstall() {
    local one
    mkdir -p "$OLD"
    echo $$ > "$OLD/pid"
    trap bring_back EXIT
    trap 'exit 1' TERM HUP PIPE
    for one in "${FROM_ELSEWHERE[@]}"; do
        [ -e "$LOCAL/$one" ] || continue
        mkdir -p "$(dirname "$OLD/$one")"
        mv "$LOCAL/$one" "$OLD/$one"
    done
    export HF_XET_CACHE="$OLD/xet" # the usual one would give back what it has
    install_voice
    trap - EXIT
    rm -rf "$OLD"
    ok "All of it is new"
}

# Into the apps

# The supported apps: what they are called in --apps and in the list, and the files of each.
APPS=(desktop cli claude-app claude)
NAMES=("OpenCode (Mac app)" "OpenCode (CLI)" "Claude (Mac app)" "Claude Code (CLI)")
FILES=("plugin.toml init.js events.js" "tui.js" "beside.mjs" "beside.mjs")
TRIED=(2.7.0 2.4.3 20.10192.1 2.1.358) # the oldest version of each that was tried

app_place() { # NAME ID   where an app of macOS is, or nothing
    local one
    for one in "/Applications/$1.app" "$HOME/Applications/$1.app"; do [ ! -d "$one" ] || { echo "$one"; return; }; done
    one=$(osascript -l JavaScript -e 'ObjC.import("AppKit"); function run(a) { const u = $.NSWorkspace.sharedWorkspace.URLForApplicationWithBundleIdentifier(a[0]); return u.isNil() ? "" : u.path.js }' "$2" 2>/dev/null || true)
    case "$one" in */.Trash/*) ;; *) [ ! -d "$one" ] || echo "$one" ;; esac
}
look() { # Where each of APPS is on this Mac, or nothing.
    AT=("$(app_place OpenCode ai.opencode.desktop)" "$(command -v opencode || true)" "$(app_place Claude com.anthropic.claudefordesktop)" "$(command -v claude || true)")
}
found() { [ -n "${AT[$1]}" ]; } # NUMBER
can_have() { found "$1" || installed "$1"; } # NUMBER
version() { # NUMBER
    case "${AT[$1]}" in
        *.app) defaults read "${AT[$1]}/Contents/Info" CFBundleShortVersionString ;;
        *) "${AT[$1]}" --version ;;
    esac 2>/dev/null | grep -Eo '[0-9]+(\.[0-9]+)+' | head -1
}
place() { case "${APPS[$1]}" in claude*) echo "$CLAUDE" ;; *) echo "$DEST" ;; esac; } # NUMBER
# Both of Claude read one folder; this file in it tells where Lucy is wanted, in the words of beside.mjs.
surface() { case "${APPS[$1]}" in claude) echo terminal ;; claude-app) echo desktop ;; esac; } # NUMBER
write_surfaces() { for i in 2 3; do [ -z "${chosen[$i]}" ] || surface "$i"; done > "$CLAUDE/surfaces"; }
list() {
    local i state
    for i in "${!APPS[@]}"; do
        state=""
        ! installed "$i" || state=installed
        printf '%s\t%s\t%s\t%s\n' "${APPS[$i]}" "${NAMES[$i]}" "$(! found "$i" || echo found)" "$state"
    done
}
one_part() { # KIND NAME WHAT PATH [WHAT IS MEASURED] [NOTE] [STATE]
    local size="" state=""
    if [ -n "$4" ] && [ -e "$4" ]; then size=$(du -shL "${5:-$4}" 2>/dev/null | cut -f1 | sed -E 's/ //g; s/([KMG])$/ \1B/' || true) state=${7:-installed}; fi
    printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$size" "$4" "$state" "${6:-}"
}
parts() {
    local hub="$VOICE/.cache/huggingface/hub" packages model
    packages=$(ls -d "$VOICE"/.venv/lib/python3*/site-packages 2>/dev/null | head -1 || true)
    one_part voice "Qwen3-TTS 1.7B (bf16)" "Turns text into speech" "$(downloaded "$VOICE_MODEL" && echo "$hub/models--${VOICE_MODEL/\//--}")" "$hub/models--${VOICE_MODEL/\//--}/snapshots/$VOICE_VERSION"
    one_part voice "Silero VAD" "Notices when you stop talking" "$(downloaded "$VAD_MODEL" && echo "$hub/models--${VAD_MODEL/\//--}")" "$hub/models--${VAD_MODEL/\//--}/snapshots/$VAD_VERSION"
    one_part voice "mlx-audio $(ls -d "$packages"/mlx_audio-*.dist-info 2>/dev/null | sed -E 's/.*mlx_audio-(.*)\.dist-info/\1/')" "Runs both, with Python packages" "$(ls -d "$packages/mlx_audio" >/dev/null 2>&1 && echo "$VOICE/.venv")"
    one_part voice "Python $("$VOICE/.venv/bin/python" -c 'import platform; print(platform.python_version())' 2>/dev/null || echo 3.12)" "Runs the voice" "$(ls -d "$VOICE"/.python/cpython-3.12.* 2>/dev/null | head -1)"
    one_part voice "uv $("$VOICE/bin/uv" --version 2>/dev/null | cut -d' ' -f2)" "Installs Python and its packages" "$VOICE/bin/uv"
    if ! model=$(hex model list --json 2>/dev/null); then model="Speech model: seen only while Hex is open"
    else
        model=$(node -e '
            const one = JSON.parse(require("fs").readFileSync(0, "utf8")).models.find((m) => m.selected && m.installed);
            if (one) console.log(`Speech model chosen: ${one.name}`);' <<< "$model" 2>/dev/null || true)
    fi
    one_part voice "Hex $(hex --version 2>/dev/null | cut -d' ' -f2)" "Turns what you say into text, for Talk" "$(app_place Hex anomaly.hex)" "" "${model:-Open Hex and choose a speech model}" "$([ -n "$model" ] && echo installed || echo unfinished)"
    one_part avatar "three.js $(cat "$INSTALLED/build/three-version" 2>/dev/null)" "Draws Lucy in 3D" "$INSTALLED/build/app.js"
    one_part avatar "lucy.vrm" "The 3D model of Lucy" "$INSTALLED/characters/lucy/lucy.vrm"
}
installed() { # NUMBER
    [ -f "$(place "$1")/${FILES[$1]%% *}" ] || return 1
    case "${APPS[$1]}" in claude*) [ ! -f "$CLAUDE/surfaces" ] || grep -qx "$(surface "$1")" "$CLAUDE/surfaces" ;; esac
}

draw_apps() {
    local i mark box note
    for i in "${!APPS[@]}"; do
        mark=" " box="[ ]" note=""
        if ! can_have "$i"; then
            printf '\033[K      %s  -  %-28s%s%s\n' "$dim" "${NAMES[$i]}" "not found on this Mac" "$plain"
            continue
        fi
        [ "$i" != "$at" ] || mark="${bold}❯$plain"
        [ -z "${chosen[$i]}" ] || box="${green}[x]$plain"
        if installed "$i"; then
            note="${green}installed$plain"
            [ -n "${chosen[$i]}" ] || note="${red}installed, will be removed$plain"
        fi
        printf '\033[K      %s %s %-28s%s\n' "$mark" "$box" "${NAMES[$i]}" "$note"
    done
}

to_next() { while at=$(((at + $1) % ${#APPS[@]})); ! can_have "$at"; do :; done; } # STEP

choose_apps() {
    local i at=-1 key any=""
    chosen=()
    for i in "${!APPS[@]}"; do if installed "$i"; then any=yes; fi; done
    for i in "${!APPS[@]}"; do
        chosen[$i]=""
        can_have "$i" || continue
        [ "$at" -ge 0 ] || at=$i
        if [ "$apps" != ask ]; then case ",$apps," in *",${APPS[$i]},"*) chosen[$i]=yes ;; esac
        elif [ -n "$any" ]; then if installed "$i"; then chosen[$i]=yes; fi
        else chosen[$i]=yes; fi
    done
    [ "$at" -ge 0 ] || { at=-1; draw_apps; fail "None of these apps was found on this Mac" "Install one of them first: https://opencode.ai or https://claude.com/download" "Then run ./install.sh again."; }
    if [ "$apps" = ask ] && [ -t 0 ] && [ -t 1 ]; then
        about "${dim}up, down: move    space: choose    enter: go on$plain" ""
        printf '\033[?25l'
        trap 'printf "\033[?25h\n"; exit 130' INT
        draw_apps
        while IFS= read -rsn1 key; do
            case "$key" in
                "") break ;;
                " ") if [ -n "${chosen[$at]}" ]; then chosen[$at]=""; else chosen[$at]=yes; fi ;;
                $'\033')
                    IFS= read -rsn2 -t 1 key || true
                    case "$key" in
                        "[A" | "OA") to_next $((${#APPS[@]} - 1)) ;;
                        "[B" | "OB") to_next 1 ;;
                    esac ;;
            esac
            printf '\033[%sA' "${#APPS[@]}"
            draw_apps
        done
        trap - INT
        printf '\033[?25h'
    else
        at=-1
        draw_apps
    fi
}

take_out() {
    local i f
    for i in "${!APPS[@]}"; do
        if [ -z "${chosen[$i]}" ] && installed "$i"; then
            if [ "$(place "$i")" = "$CLAUDE" ]; then
                if [ -z "${chosen[2]}${chosen[3]}" ]; then rm -rf "$CLAUDE"; else (write_surfaces); fi
            else for f in ${FILES[$i]}; do rm -f "$DEST/$f"; done; fi
            ok "Removed from ${NAMES[$i]}"
        fi
    done
    [ -n "${chosen[0]}${chosen[1]}" ] || rm -rf "${DEST:?}"
}

gather() { # FOLDER WHAT...   what all apps share, and more
    cp "$HERE"/apps/common/*.{js,mjs,py,sh,wav} "$HERE/README.md" "${@:2}" "$1/"
    printf 'AVATAR_HOME=%s\nVOICE_HOME=%s\nNODE_HOME=%s\n' "$(quoted "$INSTALLED/build")" "$(quoted "$VOICE")" "$(quoted "$(node_home)")" > "$1/paths.sh"
    find "$1" -type f -exec chmod 0644 {} +
}

copy_opencode() {
    local tmp f
    tmp=$(mktemp -d)
    gather "$tmp"
    if [ -n "${chosen[0]}" ]; then
        cp "$HERE"/apps/opencode/* "$HERE"/apps/opencode-desktop/* "$tmp/"
        # OpenCode started from the Dock does not know the folder this terminal has.
        DEST="$DEST" node -e '
            const fs = require("fs"), file = process.argv[1], text = fs.readFileSync(file, "utf8"), folder = process.env.DEST.replace(/[\\"$`]/g, "\\$&");
            const done = text.replace(/^    folder: ".*",$/m, () => `    folder: ${JSON.stringify(folder)},`);
            if (done === text) process.exit(1);
            fs.writeFileSync(file, done);' "$tmp/init.js" || fail "The folder could not be written into init.js"
    fi
    [ -z "${chosen[1]}" ] || cp "$BUILD/tui.js" "$tmp/"
    chmod 0644 "$tmp"/*
    mkdir -p "$DEST"
    for f in "$tmp"/*; do mv -f "$f" "$DEST/"; done
    rm -rf "$tmp"
    ok "Added to OpenCode$dim  ${DEST/#$HOME/~}$plain"
}

# Through the commands of the apps that have the plugin.
alone() { # PROGRAM...
    local with=() opencode claude
    opencode=${AT[1]:-$(ls "${AT[0]}/Contents/Resources/opencode-cli" 2>/dev/null || true)}
    if [ -n "$opencode" ] && { installed 0 || installed 1; }; then with+=("opencode=$opencode"); fi
    claude=${AT[3]:-$(ls -t "$HOME/Library/Application Support/Claude/claude-code"/*/*/claude.app/Contents/MacOS/claude 2>/dev/null | head -1 || true)} # or the one in the Mac app
    if [ -n "$claude" ] && { installed 2 || installed 3; }; then with+=("claude=$claude"); fi
    if [ ${#with[@]} -eq 0 ]; then
        if installed 2 || installed 3; then echo "Claude Code was not found: open the Code tab of the Claude app once" >&2; else echo "Talk needs one of the plugins below" >&2; fi
        exit 1
    fi
    [ -n "$NODE" ] || { echo "Node 18 or later is missing: brew install node" >&2; exit 1; }
    exec node "$BUILD/alone/$1" "${@:2}" "${with[@]}"
}

copy_alone() {
    rm -rf "$BUILD/alone"
    mkdir -p "$BUILD/alone"
    gather "$BUILD/alone" "$HERE"/apps/alone/*.mjs "$HERE/apps/opencode/events.js" "$HERE/apps/claude/models.mjs"
}

# Updates, for the app

behind() {
    [ -s "$HERE/commit" ] || { echo own; return; }
    # Pictures and what is only read do not count.
    curl -fsSL --max-time 20 "https://api.github.com/repos/$REPO/compare/$(cat "$HERE/commit")...main" | node -e '
        const { status, ahead_by, files } = JSON.parse(require("fs").readFileSync(0, "utf8"));
        const only = /^(docs|\.github)\/|(^|\/)(README\.md|LICENSE|\.gitignore)$|\.(gif|png|jpe?g|webp|svg|icns)$/;
        console.log(status === "ahead" && files.some((one) => !only.test(one.filename)) ? ahead_by : 0);' || { echo "GitHub did not answer" >&2; exit 1; }
}

get_new() { # FOLDER   without docs/, which is more than half of it
    git clone --quiet --depth 1 --filter=blob:none --no-checkout "https://github.com/$REPO.git" "$1" &&
        git -C "$1" sparse-checkout set --no-cone '/*' '!/docs/' &&
        git -C "$1" checkout --quiet
}

update() {
    local new="$LOCAL/update" with="" i voice=--no-voice
    trap 'rm -rf "$LOCAL/update"' EXIT
    rm -rf "$new"
    work "Download the new version" get_new "$new"
    for i in "${!APPS[@]}"; do if installed "$i"; then with="$with,${APPS[$i]}"; fi; done
    [ ! -d "$VOICE/.venv" ] || voice=--voice
    if [ -n "$with" ]; then bash "$new/install.sh" --apps "${with#,}" "$voice" || exit 1
    else bash "$new/install.sh" --build || exit 1; fi
}

copy_claude() {
    mkdir -p "$CLAUDE/.claude-plugin" "$CLAUDE/hooks"
    gather "$CLAUDE" "$HERE/apps/claude/"{beside.mjs,models.mjs,package.json}
    cp "$HERE/apps/claude/hooks/"* "$CLAUDE/hooks/"
    cp "$HERE/apps/claude/.claude-plugin/plugin.json" "$CLAUDE/.claude-plugin/"
    (write_surfaces)
    ok "Added to Claude Code$dim  ${CLAUDE/#$HOME/~}$plain"
}

[ "$(id -u)" != 0 ] || fail "Run it without sudo" "As root it would leave files that you cannot change later."
mkdir -p "$LOCAL"
[ -z "$INSIDE" ] || case "$only" in "" | --build | --model) fail "The app cannot build itself" "Run ./install.sh in the folder you downloaded" ;; esac
ASKS='^--(list|parts|alone|models|words|behind)$' # these change nothing
if [ -d "$OLD" ] && [[ ! "$only" =~ $ASKS ]]; then
    ! kill -0 "$(cat "$OLD/pid" 2>/dev/null)" 2>/dev/null || fail "It is being reinstalled at this moment"
    bring_back
fi
if [[ ! "$only" =~ $ASKS ]]; then
    echo "== $(date) ./install.sh" > "$LOG"
    [ -n "$INSIDE" ] || move_in
fi
case "$only" in
    --build) build_avatar; exit 0 ;;
    --model) make_model; build_avatar; exit 0 ;;
esac

DEST=${config:-${OPENCODE_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/opencode}}
[ ! -d "$DEST" ] || DEST=$(cd "$DEST" && pwd)
DEST="$DEST/plugins/$ID"
CLAUDE="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills/lucy-avatar"
look
[ "$only" != --list ] || { list; exit 0; }
[ "$only" != --parts ] || { parts; exit 0; }
[ "$only" != --alone ] || alone alone.mjs
[ "$only" != --models ] || alone ask.mjs models
[ "$only" != --words ] || alone ask.mjs words
[ "$only" != --behind ] || { behind; exit 0; }
[ "$only" != --update ] || { update; exit 0; }
[ "$only" != --only-voice ] || { install_voice; exit 0; }
[ "$only" != --reinstall ] || { reinstall; exit 0; }
[ "$apps" = ask ] || for one in ${apps//,/ }; do
    case " ${APPS[*]} " in *" $one "*) ;; *) fail "--apps does not know $one" "It takes desktop, cli, claude and claude-app, with commas between them" ;; esac
done

if [ "$only" = --add ] || [ "$only" = --remove ]; then
    chosen=() at=""
    for i in "${!APPS[@]}"; do
        chosen[$i]=""
        if installed "$i"; then chosen[$i]=yes; fi
        [ "${APPS[$i]}" != "$apps" ] || at=$i
    done
    [ -n "$at" ] || fail "$only does not know $apps" "It takes one of: ${APPS[*]}"
    if [ "$only" = --remove ]; then
        chosen[$at]=""
        take_out
    else # both of one maker share files
        can_have "$at" || fail "${NAMES[$at]} was not found on this Mac"
        chosen[$at]=yes
        if [ "$(place "$at")" = "$CLAUDE" ]; then copy_claude; else copy_opencode; fi
    fi
    exit 0
fi

echo
echo "${bold}$APP$plain"
echo "Lucy stands on your desktop, shows what your coding agent is doing,"
echo "and with the voice reads its answers aloud and talks with you."
echo "${dim}Takes about a minute, and longer with the voice: 5.5 GB to download.$plain"

step "Choose apps"
about "Where do you want Lucy? You can change this later in $APP."
choose_apps
if [ -z "$(printf %s "${chosen[@]}")" ]; then
    echo
    take_out
    about "Nothing is chosen, so nothing is installed."
    exit 0
fi

for i in "${!APPS[@]}"; do
    [ -n "${chosen[$i]}" ] && found "$i" || continue
    is=$(version "$i" || true)
    if [ -n "$is" ] && older "${TRIED[$i]}" "$is"; then about "" "${red}${NAMES[$i]} is $is. Lucy Avatar was tried with ${TRIED[$i]} and later: update it if Lucy does not appear.$plain"; fi
done

step "3D avatar"
about "Builds the 3D model, motions and window on this Mac." ""
build_avatar

# Before the voice: if that fails, all else is in place.
step "Add to your apps"
does="allow Lucy Avatar"
! installed 0 || does="press Reload"
about "Puts a small plugin into each app you chose." ""
take_out
[ -z "${chosen[0]}${chosen[1]}" ] || copy_opencode
[ -z "${chosen[2]}${chosen[3]}" ] || copy_claude

step "Voice (optional)"
why=$(no_voice)
[ "$voice" = no ] || [ -n "$why" ] || about_voice
if [ "$voice" = ask ]; then
    if [ -d "$VOICE/.venv" ]; then
        voice=yes
    elif [ -z "$why" ] && [ -t 0 ]; then
        read -r -p "        Add the voice? [y/N] " answer || answer=""
        case "$answer" in [yY]*) voice=yes ;; *) voice=no ;; esac
        echo
    else
        voice=no
    fi
fi
if [ "$voice" = yes ]; then install_voice
elif [ -d "$VOICE/.venv" ]; then about "It is installed already and stays as it is."
elif [ -n "$why" ]; then about "Left out. $why" "All else works without it."
else about "Left out. To add it later: open $APP > Status."; fi

echo
echo "$bold${green}Done.$plain Now:"
now=0
next() { now=$((now + 1)); printf '  %s. %s\n' "$now" "$1"; }
[ -z "${chosen[0]}" ] || next "OpenCode (Mac app): $does in Settings > Extensions > Plugins."
[ -z "${chosen[2]}" ] || next "Claude (Mac app): start a new session in the Code tab."
[ -z "${chosen[1]}${chosen[3]}" ] || next "CLI: start it again, if it is running."
[ "$voice" != yes ] || next "To speak to Lucy: open the app Hex once and choose a speech model."
next "Type ${bold}/lucy-avatar-toggle$plain there to attach Lucy to a session, and again to detach Lucy."
echo
echo "All settings are in the app $bold$APP$plain, which opens now."
show() { if [ -t 1 ]; then open "$THE_APP"; else open -g "$THE_APP" --args --quiet; fi; }
show 2>/dev/null || { sleep 3; show; } || true # it refuses while the one before is leaving, and where there is no screen
