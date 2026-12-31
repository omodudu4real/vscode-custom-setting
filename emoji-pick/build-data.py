#!/usr/bin/python3
"""Export the emoji list built into GTK 4 to JSON."""
import json, sys
import gi
gi.require_version("Gtk", "4.0")
from gi.repository import Gio, GLib, Gtk

raw = Gio.resources_lookup_data("/org/gtk/libgtk/emoji/en.data", 0)
for kind in ("a(aussasasu)", "a(ausasu)", "a(auss)"):
    data = GLib.Variant.new_from_bytes(GLib.VariantType(kind), raw, False)
    if data.is_normal_form():
        break
else:
    sys.exit("Unknown GTK emoji data format")

out = []
for item in data.unpack():
    codes = [c for c in item[0] if c and (len(item[0]) == 1 or not 0x1F3FB <= c <= 0x1F3FF)]
    char = "".join(map(chr, codes))
    if len(codes) == 1 and codes[0] < 0x1F000:
        char += "\ufe0f"
    words = [item[1]] + [w for part in item[2:] if isinstance(part, list) for w in part]
    group = item[-1] if isinstance(item[-1], int) else 0
    out.append([char, " ".join(words).lower(), group])
with open(sys.argv[1], "w") as f:
    json.dump(out, f, ensure_ascii=False)
