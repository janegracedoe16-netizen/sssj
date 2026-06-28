/* js/files.js — Save, open, export, autosave, recent files */
'use strict';

(function () {
  const SSSJ = window.SSSJ;

  let currentFileHandle = null;  // File System Access API handle
  let isDirty = false;
  let autosaveTimer = null;
  const AUTOSAVE_KEY   = 'sssj_autosave';
  const RECENT_KEY     = 'sssj_recent';
  const AUTOSAVE_INTERVAL = 60000; // 60s

  // ── Doc title helper ─────────────────────────────────────────
  function getTitle() {
    return document.getElementById('doc-title').value || 'Untitled';
  }

  // ── Build .sssj JSON ─────────────────────────────────────────
  function buildSSSJ() {
    return JSON.stringify({
      title:    getTitle(),
      content:  SSSJ.getDocJSON(),
      drawings: SSSJ.getDrawingData ? SSSJ.getDrawingData() : [],
      images:   SSSJ.imageStore || {},
      audio:    SSSJ.audioStore  || {},
      meta: {
        pageSize:    SSSJ.layout ? SSSJ.layout.pageSize    : 'A4',
        orientation: SSSJ.layout ? SSSJ.layout.orientation : 'portrait',
        margins:     SSSJ.layout ? SSSJ.layout.margins     : null,
        created:     Date.now(),
        modified:    Date.now()
      }
    });
  }

  // ── Load .sssj JSON ──────────────────────────────────────────
  function loadSSSJ(text, filename) {
    try {
      const data = JSON.parse(text);
      document.getElementById('doc-title').value = data.title || 'Untitled';
      document.title = (data.title || 'Untitled') + ' — SSSj Notes';
      document.getElementById('status-filename').textContent = filename || data.title || 'Untitled';

      if (data.content) SSSJ.loadDocJSON(data.content);

      if (data.images) {
        Object.assign(SSSJ.imageStore, data.images);
        // Re-inject base64 src for any img nodes in the doc
        setTimeout(() => {
          document.querySelectorAll('img.pm-image[data-id]').forEach(img => {
            const id = img.getAttribute('data-id');
            if (data.images[id]) img.src = data.images[id];
          });
        }, 100);
      }

      if (data.audio) Object.assign(SSSJ.audioStore || {}, data.audio);

      if (data.drawings && SSSJ.loadDrawingData) {
        SSSJ.loadDrawingData(data.drawings);
      }

      if (data.meta && SSSJ.layout) {
        if (data.meta.pageSize)    SSSJ.layout.setPageSize(data.meta.pageSize);
        if (data.meta.orientation) SSSJ.layout.setOrientation(data.meta.orientation);
      }

      markSaved();
      addRecent(filename || data.title || 'Untitled');
    } catch (e) {
      alert('Could not open file: ' + e.message);
    }
  }

  // ── Save ──────────────────────────────────────────────────────
  async function saveDoc() {
    const text     = buildSSSJ();
    const filename = getTitle() + '.sssj';

    if ('showSaveFilePicker' in window) {
      try {
        if (!currentFileHandle) {
          currentFileHandle = await window.showSaveFilePicker({
            suggestedName: filename,
            types: [{ description: 'SSSj Notes', accept: { 'application/json': ['.sssj'] } }]
          });
        }
        const writable = await currentFileHandle.createWritable();
        await writable.write(text);
        await writable.close();
        markSaved();
        addRecent(currentFileHandle.name);
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
        // Fall through to download fallback
      }
    }

    // <a download> fallback
    downloadBlob(text, filename, 'application/json');
    markSaved();
    addRecent(filename);
  }

  async function saveAsDoc() {
    currentFileHandle = null;
    await saveDoc();
  }

  function downloadBlob(text, filename, type) {
    const blob = new Blob([text], { type });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // ── Open ──────────────────────────────────────────────────────
  function openDoc() {
    if (isDirty) {
      if (!confirm('You have unsaved changes. Open a new file anyway?')) return;
    }

    if ('showOpenFilePicker' in window) {
      window.showOpenFilePicker({
        types: [{ description: 'SSSj Notes', accept: { 'application/json': ['.sssj'] } }]
      }).then(async ([handle]) => {
        currentFileHandle = handle;
        const file = await handle.getFile();
        const text = await file.text();
        loadSSSJ(text, handle.name);
      }).catch(e => {
        if (e.name !== 'AbortError') {
          // Fall through to input fallback
          document.getElementById('open-file-input').click();
        }
      });
    } else {
      document.getElementById('open-file-input').click();
    }
  }

  document.getElementById('open-file-input').addEventListener('change', () => {
    const file = document.getElementById('open-file-input').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => loadSSSJ(e.target.result, file.name);
    reader.readAsText(file);
    document.getElementById('open-file-input').value = '';
  });

  // ── New ──────────────────────────────────────────────────────
  function newDoc() {
    if (isDirty) {
      if (!confirm('You have unsaved changes. Start a new document anyway?')) return;
    }
    currentFileHandle = null;
    SSSJ.clearDoc();
    SSSJ.clearDrawing && SSSJ.clearDrawing();
    document.getElementById('doc-title').value = 'Untitled Document';
    document.title = 'Untitled Document — SSSj Notes';
    document.getElementById('status-filename').textContent = 'Untitled Document';
    markSaved();
    isDirty = false;
  }

  // ── Autosave ─────────────────────────────────────────────────
  function scheduleAutosave() {
    isDirty = true;
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(autosave, AUTOSAVE_INTERVAL);
  }

  function autosave() {
    try {
      localStorage.setItem(AUTOSAVE_KEY, buildSSSJ());
      const el = document.getElementById('status-save');
      el.textContent = '● Autosaved';
      el.className   = 'autosaved';
    } catch(e) {}
  }

  // Restore autosave on load
  window.addEventListener('load', () => {
    const saved = localStorage.getItem(AUTOSAVE_KEY);
    if (saved) {
      if (confirm('A recent autosave was found. Restore it?')) {
        loadSSSJ(saved, 'Autosave');
      }
    }
  });

  function markSaved() {
    isDirty = false;
    const el = document.getElementById('status-save');
    el.textContent = '✓ Saved';
    el.className   = 'saved';
    clearTimeout(autosaveTimer);
    // Also update autosave store
    try { localStorage.setItem(AUTOSAVE_KEY, buildSSSJ()); } catch(e) {}
  }

  // ── Recent files ─────────────────────────────────────────────
  function addRecent(name) {
    try {
      let recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      recent = [name, ...recent.filter(n => n !== name)].slice(0, 10);
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch(e) {}
  }

  // ── Export ───────────────────────────────────────────────────
  function exportDoc(type) {
    switch (type) {
      case 'html':   exportHTML();  break;
      case 'pdf':    exportPDF();   break;
      case 'png':    exportPNG();   break;
      case 'tex':    exportLaTeX(); break;
      case 'sssj':   saveDoc();     break;
    }
  }
  SSSJ.exportDoc = exportDoc;

  function exportHTML() {
    const title   = getTitle();
    const pageEl  = document.getElementById('page-container');
    const katexCSS = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>${escapeHTML(title)}</title>
<link rel="stylesheet" href="${katexCSS}"/>
<style>
  body { font-family: Arial, sans-serif; max-width: 794px; margin: 40px auto; padding: 0 40px; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border: 1px solid #ccc; padding: 6px 10px; }
  th { background: #f0f4f9; }
  pre { background: #f6f8fa; border: 1px solid #ddd; padding: 10px; }
  blockquote { border-left: 4px solid #1a73e8; padding-left: 16px; color: #555; }
  .page-break { border-top: 2px dashed #ccc; margin: 16px 0; }
  img { max-width: 100%; }
  .voice-clip { background: #f0f4f9; border: 1px solid #ddd; border-radius: 16px; padding: 4px 10px; display: inline-flex; align-items: center; gap: 6px; }
</style>
</head>
<body>
<h1>${escapeHTML(title)}</h1>
${pageEl.innerHTML}
</body>
</html>`;
    downloadBlob(html, title + '.html', 'text/html');
  }

  function exportPDF() {
    const pageEl = document.getElementById('page-container');
    if (typeof html2canvas === 'undefined' || typeof jspdf === 'undefined') {
      alert('PDF export libraries not loaded. Check your internet connection.');
      return;
    }
    html2canvas(pageEl, { scale: 2, useCORS: true }).then(canvas => {
      const { jsPDF } = jspdf;
      const pdf   = new jsPDF({ unit: 'px', format: 'a4', orientation: 'portrait' });
      const pdfW  = pdf.internal.pageSize.getWidth();
      const pdfH  = pdf.internal.pageSize.getHeight();
      const imgW  = canvas.width;
      const imgH  = canvas.height;
      const ratio = pdfW / imgW;
      const pages = Math.ceil((imgH * ratio) / pdfH);

      for (let p = 0; p < pages; p++) {
        if (p > 0) pdf.addPage();
        const offsetY = p * pdfH / ratio;
        const sliceH  = Math.min(pdfH / ratio, imgH - offsetY);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width  = imgW;
        sliceCanvas.height = sliceH;
        const sc = sliceCanvas.getContext('2d');
        sc.drawImage(canvas, 0, offsetY, imgW, sliceH, 0, 0, imgW, sliceH);
        pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, pdfW, sliceH * ratio);
      }

      pdf.save(getTitle() + '.pdf');
    });
  }

  function exportPNG() {
    const pageEl = document.getElementById('page-container');
    if (typeof html2canvas === 'undefined') {
      alert('Export library not loaded.');
      return;
    }
    html2canvas(pageEl, { scale: 2, useCORS: true }).then(canvas => {
      canvas.toBlob(blob => {
        downloadBlob(blob, getTitle() + '.png', 'image/png');
      });
    });
  }

  function exportLaTeX() {
    const title = getTitle();
    let latex = `\\documentclass{article}\n\\usepackage{amsmath}\n\\usepackage{amssymb}\n\\title{${escapeLatex(title)}}\n\\begin{document}\n\\maketitle\n\n`;

    SSSJ.view.state.doc.descendants((node, pos) => {
      const sc = SSSJ.schema;
      if (node.type === sc.nodes.paragraph) {
        latex += node.textContent + '\n\n';
      } else if (node.type === sc.nodes.heading) {
        const cmds = ['\\section', '\\subsection', '\\subsubsection'];
        latex += (cmds[node.attrs.level - 1] || '\\section') + '{' + escapeLatex(node.textContent) + '}\n\n';
      } else if (node.type === sc.nodes.math_inline) {
        latex += `$${node.attrs.latex}$`;
      } else if (node.type === sc.nodes.horizontal_rule) {
        latex += '\\hrulefill\n\n';
      } else if (node.type === sc.nodes.page_break) {
        latex += '\\newpage\n\n';
      }
    });

    latex += '\\end{document}';
    downloadBlob(latex, title + '.tex', 'text/x-tex');
  }

  function escapeHTML(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function escapeLatex(s) {
    return String(s)
      .replace(/\\/g, '\\textbackslash{}')
      .replace(/[&%$#_{}~^]/g, '\\$&');
  }

  // ── Expose globals ────────────────────────────────────────────
  SSSJ.newDoc           = newDoc;
  SSSJ.openDoc          = openDoc;
  SSSJ.saveDoc          = saveDoc;
  SSSJ.saveAsDoc        = saveAsDoc;
  SSSJ.scheduleAutosave = scheduleAutosave;

  // ── Toolbar buttons ──────────────────────────────────────────
  document.getElementById('btn-new').addEventListener('click',    newDoc);
  document.getElementById('btn-open').addEventListener('click',   openDoc);
  document.getElementById('btn-save').addEventListener('click',   saveDoc);
  document.getElementById('btn-saveas').addEventListener('click', saveAsDoc);
  document.getElementById('btn-print').addEventListener('click',  () => window.print());

  // Warn before unload
  window.addEventListener('beforeunload', e => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Initial save state
  document.getElementById('status-save').textContent = 'Not saved';

  console.log('[SSSj] Files module ready.');

})();
