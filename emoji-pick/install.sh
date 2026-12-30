#!/bin/sh
set -e
cd "$(dirname "$0")"
U=emoji-pick@omodudu.local
D="$HOME/.local/share/gnome-shell/extensions/$U"
mkdir -p "$D"
cp -r "$U/." "$D/"
/usr/bin/python3 build-data.py "$D/emoji.json"
glib-compile-schemas "$D/schemas"
echo "Installed. Log out and back in, then run: gnome-extensions enable $U"
