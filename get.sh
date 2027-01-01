#!/usr/bin/env bash
# Installs Lucy Avatar with one line:
#   curl -fsSL https://leehyeonbeen.github.io/lucy.sh | bash
# That address gives a copy of this file, lucy.sh in the repository leehyeonbeen.github.io: copy it there when this changes.
# It gets this repository into ~/lucy-avatar-live, or the newest of it if it is there, and runs its install.sh.
# What install.sh takes comes after "bash -s --", as in: ... | bash -s -- --no-voice --apps claude
set -euo pipefail

stop() { printf '\n%s\n' "$1" >&2; [ $# -eq 1 ] || printf '  %s\n' "${@:2}" >&2; exit 1; }

# As a function: a line that came only half through the pipe does nothing.
get() {
    local repo=leehyeonbeen/lucy-avatar-live to="$HOME/lucy-avatar-live" code=0
    [ "$(uname)" = Darwin ] || stop "Lucy Avatar needs a Mac"
    # Without them git is only a window that offers to install them.
    xcode-select -p >/dev/null 2>&1 || stop "Apple's command line tools are missing on this Mac" "Run this, wait until it has finished, then paste the line again:" "xcode-select --install"
    if [ -e "$to/.git" ]; then
        case "$(git -C "$to" config --get remote.origin.url || true)" in
            *"$repo"*) ;;
            *) stop "$to is another repository" "Move it away, then paste the line again." ;;
        esac
        echo "Getting the newest Lucy Avatar into ~/lucy-avatar-live"
        git -C "$to" pull --quiet --ff-only || echo "It could not be updated, so what is there is installed."
    elif [ -e "$to" ]; then
        stop "$to is there already, and is not Lucy Avatar" "Move it away, then paste the line again."
    else
        echo "Getting Lucy Avatar into ~/lucy-avatar-live"
        # Without docs/, which is more than half of it: see get_new in install.sh.
        # Beside its place first: a try that broke off would else pass for what was got.
        rm -rf "$to.part"
        git clone --quiet --depth 1 --filter=blob:none --no-checkout "https://github.com/$repo.git" "$to.part"
        git -C "$to.part" sparse-checkout set --no-cone '/*' '!/docs/'
        git -C "$to.part" checkout --quiet
        mv "$to.part" "$to"
    fi
    # This script came through a pipe, so install.sh gets the terminal itself to ask its questions in.
    if [ -t 1 ] && (exec < /dev/tty) 2>/dev/null; then bash "$to/install.sh" "$@" < /dev/tty || code=$?
    else bash "$to/install.sh" "$@" || code=$?; fi
    [ "$code" = 0 ] || printf '\nTo try again: %q\n' "$to/install.sh" >&2
    exit "$code"
}
get "$@"
