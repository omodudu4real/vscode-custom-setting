import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as BoxPointer from 'resource:///org/gnome/shell/ui/boxpointer.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const COLS = 7;
const SECTIONS = [
    ['recent', 'Recent'], ['people', 'Smileys & People'], ['body', 'Body & Clothing'],
    ['nature', 'Animals & Nature'], ['food', 'Food & Drink'], ['travel', 'Travel & Places'],
    ['activities', 'Activities'], ['objects', 'Objects'], ['symbols', 'Symbols'], ['flags', 'Flags'],
];
// GTK group number -> index in SECTIONS
const GROUP = {0: 1, 1: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9};

export default class EmojiPick extends Extension {
    enable() {
        this._settings = this.getSettings();
        const [, bytes] = GLib.file_get_contents(`${this.path}/emoji.json`);
        this._data = JSON.parse(new TextDecoder().decode(bytes));
        // Remember where the focused app last said its text cursor was
        this._imId = Main.inputMethod.connect('cursor-location-changed', (_im, r) => {
            if (!this._ui)
                this._cursor = {x: r.get_x(), y: r.get_y(), w: r.get_width(),
                    h: r.get_height(), win: global.display.focus_window};
        });
        Main.wm.addKeybinding('toggle', this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.POPUP,
            () => this._ui ? this._close() : this._open());
    }

    disable() {
        Main.wm.removeKeybinding('toggle');
        Main.inputMethod.disconnect(this._imId);
        this._close();
        if (this._timer)
            GLib.source_remove(this._timer);
        this._timer = 0;
        this._settings = this._data = this._cursor = this._keyboard = null;
    }

