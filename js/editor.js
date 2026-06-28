/* js/editor.js — ProseMirror setup, schema, keymap */
'use strict';

// Wait for all PM globals to be available
(function () {

  // ── Namespace ──────────────────────────────────────────────────
  window.SSSJ = window.SSSJ || {};

  // ── Convenience aliases for ProseMirror UMD globals ──────────
  const {
    Schema, DOMParser: PMDOMParser, DOMSerializer
  } = prosemirrorModel;
  const { EditorState, Plugin, PluginKey, Transaction } = prosemirrorState;
  const { EditorView, Decoration, DecorationSet } = prosemirrorView;
  const { keymap }          = prosemirrorKeymap;
  const { history, undo, redo } = prosemirrorHistory;
  const { baseKeymap, toggleMark, setBlockType, wrapIn, lift,
          chainCommands, exitCode, selectAll,
          createParagraphNear, liftEmptyBlock,
          splitBlock, newlineInCode } = prosemirrorCommands;
  const { inputRules, wrappingInputRule, textblockTypeInputRule } = prosemirrorInputrules;
  const { addListNodes, wrapInList, splitListItem, liftListItem, sinkListItem } = prosemirrorSchemaList;
  const { dropCursor }  = prosemirrorDropcursor;
  const { gapCursor, GapCursor } = prosemirrorGapcursor;
  const {
    addColumnAfter, addColumnBefore, addRowAfter, addRowBefore,
    deleteColumn, deleteRow, mergeCells, splitCell,
    tableEditing, columnResizing, TableMap,
    goToNextCell, tableNodes, fixTables
  } = prosemirrorTables;

  // ── Schema ────────────────────────────────────────────────────
  const baseNodes = {
    doc:   { content: 'block+' },
    paragraph: {
      attrs:   { align: { default: null }, indent: { default: 0 },
                 lineHeight: { default: null }, letterSpacing: { default: null },
                 dir: { default: null } },
      group:   'block',
      content: 'inline*',
      parseDOM:[{ tag: 'p' }],
      toDOM(node) {
        const style = buildParaStyle(node.attrs);
        const attrs = style ? { style } : {};
        if (node.attrs.dir) attrs.dir = node.attrs.dir;
        return ['p', attrs, 0];
      }
    },
    heading: {
      attrs:   { level: { default: 1 }, align: { default: null } },
      group:   'block',
      content: 'inline*',
      defining: true,
      parseDOM: [1,2,3].map(i => ({ tag: `h${i}`, attrs: { level: i } })),
      toDOM(node) {
        const attrs = node.attrs.align ? { style: `text-align:${node.attrs.align}` } : {};
        return [`h${node.attrs.level}`, attrs, 0];
      }
    },
    subheading: {
      attrs:   { align: { default: null } },
      group:   'block',
      content: 'inline*',
      parseDOM:[{ tag: 'p.subheading' }],
      toDOM()   { return ['p', { class: 'subheading' }, 0]; }
    },
    doc_title: {
      attrs:   {},
      group:   'block',
      content: 'inline*',
      parseDOM:[{ tag: 'p.doc-title' }],
      toDOM()   { return ['p', { class: 'doc-title' }, 0]; }
    },
    blockquote: {
      group:   'block',
      content: 'block+',
      defining: true,
      parseDOM:[{ tag: 'blockquote' }],
      toDOM()   { return ['blockquote', 0]; }
    },
    code_block: {
      attrs:   { params: { default: '' } },
      group:   'block',
      content: 'text*',
      marks:   '',
      code:    true,
      defining: true,
      parseDOM:[{ tag: 'pre', preserveWhitespace: 'full' }],
      toDOM()   { return ['pre', ['code', 0]]; }
    },
    preformatted: {
      group:   'block',
      content: 'text*',
      marks:   '',
      code:    true,
      defining: true,
      parseDOM:[{ tag: 'pre.preformatted' }],
      toDOM()   { return ['pre', { class: 'preformatted' }, 0]; }
    },
    horizontal_rule: {
      group:   'block',
      parseDOM:[{ tag: 'hr' }],
      toDOM()   { return ['hr']; }
    },
    page_break: {
      group:   'block',
      parseDOM:[{ tag: 'div.page-break' }],
      toDOM()   { return ['div', { class: 'page-break' }]; }
    },
    image: {
      inline:    true,
      attrs: {
        src: {}, alt: { default: null }, title: { default: null },
        width:    { default: null }, style: { default: null },
        'data-id': { default: null }, caption: { default: null }
      },
      group:   'inline',
      draggable: true,
      parseDOM: [{ tag: 'img[src]', getAttrs(dom) {
        return { src: dom.getAttribute('src'), alt: dom.getAttribute('alt'),
                 title: dom.getAttribute('title'), width: dom.getAttribute('width'),
                 style: dom.getAttribute('style'), 'data-id': dom.getAttribute('data-id'),
                 caption: dom.getAttribute('data-caption') };
      }}],
      toDOM(node) {
        const { src, alt, title, width, style, caption } = node.attrs;
        const id = node.attrs['data-id'];
        const attrs = { src, class: 'pm-image' };
        if (alt) attrs.alt = alt;
        if (title) attrs.title = title;
        if (width) attrs.width = width;
        if (style) attrs.style = style;
        if (id) attrs['data-id'] = id;
        if (caption) attrs['data-caption'] = caption;
        return ['img', attrs];
      }
    },
    math_inline: {
      inline:    true,
      group:     'inline',
      attrs:     { latex: { default: '' } },
      atom:      true,
      parseDOM:  [{ tag: 'span.math-node', getAttrs(dom) { return { latex: dom.getAttribute('data-latex') || '' }; } }],
      toDOM(node) {
        const span = document.createElement('span');
        span.className = 'math-node';
        span.setAttribute('data-latex', node.attrs.latex);
        try {
          katex.render(node.attrs.latex, span, { throwOnError: false, displayMode: false });
        } catch(e) {
          span.textContent = node.attrs.latex;
        }
        return { dom: span };
      }
    },
    voice_clip: {
      inline:   true,
      group:    'inline',
      atom:     true,
      attrs:    { src: {}, 'data-id': { default: null } },
      parseDOM: [{ tag: 'span.voice-clip', getAttrs(dom) {
        const audio = dom.querySelector('audio');
        return { src: audio ? audio.src : '', 'data-id': dom.getAttribute('data-id') };
      }}],
      toDOM(node) {
        const wrap = document.createElement('span');
        wrap.className = 'voice-clip';
        wrap.setAttribute('data-id', node.attrs['data-id'] || '');
        wrap.innerHTML = `🎤 <audio controls src="${node.attrs.src}"></audio>`;
        return { dom: wrap };
      }
    },
    hard_break: {
      inline:   true,
      group:    'inline',
      selectable: false,
      parseDOM: [{ tag: 'br' }],
      toDOM()   { return ['br']; }
    },
    text:       { group: 'inline' }
  };

  function buildParaStyle(attrs) {
    const parts = [];
    if (attrs.align)        parts.push(`text-align:${attrs.align}`);
    if (attrs.indent)       parts.push(`padding-left:${attrs.indent * 24}px`);
    if (attrs.lineHeight)   parts.push(`line-height:${attrs.lineHeight}`);
    if (attrs.letterSpacing) parts.push(`letter-spacing:${attrs.letterSpacing}px`);
    return parts.join(';');
  }

  // Build nodes with table + list nodes merged in
  let nodesWithLists  = addListNodes(
    new prosemirrorModel.OrderedMap(Object.entries(baseNodes).map(([k,v]) => [k, v])),
    'paragraph block*',
    'block'
  );

  const tableNodeSet = tableNodes({
    tableGroup: 'block',
    cellContent: 'block+',
    cellAttributes: {
      background:  { default: null, getFromDOM(dom) { return dom.style.backgroundColor || null; },
                     setDOMAttr(val, attrs) { if (val) attrs.style = (attrs.style||'') + `background-color:${val};`; } },
      borderColor: { default: null, getFromDOM(dom) { return dom.style.borderColor || null; },
                     setDOMAttr(val, attrs) { if (val) attrs.style = (attrs.style||'') + `border-color:${val};`; } }
    }
  });

  // Marks
  const marks = {
    strong:    { parseDOM:[{ tag:'strong'},{tag:'b'},{style:'font-weight=bold'}],    toDOM(){ return ['strong',0]; } },
    em:        { parseDOM:[{ tag:'em'},{tag:'i'},{style:'font-style=italic'}],       toDOM(){ return ['em',0]; } },
    underline: { parseDOM:[{ tag:'u'},{style:'text-decoration=underline'}],          toDOM(){ return ['u',0]; } },
    strikethrough: { parseDOM:[{tag:'s'},{tag:'del'}],                               toDOM(){ return ['s',0]; } },
    superscript:   { parseDOM:[{tag:'sup'}],                                         toDOM(){ return ['sup',0]; } },
    subscript:     { parseDOM:[{tag:'sub'}],                                         toDOM(){ return ['sub',0]; } },
    textcolor: {
      attrs:   { color: {} },
      parseDOM:[{ style:'color', getAttrs(v){ return { color: v }; } }],
      toDOM(mark){ return ['span', { style:`color:${mark.attrs.color}` }, 0]; }
    },
    highlight: {
      attrs:   { color: {} },
      parseDOM:[{ style:'background-color', getAttrs(v){ return { color: v }; } }],
      toDOM(mark){ return ['span', { style:`background-color:${mark.attrs.color}` }, 0]; }
    },
    fontfamily: {
      attrs:   { family: {} },
      parseDOM:[{ style:'font-family', getAttrs(v){ return { family: v }; } }],
      toDOM(mark){ return ['span', { style:`font-family:${mark.attrs.family}` }, 0]; }
    },
    fontsize: {
      attrs:   { size: {} },
      parseDOM:[{ style:'font-size', getAttrs(v){ return { size: v }; } }],
      toDOM(mark){ return ['span', { style:`font-size:${mark.attrs.size}` }, 0]; }
    },
    code: {
      parseDOM:[{tag:'code'}],
      toDOM(){ return ['code',0]; }
    }
  };

  // Combine all nodes
  let allNodes = nodesWithLists;
  // Add table nodes
  for (const [k, v] of Object.entries(tableNodeSet)) {
    allNodes = allNodes.append({ [k]: v });
  }
  // Add remaining custom nodes not yet present
  for (const [k, v] of Object.entries({ math_inline: baseNodes.math_inline, voice_clip: baseNodes.voice_clip, page_break: baseNodes.page_break })) {
    allNodes = allNodes.append({ [k]: v });
  }

  const schema = new Schema({ nodes: allNodes, marks });
  SSSJ.schema = schema;
  SSSJ.PMDOMParser = PMDOMParser;
  SSSJ.DOMSerializer = DOMSerializer;

  // ── Plugins ──────────────────────────────────────────────────
  // Find/Highlight plugin
  const findPluginKey = new PluginKey('find');
  const findPlugin = new Plugin({
    key: findPluginKey,
    state: {
      init() { return { term: '', decos: DecorationSet.empty, matches: [], current: -1 }; },
      apply(tr, old) {
        const meta = tr.getMeta(findPluginKey);
        if (meta) {
          const { term, current } = meta;
          if (!term) return { term: '', decos: DecorationSet.empty, matches: [], current: -1 };
          const decos = [];
          const matches = [];
          const lc = term.toLowerCase();
          tr.doc.descendants((node, pos) => {
            if (!node.isText) return;
            const text = node.text.toLowerCase();
            let idx = 0;
            while ((idx = text.indexOf(lc, idx)) !== -1) {
              const from = pos + idx, to = from + term.length;
              matches.push({ from, to });
              decos.push(Decoration.inline(from, to, {
                class: matches.length - 1 === (current ?? -1) ? 'find-highlight current' : 'find-highlight'
              }));
              idx += term.length;
            }
          });
          return { term, decos: DecorationSet.create(tr.doc, decos), matches, current: current ?? (matches.length ? 0 : -1) };
        }
        const mapped = {
          term: old.term,
          decos: old.decos.map(tr.mapping, tr.doc),
          matches: old.matches,
          current: old.current
        };
        return mapped;
      }
    },
    props: {
      decorations(state) { return findPluginKey.getState(state).decos; }
    }
  });
  SSSJ.findPluginKey = findPluginKey;

  // ── State-sync plugin (toolbar updates) ──────────────────────
  const syncPlugin = new Plugin({
    view() { return { update() { SSSJ.syncToolbar && SSSJ.syncToolbar(); } }; }
  });

  // ── Build keymap ─────────────────────────────────────────────
  function buildKeymap(schema) {
    const keys = {};
    const mark = (key, type, attrs) => {
      keys[key] = toggleMark(type, attrs);
    };

    mark('Mod-b', schema.marks.strong);
    mark('Mod-i', schema.marks.em);
    mark('Mod-u', schema.marks.underline);

    // Heading
    for (let i = 1; i <= 3; i++) {
      keys[`Mod-Alt-${i}`] = setBlockType(schema.nodes.heading, { level: i });
    }
    keys['Mod-Alt-0'] = setBlockType(schema.nodes.paragraph);

    // Undo / redo
    keys['Mod-z']       = undo;
    keys['Mod-y']       = redo;
    keys['Mod-Shift-z'] = redo;

    // Select all
    keys['Mod-a'] = selectAll;

    // Hard break
    keys['Shift-Enter'] = chainCommands(exitCode, (state, dispatch) => {
      if (dispatch) dispatch(state.tr.replaceSelectionWith(schema.nodes.hard_break.create()).scrollIntoView());
      return true;
    });

    // Lists — Tab/Shift-Tab for sink/lift
    keys['Tab']       = (state, dispatch, view) => {
      if (sinkListItem(schema.nodes.list_item)(state, dispatch)) return true;
      if (goToNextCell(1)(state, dispatch))  return true;
      // Indent paragraph
      return indentCommand(1)(state, dispatch);
    };
    keys['Shift-Tab'] = (state, dispatch, view) => {
      if (liftListItem(schema.nodes.list_item)(state, dispatch)) return true;
      if (goToNextCell(-1)(state, dispatch)) return true;
      return indentCommand(-1)(state, dispatch);
    };

    keys['Enter']      = splitListItem(schema.nodes.list_item);

    // Alignment shortcuts
    keys['Mod-l'] = setAlign('left');
    keys['Mod-e'] = setAlign('center');
    keys['Mod-r'] = setAlign('right');
    keys['Mod-j'] = setAlign('justify');

    // Table insert
    keys['Mod-Shift-t'] = () => { SSSJ.openTableDialog && SSSJ.openTableDialog(); return true; };

    // Image insert
    keys['Mod-Shift-i'] = () => { SSSJ.openImageInsert && SSSJ.openImageInsert(); return true; };

    // Find
    keys['Mod-f'] = () => { SSSJ.openFind && SSSJ.openFind(); return true; };
    keys['Mod-h'] = () => { SSSJ.openFindReplace && SSSJ.openFindReplace(); return true; };

    // Math groups
    for (let i = 1; i <= 8; i++) {
      const groups = ['ops','misc','fx','exp','trig','set','vec','prob'];
      const g = groups[i-1];
      keys[`Mod-Shift-${i}`] = () => { SSSJ.openMathPalette && SSSJ.openMathPalette(g); return true; };
    }

    // New / Open / Save / Print
    keys['Mod-n'] = () => { SSSJ.newDoc && SSSJ.newDoc(); return true; };
    keys['Mod-o'] = () => { SSSJ.openDoc && SSSJ.openDoc(); return true; };
    keys['Mod-s'] = () => { SSSJ.saveDoc && SSSJ.saveDoc(); return true; };
    keys['Mod-p'] = () => { window.print(); return true; };

    // Zoom
    keys['Mod-='] = () => { SSSJ.zoomIn  && SSSJ.zoomIn();  return true; };
    keys['Mod--'] = () => { SSSJ.zoomOut && SSSJ.zoomOut(); return true; };

    return keymap(keys);
  }

  function setAlign(align) {
    return (state, dispatch) => {
      const { selection: sel, schema: sc, tr } = state;
      let changed = false;
      state.doc.nodesBetween(sel.from, sel.to, (node, pos) => {
        if (node.isBlock && (node.type === sc.nodes.paragraph || node.type === sc.nodes.heading ||
            node.type === sc.nodes.subheading || node.type === sc.nodes.doc_title)) {
          if (dispatch) tr.setNodeMarkup(pos, null, { ...node.attrs, align });
          changed = true;
        }
      });
      if (changed && dispatch) dispatch(tr.scrollIntoView());
      return changed;
    };
  }

  function indentCommand(dir) {
    return (state, dispatch) => {
      const { selection: sel, tr } = state;
      let changed = false;
      state.doc.nodesBetween(sel.from, sel.to, (node, pos) => {
        if (node.type === state.schema.nodes.paragraph) {
          const indent = Math.max(0, Math.min(10, (node.attrs.indent || 0) + dir));
          if (dispatch) tr.setNodeMarkup(pos, null, { ...node.attrs, indent });
          changed = true;
        }
      });
      if (changed && dispatch) dispatch(tr.scrollIntoView());
      return changed;
    };
  }
  SSSJ.setAlign = setAlign;
  SSSJ.indentCommand = indentCommand;

  // ── Input rules ──────────────────────────────────────────────
  function buildInputRules(schema) {
    const rules = [];
    // Markdown-ish heading
    for (let i = 1; i <= 3; i++) {
      rules.push(textblockTypeInputRule(
        new RegExp(`^(#{${i}})\\s$`),
        schema.nodes.heading, () => ({ level: i })
      ));
    }
    // Blockquote
    rules.push(wrappingInputRule(/^\s*>\s$/, schema.nodes.blockquote));
    // Bullet list
    rules.push(wrappingInputRule(/^\s*[-*]\s$/, schema.nodes.bullet_list));
    // Ordered list
    rules.push(wrappingInputRule(/^(\d+)\.\s$/, schema.nodes.ordered_list, match => ({ order: +match[1] })));
    return inputRules({ rules });
  }

  // ── Create editor ────────────────────────────────────────────
  const state = EditorState.create({
    schema,
    plugins: [
      buildInputRules(schema),
      buildKeymap(schema),
      keymap(baseKeymap),
      history(),
      columnResizing(),
      tableEditing(),
      dropCursor(),
      gapCursor(),
      findPlugin,
      syncPlugin
    ]
  });

  const view = new EditorView(document.getElementById('editor'), {
    state,
    dispatchTransaction(tr) {
      const newState = view.state.apply(tr);
      view.updateState(newState);
      SSSJ.onDocChange && SSSJ.onDocChange(tr, newState);
    },
    handleDOMEvents: {
      contextmenu(view, event) {
        // Let tables.js handle table right-clicks
        if (event.target.closest('td, th')) {
          SSSJ.showTableContextMenu && SSSJ.showTableContextMenu(event, view);
          event.preventDefault();
          return true;
        }
        return false;
      },
      drop(view, event) {
        // Image drag-drop
        const files = event.dataTransfer.files;
        if (files && files.length) {
          for (const file of files) {
            if (file.type.startsWith('image/')) {
              event.preventDefault();
              const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
              SSSJ.insertImageFile && SSSJ.insertImageFile(file, pos ? pos.pos : null);
              return true;
            }
          }
        }
        return false;
      }
    },
    attributes: { spellcheck: 'true' }
  });

  SSSJ.view      = view;
  SSSJ.EditorState = EditorState;
  SSSJ.toggleMark  = toggleMark;
  SSSJ.setBlockType = setBlockType;
  SSSJ.wrapInList  = wrapInList;
  SSSJ.setAlign    = setAlign;
  SSSJ.indentCommand = indentCommand;
  SSSJ.undo = undo;
  SSSJ.redo = redo;

  // ── Helpers ──────────────────────────────────────────────────
  SSSJ.insertMath = function(latex) {
    const { state, dispatch } = view;
    const node = state.schema.nodes.math_inline.create({ latex });
    const tr = state.tr.replaceSelectionWith(node);
    dispatch(tr.scrollIntoView());
    view.focus();
  };

  SSSJ.getDocJSON = function() {
    return view.state.doc.toJSON();
  };

  SSSJ.loadDocJSON = function(json) {
    try {
      const doc = schema.nodeFromJSON(json);
      const newState = EditorState.create({ schema, doc, plugins: view.state.plugins });
      view.updateState(newState);
    } catch(e) {
      console.error('Failed to load doc:', e);
    }
  };

  SSSJ.clearDoc = function() {
    const newState = EditorState.create({ schema, plugins: view.state.plugins });
    view.updateState(newState);
  };

  SSSJ.getWordCount = function() {
    let text = '';
    view.state.doc.descendants(n => { if (n.isText) text += n.text + ' '; });
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  SSSJ.getCharCount = function() {
    let count = 0;
    view.state.doc.descendants(n => { if (n.isText) count += n.text.length; });
    return count;
  };

  SSSJ.getCursorPos = function() {
    const sel = view.state.selection;
    const resolved = sel.$anchor;
    return { line: resolved.path[resolved.path.length - 2] || 0, col: resolved.parentOffset };
  };

  SSSJ.execCommand = function(cmd) {
    const { state: s, dispatch } = view;
    return cmd(s, dispatch, view);
  };

  SSSJ.applyMark = function(markType, attrs) {
    SSSJ.execCommand(toggleMark(markType, attrs));
    view.focus();
  };

  SSSJ.setBlockStyle = function(typeName, attrs) {
    const type = schema.nodes[typeName];
    if (!type) return;
    SSSJ.execCommand(setBlockType(type, attrs));
    view.focus();
  };

  SSSJ.insertNode = function(node) {
    const { state: s, dispatch } = view;
    dispatch(s.tr.replaceSelectionWith(node).scrollIntoView());
    view.focus();
  };

  // Paste without formatting
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'V') {
      e.preventDefault();
      navigator.clipboard.readText().then(text => {
        if (!text) return;
        const { state: s, dispatch } = view;
        dispatch(s.tr.insertText(text).scrollIntoView());
      }).catch(() => {});
    }
  });

  console.log('[SSSj] Editor initialised.');

})();
