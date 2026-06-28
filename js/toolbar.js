/* js/toolbar.js — Toolbar buttons, tooltips, hint bar, state sync */
'use strict';

(function () {
  const SSSJ = window.SSSJ;
  const schema = SSSJ.schema;
  const view   = SSSJ.view;

  // ── Measure toolbar height → set main-layout top ─────────────
  function setLayoutTop() {
    const tb = document.getElementById('toolbar');
    const h  = tb ? tb.offsetHeight : 0;
    const layout = document.getElementById('main-layout');
    if (layout) layout.style.top = h + 'px';
  }
  setLayoutTop();
  new ResizeObserver(setLayoutTop).observe(document.getElementById('toolbar'));

  // ── Tooltip system ───────────────────────────────────────────
  const tooltip = document.getElementById('tooltip');
  let tooltipTimer = null;

  function showTooltip(el, x, y) {
    const label    = el.getAttribute('title') || el.textContent.trim().substring(0, 20);
    const shortcut = el.dataset.shortcut;
    tooltip.innerHTML = label + (shortcut ? `<span class="tooltip-shortcut">${shortcut}</span>` : '');
    tooltip.style.display = 'block';
    // Position
    let left = x, top = y + 20;
    if (left + tooltip.offsetWidth + 10 > window.innerWidth) left = window.innerWidth - tooltip.offsetWidth - 10;
    if (top + tooltip.offsetHeight + 4 > window.innerHeight) top = y - tooltip.offsetHeight - 4;
    tooltip.style.left = left + 'px';
    tooltip.style.top  = top  + 'px';
    tooltip.setAttribute('aria-hidden', 'false');
  }

  function hideTooltip() {
    clearTimeout(tooltipTimer);
    tooltip.style.display = 'none';
    tooltip.setAttribute('aria-hidden', 'true');
  }

  // ── Hint bar ─────────────────────────────────────────────────
  const hintBar = document.getElementById('hint-bar');

  function setHint(text) {
    hintBar.textContent = text || '';
  }

  // ── Attach tooltip + hint to all interactive elements ─────────
  function attachHints(root) {
    const els = root.querySelectorAll('[data-hint], [title]:not([data-hint])');
    els.forEach(el => {
      el.addEventListener('mouseenter', e => {
        const hint = el.dataset.hint;
        if (hint) setHint(hint);
        clearTimeout(tooltipTimer);
        tooltipTimer = setTimeout(() => {
          const label = el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent.trim().replace(/\s+/g,' ').substring(0, 30);
          if (label) showTooltip(el, e.clientX, e.clientY);
        }, 500);
      });
      el.addEventListener('mouseleave', () => {
        setHint('');
        hideTooltip();
      });
      el.addEventListener('focus', () => {
        const hint = el.dataset.hint;
        if (hint) setHint(hint);
      });
      el.addEventListener('blur', () => setHint(''));
    });
  }

  attachHints(document.body);
  SSSJ.attachHints = attachHints;

  // ── Toolbar state sync ────────────────────────────────────────
  function syncToolbar() {
    const { state } = view;
    const { schema: sc, selection } = state;
    const marks = selection.$head.marks();

    function hasMark(type) {
      return marks.some(m => m.type === type);
    }

    function toggle(id, active) {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', active);
    }

    toggle('btn-bold',          hasMark(sc.marks.strong));
    toggle('btn-italic',        hasMark(sc.marks.em));
    toggle('btn-underline',     hasMark(sc.marks.underline));
    toggle('btn-strikethrough', hasMark(sc.marks.strikethrough));
    toggle('btn-superscript',   hasMark(sc.marks.superscript));
    toggle('btn-subscript',     hasMark(sc.marks.subscript));

    // Block type
    const parent = selection.$head.parent;
    const styleSelect = document.getElementById('style-select');
    if (styleSelect) {
      const type = parent.type;
      const lvl  = parent.attrs.level;
      if      (type === sc.nodes.paragraph)    styleSelect.value = 'paragraph';
      else if (type === sc.nodes.heading && lvl === 1) styleSelect.value = 'heading1';
      else if (type === sc.nodes.heading && lvl === 2) styleSelect.value = 'heading2';
      else if (type === sc.nodes.heading && lvl === 3) styleSelect.value = 'heading3';
      else if (type === sc.nodes.subheading)   styleSelect.value = 'subheading';
      else if (type === sc.nodes.doc_title)    styleSelect.value = 'title';
      else if (type === sc.nodes.code_block)   styleSelect.value = 'code_block';
      else if (type === sc.nodes.blockquote)   styleSelect.value = 'blockquote';
      else if (type === sc.nodes.preformatted) styleSelect.value = 'preformatted';
    }

    // Alignment
    const align = parent.attrs && parent.attrs.align;
    ['left','center','right','justify'].forEach(a => {
      const el = document.getElementById(`btn-align-${a === 'center' ? 'center' : a}`);
      if (el) el.classList.toggle('active', align === a || (!align && a === 'left'));
    });
  }

  SSSJ.syncToolbar = syncToolbar;

  // ── Format buttons ───────────────────────────────────────────
  function fmtBtn(id, markType, attrs) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', () => {
      SSSJ.applyMark(markType, attrs);
    });
  }

  fmtBtn('btn-bold',          schema.marks.strong);
  fmtBtn('btn-italic',        schema.marks.em);
  fmtBtn('btn-underline',     schema.marks.underline);
  fmtBtn('btn-strikethrough', schema.marks.strikethrough);
  fmtBtn('btn-superscript',   schema.marks.superscript);
  fmtBtn('btn-subscript',     schema.marks.subscript);

  // Clear formatting
  document.getElementById('btn-clearfmt').addEventListener('click', () => {
    const { state: s, dispatch } = view;
    const { from, to } = s.selection;
    const tr = s.tr;
    // Remove all marks
    Object.values(schema.marks).forEach(mark => tr.removeMark(from, to, mark));
    // Reset paragraph attrs
    s.doc.nodesBetween(from, to, (node, pos) => {
      if (node.type === schema.nodes.paragraph) {
        tr.setNodeMarkup(pos, null, { align: null, indent: 0, lineHeight: null, letterSpacing: null, dir: null });
      }
    });
    dispatch(tr);
    view.focus();
  });

  // Text colour
  const textColorInput  = document.getElementById('text-color-input');
  const textColorSwatch = document.getElementById('text-color-swatch');
  textColorInput.addEventListener('input', () => {
    textColorSwatch.style.background = textColorInput.value;
  });
  textColorInput.addEventListener('change', () => {
    SSSJ.applyMark(schema.marks.textcolor, { color: textColorInput.value });
  });
  document.getElementById('btn-textcolor').addEventListener('click', () => {
    textColorInput.click();
  });

  // Highlight colour
  const hlColorInput  = document.getElementById('highlight-color-input');
  const hlColorSwatch = document.getElementById('highlight-color-swatch');
  hlColorInput.addEventListener('input', () => {
    hlColorSwatch.style.background = hlColorInput.value;
  });
  hlColorInput.addEventListener('change', () => {
    SSSJ.applyMark(schema.marks.highlight, { color: hlColorInput.value });
  });
  document.getElementById('btn-highlight').addEventListener('click', () => {
    hlColorInput.click();
  });

  // ── Paragraph style ──────────────────────────────────────────
  document.getElementById('style-select').addEventListener('change', e => {
    const val = e.target.value;
    if (val === 'heading1')    SSSJ.setBlockStyle('heading', { level: 1 });
    else if (val === 'heading2') SSSJ.setBlockStyle('heading', { level: 2 });
    else if (val === 'heading3') SSSJ.setBlockStyle('heading', { level: 3 });
    else if (val === 'subheading') SSSJ.setBlockStyle('subheading', {});
    else if (val === 'title')  SSSJ.setBlockStyle('doc_title', {});
    else if (val === 'code_block') SSSJ.setBlockStyle('code_block', {});
    else if (val === 'preformatted') SSSJ.setBlockStyle('preformatted', {});
    else if (val === 'blockquote') {
      SSSJ.execCommand(prosemirrorCommands.wrapIn(schema.nodes.blockquote));
      view.focus();
    }
    else SSSJ.setBlockStyle('paragraph', {});
  });

  // ── Font family ──────────────────────────────────────────────
  document.getElementById('font-family-select').addEventListener('change', e => {
    SSSJ.applyMark(schema.marks.fontfamily, { family: e.target.value });
  });

  // ── Font size ────────────────────────────────────────────────
  const fontSizeInput = document.getElementById('font-size-input');
  fontSizeInput.addEventListener('change', () => {
    const size = parseInt(fontSizeInput.value, 10);
    if (size >= 8 && size <= 72) {
      SSSJ.applyMark(schema.marks.fontsize, { size: size + 'pt' });
    }
  });

  // ── Line spacing ─────────────────────────────────────────────
  document.getElementById('line-spacing-select').addEventListener('change', e => {
    const val = e.target.value;
    if (val === 'custom') {
      document.getElementById('linespacing-dialog').hidden = false;
      return;
    }
    applyLineHeight(val);
  });

  function applyLineHeight(val) {
    const { state: s, dispatch } = view;
    const { from, to } = s.selection;
    const tr = s.tr;
    s.doc.nodesBetween(from, to, (node, pos) => {
      if (node.isBlock && node.attrs.lineHeight !== undefined) {
        tr.setNodeMarkup(pos, null, { ...node.attrs, lineHeight: val });
      }
    });
    dispatch(tr);
    view.focus();
  }

  document.getElementById('linespacing-ok').addEventListener('click', () => {
    const val = document.getElementById('linespacing-input').value;
    applyLineHeight(val);
    document.getElementById('linespacing-dialog').hidden = true;
  });
  document.getElementById('linespacing-cancel').addEventListener('click', () => {
    document.getElementById('linespacing-dialog').hidden = true;
    document.getElementById('line-spacing-select').value = '1.15';
  });

  // ── Letter spacing popup ─────────────────────────────────────
  const lsPopup   = document.getElementById('letter-spacing-popup');
  const lsRange   = document.getElementById('letter-spacing-range');
  const lsVal     = document.getElementById('letter-spacing-val');

  document.getElementById('btn-letter-spacing').addEventListener('click', () => {
    lsPopup.hidden = !lsPopup.hidden;
  });
  lsRange.addEventListener('input', () => {
    const v = parseFloat(lsRange.value);
    lsVal.textContent = v + 'px';
    const { state: s, dispatch } = view;
    const { from, to } = s.selection;
    const tr = s.tr;
    s.doc.nodesBetween(from, to, (node, pos) => {
      if (node.type === schema.nodes.paragraph) {
        tr.setNodeMarkup(pos, null, { ...node.attrs, letterSpacing: v });
      }
    });
    dispatch(tr);
  });
  document.addEventListener('click', e => {
    if (!lsPopup.hidden && !lsPopup.contains(e.target) && e.target.id !== 'btn-letter-spacing') {
      lsPopup.hidden = true;
    }
  });

  // ── Alignment ────────────────────────────────────────────────
  ['left','center','right','justify'].forEach(a => {
    const btn = document.getElementById(`btn-align-${a}`);
    if (btn) btn.addEventListener('click', () => {
      SSSJ.execCommand(SSSJ.setAlign(a));
      view.focus();
    });
  });

  // ── Indent / outdent ─────────────────────────────────────────
  document.getElementById('btn-indent').addEventListener('click',  () => { SSSJ.execCommand(SSSJ.indentCommand(1));  view.focus(); });
  document.getElementById('btn-outdent').addEventListener('click', () => { SSSJ.execCommand(SSSJ.indentCommand(-1)); view.focus(); });

  // ── Lists ─────────────────────────────────────────────────────
  document.getElementById('btn-ul').addEventListener('click', () => {
    SSSJ.execCommand(prosemirrorSchemaList.wrapInList(schema.nodes.bullet_list));
    view.focus();
  });
  document.getElementById('btn-ol').addEventListener('click', () => {
    SSSJ.execCommand(prosemirrorSchemaList.wrapInList(schema.nodes.ordered_list));
    view.focus();
  });
  document.getElementById('btn-checklist').addEventListener('click', () => {
    // Insert checklist item as bullet_list with custom attr
    SSSJ.execCommand(prosemirrorSchemaList.wrapInList(schema.nodes.bullet_list));
    view.focus();
  });

  // ── HR ───────────────────────────────────────────────────────
  document.getElementById('btn-hrule').addEventListener('click', () => {
    SSSJ.insertNode(schema.nodes.horizontal_rule.create());
  });

  // ── Text direction ───────────────────────────────────────────
  let textDir = 'ltr';
  document.getElementById('btn-textdir').addEventListener('click', () => {
    textDir = textDir === 'ltr' ? 'rtl' : 'ltr';
    document.getElementById('btn-textdir').textContent = textDir.toUpperCase();
    const { state: s, dispatch } = view;
    const { from, to } = s.selection;
    const tr = s.tr;
    s.doc.nodesBetween(from, to, (node, pos) => {
      if (node.type === schema.nodes.paragraph) {
        tr.setNodeMarkup(pos, null, { ...node.attrs, dir: textDir });
      }
    });
    dispatch(tr);
    view.focus();
  });

  // ── Insert: page break ───────────────────────────────────────
  document.getElementById('btn-page-break').addEventListener('click', () => {
    SSSJ.insertNode(schema.nodes.page_break.create());
  });

  // ── Insert: page number ──────────────────────────────────────
  document.getElementById('btn-page-number').addEventListener('click', () => {
    const { state: s, dispatch } = view;
    dispatch(s.tr.insertText('[Page]'));
    view.focus();
  });

  // ── Header/Footer dialog ─────────────────────────────────────
  document.getElementById('btn-header-footer').addEventListener('click', () => {
    document.getElementById('hf-dialog').hidden = false;
  });
  document.getElementById('hf-ok').addEventListener('click', () => {
    const hdr = document.getElementById('hf-header-input').value;
    const ftr = document.getElementById('hf-footer-input').value;
    const pn  = document.getElementById('hf-pagenum').checked;
    const dt  = document.getElementById('hf-date').checked;

    let hContent = hdr;
    let fContent = ftr;
    if (pn) { fContent += (fContent ? ' | ' : '') + '[Page]'; }
    if (dt) { fContent += (fContent ? ' | ' : '') + new Date().toLocaleDateString(); }

    document.getElementById('doc-header-content').textContent = hContent;
    document.getElementById('doc-footer-content').textContent = fContent;
    document.getElementById('hf-dialog').hidden = true;
  });
  document.getElementById('hf-cancel').addEventListener('click', () => {
    document.getElementById('hf-dialog').hidden = true;
  });

  // ── Find ─────────────────────────────────────────────────────
  const findBar     = document.getElementById('find-bar');
  const findInput   = document.getElementById('find-input');
  const findCount   = document.getElementById('find-count');
  let findMatches   = [];
  let findCurrent   = -1;

  SSSJ.openFind = function() {
    findBar.hidden = false;
    findInput.focus();
    findInput.select();
  };

  document.getElementById('btn-find').addEventListener('click', SSSJ.openFind);
  document.getElementById('find-close').addEventListener('click', () => {
    findBar.hidden = true;
    clearFind();
  });

  function clearFind() {
    const { state: s, dispatch } = view;
    dispatch(s.tr.setMeta(SSSJ.findPluginKey, { term: '' }));
    findMatches = []; findCurrent = -1;
    findCount.textContent = '';
  }

  function doFind(term, current) {
    const { state: s, dispatch } = view;
    const tr = s.tr.setMeta(SSSJ.findPluginKey, { term, current });
    dispatch(tr);
    const fstate = SSSJ.findPluginKey.getState(view.state);
    findMatches = fstate.matches;
    findCurrent = fstate.current;
    findCount.textContent = findMatches.length ? `${findCurrent + 1}/${findMatches.length}` : '0 matches';
    // Scroll to current
    if (findMatches[findCurrent]) {
      const { from } = findMatches[findCurrent];
      view.dispatch(view.state.tr.setSelection(
        prosemirrorState.TextSelection.create(view.state.doc, from)
      ));
    }
  }

  findInput.addEventListener('input', () => {
    findCurrent = 0;
    doFind(findInput.value, 0);
  });
  findInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === 'F3') {
      e.preventDefault();
      stepFind(e.shiftKey ? -1 : 1);
    }
    if (e.key === 'Escape') {
      findBar.hidden = true;
      clearFind();
    }
  });
  document.getElementById('find-next').addEventListener('click', () => stepFind(1));
  document.getElementById('find-prev').addEventListener('click', () => stepFind(-1));

  function stepFind(dir) {
    if (!findMatches.length) return;
    findCurrent = (findCurrent + dir + findMatches.length) % findMatches.length;
    doFind(findInput.value, findCurrent);
  }

  // ── Find & Replace ───────────────────────────────────────────
  const frBar = document.getElementById('findreplace-bar');

  SSSJ.openFindReplace = function() {
    frBar.hidden = false;
    document.getElementById('fr-find').focus();
  };

  document.getElementById('btn-findreplace').addEventListener('click', SSSJ.openFindReplace);
  document.getElementById('fr-close').addEventListener('click', () => { frBar.hidden = true; clearFind(); });

  document.getElementById('fr-replace-one').addEventListener('click', () => {
    const term    = document.getElementById('fr-find').value;
    const replace = document.getElementById('fr-replace').value;
    if (!term) return;
    const { state: s, dispatch } = view;
    doFind(term, findCurrent);
    const match = findMatches[findCurrent];
    if (!match) return;
    dispatch(s.tr.insertText(replace, match.from, match.to));
    doFind(term, findCurrent);
  });

  document.getElementById('fr-replace-all').addEventListener('click', () => {
    const term    = document.getElementById('fr-find').value;
    const replace = document.getElementById('fr-replace').value;
    if (!term) return;
    doFind(term, 0);
    const { state: s, dispatch } = view;
    const tr = s.tr;
    // Replace from end to start to keep positions valid
    [...findMatches].reverse().forEach(m => tr.insertText(replace, m.from, m.to));
    dispatch(tr);
    clearFind();
  });

  // ── Zoom ─────────────────────────────────────────────────────
  let zoomLevel = 1.0;
  const zoomStatus = document.getElementById('status-zoom');
  const pageContainer = document.getElementById('page-container');

  function setZoom(level) {
    zoomLevel = Math.max(0.25, Math.min(3.0, level));
    pageContainer.style.transform = `scale(${zoomLevel})`;
    zoomStatus.textContent = Math.round(zoomLevel * 100) + '%';
  }

  SSSJ.zoomIn  = () => setZoom(zoomLevel + 0.1);
  SSSJ.zoomOut = () => setZoom(zoomLevel - 0.1);

  document.getElementById('btn-zoom-in').addEventListener('click',  SSSJ.zoomIn);
  document.getElementById('btn-zoom-out').addEventListener('click', SSSJ.zoomOut);

  // Ctrl+scroll to zoom
  document.getElementById('editor-area').addEventListener('wheel', e => {
    if (e.ctrlKey) {
      e.preventDefault();
      setZoom(zoomLevel - e.deltaY * 0.001);
    }
  }, { passive: false });

  // ── Focus mode ───────────────────────────────────────────────
  let focusMode = false;
  document.getElementById('btn-focus-mode').addEventListener('click', toggleFocusMode);
  document.addEventListener('keydown', e => {
    if (e.key === 'F11') { e.preventDefault(); toggleFocusMode(); }
    if (e.key === 'Escape' && focusMode) toggleFocusMode();
  });
  function toggleFocusMode() {
    focusMode = !focusMode;
    document.body.classList.toggle('focus-mode', focusMode);
    if (!focusMode) setLayoutTop();
  }

  // ── Dark mode ────────────────────────────────────────────────
  document.getElementById('btn-dark-mode').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
  });

  // ── Outline panel toggle ─────────────────────────────────────
  const outlinePanel = document.getElementById('outline-panel');
  document.getElementById('btn-outline-panel').addEventListener('click', () => {
    outlinePanel.classList.toggle('hidden');
  });
  document.getElementById('outline-close').addEventListener('click', () => {
    outlinePanel.classList.add('hidden');
  });

  // ── Spell check ──────────────────────────────────────────────
  let spellCheck = true;
  document.getElementById('btn-spellcheck').addEventListener('click', () => {
    spellCheck = !spellCheck;
    view.dom.setAttribute('spellcheck', spellCheck.toString());
    document.getElementById('btn-spellcheck').classList.toggle('active', spellCheck);
  });

  // ── Export dropdown ──────────────────────────────────────────
  const exportMenu = document.getElementById('export-menu');
  document.getElementById('btn-export').addEventListener('click', e => {
    e.stopPropagation();
    exportMenu.classList.toggle('open');
  });
  document.addEventListener('click', () => exportMenu.classList.remove('open'));

  exportMenu.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('click', () => {
      const type = item.dataset.export;
      SSSJ.exportDoc && SSSJ.exportDoc(type);
      exportMenu.classList.remove('open');
    });
  });

  // ── Drawing button ───────────────────────────────────────────
  document.getElementById('btn-drawing').addEventListener('click', () => {
    SSSJ.toggleDrawingMode && SSSJ.toggleDrawingMode();
  });

  // ── Voice memo button ────────────────────────────────────────
  document.getElementById('btn-voice-memo').addEventListener('click', () => {
    SSSJ.openVoicePanel && SSSJ.openVoicePanel();
  });

  // ── Outline list builder ─────────────────────────────────────
  function buildOutline() {
    const list = document.getElementById('outline-list');
    list.innerHTML = '';
    view.state.doc.descendants((node, pos) => {
      if (node.type === schema.nodes.heading) {
        const btn = document.createElement('button');
        btn.className = `outline-item outline-h${node.attrs.level}`;
        btn.textContent = node.textContent || `(Heading ${node.attrs.level})`;
        btn.addEventListener('click', () => {
          const domNode = view.nodeDOM(pos);
          if (domNode) domNode.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        list.appendChild(btn);
      }
      if (node.type === schema.nodes.subheading) {
        const btn = document.createElement('button');
        btn.className = 'outline-item outline-sub';
        btn.textContent = node.textContent;
        list.appendChild(btn);
      }
    });
  }

  // ── Status bar updater ───────────────────────────────────────
  function updateStatus() {
    document.getElementById('status-words').textContent = SSSJ.getWordCount() + ' words';
    document.getElementById('status-chars').textContent = SSSJ.getCharCount() + ' chars';
    const pos = SSSJ.getCursorPos();
    document.getElementById('status-cursor').textContent = `Ln ${pos.line + 1}, Col ${pos.col + 1}`;
  }

  // ── On doc change ────────────────────────────────────────────
  SSSJ.onDocChange = function(tr, newState) {
    updateStatus();
    if (tr.docChanged) {
      buildOutline();
      SSSJ.scheduleAutosave && SSSJ.scheduleAutosave();
      document.getElementById('status-save').textContent = '● Unsaved';
      document.getElementById('status-save').className = '';
    }
    syncToolbar();
  };

  // Doc title sync
  const docTitle = document.getElementById('doc-title');
  docTitle.addEventListener('input', () => {
    document.getElementById('status-filename').textContent = docTitle.value || 'Untitled';
    document.title = (docTitle.value || 'Untitled') + ' — SSSj Notes';
  });

  // Initial
  updateStatus();
  buildOutline();
  syncToolbar();

  console.log('[SSSj] Toolbar ready.');

})();
