/* js/tables.js — Table insert, context menu, cell operations */
'use strict';

(function () {
  const SSSJ  = window.SSSJ;
  const view  = SSSJ.view;
  const schema = SSSJ.schema;

  const {
    addColumnAfter, addColumnBefore,
    addRowAfter, addRowBefore,
    deleteColumn, deleteRow,
    mergeCells, splitCell,
    toggleHeaderRow, setCellAttr,
    isInTable, selectionCell, tableNodes
  } = prosemirrorTables;

  // ── Open table insert dialog ──────────────────────────────────
  function openTableDialog() {
    document.getElementById('table-dialog').hidden = false;
    document.getElementById('table-rows').focus();
  }
  SSSJ.openTableDialog = openTableDialog;

  document.getElementById('btn-insert-table').addEventListener('click', openTableDialog);

  document.getElementById('table-insert-ok').addEventListener('click', () => {
    const rows   = parseInt(document.getElementById('table-rows').value, 10) || 3;
    const cols   = parseInt(document.getElementById('table-cols').value, 10) || 3;
    const header = document.getElementById('table-header').checked;
    document.getElementById('table-dialog').hidden = true;
    insertTable(rows, cols, header);
  });

  document.getElementById('table-insert-cancel').addEventListener('click', () => {
    document.getElementById('table-dialog').hidden = true;
  });

  document.getElementById('table-dialog').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('table-insert-ok').click();
    if (e.key === 'Escape') document.getElementById('table-insert-cancel').click();
  });

  // ── Insert table ──────────────────────────────────────────────
  function insertTable(rows, cols, withHeader) {
    const { state: s, dispatch } = view;
    const sc = s.schema;

    const cellNode  = (content) => sc.nodes.table_cell.createChecked(null, content);
    const headerCell= (content) => sc.nodes.table_header.createChecked(null, content);
    const emptyPara = () => sc.nodes.paragraph.createChecked();

    const tableRows = [];

    for (let r = 0; r < rows; r++) {
      const cells = [];
      for (let c = 0; c < cols; c++) {
        if (r === 0 && withHeader) {
          cells.push(headerCell([emptyPara()]));
        } else {
          cells.push(cellNode([emptyPara()]));
        }
      }
      tableRows.push(sc.nodes.table_row.createChecked(null, cells));
    }

    const table = sc.nodes.table.createChecked(null, tableRows);
    const tr = s.tr.replaceSelectionWith(table);
    dispatch(tr.scrollIntoView());
    view.focus();
  }

  // ── Context menu ──────────────────────────────────────────────
  const contextMenu = document.getElementById('table-context-menu');

  SSSJ.showTableContextMenu = function(event, editorView) {
    event.preventDefault();
    contextMenu.hidden = false;
    let left = event.clientX, top = event.clientY;
    if (left + 180 > window.innerWidth)  left = window.innerWidth - 185;
    if (top  + 280 > window.innerHeight) top  = window.innerHeight - 285;
    contextMenu.style.left = left + 'px';
    contextMenu.style.top  = top  + 'px';
  };

  // Close on outside click
  document.addEventListener('mousedown', e => {
    if (!contextMenu.hidden && !contextMenu.contains(e.target)) {
      contextMenu.hidden = true;
    }
  });

  // Context menu actions
  contextMenu.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      contextMenu.hidden = true;
      handleTableAction(action);
    });
  });

  function handleTableAction(action) {
    const { state: s, dispatch } = view;

    switch (action) {
      case 'row-above':  addRowBefore(s, dispatch); break;
      case 'row-below':  addRowAfter(s, dispatch);  break;
      case 'col-left':   addColumnBefore(s, dispatch); break;
      case 'col-right':  addColumnAfter(s, dispatch);  break;
      case 'del-row':    deleteRow(s, dispatch);    break;
      case 'del-col':    deleteColumn(s, dispatch); break;
      case 'merge':      mergeCells(s, dispatch);   break;
      case 'split':      splitCell(s, dispatch);    break;
      case 'header-row':
        if (typeof toggleHeaderRow === 'function') toggleHeaderRow(s, dispatch);
        break;
      case 'cell-color': {
        const color = prompt('Enter cell background colour (e.g. #ffffcc or yellow):');
        if (color) {
          try { setCellAttr('background', color)(s, dispatch); } catch(e) {}
        }
        break;
      }
      case 'cell-border': {
        const color = prompt('Enter cell border colour (e.g. #ff0000 or red):');
        if (color) {
          try { setCellAttr('borderColor', color)(s, dispatch); } catch(e) {}
        }
        break;
      }
    }
    view.focus();
  }

  console.log('[SSSj] Tables module ready.');

})();
