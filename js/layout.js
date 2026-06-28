/* js/layout.js — Page size, margins, orientation, headers/footers, dark mode, ruled lines */
'use strict';

(function () {
  const SSSJ = window.SSSJ;

  // Layout state (queried by files.js)
  const layout = {
    pageSize:    'A4',
    orientation: 'portrait',
    margins:     { top: 96, right: 96, bottom: 96, left: 96 },

    setPageSize(size) {
      layout.pageSize = size;
      applyPageSize();
    },
    setOrientation(o) {
      layout.orientation = o;
      applyPageSize();
    }
  };
  SSSJ.layout = layout;

  // Page size dimensions (px @ 96dpi)
  const PAGE_SIZES = {
    A4:     { w: 794,  h: 1123 },
    A3:     { w: 1123, h: 1587 },
    Letter: { w: 816,  h: 1056 },
  };

  function applyPageSize() {
    const base = PAGE_SIZES[layout.pageSize] || PAGE_SIZES['A4'];
    let w, h;
    if (layout.orientation === 'landscape') {
      w = base.h; h = base.w;
    } else {
      w = base.w; h = base.h;
    }

    const page = document.getElementById('page-container');
    const pageZones = document.querySelectorAll('.page-zone, #doc-title-wrap');

    page.style.width    = w + 'px';
    page.style.minHeight = h + 'px';
    document.documentElement.style.setProperty('--page-w', w + 'px');
    document.documentElement.style.setProperty('--page-h', h + 'px');
    pageZones.forEach(el => el.style.width = w + 'px');
  }

  // ── Context menu for layout (right-click on page background) ──
  // We add a small Page Settings button to the view row
  const viewRow = document.getElementById('toolbar-row-view');
  const pageBtn = document.createElement('button');
  pageBtn.className = 'tb-btn';
  pageBtn.id        = 'btn-page-settings';
  pageBtn.textContent = '📄 Page';
  pageBtn.dataset.hint = 'Page settings — set page size, orientation, margins, ruled lines, and background colour.';
  viewRow.querySelector('.toolbar-group').appendChild(pageBtn);
  SSSJ.attachHints && SSSJ.attachHints(pageBtn.parentElement);

  pageBtn.addEventListener('click', () => openPageSettingsDialog());

  // ── Page settings dialog ─────────────────────────────────────
  function createPageDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'page-settings-dialog';
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="modal" style="min-width:320px">
        <h3>Page Settings</h3>
        <label>Page size
          <select id="ps-size">
            <option value="A4">A4 (210 × 297 mm)</option>
            <option value="A3">A3 (297 × 420 mm)</option>
            <option value="Letter">Letter (8.5 × 11 in)</option>
            <option value="custom">Custom…</option>
          </select>
        </label>
        <label>Orientation
          <select id="ps-orient">
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </label>
        <label style="flex-direction:column;align-items:flex-start;gap:4px">
          Margins (px)
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <label>Top    <input type="number" id="ps-mt" value="96" min="0" max="300" style="width:56px"/></label>
            <label>Right  <input type="number" id="ps-mr" value="96" min="0" max="300" style="width:56px"/></label>
            <label>Bottom <input type="number" id="ps-mb" value="96" min="0" max="300" style="width:56px"/></label>
            <label>Left   <input type="number" id="ps-ml" value="96" min="0" max="300" style="width:56px"/></label>
          </div>
        </label>
        <label>Background
          <input type="color" id="ps-bg" value="#ffffff" style="width:40px;height:28px;padding:2px;border:1px solid #ccc;border-radius:3px;cursor:pointer"/>
        </label>
        <label><input type="checkbox" id="ps-ruled"/> Ruled lines</label>
        <label><input type="checkbox" id="ps-grid"/>  Grid overlay</label>
        <div class="modal-btns">
          <button id="ps-ok">Apply</button>
          <button id="ps-cancel">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    // Populate from current state
    document.getElementById('ps-size').value   = layout.pageSize;
    document.getElementById('ps-orient').value = layout.orientation;
    document.getElementById('ps-mt').value = layout.margins.top;
    document.getElementById('ps-mr').value = layout.margins.right;
    document.getElementById('ps-mb').value = layout.margins.bottom;
    document.getElementById('ps-ml').value = layout.margins.left;

    document.getElementById('ps-ok').addEventListener('click', () => {
      const size   = document.getElementById('ps-size').value;
      const orient = document.getElementById('ps-orient').value;
      const mt = parseInt(document.getElementById('ps-mt').value, 10) || 96;
      const mr = parseInt(document.getElementById('ps-mr').value, 10) || 96;
      const mb = parseInt(document.getElementById('ps-mb').value, 10) || 96;
      const ml = parseInt(document.getElementById('ps-ml').value, 10) || 96;
      const bg = document.getElementById('ps-bg').value;
      const ruled  = document.getElementById('ps-ruled').checked;
      const grid   = document.getElementById('ps-grid').checked;

      layout.pageSize    = size === 'custom' ? layout.pageSize : size;
      layout.orientation = orient;
      layout.margins     = { top: mt, right: mr, bottom: mb, left: ml };

      applyPageSize();
      applyMargins(mt, mr, mb, ml);
      applyBackground(bg);
      applyRuled(ruled, grid);

      overlay.hidden = true;
    });

    document.getElementById('ps-cancel').addEventListener('click', () => {
      overlay.hidden = true;
    });

    overlay.addEventListener('mousedown', e => {
      if (e.target === overlay) overlay.hidden = true;
    });

    return overlay;
  }

  let pageDialog = null;
  function openPageSettingsDialog() {
    if (!pageDialog) pageDialog = createPageDialog();
    document.getElementById('ps-size').value   = layout.pageSize;
    document.getElementById('ps-orient').value = layout.orientation;
    pageDialog.hidden = false;
  }

  function applyMargins(t, r, b, l) {
    document.getElementById('page').style.padding = `${t}px ${r}px ${b}px ${l}px`;
    document.documentElement.style.setProperty('--page-margin', l + 'px');
  }

  function applyBackground(color) {
    document.getElementById('page-container').style.background = color;
    document.getElementById('page').style.background = color;
  }

  function applyRuled(ruled, grid) {
    const page = document.getElementById('page');
    page.classList.toggle('lined', ruled);
    page.classList.toggle('grid',  grid);
  }

  // ── Dark mode binding (also in toolbar.js, kept here for layout concerns) ──
  // (toolbar.js handles the toggle click; nothing extra needed here)

  // ── Manual page break rendering ────────────────────────────────
  // ProseMirror renders page_break as <div class="page-break">
  // CSS handles the visual; no JS needed beyond the node spec.

  // ── Pinch to zoom on touch ────────────────────────────────────
  let lastPinchDist = null;
  document.getElementById('editor-area').addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      lastPinchDist = Math.hypot(
        e.touches[1].clientX - e.touches[0].clientX,
        e.touches[1].clientY - e.touches[0].clientY
      );
    }
  }, { passive: true });

  document.getElementById('editor-area').addEventListener('touchmove', e => {
    if (e.touches.length === 2 && lastPinchDist !== null) {
      const dist = Math.hypot(
        e.touches[1].clientX - e.touches[0].clientX,
        e.touches[1].clientY - e.touches[0].clientY
      );
      const delta = dist - lastPinchDist;
      lastPinchDist = dist;
      SSSJ.zoomIn && SSSJ.zoomOut &&
        (delta > 0 ? SSSJ.zoomIn() : SSSJ.zoomOut());
    }
  }, { passive: true });

  document.getElementById('editor-area').addEventListener('touchend', () => {
    lastPinchDist = null;
  });

  console.log('[SSSj] Layout module ready.');

})();
