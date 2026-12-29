#!/usr/bin/env bash
# Installs the avatar into OpenCode Desktop. Safe to run again, also after every change.
#
#   ./install.sh              the avatar; asks whether to add Read and Talk, which need voice models on this Mac (about 6 GB)
#   ./install.sh --voice      with Read and Talk, without asking
#   ./install.sh --no-voice   without them, without asking
#   ./install.sh --build      only builds the avatar again, after a change in avatar/ or characters/; she reloads herself
#   ./install.sh --model      makes characters/lucy/lucy.vrm again from the downloads in local/lucy, see avatar/README.md
#   --config DIR              OpenCode's config folder, if it is not where OpenCode looks by itself
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
LOCAL="$HERE/local" # all that is built or downloaded: the avatar, the voice model and its Python; not in git
BUILD="$LOCAL/build"
VOICE="$LOCAL/voice"
ID=opencode-lucy-avatar
PLUGIN_FILES="init.js plugin.toml voice.py speak.py voice.wav voice-ko.wav"
VOICE_MODELS="mlx-community/Qwen3-TTS-12Hz-0.6B-Base-bf16 mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit" # the ones named in plugin/speak.py
VAD_MODEL="mlx-community/silero-vad"

say() { echo "$(date +%T) $*"; }
fail() { echo "error: $*" >&2; exit 1; }
trap 'echo "error: install.sh stopped at line $LINENO: $BASH_COMMAND" >&2' ERR

voice=ask only="" config=""
while [ $# -gt 0 ]; do
    case "$1" in
        --voice) voice=yes ;;
        --no-voice) voice=no ;;
        --build | --model) only=$1 ;;
        --config) [ $# -ge 2 ] || fail "--config needs a folder"; config=$2; shift ;;
        -h | --help) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        *) fail "unknown option $1; see ./install.sh --help" ;;
    esac
    shift
done

# Every tool that is missing is named at once, with the command that brings it.
missing=""
need() { command -v "$1" >/dev/null 2>&1 || missing="$missing\n  $1: $2"; }
checked() { [ -z "$missing" ] || fail "these are missing:$(printf "$missing")"; }

# ---- The avatar: her page and the program that shows it -----------------------------------------------------------------------

build_avatar() {
    [ "$(uname)" = Darwin ] || fail "the avatar needs a Mac"
    need swiftc "xcode-select --install"
    need node "brew install node"
    need npm "brew install node"
    checked
    ls "$HERE"/characters/*/*.vrm >/dev/null 2>&1 || fail "no character has a model; take Lucy's back with: git checkout -- characters/lucy"
    mkdir -p "$BUILD"
    export npm_config_cache="$LOCAL/.cache/npm"
    local page="$HERE/avatar/page"
    if [ ! -d "$page/node_modules" ] || [ "$page/package-lock.json" -nt "$page/node_modules/.package-lock.json" ]; then
        say "avatar: packages of the page"
        (cd "$page" && npm ci --silent --no-audit --no-fund)
    fi
    say "avatar: page"
    rm -f "$BUILD"/characters/*.js
    (cd "$page" && node build.mjs "$BUILD")
    # It is not copied into the plugin: OpenCode refuses a plugin with a file over 2 MiB.
    if [ ! -x "$BUILD/avatar-overlay" ] || [ "$HERE/avatar/Overlay.swift" -nt "$BUILD/avatar-overlay" ]; then
        say "avatar: window"
        swiftc -O "$HERE/avatar/Overlay.swift" -o "$BUILD/avatar-overlay.new"
        mv "$BUILD/avatar-overlay.new" "$BUILD/avatar-overlay"
    fi
    rm -rf "$LOCAL/.cache/npm"
    say "avatar: built in $BUILD"
}

# ---- Lucy's model, from the two downloads -------------------------------------------------------------------------------------

make_model() {
    local from="$LOCAL/lucy" fbx blender
    fbx=$(ls "$from"/source/*.fbx 2>/dev/null | head -1 || true)
    [ -n "$fbx" ] && [ -d "$from/textures" ] && [ -f "$from/hands.vrm" ] || fail "put the two downloads named in avatar/README.md into $from first"
    need uv "brew install uv"
    checked
    export UV_CACHE_DIR="$LOCAL/.cache/uv"
    if [ ! -f "$from/parts.npz" ]; then
        blender=$(command -v blender || true)
        [ -n "$blender" ] || blender=/Applications/Blender.app/Contents/MacOS/Blender
        [ -x "$blender" ] || fail "Blender not found; run: brew install --cask blender"
        (cd "$from" && "$blender" -b --factory-startup -P "$HERE/tools/export_parts.py" -- "$fbx" parts.npz | grep parts)
    fi
    (cd "$from" && uv run --quiet --no-project --python 3.12 --with numpy==2.5.5 --with pillow==13.0.0 python "$HERE/tools/build_rig.py" . | tail -1)
    mv "$from/lucy.vrm" "$HERE/characters/lucy/lucy.vrm"
    rm -rf "$UV_CACHE_DIR"
    say "model: characters/lucy/lucy.vrm"
}

# ---- Read and Talk: a Python environment and the voice model -------------------------------------------------------------------

install_voice() {
    [ "$(uname -sm)" = "Darwin arm64" ] || fail "Read and Talk need an Apple Silicon Mac; run ./install.sh --no-voice for the avatar alone"
    # What they need besides Python packages comes with Homebrew, if it is there.
    if command -v brew >/dev/null 2>&1; then
        command -v uv >/dev/null 2>&1 || { say "voice: uv"; brew install uv; }
        command -v ffplay >/dev/null 2>&1 || { say "voice: ffmpeg"; brew install ffmpeg; }
        command -v hex >/dev/null 2>&1 || { say "voice: Hex, which hears you in Talk"; brew install --cask anomalyco/tap/hex; }
    fi
    need uv "brew install uv"
    need ffplay "brew install ffmpeg"
    need hex "brew install --cask anomalyco/tap/hex"
    checked
    mkdir -p "$VOICE"
    cat > "$VOICE/env.sh" <<ENV
# Source this first. Keeps every cache and model inside this folder.
export VOICE_HOME="$VOICE"
export UV_CACHE_DIR="\$VOICE_HOME/.cache/uv"
export HF_HOME="\$VOICE_HOME/.cache/huggingface"
export VIRTUAL_ENV="\$VOICE_HOME/.venv"
export PATH="\$VIRTUAL_ENV/bin:\$PATH"
ENV
    # For trying the voice alone: local/voice/speak "Hello there."
    cat > "$VOICE/speak" <<SPEAK
#!/bin/sh
. "$VOICE/env.sh"
export HF_HUB_OFFLINE=1 PYTHONDONTWRITEBYTECODE=1
exec python "$HERE/plugin/speak.py" "\$@" >/dev/null 2>&1
SPEAK
    chmod +x "$VOICE/speak"
    # shellcheck disable=SC1091
    . "$VOICE/env.sh"
    say "voice: Python packages"
    [ -x "$VIRTUAL_ENV/bin/python" ] || uv venv --quiet --python 3.12 "$VIRTUAL_ENV"
    uv pip install --quiet mlx-audio==0.6.13 sounddevice==0.5.6
    rm -rf "$UV_CACHE_DIR"
    say "voice: models (about 6 GB the first time)"
    for model in $VOICE_MODELS; do hf download "$model" --quiet >/dev/null; done
    hf download "$VAD_MODEL" --quiet >/dev/null
    say "voice: what she says at a click. New lines are made on this Mac, about twenty minutes the first time"
    say "voice: each is said up to 20 times; kept is the one that is most like her voice, easy to understand, and neither cut off nor stiff"
    (. "$VOICE/env.sh"; HF_HUB_OFFLINE=1 PYTHONDONTWRITEBYTECODE=1 python "$HERE/plugin/speak.py" --lines "$HERE"/characters/*/character.json 2>/dev/null | grep -E "^[0-9:]{8} ") || true # nothing new to make
    say "voice: ready in $VOICE"
}

