#!/usr/bin/env python3
"""Add section headings to a CSS file without changing or reordering any code.
Usage: python3 organize_css.py yourfile.css   ->  yourfile.organized.css
"""
import re, sys, pathlib

# (first line where the section starts, heading), in file order
SECTIONS = [
 ('@import url(', 'IMPORTS AND ANIMATIONS'),
 ('/* Letters, numbers and everything else */', 'CUSTOM FONTS (letters and symbols)'),
 ('.unified-send-button {', 'CHAT SEND BUTTON'),
 ('/* Welcome Page Styling */', 'WELCOME PAGE'),
 ('/* Setting styles */', 'SETTINGS, SEARCH AND INPUT BOXES'),
 ('/* Git Graph radio button style  */', 'SOURCE CONTROL, RENAME BOX, ACTIVITY BAR ICONS'),
 ('/* Notification Popup */', 'NOTIFICATIONS'),
 ('/* Active tab color */', 'TABS AND UNSAVED COUNTER'),
 ('/* Suggestion Popups */', 'SUGGESTIONS AND TREE ICONS'),
 ('/* Extension style */', 'EXTENSIONS, SOURCE CONTROL, MCP'),
 ('/* Find box & Replace Box */', 'FIND AND REPLACE'),
 ('/* Product Icon Style */', 'ACTIVITY BAR, TABS AND PANELS'),
 ("/* Editor's Settings */", 'EDITOR: LINE NUMBERS, HOVER, TAB LABELS'),
 ('/* Ligature Enabler */', 'SYNTAX TOKENS, MENUS AND AGENT SESSIONS'),
 ('/* Profile */', 'PROFILES, MENUS AND TERMINAL'),
 ('/* File Explorer Selected Item */', 'FILE EXPLORER AND SIDEBAR'),
 ('/* Title Bar */', 'TITLE BAR AND SCROLLBARS'),
 ('/* Tooltip box style */', 'TOOLTIPS AND AGENT SEARCH PILL'),
 ('/* Remove background for lists */', 'COMMAND PALETTE AND WELCOME SCREEN'),
 ('/* Monaco-menu */', 'MENUS, HOVER WIDGETS AND CHAT'),
 ('/* Ctrl + Shift + F file of folder search */', 'FOLDER SEARCH, PANELS AND TIMELINE'),
 ('/* New Suggestion Styles  */', 'INLINE SUGGESTIONS, DIALOGS AND QUOTA'),
 ('/* Change Cursor style */', 'CURSOR AND BRACKETS'),
 ('.codicon-chat-model-provider-copilot:before {', 'EXTENSION PAGE, PARAMETER HINTS, KEYBINDINGS'),
 ('.action-widget {', 'MODEL PICKER, BROWSER AND STATUS BAR'),
 ('/* Update Popup */', 'UPDATES, EXTENSION BUTTONS, PEEK VIEW'),
 ('/* Indentation Guide Lines */', 'INDENT GUIDES, TABS AND PROBLEMS PANEL'),
 ('/* Agent Customization */', 'AGENT CUSTOMIZATION AND WORKSPACE TRUST'),
 ('/* codelens style */', 'CODELENS AND MARKDOWN'),
 ('/* Span Code */', 'CODE TOKEN FONTS (mtk classes)'),
 ('/* ---------- Slim scrollbar ---------- */', 'SLIM SCROLLBAR AND LATEST ADDITIONS'),
]

src = pathlib.Path(sys.argv[1])
lines = src.read_text(encoding='utf-8').split('\n')
out, i, missing = [], 0, []
for anchor, title in SECTIONS:
    j = next((k for k in range(i, len(lines)) if lines[k].strip().startswith(anchor.strip())), None)
    if j is None:
        missing.append(title); continue
    out += lines[i:j]
    out += ['/* ' + '=' * 70, '   ' + title, '   ' + '=' * 70 + ' */', '']
    i = j
out += lines[i:]
result = '\n'.join(out)

def code(s):  # CSS with comments and blank space removed
    return re.sub(r'\s+', '', re.sub(r'/\*.*?\*/', '', s, flags=re.S))
assert code(result) == code(src.read_text(encoding='utf-8')), 'Code would change; nothing written.'

dest = src.with_name(src.stem + '.organized.css')
dest.write_text(result, encoding='utf-8')
print('Wrote', dest)
if missing: print('Headings not placed:', ', '.join(missing))
