# SSSj Notes

A multi-file browser-based rich text editor for Singapore O-Level students and teachers.  
Runs entirely in the browser — no server, no Node, no build step.

---

## Quick Start

**Online (GitHub Pages):** Open `index.html` via your GitHub Pages URL.

**Offline (local):**
1. Download the ZIP and unzip it
2. Download the `lib/` files (see below)
3. Double-click `index.html` in Windows Explorer — opens in Chrome or Edge

---

## File Structure

```
sssj-notes/
├── index.html
├── css/
│   └── app.css
├── js/
│   ├── editor.js       ProseMirror setup, schema, keymap
│   ├── math.js         Math groups, KaTeX rendering, palette
│   ├── toolbar.js      Toolbar buttons, tooltips, hint bar, state sync
│   ├── drawing.js      Canvas drawing, pen tools, shape recognition
│   ├── tables.js       Table insert, context menu, cell operations
│   ├── images.js       Image insert, resize, crop, transform
│   ├── files.js        Save, open, export, autosave, recent files
│   ├── media.js        Voice recording, audio playback
│   └── layout.js       Page size, margins, headers/footers, dark mode
└── lib/                (vendored offline copies — download URLs below)
    ├── katex.min.js
    ├── katex.min.css
    ├── katex-fonts/    (download the KaTeX fonts folder too)
    ├── prosemirror.js  (see note)
    ├── jspdf.min.js
    └── html2canvas.min.js
```

---

## lib/ — Offline Dependency Download URLs

For offline use, download each file and save it in `lib/`:

| File | URL |
|---|---|
| `katex.min.js` | https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js |
| `katex.min.css` | https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css |
| `auto-render.min.js` | https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js |
| KaTeX fonts folder | https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/fonts/ (download all) |
| `prosemirror-model.js` | https://cdn.jsdelivr.net/npm/prosemirror-model@1.21.3/dist/index.js |
| `prosemirror-state.js` | https://cdn.jsdelivr.net/npm/prosemirror-state@1.4.3/dist/index.js |
| `prosemirror-view.js` | https://cdn.jsdelivr.net/npm/prosemirror-view@1.33.7/dist/index.js |
| `prosemirror-transform.js` | https://cdn.jsdelivr.net/npm/prosemirror-transform@1.9.0/dist/index.js |
| `prosemirror-commands.js` | https://cdn.jsdelivr.net/npm/prosemirror-commands@1.5.2/dist/index.js |
| `prosemirror-keymap.js` | https://cdn.jsdelivr.net/npm/prosemirror-keymap@1.2.2/dist/index.js |
| `prosemirror-history.js` | https://cdn.jsdelivr.net/npm/prosemirror-history@1.3.2/dist/index.js |
| `prosemirror-inputrules.js` | https://cdn.jsdelivr.net/npm/prosemirror-inputrules@1.4.0/dist/index.js |
| `prosemirror-schema-list.js` | https://cdn.jsdelivr.net/npm/prosemirror-schema-list@1.3.0/dist/index.js |
| `prosemirror-gapcursor.js` | https://cdn.jsdelivr.net/npm/prosemirror-gapcursor@1.3.2/dist/index.js |
| `prosemirror-tables.js` | https://cdn.jsdelivr.net/npm/prosemirror-tables@1.3.7/dist/index.js |
| `prosemirror-dropcursor.js` | https://cdn.jsdelivr.net/npm/prosemirror-dropcursor@1.8.1/dist/index.js |
| `prosemirror-view.css` | https://cdn.jsdelivr.net/npm/prosemirror-view@1.33.7/style/prosemirror.css |
| `jspdf.min.js` | https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js |
| `html2canvas.min.js` | https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js |

After downloading, update the `<script src="...">` and `<link href="...">` paths in `index.html` to point to `lib/` instead of the CDN URLs.

---

## Features

- **Rich text editing** via ProseMirror — headings, bold, italic, underline, strikethrough, super/subscript, text colour, highlight, clear formatting
- **8 Math symbol groups** — all O-Level notation rendered by KaTeX, palette + keyboard shortcuts
- **Tables** — insert dialog, Tab navigation, right-click context menu, cell colour/border, merge/split
- **Images** — drag-drop or insert, full image toolbar (resize, crop, rotate, flip, float, caption, alt text)
- **Drawing** — canvas layer with 5 pen types, highlighter, eraser, lasso, ruler, shape recognition (circle, rect, triangle, line, arrow)
- **Voice memos** — record via MediaRecorder, embed as playable audio clips
- **Save/Open** — native `.sssj` format (JSON), File System Access API with `<a download>` fallback
- **Export** — HTML, PDF (jsPDF + html2canvas), PNG, LaTeX (.tex)
- **Autosave** — localStorage every 60 seconds
- **Page layout** — A4/A3/Letter, portrait/landscape, custom margins, ruled lines, grid
- **Find / Find & Replace** — highlighted matches, step-through
- **Outline panel** — live heading list, click to jump
- **Dark mode**, **focus mode**, **zoom** (Ctrl+scroll or toolbar)
- **Three-tier hints** — tooltip, hint bar, math symbol tier-3 tooltip

---

## Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| New | Ctrl+N |
| Open | Ctrl+O |
| Save | Ctrl+S |
| Print | Ctrl+P |
| Bold | Ctrl+B |
| Italic | Ctrl+I |
| Underline | Ctrl+U |
| Align left/centre/right/justify | Ctrl+L/E/R/J |
| Find | Ctrl+F |
| Find & Replace | Ctrl+H |
| Insert table | Ctrl+Shift+T |
| Insert image | Ctrl+Shift+I |
| Math: Operations | Ctrl+Shift+1 |
| Math: Misc | Ctrl+Shift+2 |
| Math: Functions & Calculus | Ctrl+Shift+3 |
| Math: Exponential & Log | Ctrl+Shift+4 |
| Math: Trigonometry | Ctrl+Shift+5 |
| Math: Set Notation | Ctrl+Shift+6 |
| Math: Vectors & Matrices | Ctrl+Shift+7 |
| Math: Probability & Statistics | Ctrl+Shift+8 |
| Zoom in/out | Ctrl+= / Ctrl+− |
| Focus mode | F11 |
| Undo / Redo | Ctrl+Z / Ctrl+Y |
| Paste without formatting | Ctrl+Shift+V |
| Tab in list | Tab / Shift+Tab |
| Tab between table cells | Tab / Shift+Tab |

---

## .sssj File Format

```json
{
  "title": "My Notes",
  "content": { /* ProseMirror document JSON */ },
  "drawings": [ "{ pathData, color, width, opacity, type }", "..." ],
  "images": { "img-123": "data:image/png;base64,..." },
  "audio":  { "audio-456": "data:audio/webm;base64,..." },
  "meta": {
    "pageSize": "A4",
    "orientation": "portrait",
    "margins": { "top": 96, "right": 96, "bottom": 96, "left": 96 },
    "created": 1700000000000,
    "modified": 1700000001000
  }
}
```

---

## Browser Compatibility

- **Chrome / Edge** — full feature support including File System Access API, handwriting recognition (on Android/ChromeOS)
- **Firefox** — full support; uses `<a download>` fallback for save
- **Safari** — supported; voice recording requires HTTPS
- Works via `file://` on Windows 10/11 (double-click `index.html`)
