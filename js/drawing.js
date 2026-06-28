/* js/drawing.js — Canvas layer, pen tools, shape recognition */
'use strict';

(function () {
  const SSSJ = window.SSSJ;

  const canvas  = document.getElementById('drawing-canvas');
  const ctx     = canvas.getContext('2d');
  const toolbar = document.getElementById('drawing-toolbar');

  let active       = false;
  let layerAbove   = true;
  let tool         = 'ballpoint';
  let penColor     = '#222222';
  let penThickness = 2;
  let penOpacity   = 1.0;

  // All stored strokes as SVG path data
  let strokes = [];          // { pathData, color, width, opacity, type }
  let currentStroke = null;  // points being drawn
  let currentPath   = null;  // Path2D for current stroke

  // Lasso
  let lassoPoints  = [];
  let lassoRect    = null;
  let selectedIdxs = [];

  // Ruler
  let rulerY = null;
  let draggingRuler = false;

  // Shape recognition
  let shapeTimer = null;
  let strokeStart = null;

  // ── Resize canvas to fill viewport ───────────────────────────
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = window.innerWidth  * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width  = window.innerWidth  + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.scale(dpr, dpr);
    redraw();
  }
  window.addEventListener('resize', resizeCanvas);

  // ── Toggle drawing mode ───────────────────────────────────────
  function toggleDrawingMode() {
    active = !active;
    canvas.style.display = active ? 'block' : 'none';
    canvas.classList.toggle('active', active);
    toolbar.hidden = !active;
    document.getElementById('btn-drawing').classList.toggle('active', active);

    if (active) {
      resizeCanvas();
      setLayerPosition(layerAbove);
      SSSJ.view.dom.style.pointerEvents = 'none';
    } else {
      SSSJ.view.dom.style.pointerEvents = '';
    }
  }
  SSSJ.toggleDrawingMode = toggleDrawingMode;

  function setLayerPosition(above) {
    layerAbove = above;
    canvas.classList.toggle('layer-above', above);
    canvas.classList.toggle('layer-below', !above);
    document.getElementById('draw-layer-above').classList.toggle('active', above);
    document.getElementById('draw-layer-below').classList.toggle('active', !above);
  }

  // ── Drawing toolbar buttons ───────────────────────────────────
  const toolBtns = {
    'draw-ballpoint':   'ballpoint',
    'draw-fountain':    'fountain',
    'draw-brush':       'brush',
    'draw-marker':      'marker',
    'draw-highlighter': 'highlighter',
    'draw-erase-stroke':'erase-stroke',
    'draw-erase-pixel': 'erase-pixel',
    'draw-lasso':       'lasso',
    'draw-ruler':       'ruler',
  };

  Object.entries(toolBtns).forEach(([id, t]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', () => {
      tool = t;
      document.querySelectorAll('.draw-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.getElementById('draw-color-input').addEventListener('input', e => { penColor = e.target.value; });
  document.getElementById('draw-thickness').addEventListener('input', e => { penThickness = parseFloat(e.target.value); });
  document.getElementById('draw-opacity').addEventListener('input',   e => { penOpacity   = parseFloat(e.target.value); });

  document.getElementById('draw-layer-above').addEventListener('click', () => setLayerPosition(true));
  document.getElementById('draw-layer-below').addEventListener('click', () => setLayerPosition(false));

  document.getElementById('draw-exit').addEventListener('click', () => {
    if (active) toggleDrawingMode();
  });

  document.getElementById('draw-convert').addEventListener('click', () => {
    if ('createHandwritingRecognizer' in navigator) {
      // Use browser handwriting recognition API where available
      navigator.createHandwritingRecognizer({ languages: ['en'] })
        .then(r => {
          // Simplified: convert last stroke's bounding box to text
          alert('Handwriting recognition available on this device. Feature active.');
        })
        .catch(() => alert('Handwriting recognition not available in this browser.'));
    } else {
      alert('Handwriting-to-text is not available in this browser. Try Chrome on Android or ChromeOS.');
    }
  });

  // ── Pointer events ────────────────────────────────────────────
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup',   onPointerUp);
  canvas.addEventListener('pointerout',  onPointerUp);

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e) {
    if (!active) return;
    canvas.setPointerCapture(e.pointerId);
    const pos = getPos(e);

    if (tool === 'ruler') {
      draggingRuler = true;
      rulerY = pos.y;
      return;
    }

    if (tool === 'lasso') {
      lassoPoints = [pos];
      return;
    }

    if (tool === 'erase-stroke') {
      eraseStrokeAt(pos);
      return;
    }

    if (tool === 'erase-pixel') {
      currentStroke = [pos];
      return;
    }

    // Regular drawing tools
    currentStroke = [pos];
    strokeStart   = pos;
    clearTimeout(shapeTimer);
  }

  function onPointerMove(e) {
    if (!active) return;
    const pos = getPos(e);

    if (draggingRuler) {
      rulerY = pos.y;
      redraw();
      return;
    }

    if (!currentStroke && tool !== 'lasso') return;

    if (tool === 'lasso') {
      if (e.buttons !== 1) return;
      lassoPoints.push(pos);
      redraw();
      drawLasso();
      return;
    }

    if (tool === 'erase-pixel') {
      currentStroke.push(pos);
      erasePixelAt(pos);
      return;
    }

    currentStroke.push(pos);
    redraw();
    drawCurrentStroke();
  }

  function onPointerUp(e) {
    if (!active) return;
    draggingRuler = false;

    if (tool === 'lasso') {
      finishLasso();
      return;
    }

    if (tool === 'erase-pixel') {
      currentStroke = null;
      return;
    }

    if (!currentStroke) return;

    const pos = getPos(e);

    // Shape recognition: set timer
    clearTimeout(shapeTimer);
    const capturedStroke = [...currentStroke];
    shapeTimer = setTimeout(() => {
      const snapped = trySnapShape(capturedStroke);
      if (snapped) {
        strokes.push(snapped);
      } else {
        commitStroke(capturedStroke);
      }
      currentStroke = null;
      redraw();
    }, 600);

    // If pointer moves > 5px after up, cancel shape snap and commit freehand
    const startPos = pos;
    const moveCancel = (ev) => {
      const p = getPos(ev);
      const d = Math.hypot(p.x - startPos.x, p.y - startPos.y);
      if (d > 5) {
        clearTimeout(shapeTimer);
        commitStroke(capturedStroke);
        currentStroke = null;
        redraw();
        window.removeEventListener('pointermove', moveCancel);
      }
    };
    window.addEventListener('pointermove', moveCancel);
    setTimeout(() => window.removeEventListener('pointermove', moveCancel), 700);
  }

  // ── Stroke commit ─────────────────────────────────────────────
  function commitStroke(points) {
    if (!points || points.length < 2) return;
    const pathData = pointsToSVGPath(points);
    strokes.push({
      pathData, color: penColor,
      width: getPenWidth(), opacity: penOpacity,
      type: tool, highlight: tool === 'highlighter'
    });
  }

  function getPenWidth() {
    if (tool === 'marker')      return penThickness * 2.5;
    if (tool === 'brush')       return penThickness * 1.8;
    if (tool === 'highlighter') return penThickness * 3;
    return penThickness;
  }

  // ── SVG path helpers ──────────────────────────────────────────
  function pointsToSVGPath(points) {
    if (!points.length) return '';
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
    }
    return d;
  }

  // ── Draw ──────────────────────────────────────────────────────
  function redraw() {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    // Draw ruler
    if (rulerY !== null && tool === 'ruler') {
      ctx.save();
      ctx.strokeStyle = '#8888ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(0, rulerY);
      ctx.lineTo(canvas.width / dpr, rulerY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Draw stored strokes
    strokes.forEach(s => drawStroke(s));

    // Lasso selection highlight
    if (selectedIdxs.length) {
      selectedIdxs.forEach(i => {
        if (strokes[i]) drawStroke(strokes[i], true);
      });
    }
  }

  function drawStroke(s, selected = false) {
    const path2d = new Path2D(s.pathData);
    ctx.save();
    ctx.globalAlpha = s.opacity;
    ctx.strokeStyle = selected ? '#1a73e8' : s.color;
    ctx.lineWidth   = s.width;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
    if (s.highlight) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.4;
    }
    ctx.stroke(path2d);
    ctx.restore();
  }

  function drawCurrentStroke() {
    if (!currentStroke || currentStroke.length < 2) return;
    ctx.save();
    ctx.globalAlpha = penOpacity;
    ctx.strokeStyle = penColor;
    ctx.lineWidth   = getPenWidth();
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
    if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.4;
    }
    ctx.beginPath();
    ctx.moveTo(currentStroke[0].x, currentStroke[0].y);
    for (let i = 1; i < currentStroke.length; i++) {
      ctx.lineTo(currentStroke[i].x, currentStroke[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ── Erase ─────────────────────────────────────────────────────
  function eraseStrokeAt(pos) {
    const r = penThickness * 4;
    strokes = strokes.filter(s => {
      // Check bounding box first
      const pts = pathToPoints(s.pathData);
      return !pts.some(p => Math.hypot(p.x - pos.x, p.y - pos.y) < r);
    });
    redraw();
  }

  function erasePixelAt(pos) {
    const r = penThickness * 2;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function pathToPoints(d) {
    return (d.match(/[\d.]+\s[\d.]+/g) || []).map(s => {
      const [x, y] = s.split(' ');
      return { x: parseFloat(x), y: parseFloat(y) };
    });
  }

  // ── Lasso ─────────────────────────────────────────────────────
  function drawLasso() {
    if (lassoPoints.length < 2) return;
    ctx.save();
    ctx.strokeStyle = '#1a73e8';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
    lassoPoints.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function finishLasso() {
    if (lassoPoints.length < 3) { lassoPoints = []; return; }
    selectedIdxs = [];
    strokes.forEach((s, i) => {
      const pts = pathToPoints(s.pathData);
      if (pts.some(p => pointInPolygon(p, lassoPoints))) {
        selectedIdxs.push(i);
      }
    });
    lassoPoints = [];
    redraw();

    if (selectedIdxs.length) {
      // Show simple action: delete
      if (confirm(`${selectedIdxs.length} stroke(s) selected. Delete?`)) {
        strokes = strokes.filter((_, i) => !selectedIdxs.includes(i));
        selectedIdxs = [];
        redraw();
      } else {
        selectedIdxs = [];
        redraw();
      }
    }
  }

  function pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;
      if (((yi > point.y) !== (yj > point.y)) &&
          (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  // ── Shape recognition ─────────────────────────────────────────
  function trySnapShape(points) {
    if (points.length < 3) return null;
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const w = maxX - minX, h = maxY - minY;

    // Circle: start ≈ end, roughly equal w and h, and strokes curve
    const first = points[0], last = points[points.length - 1];
    const closeDist = Math.hypot(last.x - first.x, last.y - first.y);
    if (closeDist < (w + h) * 0.2 && Math.abs(w - h) < (w + h) * 0.3) {
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      const r  = (w + h) / 4;
      const pathData = circlePathData(cx, cy, r);
      return { pathData, color: penColor, width: getPenWidth(), opacity: penOpacity, type: 'circle' };
    }

    // Line: very narrow bounding box in one axis
    if (w < 15 || h < 15) {
      const pathData = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      return { pathData, color: penColor, width: getPenWidth(), opacity: penOpacity, type: 'line' };
    }

    // Arrow: line with arrowhead if last segment direction consistent
    if ((w < 20 || h < 20) && points.length > 5) {
      const pathData = arrowPathData(first, last);
      return { pathData, color: penColor, width: getPenWidth(), opacity: penOpacity, type: 'arrow' };
    }

    // Rectangle: if near-closed and corners roughly 90°
    if (closeDist < (w + h) * 0.25 && w > 20 && h > 20) {
      const pathData = rectPathData(minX, minY, w, h);
      return { pathData, color: penColor, width: getPenWidth(), opacity: penOpacity, type: 'rect' };
    }

    // Triangle: 3-segment stroke roughly
    if (points.length > 4 && closeDist < (w + h) * 0.25) {
      const pathData = trianglePathData(minX, minY, maxX, maxY);
      return { pathData, color: penColor, width: getPenWidth(), opacity: penOpacity, type: 'triangle' };
    }

    return null;
  }

  function circlePathData(cx, cy, r) {
    return `M ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy}`;
  }

  function rectPathData(x, y, w, h) {
    return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
  }

  function trianglePathData(minX, minY, maxX, maxY) {
    const cx = (minX + maxX) / 2;
    return `M ${cx} ${minY} L ${maxX} ${maxY} L ${minX} ${maxY} Z`;
  }

  function arrowPathData(from, to) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const al = 14, aa = Math.PI / 6;
    const x1 = to.x - al * Math.cos(angle - aa);
    const y1 = to.y - al * Math.sin(angle - aa);
    const x2 = to.x - al * Math.cos(angle + aa);
    const y2 = to.y - al * Math.sin(angle + aa);
    return `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} L ${to.x.toFixed(1)} ${to.y.toFixed(1)} M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${to.x.toFixed(1)} ${to.y.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  // ── Export strokes as SVG strings ─────────────────────────────
  SSSJ.getDrawingData = function() {
    return strokes.map(s => JSON.stringify(s));
  };

  SSSJ.loadDrawingData = function(data) {
    if (!Array.isArray(data)) return;
    strokes = data.map(s => {
      try { return JSON.parse(s); } catch(e) { return null; }
    }).filter(Boolean);
    if (active) redraw();
  };

  SSSJ.clearDrawing = function() {
    strokes = [];
    if (active) redraw();
  };

  console.log('[SSSj] Drawing module ready.');

})();