    _open() {
        let c = this._cursor;
        if (!c || c.win !== global.display.focus_window) {
            const [x, y] = global.get_pointer();   // app reports no text cursor
            c = {x, y, w: 1, h: 1};
        }
        this._anchor = new St.Widget({opacity: 0});
        Main.layoutManager.uiGroup.add_child(this._anchor);
        this._anchor.set_position(Math.round(c.x), Math.round(c.y));
        this._anchor.set_size(Math.max(1, c.w), Math.max(1, c.h));

        const ui = this._ui = new BoxPointer.BoxPointer(St.Side.TOP);
        ui.style_class = 'emoji-pick';
        ui.reactive = true;
        const box = new St.BoxLayout({style_class: 'ep-box'});
        box.orientation !== undefined
            ? box.orientation = Clutter.Orientation.VERTICAL : box.vertical = true;
        ui.bin.set_child(box);

        this._entry = new St.Entry({style_class: 'ep-search', can_focus: true,
            primary_icon: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16})});
        this._entry.connect('secondary-icon-clicked', () => this._entry.set_text(''));
        this._entry.clutter_text.connect('text-changed', () => this._fill());
        box.add_child(this._entry);

        this._list = new St.BoxLayout({style_class: 'ep-list'});
        this._list.orientation !== undefined
            ? this._list.orientation = Clutter.Orientation.VERTICAL : this._list.vertical = true;
        this._scroll = new St.ScrollView({style_class: 'ep-scroll',
            hscrollbar_policy: St.PolicyType.NEVER, overlay_scrollbars: true});
        this._scroll.add_child ? this._scroll.set_child(this._list) : this._scroll.add_actor(this._list);
        box.add_child(this._scroll);

        this._tabs = [];
        const tabs = new St.BoxLayout({style_class: 'ep-tabs'});
        SECTIONS.forEach(([icon], i) => {
            const b = new St.Button({style_class: 'ep-tab',
                child: new St.Icon({icon_name: `emoji-${icon}-symbolic`, icon_size: 16})});
            b.connect('clicked', () => this._jump(i));
            tabs.add_child(b);
            this._tabs.push(b);
        });
        box.add_child(tabs);

        this._adjustment().connect('notify::value', () => this._markTab());
        ui.connect('captured-event', (_a, e) => this._onEvent(e));
        Main.layoutManager.addTopChrome(ui);
        this._fill();
        ui.setPosition(this._anchor, 0.5);     // flips and slides to keep the arrow on the cursor
        ui.open(BoxPointer.PopupAnimation.NONE);
        this._grab = Main.pushModal(ui, {actionMode: Shell.ActionMode.POPUP});
        this._entry.grab_key_focus();
    }

    _close() {
        if (!this._ui)
            return;
        if (this._idle)
            GLib.source_remove(this._idle);
        this._idle = 0;
        if (this._grab)
            Main.popModal(this._grab);
        Main.layoutManager.removeChrome(this._ui);
        this._ui.destroy();
        this._anchor.destroy();
        this._ui = this._anchor = this._grab = this._entry = null;
        this._list = this._scroll = this._buttons = this._queue = this._heads = this._tabs = null;
    }

    // Queue every row, then build a few at a time so the shell never stalls
    _fill() {
        if (this._idle)
            GLib.source_remove(this._idle);
        this._idle = 0;
        this._list.destroy_all_children();
        this._buttons = [];
        this._heads = [];
        this._selected = 0;
        this._queue = [];
        const q = this._entry.get_text().trim().toLowerCase();
        const groups = SECTIONS.map(() => []);
        if (!q)
            groups[0] = this._settings.get_strv('recent');
        for (const [ch, words, g] of this._data) {
            if (!q || words.includes(q))
                groups[GROUP[g] ?? 1].push(ch);
        }
        groups.forEach((chars, i) => {
            if (!chars.length)
                return;
            if (i)
                this._queue.push({head: i});
            for (let n = 0; n < chars.length; n += COLS)
                this._queue.push({row: chars.slice(n, n + COLS)});
        });
        // Fit the height to the results, between the minimum and full size
        const height = this._queue.reduce((sum, item) => sum + (item.row ? 61 : 35), 6);
        this._scroll.set_style(`height: ${Math.max(145, Math.min(320, height))}px;`);
        this._adjustment().value = 0;
        this._entry.set_secondary_icon(q
            ? new St.Icon({icon_name: 'edit-clear-symbolic', icon_size: 16}) : null);
        this._build(8);
        this._select(0, false);     // no highlight until the arrows are used
        this._markTab();
        this._idle = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._build(3);
            if (this._queue.length)
                return GLib.SOURCE_CONTINUE;
            this._idle = 0;
            return GLib.SOURCE_REMOVE;
        });
    }

    _build(count) {
        for (const item of this._queue.splice(0, count)) {
            if (item.head !== undefined) {
                const label = new St.Label({style_class: 'ep-head', text: SECTIONS[item.head][1]});
                this._heads[item.head] = label;
                this._list.add_child(label);
                continue;
            }
            const row = new St.BoxLayout({style_class: 'ep-row'});
            for (const ch of item.row) {
                const b = new St.Button({style_class: 'ep-emoji', label: ch});
                b.connect('clicked', () => this._pick(ch));
                this._buttons.push(b);
                row.add_child(b);
            }
            this._list.add_child(row);
        }
    }

    _adjustment() {
        return this._scroll.vadjustment ?? this._scroll.vscroll.adjustment;
    }

    // Keep the category currently in view marked in the bottom bar
    _markTab() {
        const top = this._adjustment().value;
        const searching = !!this._entry.get_text().trim();
        let current = !searching && this._settings.get_strv('recent').length
            ? 0 : this._heads.findIndex(Boolean);
        this._heads.forEach((head, i) => {
            if (top > 0 && head.get_allocation_box().y1 <= top + 2)
                current = i;
        });
        this._tabs.forEach((tab, i) => i === current
            ? tab.add_style_pseudo_class('checked')
            : tab.remove_style_pseudo_class('checked'));
    }

    _jump(i) {
        global.stage.set_key_focus(this._ui);   // search field shows its idle outline
        if (this._entry.get_text())
            this._entry.set_text('');
        if (i === 0) {
            this._adjustment().value = 0;
            return;
        }
        while (!this._heads[i] && this._queue.length)
            this._build(10);
        this._build(8);                     // enough rows below to scroll to the top
        const head = this._heads[i];
        GLib.idle_add(GLib.PRIORITY_LOW, () => {   // wait for layout
            if (this._ui && this._heads[i] === head)
                this._adjustment().value = head.get_allocation_box().y1;
            return GLib.SOURCE_REMOVE;
        });
    }

    _select(n, show = true) {
        if (n >= this._buttons.length - COLS)
            this._build(3);
        if (!this._buttons.length)
            return;
        this._buttons[this._selected]?.remove_style_pseudo_class('selected');
        this._selected = Math.max(0, Math.min(n, this._buttons.length - 1));
        const b = this._buttons[this._selected];
        if (show)
            b.add_style_pseudo_class('selected');
        const adj = this._adjustment();
        const y = b.get_parent().get_allocation_box().y1;
        const h = b.height;
        if (h && y < adj.value)
            adj.value = y;
        else if (h && y + h > adj.value + adj.page_size)
            adj.value = y + h - adj.page_size;
    }

    _onEvent(e) {
        if (e.type() === Clutter.EventType.BUTTON_PRESS &&
            !this._ui.contains(global.stage.get_event_actor(e))) {
            this._close();
            return Clutter.EVENT_STOP;
        }
        if (e.type() !== Clutter.EventType.KEY_PRESS)
            return Clutter.EVENT_PROPAGATE;
        const key = e.get_key_symbol();
        const step = {[Clutter.KEY_Left]: -1, [Clutter.KEY_Right]: 1,
            [Clutter.KEY_Up]: -COLS, [Clutter.KEY_Down]: COLS}[key];
        if (key === Clutter.KEY_Escape)
            this._close();
        else if (key === Clutter.KEY_Return || key === Clutter.KEY_KP_Enter) {
            const b = this._buttons[this._selected];
            if (b)
                this._pick(b.label);
        } else if (!this._entry.clutter_text.has_key_focus() && e.get_key_unicode() > ' ') {
            this._entry.grab_key_focus();       // typing returns to the search field
            this._entry.set_text(this._entry.get_text() + e.get_key_unicode());
        } else if (step)
            this._select(this._selected + step);
        else
            return Clutter.EVENT_PROPAGATE;
        return Clutter.EVENT_STOP;
    }

    _pick(ch) {
        const recent = this._settings.get_strv('recent').filter(c => c !== ch);
        this._settings.set_strv('recent', [ch, ...recent].slice(0, COLS * 2));
        this._close();                       // hand focus back to the app first
        const clip = St.Clipboard.get_default();
        clip.set_text(St.ClipboardType.CLIPBOARD, ch);
        if (this._timer)
            GLib.source_remove(this._timer);
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 100, () => {
            this._timer = 0;
            if (Main.inputMethod.currentFocus) {
                Main.inputMethod.commit(ch);
            } else {                         // e.g. XWayland apps: paste instead
                clip.set_text(St.ClipboardType.PRIMARY, ch);
                this._keyboard ??= Clutter.get_default_backend().get_default_seat()
                    .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
                const send = (k, s) => this._keyboard.notify_keyval(GLib.get_monotonic_time(), k, s);
                send(Clutter.KEY_Shift_L, Clutter.KeyState.PRESSED);
                send(Clutter.KEY_Insert, Clutter.KeyState.PRESSED);
                send(Clutter.KEY_Insert, Clutter.KeyState.RELEASED);
                send(Clutter.KEY_Shift_L, Clutter.KeyState.RELEASED);
            }
            return GLib.SOURCE_REMOVE;
        });
    }
}
