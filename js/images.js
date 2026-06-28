/* js/images.js — Image insert, resize, crop, transform */
'use strict';

(function () {
  const SSSJ  = window.SSSJ;
  const view  = SSSJ.view;
  const schema = SSSJ.schema;

  // Image store: nodeId → base64
  const imageStore = {};
  SSSJ.imageStore = imageStore;

  // Currently selected image node position + DOM element
  let selectedImagePos  = null;
  let selectedImageEl   = null;

  // ── Open image file picker ────────────────────────────────────
  const imageInput = document.getElementById('image-file-input');

  function openImageInsert() {
    imageInput.click();
  }
  SSSJ.openImageInsert = openImageInsert;

  document.getElementById('btn-insert-image').addEventListener('click', openImageInsert);

  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (file) insertImageFile(file, null);
    imageInput.value = '';
  });

  function insertImageFile(file, pos) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target.result;
      const id  = 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      imageStore[id] = src;
      const node = schema.nodes.image.create({
        src, 'data-id': id, alt: file.name || ''
      });
      const { state: s, dispatch } = view;
      let tr = s.tr;
      if (pos !== null && pos !== undefined) {
        tr = tr.insert(pos, node);
      } else {
        tr = tr.replaceSelectionWith(node);
      }
      dispatch(tr.scrollIntoView());
      view.focus();
    };
    reader.readAsDataURL(file);
  }
  SSSJ.insertImageFile = insertImageFile;

  // Drag & drop handled in editor.js handleDOMEvents.drop

  // ── Image selection via click ─────────────────────────────────
  view.dom.addEventListener('click', (e) => {
    const img = e.target.closest('img.pm-image');
    if (img) {
      selectImage(img);
    } else {
      deselectImage();
    }
  });

  function selectImage(imgEl) {
    document.querySelectorAll('img.pm-image').forEach(i => i.classList.remove('selected'));
    imgEl.classList.add('selected');
    selectedImageEl = imgEl;

    // Find ProseMirror position
    const pos = view.posAtDOM(imgEl, 0);
    selectedImagePos = pos;

    positionImageToolbar(imgEl);
    document.getElementById('image-toolbar').hidden = false;
  }

  function deselectImage() {
    document.querySelectorAll('img.pm-image').forEach(i => i.classList.remove('selected'));
    selectedImageEl  = null;
    selectedImagePos = null;
    document.getElementById('image-toolbar').hidden = true;
  }

  function positionImageToolbar(imgEl) {
    const rect = imgEl.getBoundingClientRect();
    const tb   = document.getElementById('image-toolbar');
    tb.style.left = Math.max(4, rect.left) + 'px';
    let top = rect.top - tb.offsetHeight - 6;
    if (top < 4) top = rect.bottom + 6;
    tb.style.top  = top + 'px';
  }

  // ── Image toolbar actions ─────────────────────────────────────
  document.getElementById('image-toolbar').querySelectorAll('button[data-img-action]').forEach(btn => {
    btn.addEventListener('click', () => handleImageAction(btn.dataset.imgAction));
  });

  function handleImageAction(action) {
    if (!selectedImageEl) return;
    const img = selectedImageEl;

    const getWidth = () => img.width || img.naturalWidth;

    switch (action) {
      case 'bigger':
        img.width = getWidth() * 1.2;
        break;
      case 'smaller':
        img.width = getWidth() * 0.8;
        break;
      case '50pct': {
        const pageW = document.getElementById('page').offsetWidth - (2 * 96);
        img.width = pageW * 0.5;
        break;
      }
      case '100pct': {
        const pageW2 = document.getElementById('page').offsetWidth - (2 * 96);
        img.width = pageW2;
        break;
      }
      case 'crop': {
        const top    = parseInt(prompt('Crop from top (px):', '0')   || '0', 10);
        const right  = parseInt(prompt('Crop from right (px):', '0') || '0', 10);
        const bottom = parseInt(prompt('Crop from bottom (px):', '0')|| '0', 10);
        const left   = parseInt(prompt('Crop from left (px):', '0')  || '0', 10);
        cropImage(img, top, right, bottom, left);
        break;
      }
      case 'rotate-l':  rotateImage(img, -90); break;
      case 'rotate-r':  rotateImage(img, 90);  break;
      case 'angle': {
        const deg = parseFloat(prompt('Rotation angle (degrees):', '0') || '0');
        rotateImage(img, deg);
        break;
      }
      case 'flip-h':
        img.style.transform = (img.style.transform || '').includes('scaleX(-1)')
          ? img.style.transform.replace(/\s*scaleX\(-1\)/g, '')
          : (img.style.transform || '') + ' scaleX(-1)';
        break;
      case 'flip-v':
        img.style.transform = (img.style.transform || '').includes('scaleY(-1)')
          ? img.style.transform.replace(/\s*scaleY\(-1\)/g, '')
          : (img.style.transform || '') + ' scaleY(-1)';
        break;
      case 'float-left':
        img.className = 'pm-image float-left selected';
        break;
      case 'center':
        img.className = 'pm-image center-img selected';
        break;
      case 'float-right':
        img.className = 'pm-image float-right selected';
        break;
      case 'inline':
        img.className = 'pm-image selected';
        break;
      case 'opacity': {
        const op = parseFloat(prompt('Opacity (0.0 – 1.0):', '1') || '1');
        img.style.opacity = Math.max(0, Math.min(1, op));
        break;
      }
      case 'border': {
        const col = prompt('Border colour (e.g. #000000):',  '#000000') || '#000000';
        const thk = prompt('Border thickness (px):', '2') || '2';
        img.style.border = `${thk}px solid ${col}`;
        break;
      }
      case 'caption': {
        const existing = img.nextElementSibling && img.nextElementSibling.classList.contains('image-caption')
          ? img.nextElementSibling.textContent : '';
        const cap = prompt('Caption text:', existing);
        if (cap !== null) {
          let capEl = img.nextElementSibling;
          if (!capEl || !capEl.classList.contains('image-caption')) {
            capEl = document.createElement('span');
            capEl.className = 'image-caption';
            img.insertAdjacentElement('afterend', capEl);
          }
          capEl.textContent = cap;
        }
        break;
      }
      case 'alttext': {
        const alt = prompt('Alt text (for screen readers):', img.alt || '');
        if (alt !== null) img.alt = alt;
        break;
      }
      case 'delete':
        if (selectedImagePos !== null) {
          const { state: s, dispatch } = view;
          dispatch(s.tr.delete(selectedImagePos, selectedImagePos + 1));
        } else {
          img.remove();
        }
        deselectImage();
        view.focus();
        return;
      case 'replace': {
        const replaceInput = document.getElementById('replace-image-input');
        replaceInput.onchange = () => {
          const file = replaceInput.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
            img.src = ev.target.result;
            const id = img.getAttribute('data-id');
            if (id) imageStore[id] = ev.target.result;
          };
          reader.readAsDataURL(file);
          replaceInput.value = '';
        };
        replaceInput.click();
        return;
      }
    }

    // Re-position toolbar after action
    setTimeout(() => positionImageToolbar(img), 50);
  }

  // ── Crop helper (canvas-based) ────────────────────────────────
  function cropImage(imgEl, top, right, bottom, left) {
    const offscreen = document.createElement('canvas');
    const nw = imgEl.naturalWidth, nh = imgEl.naturalHeight;
    offscreen.width  = nw - left - right;
    offscreen.height = nh - top  - bottom;
    const c = offscreen.getContext('2d');
    c.drawImage(imgEl, -left, -top);
    const newSrc = offscreen.toDataURL();
    imgEl.src = newSrc;
    const id = imgEl.getAttribute('data-id');
    if (id) imageStore[id] = newSrc;
  }

  // ── Rotate helper (canvas-based) ─────────────────────────────
  function rotateImage(imgEl, degrees) {
    const offscreen = document.createElement('canvas');
    const rad = degrees * Math.PI / 180;
    const nw  = imgEl.naturalWidth, nh = imgEl.naturalHeight;
    const cos = Math.abs(Math.cos(rad)), sin = Math.abs(Math.sin(rad));
    offscreen.width  = nw * cos + nh * sin;
    offscreen.height = nw * sin + nh * cos;
    const c = offscreen.getContext('2d');
    c.translate(offscreen.width / 2, offscreen.height / 2);
    c.rotate(rad);
    c.drawImage(imgEl, -nw / 2, -nh / 2);
    const newSrc = offscreen.toDataURL();
    imgEl.src = newSrc;
    imgEl.width = offscreen.width;
    const id = imgEl.getAttribute('data-id');
    if (id) imageStore[id] = newSrc;
  }

  // ── Close image toolbar when clicking elsewhere ───────────────
  document.addEventListener('mousedown', e => {
    const imgTb = document.getElementById('image-toolbar');
    if (!imgTb.hidden && !imgTb.contains(e.target) && !e.target.classList.contains('pm-image')) {
      deselectImage();
    }
  });

  console.log('[SSSj] Images module ready.');

})();