# ---- Into OpenCode ------------------------------------------------------------------------------------------------------------

# Where OpenCode keeps its config, by its own rule: OPENCODE_CONFIG_DIR, else XDG_CONFIG_HOME/opencode, else ~/.config/opencode.
config_dir() {
    local dir=${config:-${OPENCODE_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/opencode}}
    if [ ! -d "$dir" ]; then
        [ -d /Applications/OpenCode.app ] || [ -d "$HOME/Applications/OpenCode.app" ] || command -v opencode >/dev/null 2>&1 \
            || fail "OpenCode was not found, and neither was its config folder $dir. Install OpenCode Desktop, or name the folder with --config DIR"
        echo "note: $dir is not there yet and is made now. If OpenCode keeps its config elsewhere, run again with --config DIR" >&2
    fi
    echo "$dir"
}

copy_plugin() {
    local dest tmp f
    dest="$(config_dir)/plugins/$ID"
    tmp=$(mktemp -d)
    for f in $PLUGIN_FILES; do
        [ -f "$HERE/plugin/$f" ] || { rm -rf "$tmp"; fail "missing plugin/$f"; }
        cp "$HERE/plugin/$f" "$tmp/$f"
    done
    cp "$HERE/README.md" "$tmp/README.md"
    # Where the plugin finds what was built here; VOICE_HOME is only used if Read and Talk were installed.
    printf 'AVATAR_HOME="%s"\nVOICE_HOME="%s"\n' "$BUILD" "$VOICE" > "$tmp/paths.sh"
    chmod 0644 "$tmp"/*
    mkdir -p "$dest"
    for f in "$tmp"/*; do mv -f "$f" "$dest/"; done
    rm -f "$dest/voice-en.wav" # the name voice.wav had before
    rm -rf "$tmp"
    say "installed in $dest"
}

case "$only" in
    --build) build_avatar; exit 0 ;;
    --model) make_model; build_avatar; exit 0 ;;
esac

build_avatar
if [ "$voice" = ask ]; then
    if [ -x "$VOICE/.venv/bin/python" ]; then
        voice=yes # they are there already and are kept up to date
    elif [ -t 0 ]; then
        echo
        echo "Read and Talk: she reads replies aloud, and you can talk with the session hands-free."
        echo "They need voice models that run on this Mac: about 6 GB to download, Apple Silicon only."
        echo "uv, ffmpeg and Hex (which hears you) are installed with Homebrew if they are missing."
        read -r -p "Add Read and Talk now? [y/N] " answer
        case "$answer" in [yY]*) voice=yes ;; *) voice=no ;; esac
    else
        voice=no
    fi
fi
if [ "$voice" = yes ]; then install_voice; echo "Talk hears you through Hex: open Hex once and give it a speech model."; else say "Read and Talk are left out; add them later with ./install.sh --voice"; fi
copy_plugin
echo
echo "Now allow \"Lucy Avatar\" in OpenCode: Settings > Extensions > Plugins. After an update, press Reload there."
