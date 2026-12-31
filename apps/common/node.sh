# Sets NODE to a Node of version 18 or later, or to nothing. NODE_HOME: where it was at the installation.
# nvm, volta and others tell only a terminal where Node is, not what the Dock starts.
NODE=""
for one in node "${NODE_HOME:-}/node" /opt/homebrew/bin/node /usr/local/bin/node /opt/local/bin/node "$HOME"/.volta/bin/node "$HOME"/.local/share/mise/shims/node "$HOME"/.asdf/shims/node \
    "$HOME"/.local/share/fnm/node-versions/*/installation/bin/node "$HOME"/Library/Application\ Support/fnm/node-versions/*/installation/bin/node "$HOME"/.nvm/versions/node/*/bin/node; do
    if "$one" -e 'process.exit(parseInt(process.versions.node) < 18 ? 1 : 0)' >/dev/null 2>&1; then NODE=$one; break; fi
done
