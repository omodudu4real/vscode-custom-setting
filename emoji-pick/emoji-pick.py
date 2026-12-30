#!/usr/bin/python3
"""GTK's emoji chooser in its own window. The picked emoji is copied to the clipboard."""
import os
import subprocess

import gi
gi.require_version("Gtk", "4.0")
from gi.repository import GLib, Gtk


def copy(text):
    if os.environ.get("WAYLAND_DISPLAY"):
        cmd = ["wl-copy"]
    else:
        cmd = ["xclip", "-selection", "clipboard"]
    subprocess.run(cmd, input=text.encode(), check=True)


def activate(app):
    if app.get_active_window():            # shortcut pressed again: close
        app.quit()
        return

    Gtk.Settings.get_default().set_property("gtk-application-prefer-dark-theme", True)
    window = Gtk.ApplicationWindow(application=app, title="Emoji")
    window.set_default_size(380, 40)
    window.set_resizable(False)
    anchor = Gtk.Box(halign=Gtk.Align.CENTER, valign=Gtk.Align.START)
    anchor.set_size_request(1, 1)
    window.set_child(anchor)

    chooser = Gtk.EmojiChooser()
    chooser.set_parent(anchor)
    chooser.set_has_arrow(False)

    def picked(_chooser, emoji):
        # Unmap first: GNOME's wl-copy needs focus, which our popup was holding
        window.set_visible(False)
        window.get_display().sync()
        copy(emoji)
        app.quit()

    chooser.connect("emoji-picked", picked)
    chooser.connect("closed", lambda *_: GLib.idle_add(app.quit))   # Esc
    window.present()
    GLib.timeout_add(150, lambda: chooser.popup() and False)


app = Gtk.Application(application_id="local.omodudu.EmojiPick")
app.connect("activate", activate)
app.run()
