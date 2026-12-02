(function () {
  'use strict';

  /* ─── Layout Templates (9:16 Vertical Friendly + Classic) ──────── */
  var LAYOUTS = {
    free:      { name: 'Free Arrange', cells: null },
    full:      { name: 'Full',         cells: [{ x:0, y:0, w:1, h:1 }] },
    tb:        { name: 'Top / Bot',    cells: [{ x:0, y:0, w:1, h:0.5 }, { x:0, y:0.5, w:1, h:0.5 }] },
    lr:        { name: 'Left | Right', cells: [{ x:0, y:0, w:0.5, h:1 }, { x:0.5, y:0, w:0.5, h:1 }] },
    '3row':    { name: '3 Stack',      cells: [
      { x:0, y:0, w:1, h:0.333 }, { x:0, y:0.333, w:1, h:0.334 }, { x:0, y:0.667, w:1, h:0.333 }
    ]},
    'big-top': { name: 'Big Top + 2',  cells: [
      { x:0, y:0, w:1, h:0.6 }, { x:0, y:0.6, w:0.5, h:0.4 }, { x:0.5, y:0.6, w:0.5, h:0.4 }
    ]},
    'big-bot': { name: '2 + Big Bot',  cells: [
      { x:0, y:0, w:0.5, h:0.4 }, { x:0.5, y:0, w:0.5, h:0.4 }, { x:0, y:0.4, w:1, h:0.6 }
    ]},
    '2x2':     { name: '2 × 2',        cells: [
      { x:0, y:0, w:0.5, h:0.5 }, { x:0.5, y:0, w:0.5, h:0.5 },
      { x:0, y:0.5, w:0.5, h:0.5 }, { x:0.5, y:0.5, w:0.5, h:0.5 }
    ]},
    '2x3':     { name: '2 × 3 Grid',   cells: [
      { x:0, y:0,     w:0.5, h:0.333 }, { x:0.5, y:0,     w:0.5, h:0.333 },
      { x:0, y:0.333, w:0.5, h:0.334 }, { x:0.5, y:0.333, w:0.5, h:0.334 },
      { x:0, y:0.667, w:0.5, h:0.333 }, { x:0.5, y:0.667, w:0.5, h:0.333 }
    ]},
    '3col':    { name: '3 Columns',    cells: [
      { x:0, y:0, w:0.333, h:1 }, { x:0.333, y:0, w:0.334, h:1 }, { x:0.667, y:0, w:0.333, h:1 }
    ]},
    pip:       { name: 'Pic-in-Pic',   cells: [
      { x:0, y:0, w:1, h:1 }, { x:0.62, y:0.66, w:0.34, h:0.30 }
    ]}
  };

  /* ─── Auto-Layout Generator (Any Count 1–16) ───────────────────── */
  function rowsToCells(rows) {
    var cells = [];
    var y = 0;
    var totalH = rows.reduce(function (s, r) { return s + r.h; }, 0) || 1;
    rows.forEach(function (row, ri) {
      var rh = ri === rows.length - 1 ? Math.max(0, 1 - y) : (row.h / totalH);
      var w = 1 / row.cols;
      for (var c = 0; c < row.cols; c++) {
        var x = c * w;
        var cw = c === row.cols - 1 ? Math.max(0, 1 - x) : w;
        cells.push({ x: x, y: y, w: cw, h: rh });
      }
      y += rh;
    });
    return cells;
  }

  function transposeCells(cells) {
    return cells.map(function (c) { return { x: c.y, y: c.x, w: c.h, h: c.w }; });
  }

  function distributeRows(count, maxCols, totalH) {
    var numRows = Math.ceil(count / maxCols);
    var base = Math.floor(count / numRows);
    var rem = count % numRows;
    var rows = [];
    for (var i = 0; i < numRows; i++) {
      var cols = base + (i >= numRows - rem ? 1 : 0);
      rows.push({ cols: cols, h: totalH / numRows });
    }
    return rows;
  }

  function getVariantsForCount(n, isLandscape) {
    n = clamp(Math.round(n) || 1, 1, 16);
    var specs;
    if (n === 1) {
      specs = [[{ cols: 1, h: 1 }]];
    } else if (n === 2) {
      specs = [
        [{ cols: 1, h: 0.5 }, { cols: 1, h: 0.5 }],
        [{ cols: 2, h: 1 }],
        [{ cols: 1, h: 0.65 }, { cols: 1, h: 0.35 }]
      ];
    } else if (n === 3) {
      specs = [
        [{ cols: 1, h: 0.58 }, { cols: 2, h: 0.42 }],
        [{ cols: 2, h: 0.42 }, { cols: 1, h: 0.58 }],
        [{ cols: 1, h: 0.333 }, { cols: 1, h: 0.334 }, { cols: 1, h: 0.333 }]
      ];
    } else if (n === 4) {
      specs = [
        [{ cols: 2, h: 0.5 }, { cols: 2, h: 0.5 }],
        [{ cols: 1, h: 0.5 }, { cols: 3, h: 0.5 }],
        [{ cols: 1, h: 0.34 }, { cols: 2, h: 0.33 }, { cols: 1, h: 0.33 }]
      ];
    } else if (n === 5) {
      specs = [
        [{ cols: 1, h: 0.44 }, { cols: 2, h: 0.28 }, { cols: 2, h: 0.28 }],
        [{ cols: 2, h: 0.34 }, { cols: 1, h: 0.32 }, { cols: 2, h: 0.34 }],
        [{ cols: 2, h: 0.28 }, { cols: 2, h: 0.28 }, { cols: 1, h: 0.44 }],
        [{ cols: 2, h: 0.54 }, { cols: 3, h: 0.46 }]
      ];
    } else if (n === 6) {
      specs = [
        [{ cols: 2, h: 0.333 }, { cols: 2, h: 0.334 }, { cols: 2, h: 0.333 }],
        [{ cols: 1, h: 0.42 }, { cols: 2, h: 0.29 }, { cols: 3, h: 0.29 }],
        [{ cols: 1, h: 0.30 }, { cols: 2, h: 0.20 }, { cols: 2, h: 0.20 }, { cols: 1, h: 0.30 }]
      ];
    } else if (n === 7) {
      specs = [
        [{ cols: 1, h: 0.34 }, { cols: 2, h: 0.22 }, { cols: 2, h: 0.22 }, { cols: 2, h: 0.22 }],
        [{ cols: 2, h: 0.31 }, { cols: 3, h: 0.38 }, { cols: 2, h: 0.31 }],
        [{ cols: 1, h: 0.36 }, { cols: 3, h: 0.32 }, { cols: 3, h: 0.32 }]
      ];
    } else if (n === 8) {
      specs = [
        [{ cols: 2, h: 0.25 }, { cols: 2, h: 0.25 }, { cols: 2, h: 0.25 }, { cols: 2, h: 0.25 }],
        [{ cols: 1, h: 0.34 }, { cols: 2, h: 0.22 }, { cols: 3, h: 0.22 }, { cols: 2, h: 0.22 }],
        [{ cols: 2, h: 0.32 }, { cols: 3, h: 0.34 }, { cols: 3, h: 0.34 }]
      ];
    } else if (n === 9) {
      specs = [
        [{ cols: 3, h: 0.333 }, { cols: 3, h: 0.334 }, { cols: 3, h: 0.333 }],
        [{ cols: 1, h: 0.32 }, { cols: 2, h: 0.22 }, { cols: 3, h: 0.23 }, { cols: 3, h: 0.23 }],
        [{ cols: 2, h: 0.25 }, { cols: 2, h: 0.25 }, { cols: 2, h: 0.25 }, { cols: 3, h: 0.25 }]
      ];
    } else {
      specs = [
        distributeRows(n, n <= 10 ? 2 : 3, 1),
        [{ cols: 1, h: 0.32 }].concat(distributeRows(n - 1, 3, 0.68)),
        distributeRows(n - 1, 3, 0.68).concat([{ cols: 1, h: 0.32 }])
      ];
    }

    return specs.map(function (rows) {
      var cells = rowsToCells(rows);
      return isLandscape ? transposeCells(cells) : cells;
    });
  }

  /* ─── State (Default 9:16 Vertical) ────────────────────────────── */
  var state = {
    layoutKey: 'tb',
    customCount: 5,
    customVariant: 0,
    customCells: null,
    gap: 8, radius: 0, bgColor: '#000000',
    outW: 720, outH: 1280,
    photoDuration: 5,
    cells: [],
    freeItems: []
  };
  var freeIdSeq = 0;
  var rafId = null;
  var isRecording = false;
  var mediaRecorder = null;
  var sharedAudioCtx = null;

  /* free-mode interaction */
  var freeInter = {
    drag: null,
    dragOx: 0, dragOy: 0,
    resize: null,
    resizeHandle: '',
    resizeStartX: 0, resizeStartY: 0,
    resizeStartItem: null
  };

  /* ─── Helpers ───────────────────────────────────────────────────── */
  function ce(tag, cls, html) {
    var el = document.createElement(tag);
    if (tag === 'button') el.type = 'button';
    if (cls) el.className = cls;
    if (html !== undefined) el.innerHTML = html;
    return el;
  }
  function showVcError(msg) {
    var box = document.getElementById('vc-err');
    if (box) { box.textContent = msg; box.hidden = false; }
    if (window.TQ) window.TQ.showError(msg);
  }
  function clearVcError() {
    var box = document.getElementById('vc-err');
    if (box) { box.hidden = true; box.textContent = ''; }
    if (window.TQ) window.TQ.clearError();
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isFree() { return state.layoutKey === 'free'; }
  function getActiveCells() {
    if (state.layoutKey === 'custom' && state.customCells) return state.customCells;
    return LAYOUTS[state.layoutKey] ? LAYOUTS[state.layoutKey].cells : null;
  }
  function getHandleDrawSize() { return Math.max(14, Math.round(Math.min(state.outW, state.outH) / 48)); }
  function getHandleHitSize()  { return Math.max(22, Math.round(Math.min(state.outW, state.outH) / 28)); }

  function loadFileIntoCell(cell, file) {
    clearVcError();
    if (cell.url) URL.revokeObjectURL(cell.url);
    if (cell.el && cell.el.tagName === 'VIDEO') cell.el.src = '';
    cell.file = file;
    cell.url = URL.createObjectURL(file);
    cell.type = file.type.startsWith('video') ? 'video' : 'image';
    cell.panX = 0; cell.panY = 0; cell.zoom = 1;
    if (cell.type === 'image') {
      var img = new Image();
      img.onerror = function () { showVcError('Could not load "' + file.name + '". Try JPG, PNG, WebP, or GIF.'); };
      img.src = cell.url;
      cell.el = img;
    } else {
      var vid = document.createElement('video');
      vid.src = cell.url;
      vid.loop = true;
      vid.muted = cell.muted;
      vid.playsInline = true;
      vid.crossOrigin = 'anonymous';
      vid.onerror = function () { showVcError('Could not play "' + file.name + '". Try an MP4 or WebM video file.'); };
      vid.play().catch(function () {});
      cell.el = vid;
    }
  }

  /* ─── Build UI ──────────────────────────────────────────────────── */
  var root = document.getElementById('tool');
  if (!root) return;
  root.innerHTML = '';

  /* Auto-Layout by Count Card */
  var autoBox = ce('div', 'vc-autogen');
  autoBox.innerHTML =
    '<div class="vc-autogen-head">' +
      '<h3 class="vc-label" style="margin:0">✨ Auto Layout by Photo / Video Count</h3>' +
      '<span class="vc-autogen-sub">Enter how many photos/videos you want (e.g. 5) or upload them all at once</span>' +
    '</div>' +
    '<div class="vc-autogen-row">' +
      '<label class="vc-count-lbl">Count <input type="number" id="vc-count" value="5" min="1" max="16"></label>' +
      '<button type="button" id="vc-gen-btn" class="vc-pick-btn">Create Layout</button>' +
      '<button type="button" id="vc-style-btn" class="vc-small-btn vc-style-btn" hidden>↻ Change Style</button>' +
      '<button type="button" id="vc-bulk-btn" class="vc-bulk-btn">＋ Upload Files &amp; Auto-Layout</button>' +
    '</div>' +
    '<div class="vc-quick-counts">' +
      '<span>Quick:</span>' +
      '<button type="button" class="vc-qnum" data-n="3">3</button>' +
      '<button type="button" class="vc-qnum" data-n="4">4</button>' +
      '<button type="button" class="vc-qnum" data-n="5">5</button>' +
      '<button type="button" class="vc-qnum" data-n="6">6</button>' +
      '<button type="button" class="vc-qnum" data-n="7">7</button>' +
      '<button type="button" class="vc-qnum" data-n="8">8</button>' +
      '<button type="button" class="vc-qnum" data-n="9">9</button>' +
    '</div>';
  root.appendChild(autoBox);

  var bulkInput = document.createElement('input');
  bulkInput.type = 'file';
  bulkInput.accept = 'image/*,video/*';
  bulkInput.multiple = true;
  bulkInput.style.display = 'none';
  root.appendChild(bulkInput);

  /* Layout picker */
  var layoutSection = ce('div', 'vc-section');
  layoutSection.innerHTML = '<h3 class="vc-label">Preset Layouts (9:16 Vertical &amp; Free)</h3>';
  var layoutGrid = ce('div', 'vc-layout-grid');
  layoutSection.appendChild(layoutGrid);
  root.appendChild(layoutSection);

  function updateAutoControls(totalVariants) {
    var styleBtn = document.getElementById('vc-style-btn');
    var countEl = document.getElementById('vc-count');
    if (countEl) countEl.value = String(state.customCount);
    if (styleBtn) {
      var showStyle = state.layoutKey === 'custom' && totalVariants > 1;
      styleBtn.hidden = !showStyle;
      if (showStyle) {
        styleBtn.textContent = '↻ Style ' + ((state.customVariant % totalVariants) + 1) + '/' + totalVariants;
      }
    }
    var qBtns = autoBox.querySelectorAll('.vc-qnum');
    Array.prototype.forEach.call(qBtns, function (b) {
      b.classList.toggle('active', state.layoutKey === 'custom' && +b.dataset.n === state.customCount);
    });
  }

  function applyCustomCount(n, keepVariant) {
    n = clamp(parseInt(n, 10) || 1, 1, 16);
    if (!keepVariant) {
      state.customVariant = (state.layoutKey === 'custom' && state.customCount === n) ? state.customVariant : 0;
    }
    state.customCount = n;
    var variants = getVariantsForCount(n, state.outW > state.outH);
    state.customVariant = state.customVariant % variants.length;
    state.customCells = variants[state.customVariant];
    state.layoutKey = 'custom';
    renderLayoutPicker();
    updateAutoControls(variants.length);
    applyLayout();
  }

  document.getElementById('vc-gen-btn').addEventListener('click', function () {
    applyCustomCount(document.getElementById('vc-count').value, false);
  });
  document.getElementById('vc-count').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCustomCount(this.value, false);
    }
  });
  document.getElementById('vc-style-btn').addEventListener('click', function () {
    var variants = getVariantsForCount(state.customCount, state.outW > state.outH);
    state.customVariant = (state.customVariant + 1) % variants.length;
    applyCustomCount(state.customCount, true);
  });
  Array.prototype.forEach.call(autoBox.querySelectorAll('.vc-qnum'), function (btn) {
    btn.addEventListener('click', function () {
      applyCustomCount(btn.dataset.n, false);
    });
  });
  document.getElementById('vc-bulk-btn').addEventListener('click', function () {
    bulkInput.click();
  });
  bulkInput.addEventListener('change', function () {
    var files = Array.prototype.slice.call(bulkInput.files, 0, 16);
    bulkInput.value = '';
    if (!files.length) return;
    if (isFree()) {
      files.forEach(addFreeItem);
      return;
    }
    applyCustomCount(files.length, false);
    files.forEach(function (f, i) {
      if (state.cells[i]) loadFileIntoCell(state.cells[i], f);
    });
    renderSlots();
  });

  function renderLayoutPicker() {
    layoutGrid.innerHTML = '';

    if (state.layoutKey === 'custom' && state.customCells) {
      var cBtn = ce('button', 'vc-layout-btn active');
      cBtn.title = 'Auto ' + state.customCount + ' items';
      cBtn.setAttribute('aria-pressed', 'true');
      cBtn.dataset.key = 'custom';
      cBtn.appendChild(makeSvgThumb(state.customCells));
      var cLbl = ce('span'); cLbl.textContent = 'Auto (' + state.customCount + ')';
      cBtn.appendChild(cLbl);
      layoutGrid.appendChild(cBtn);
    }

    Object.keys(LAYOUTS).forEach(function (key) {
      var active = key === state.layoutKey;
      var btn = ce('button', 'vc-layout-btn' + (active ? ' active' : ''));
      btn.title = LAYOUTS[key].name;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.dataset.key = key;
      if (key === 'free') {
        var icon = ce('span', 'vc-free-icon');
        icon.textContent = '✦';
        var dim = getThumbDims();
        icon.style.width = dim.w + 'px';
        icon.style.height = dim.h + 'px';
        icon.style.lineHeight = dim.h + 'px';
        btn.appendChild(icon);
      } else {
        btn.appendChild(makeSvgThumb(LAYOUTS[key].cells));
      }
      var lbl = ce('span'); lbl.textContent = LAYOUTS[key].name;
      btn.appendChild(lbl);
      btn.addEventListener('click', function () {
        state.layoutKey = key;
        renderLayoutPicker();
        updateAutoControls(0);
        applyLayout();
      });
      layoutGrid.appendChild(btn);
    });
  }

  /* Global settings */
  var settingsRow = ce('div', 'vc-settings-row');
  settingsRow.innerHTML =
    '<label>Output <select id="vc-size">' +
      '<option value="720x1280" selected>720×1280 (9:16 HD)</option>' +
      '<option value="1080x1920">1080×1920 (9:16 Full HD)</option>' +
      '<option value="540x960">540×960 (9:16 Fast)</option>' +
      '<option value="1080x1080">1080×1080 (1:1 Square)</option>' +
      '<option value="1080x1350">1080×1350 (4:5 Portrait)</option>' +
      '<option value="1280x720">1280×720 (16:9 Landscape)</option>' +
      '<option value="1920x1080">1920×1080 (16:9 Full HD)</option>' +
    '</select></label>' +
    '<label id="vc-gap-wrap">Gap <input type="number" id="vc-gap" value="8" min="0" max="60" style="width:52px"> px</label>' +
    '<label>Radius <input type="number" id="vc-radius" value="0" min="0" max="80" style="width:52px"> px</label>' +
    '<label>BG <input type="color" id="vc-bg" value="#000000"></label>';
  root.appendChild(settingsRow);

  document.getElementById('vc-size').addEventListener('change', function () {
    var oldW = state.outW, oldH = state.outH;
    var parts = this.value.split('x');
    state.outW = +parts[0]; state.outH = +parts[1];
    canvas.width = state.outW; canvas.height = state.outH;
    canvas.style.aspectRatio = state.outW + ' / ' + state.outH;
    repositionFreeItems(oldW, oldH);
    if (state.layoutKey === 'custom') {
      applyCustomCount(state.customCount, true);
    } else {
      renderLayoutPicker();
    }
  });
  document.getElementById('vc-gap').addEventListener('input', function () { state.gap = +this.value || 0; });
  document.getElementById('vc-radius').addEventListener('input', function () { state.radius = +this.value || 0; });
  document.getElementById('vc-bg').addEventListener('input', function () { state.bgColor = this.value; });

  /* Free-mode toolbar */
  var freeToolbar = ce('div', 'vc-free-toolbar');
  freeToolbar.id = 'vc-free-toolbar';
  freeToolbar.innerHTML =
    '<button id="vc-add-media" class="vc-pick-btn">＋ Add Photo / Video</button>' +
    '<span class="vc-free-hint">Click item to select · Drag to move · Corner to resize · Scroll to zoom</span>';
  root.appendChild(freeToolbar);

  var freeFileInput = document.createElement('input');
  freeFileInput.type = 'file';
  freeFileInput.accept = 'image/*,video/*';
  freeFileInput.multiple = true;
  freeFileInput.style.display = 'none';
  root.appendChild(freeFileInput);

  document.getElementById('vc-add-media').addEventListener('click', function () { freeFileInput.click(); });
  freeFileInput.addEventListener('change', function () {
    Array.prototype.forEach.call(freeFileInput.files, addFreeItem);
    freeFileInput.value = '';
  });

  /* Free-mode item list */
  var freeList = ce('div', 'vc-free-list');
  freeList.id = 'vc-free-list';
  root.appendChild(freeList);

  /* Grid slots */
  var slotSection = ce('div', 'vc-section');
  slotSection.id = 'vc-slot-section';
  slotSection.innerHTML = '<h3 class="vc-label">Media Slots</h3>';
  var slotContainer = ce('div', 'vc-slots');
  slotSection.appendChild(slotContainer);
  root.appendChild(slotSection);

  /* Preview canvas */
  var canvasWrap = ce('div', 'vc-canvas-wrap');
  var canvas = document.createElement('canvas');
  canvas.width = state.outW; canvas.height = state.outH;
  canvas.style.aspectRatio = state.outW + ' / ' + state.outH;
  canvas.className = 'vc-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'Video and photo collage preview canvas. Drag to pan or move items, scroll to zoom. In Free Arrange mode use arrow keys to move, plus or minus to zoom, Delete to remove.');
  canvasWrap.appendChild(canvas);
  root.appendChild(canvasWrap);
  var ctx = canvas.getContext('2d');

  canvas.addEventListener('keydown', function (e) {
    if (!isFree()) return;
    var sel = state.freeItems.filter(function (x) { return x.selected; })[0];
    if (!sel) return;
    var step = e.shiftKey ? 24 : 8;
    if (e.key === 'ArrowLeft')  { sel.x -= step; e.preventDefault(); }
    else if (e.key === 'ArrowRight') { sel.x += step; e.preventDefault(); }
    else if (e.key === 'ArrowUp')    { sel.y -= step; e.preventDefault(); }
    else if (e.key === 'ArrowDown')  { sel.y += step; e.preventDefault(); }
    else if (e.key === '+' || e.key === '=') { sel.w *= 1.06; sel.h *= 1.06; e.preventDefault(); }
    else if (e.key === '-') { sel.w = Math.max(40, sel.w * 0.94); sel.h = Math.max(30, sel.h * 0.94); e.preventDefault(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      URL.revokeObjectURL(sel.url);
      if (sel.el && sel.el.tagName === 'VIDEO') sel.el.src = '';
      state.freeItems = state.freeItems.filter(function (x) { return x.id !== sel.id; });
      renderFreeList();
      e.preventDefault();
    } else if (e.key === 'Escape') {
      sel.selected = false;
      renderFreeList();
    }
  });

  /* Export */
  var exportSection = ce('div', 'vc-section vc-export-section');
  exportSection.innerHTML =
    '<div id="vc-err" class="tq-error-alert" role="alert" hidden></div>' +
    '<button type="button" id="vc-rec-btn" class="vc-btn-primary">⏺ Record &amp; Export</button>' +
    '<progress id="vc-rec-prog" max="100" value="0" hidden></progress>' +
    '<span id="vc-rec-status" role="status" aria-live="polite"></span><div id="vc-result"></div>';
  root.appendChild(exportSection);

  document.getElementById('vc-rec-btn').addEventListener('click', toggleRecord);

  injectCSS();
  renderLayoutPicker();

  /* ─── Free Mode: add item ──────────────────────────────────────── */
  function addFreeItem(file) {
    var url = URL.createObjectURL(file);
    var type = file.type.startsWith('video') ? 'video' : 'image';
    var id = ++freeIdSeq;
    var initW = Math.round(state.outW * 0.55);
    var item = {
      id: id, file: file, url: url, type: type, el: null,
      x: Math.round((state.outW - initW) / 2) + ((id * 24) % 80 - 40),
      y: Math.round(state.outH * 0.15) + ((id * 36) % 240),
      w: initW, h: Math.round(initW * 0.75),
      muted: true, selected: false, aspect: 1
    };
    if (type === 'image') {
      var img = new Image();
      img.onload = function () {
        item.aspect = img.naturalWidth / img.naturalHeight || 1;
        item.h = Math.round(item.w / item.aspect);
        item.el = img;
        renderFreeList();
      };
      img.src = url;
    } else {
      var vid = document.createElement('video');
      vid.src = url; vid.loop = true; vid.muted = true;
      vid.playsInline = true; vid.crossOrigin = 'anonymous';
      vid.onloadedmetadata = function () {
        item.aspect = vid.videoWidth / vid.videoHeight || 1;
        item.h = Math.round(item.w / item.aspect);
      };
      vid.play().catch(function(){});
      item.el = vid;
    }
    state.freeItems.push(item);
    renderFreeList();
  }

  /* ─── Free Mode: render list panel ────────────────────────────── */
  function renderFreeList() {
    freeList.innerHTML = '';
    updateExportBtnLabel();
    if (state.freeItems.length === 0) return;
    state.freeItems.forEach(function (item, idx) {
      var row = ce('div', 'vc-free-row' + (item.selected ? ' selected' : ''));
      row.dataset.id = item.id;

      var thumb = ce('div', 'vc-free-thumb');
      if (item.type === 'image' && item.url) {
        thumb.style.backgroundImage = 'url(' + item.url + ')';
        thumb.style.backgroundSize = 'cover';
        thumb.style.backgroundPosition = 'center';
      } else {
        thumb.textContent = '🎬';
      }
      row.appendChild(thumb);

      var info = ce('div', 'vc-free-info');
      info.textContent = item.file ? item.file.name : ('Item ' + item.id);
      row.appendChild(info);

      var btns = ce('div', 'vc-free-btns');

      if (item.type === 'video') {
        var muteBtn = ce('button', 'vc-mute-btn' + (item.muted ? ' muted' : ''));
        muteBtn.textContent = item.muted ? '🔇' : '🔊';
        muteBtn.title = item.muted ? 'Unmute' : 'Mute';
        muteBtn.addEventListener('click', (function (it) { return function () {
          it.muted = !it.muted;
          if (it.el) it.el.muted = it.muted;
          renderFreeList();
        }; })(item));
        btns.appendChild(muteBtn);
      }

      if (idx < state.freeItems.length - 1) {
        var fwdBtn = ce('button', 'vc-small-btn');
        fwdBtn.textContent = '↑'; fwdBtn.title = 'Bring Forward';
        fwdBtn.addEventListener('click', (function (i) { return function () {
          var tmp = state.freeItems[i]; state.freeItems[i] = state.freeItems[i+1]; state.freeItems[i+1] = tmp;
          renderFreeList();
        }; })(idx));
        btns.appendChild(fwdBtn);
      }

      if (idx > 0) {
        var bkBtn = ce('button', 'vc-small-btn');
        bkBtn.textContent = '↓'; bkBtn.title = 'Send Back';
        bkBtn.addEventListener('click', (function (i) { return function () {
          var tmp = state.freeItems[i]; state.freeItems[i] = state.freeItems[i-1]; state.freeItems[i-1] = tmp;
          renderFreeList();
        }; })(idx));
        btns.appendChild(bkBtn);
      }

      var rmBtn = ce('button', 'vc-small-btn vc-remove-btn');
      rmBtn.textContent = '✕'; rmBtn.title = 'Remove';
      rmBtn.addEventListener('click', (function (it) { return function () {
        URL.revokeObjectURL(it.url);
        if (it.el && it.el.tagName === 'VIDEO') it.el.src = '';
        state.freeItems = state.freeItems.filter(function (x) { return x.id !== it.id; });
        renderFreeList();
      }; })(item));
      btns.appendChild(rmBtn);

      row.appendChild(btns);

      row.addEventListener('click', (function (it) { return function (e) {
        if (e.target.tagName === 'BUTTON') return;
        state.freeItems.forEach(function (x) { x.selected = false; });
        it.selected = true;
        renderFreeList();
      }; })(item));

      freeList.appendChild(row);
    });
  }

  function repositionFreeItems(oldW, oldH) {
    if (!oldW || !oldH) return;
    var sx = state.outW / oldW;
    var sy = state.outH / oldH;
    state.freeItems.forEach(function (it) {
      it.x = Math.round(it.x * sx);
      it.y = Math.round(it.y * sy);
      it.w = Math.round(it.w * sx);
      it.h = Math.round(it.h * sy);
    });
  }

  /* ─── Canvas hit-test helpers for free mode ────────────────────── */
  function canvasPoint(e) {
    var r = canvas.getBoundingClientRect();
    var t = e.touches ? e.touches[0] : e;
    return {
      x: (t.clientX - r.left) / r.width  * canvas.width,
      y: (t.clientY - r.top)  / r.height * canvas.height
    };
  }

  function getHandle(item, px, py) {
    var hit = getHandleHitSize();
    var handles = {
      tl: { x: item.x,          y: item.y },
      tr: { x: item.x + item.w, y: item.y },
      bl: { x: item.x,          y: item.y + item.h },
      br: { x: item.x + item.w, y: item.y + item.h }
    };
    for (var k in handles) {
      var h = handles[k];
      if (Math.abs(px - h.x) <= hit && Math.abs(py - h.y) <= hit) return k;
    }
    return null;
  }

  function hitFreeItem(px, py) {
    for (var i = state.freeItems.length - 1; i >= 0; i--) {
      var it = state.freeItems[i];
      if (px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h) return it;
    }
    return null;
  }

  /* ─── Free-mode & Grid-mode mouse / touch ──────────────────────── */
  canvas.addEventListener('mousedown', onCanvasDown);
  canvas.addEventListener('touchstart', function (e) { e.preventDefault(); onCanvasDown(e); }, { passive: false });

  function onCanvasDown(e) {
    var p = canvasPoint(e);
    if (isFree()) {
      var sel = state.freeItems.filter(function (x) { return x.selected; })[0];
      if (sel) {
        var h = getHandle(sel, p.x, p.y);
        if (h) {
          freeInter.resize = sel;
          freeInter.resizeHandle = h;
          freeInter.resizeStartX = p.x; freeInter.resizeStartY = p.y;
          freeInter.resizeStartItem = { x: sel.x, y: sel.y, w: sel.w, h: sel.h };
          return;
        }
      }
      var hit = hitFreeItem(p.x, p.y);
      if (hit) {
        state.freeItems.forEach(function (x) { x.selected = false; });
        hit.selected = true;
        freeInter.drag = hit;
        freeInter.dragOx = p.x - hit.x;
        freeInter.dragOy = p.y - hit.y;
        renderFreeList();
      } else {
        state.freeItems.forEach(function (x) { x.selected = false; });
        renderFreeList();
      }
    } else {
      var cells = getActiveCells();
      if (!cells) return;
      var nx = p.x / canvas.width, ny = p.y / canvas.height;
      var hitCell = null;
      cells.forEach(function (d, i) {
        if (nx >= d.x && nx <= d.x + d.w && ny >= d.y && ny <= d.y + d.h) hitCell = state.cells[i];
      });
      if (hitCell) {
        hitCell.dragging = true;
        var t = e.touches ? e.touches[0] : e;
        hitCell.dragSx = t.clientX;
        hitCell.dragSy = t.clientY;
        hitCell.dragPx = hitCell.panX; hitCell.dragPy = hitCell.panY;
      }
    }
  }

  window.addEventListener('mousemove', onMove);
  canvas.addEventListener('touchmove', function (e) { e.preventDefault(); onMove(e); }, { passive: false });

  function onMove(e) {
    if (isFree()) {
      if (!freeInter.resize && !freeInter.drag) return;
      var p = canvasPoint(e);
      if (freeInter.resize) {
        var it = freeInter.resize;
        var s = freeInter.resizeStartItem;
        var dx = p.x - freeInter.resizeStartX;
        var dy = p.y - freeInter.resizeStartY;
        var h2 = freeInter.resizeHandle;
        var newX = s.x, newY = s.y, newW = s.w, newH = s.h;
        if (h2 === 'tl') { newX = s.x+dx; newY = s.y+dy; newW = s.w-dx; newH = s.h-dy; }
        else if (h2 === 'tr') { newY = s.y+dy; newW = s.w+dx; newH = s.h-dy; }
        else if (h2 === 'bl') { newX = s.x+dx; newW = s.w-dx; newH = s.h+dy; }
        else if (h2 === 'br') { newW = s.w+dx; newH = s.h+dy; }
        it.x = newX; it.y = newY;
        it.w = Math.max(40, newW); it.h = Math.max(30, newH);
        return;
      }
      if (freeInter.drag) {
        var it2 = freeInter.drag;
        it2.x = p.x - freeInter.dragOx;
        it2.y = p.y - freeInter.dragOy;
      }
    } else {
      var r = canvas.getBoundingClientRect();
      var scaleX = canvas.width / r.width, scaleY = canvas.height / r.height;
      var t = e.touches ? e.touches[0] : e;
      state.cells.forEach(function (cell) {
        if (!cell.dragging) return;
        cell.panX = cell.dragPx + (t.clientX - cell.dragSx) * scaleX;
        cell.panY = cell.dragPy + (t.clientY - cell.dragSy) * scaleY;
      });
    }
  }

  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchend', onUp);
  function onUp() {
    freeInter.drag = null; freeInter.resize = null;
    state.cells.forEach(function (c) { c.dragging = false; });
  }

  /* Scroll to zoom */
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var p = canvasPoint(e);
    var factor = e.deltaY < 0 ? 1.08 : 0.92;
    if (isFree()) {
      var sel = state.freeItems.filter(function (x) { return x.selected; })[0];
      if (!sel) sel = hitFreeItem(p.x, p.y);
      if (!sel) return;
      var cx = sel.x + sel.w / 2, cy = sel.y + sel.h / 2;
      sel.w = Math.max(40, sel.w * factor);
      sel.h = Math.max(30, sel.h * factor);
      sel.x = cx - sel.w / 2; sel.y = cy - sel.h / 2;
    } else {
      var cells = getActiveCells();
      if (!cells) return;
      var nx = p.x / canvas.width, ny = p.y / canvas.height;
      cells.forEach(function (d, i) {
        if (nx >= d.x && nx <= d.x+d.w && ny >= d.y && ny <= d.y+d.h && state.cells[i]) {
          state.cells[i].zoom = clamp((state.cells[i].zoom || 1) * factor, 0.2, 10);
        }
      });
    }
  }, { passive: false });

  /* ─── Apply layout ─────────────────────────────────────────────── */
  function applyLayout() {
    var free = isFree();
    document.getElementById('vc-free-toolbar').style.display = free ? '' : 'none';
    document.getElementById('vc-free-list').style.display = free ? '' : 'none';
    document.getElementById('vc-slot-section').style.display = free ? 'none' : '';
    document.getElementById('vc-gap-wrap').style.display = free ? 'none' : '';

    if (!free) {
      var cells = getActiveCells() || [];
      var newCells = [];
      cells.forEach(function (def, i) {
        var old = state.cells[i] || null;
        newCells.push({
          def: def, file: old && old.file, url: old && old.url, type: old && old.type,
          el: old && old.el, panX: old ? old.panX : 0, panY: old ? old.panY : 0,
          zoom: old ? old.zoom : 1, muted: old ? old.muted : true,
          dragging: false, dragSx: 0, dragSy: 0, dragPx: 0, dragPy: 0
        });
      });
      for (var j = newCells.length; j < state.cells.length; j++) {
        if (state.cells[j].url) URL.revokeObjectURL(state.cells[j].url);
        if (state.cells[j].el && state.cells[j].el.tagName === 'VIDEO') state.cells[j].el.src = '';
      }
      state.cells = newCells;
      renderSlots();
    }
    updateExportBtnLabel();
    startPreviewLoop();
  }

  /* ─── Grid slots UI ────────────────────────────────────────────── */
  function renderSlots() {
    slotContainer.innerHTML = '';
    updateExportBtnLabel();
    state.cells.forEach(function (cell, idx) {
      var card = ce('div', 'vc-slot-card');
      card.innerHTML = '<div class="vc-slot-num">Cell ' + (idx + 1) + '</div>';

      var thumb = ce('div', 'vc-slot-thumb');
      if (cell.url && cell.type === 'image') {
        thumb.style.backgroundImage = 'url(' + cell.url + ')';
        thumb.style.backgroundSize = 'cover'; thumb.style.backgroundPosition = 'center';
      } else if (cell.url && cell.type === 'video') {
        thumb.innerHTML = '🎬'; thumb.title = cell.file ? cell.file.name : 'Video';
      } else {
        thumb.innerHTML = '<span>+</span>'; thumb.classList.add('vc-slot-empty');
      }
      card.appendChild(thumb);

      if (cell.file) {
        var nm = ce('div', 'vc-slot-name'); nm.textContent = cell.file.name; card.appendChild(nm);
      }
      if (cell.type === 'video') {
        var muteBtn = ce('button', 'vc-mute-btn' + (cell.muted ? ' muted' : ''));
        muteBtn.textContent = cell.muted ? '🔇 Muted' : '🔊 Sound';
        muteBtn.addEventListener('click', function () {
          cell.muted = !cell.muted; if (cell.el) cell.el.muted = cell.muted;
          muteBtn.textContent = cell.muted ? '🔇 Muted' : '🔊 Sound';
          muteBtn.className = 'vc-mute-btn' + (cell.muted ? ' muted' : '');
        });
        card.appendChild(muteBtn);
      }
      if (cell.url) {
        var hint = ce('div', 'vc-slot-hint'); hint.textContent = 'Drag to pan · Scroll to zoom'; card.appendChild(hint);
        var resetBtn = ce('button', 'vc-small-btn'); resetBtn.textContent = 'Reset';
        resetBtn.addEventListener('click', (function (c) { return function () { c.panX=0; c.panY=0; c.zoom=1; }; })(cell));
        card.appendChild(resetBtn);
      }

      var pickBtn = ce('button', 'vc-pick-btn'); pickBtn.textContent = cell.url ? 'Change' : 'Choose Media';
      var fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*,video/*'; fi.style.display = 'none';
      fi.addEventListener('change', (function (c) { return function () {
        var f = fi.files[0]; if (!f) return;
        loadFileIntoCell(c, f);
        renderSlots();
      }; })(cell));
      card.appendChild(fi);
      pickBtn.addEventListener('click', function () { fi.click(); }); card.appendChild(pickBtn);

      if (cell.url) {
        var rmBtn = ce('button', 'vc-small-btn vc-remove-btn'); rmBtn.textContent = 'Remove';
        rmBtn.addEventListener('click', (function (c) { return function () {
          if (c.url) URL.revokeObjectURL(c.url);
          if (c.el && c.el.tagName === 'VIDEO') c.el.src = '';
          c.file=null; c.url=null; c.type=null; c.el=null; c.panX=0; c.panY=0; c.zoom=1;
          renderSlots();
        }; })(cell));
        card.appendChild(rmBtn);
      }
      slotContainer.appendChild(card);
    });
  }

  /* ─── Preview render loop ──────────────────────────────────────── */
  function startPreviewLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    function loop() { drawFrame(ctx, canvas.width, canvas.height, true); rafId = requestAnimationFrame(loop); }
    rafId = requestAnimationFrame(loop);
  }

  function drawFrame(context, W, H, withOverlays) {
    context.fillStyle = state.bgColor;
    context.fillRect(0, 0, W, H);

    if (isFree()) {
      var hDraw = getHandleDrawSize();
      state.freeItems.forEach(function (item) {
        if (!item.el) return;
        var x = item.x, y = item.y, w = item.w, h = item.h;
        context.save();
        roundRect(context, x, y, w, h, state.radius);
        context.clip();
        var src = item.el;
        var sw = src.videoWidth || src.naturalWidth || src.width || 1;
        var sh = src.videoHeight || src.naturalHeight || src.height || 1;
        var scale = Math.max(w / sw, h / sh);
        var dw = sw * scale, dh = sh * scale;
        var dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
        try { context.drawImage(src, dx, dy, dw, dh); } catch(ex){}
        context.restore();

        if (withOverlays && item.selected) {
          context.save();
          context.strokeStyle = '#6366f1';
          context.lineWidth = Math.max(2, Math.round(W / 250));
          context.strokeRect(x, y, w, h);
          [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(function(pt) {
            context.fillStyle = '#6366f1';
            context.fillRect(pt[0] - hDraw/2, pt[1] - hDraw/2, hDraw, hDraw);
          });
          context.restore();
        }
      });
    } else {
      var cells = getActiveCells() || [];
      var gap = state.gap;
      cells.forEach(function (d, idx) {
        var cell = state.cells[idx];
        if (!cell) return;
        var cx = d.x*W+gap, cy = d.y*H+gap, cw = d.w*W-gap*2, ch = d.h*H-gap*2;
        if (cw <= 0 || ch <= 0) return;

        if (!cell.el) {
          if (withOverlays) {
            context.save();
            roundRect(context, cx, cy, cw, ch, state.radius);
            context.fillStyle = '#111827';
            context.fill();
            context.strokeStyle = '#2d3748';
            context.lineWidth = 2;
            context.stroke();
            context.fillStyle = '#718096';
            context.font = 'bold ' + Math.max(14, Math.round(Math.min(cw, ch) / 5)) + 'px sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText('Cell ' + (idx + 1), cx + cw / 2, cy + ch / 2);
            context.restore();
          }
          return;
        }

        context.save();
        roundRect(context, cx, cy, cw, ch, state.radius);
        context.clip();
        var src = cell.el;
        var sw = src.videoWidth || src.naturalWidth || src.width || 1;
        var sh = src.videoHeight || src.naturalHeight || src.height || 1;
        var scale = Math.max(cw/sw, ch/sh) * (cell.zoom||1);
        var dw = sw*scale, dh = sh*scale;
        var dx = cx+(cw-dw)/2+cell.panX, dy = cy+(ch-dh)/2+cell.panY;
        try { context.drawImage(src, dx, dy, dw, dh); } catch(ex){}
        context.restore();
      });
    }
  }

  function roundRect(ctx2, x, y, w, h, r2) {
    r2 = Math.min(r2||0, w/2, h/2);
    ctx2.beginPath();
    ctx2.moveTo(x+r2,y); ctx2.lineTo(x+w-r2,y);
    ctx2.quadraticCurveTo(x+w,y,x+w,y+r2); ctx2.lineTo(x+w,y+h-r2);
    ctx2.quadraticCurveTo(x+w,y+h,x+w-r2,y+h); ctx2.lineTo(x+r2,y+h);
    ctx2.quadraticCurveTo(x,y+h,x,y+h-r2); ctx2.lineTo(x,y+r2);
    ctx2.quadraticCurveTo(x,y,x+r2,y); ctx2.closePath();
  }

  /* ─── Export (MP4 when >= 1 video, Image when photos only) ────── */
  function hasAnyVideo() {
    var items = isFree() ? state.freeItems : state.cells;
    return items.some(function (it) { return it.type === 'video' && it.el; });
  }

  function updateExportBtnLabel() {
    var btn = document.getElementById('vc-rec-btn');
    if (!btn) return;
    if (isRecording) {
      btn.textContent = '⏹ Stop Recording';
    } else if (hasAnyVideo()) {
      btn.textContent = '🎬 Export Video (MP4)';
    } else {
      btn.textContent = '🖼️ Export Image (PNG / JPG)';
    }
  }

  function toggleRecord() { isRecording ? stopRecord() : startRecord(); }

  function exportAsImage(expCanvas) {
    setStatus('Rendering image...');
    expCanvas.toBlob(function (pngBlob) {
      if (!pngBlob) {
        showVcError('Could not export collage image.');
        setStatus('');
        return;
      }
      var pngUrl = URL.createObjectURL(pngBlob);
      var pngMb = (pngBlob.size / 1048576).toFixed(2);
      var jpgLinkHtml = '';
      expCanvas.toBlob(function (jpgBlob) {
        if (jpgBlob) {
          var jpgUrl = URL.createObjectURL(jpgBlob);
          var jpgMb = (jpgBlob.size / 1048576).toFixed(2);
          jpgLinkHtml = '<a href="' + jpgUrl + '" download="collage.jpg" style="display:inline-block;background:#0f766e;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:600;">⬇ Download JPG (' + jpgMb + ' MB)</a>';
        }
        document.getElementById('vc-result').innerHTML =
          '<div style="margin-top:12px;padding:12px;background:#1a1a2e;border-radius:8px;text-align:center;">' +
          '<img src="' + pngUrl + '" alt="Exported collage" style="max-width:100%;max-height:70vh;border-radius:6px;display:block;margin:0 auto;">' +
          '<div style="margin-top:10px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
          '<a href="' + pngUrl + '" download="collage.png" style="display:inline-block;background:#6366f1;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:600;">⬇ Download PNG (' + pngMb + ' MB)</a>' +
          jpgLinkHtml +
          '</div></div>';
        setStatus('Image ready!');
        if (window.TQ) window.TQ.markUsed();
      }, 'image/jpeg', 0.93);
    }, 'image/png');
  }

  function startRecord() {
    clearVcError();
    var items = isFree() ? state.freeItems : state.cells;
    var hasMedia = items.some(function (it) { return !!it.el; });
    if (!hasMedia) {
      showVcError('Please add at least one photo or video to the collage before exporting.');
      return;
    }

    var expCanvas = document.createElement('canvas');
    expCanvas.width = state.outW; expCanvas.height = state.outH;
    var expCtx = expCanvas.getContext('2d');
    drawFrame(expCtx, state.outW, state.outH, false);

    /* Photos only -> instant Image output */
    if (!hasAnyVideo()) {
      exportAsImage(expCanvas);
      return;
    }

    if (!window.MediaRecorder) {
      showVcError('Video export requires MediaRecorder, which is not supported in this browser. Please try Chrome, Edge, or Firefox.');
      return;
    }

    var maxDur = 0;
    items.forEach(function (it) {
      var el = it.el;
      if (el && el.tagName === 'VIDEO' && isFinite(el.duration)) maxDur = Math.max(maxDur, el.duration);
    });
    var totalMs = maxDur > 0 ? maxDur * 1000 : state.photoDuration * 1000;

    var audioDest = null, hasAudio = false, connectedNodes = [];
    try {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(function(){});
      }
      audioDest = sharedAudioCtx.createMediaStreamDestination();
      items.forEach(function (it) {
        if (it.type === 'video' && it.el) {
          try {
            if (!it.el._vcAudioSrc) {
              it.el._vcAudioSrc = sharedAudioCtx.createMediaElementSource(it.el);
              it.el._vcAudioSrc.connect(sharedAudioCtx.destination);
            }
            if (!it.muted) {
              it.el._vcAudioSrc.connect(audioDest);
              connectedNodes.push(it.el._vcAudioSrc);
              hasAudio = true;
            }
          } catch(ex){}
        }
      });
    } catch(ex){ audioDest = null; }

    items.forEach(function (it) {
      if (it.type === 'video' && it.el) { it.el.currentTime = 0; it.el.play().catch(function(){}); }
    });

    var videoStream = expCanvas.captureStream(30);
    var stream = videoStream;
    if (hasAudio && audioDest) {
      var aTrack = audioDest.stream.getAudioTracks()[0];
      if (aTrack) stream = new MediaStream([videoStream.getVideoTracks()[0], aTrack]);
    }

    var candidates = hasAudio
      ? [
          'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
          'video/mp4;codecs=avc1,mp4a.40.2',
          'video/mp4',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm'
        ]
      : [
          'video/mp4;codecs=avc1.42E01E',
          'video/mp4;codecs=avc1',
          'video/mp4',
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm'
        ];
    var mime = '';
    for (var m = 0; m < candidates.length; m++) {
      if (MediaRecorder.isTypeSupported(candidates[m])) { mime = candidates[m]; break; }
    }

    try {
      mediaRecorder = mime
        ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 })
        : new MediaRecorder(stream);
    } catch (err) {
      try {
        mediaRecorder = new MediaRecorder(stream);
      } catch (err2) {
        showVcError('Could not start video recording in this browser. Try Chrome or Edge.');
        return;
      }
    }

    var chunks = [];
    mediaRecorder.ondataavailable = function (e) { if (e.data.size > 0) chunks.push(e.data); };
    mediaRecorder.onstop = function () {
      connectedNodes.forEach(function (node) {
        try { node.disconnect(audioDest); } catch(ex){}
      });
      var actualMime = (mediaRecorder.mimeType || mime || 'video/webm').toLowerCase();
      var isMp4 = actualMime.indexOf('mp4') !== -1;
      var ext = isMp4 ? 'mp4' : 'webm';
      var label = isMp4 ? 'MP4' : 'WebM';
      var blob = new Blob(chunks, { type: isMp4 ? 'video/mp4' : 'video/webm' });
      var url = URL.createObjectURL(blob);
      var mb = (blob.size/1048576).toFixed(2);
      var noteHtml = isMp4 ? '' : '<p style="margin:8px 0 0;font-size:12px;color:#f6ad55;">Your current browser does not support native MP4 recording, so it exported as WebM. Use Chrome or Edge for MP4.</p>';
      document.getElementById('vc-result').innerHTML =
        '<div style="margin-top:12px;padding:12px;background:#1a1a2e;border-radius:8px;text-align:center;">' +
        '<video src="'+url+'" controls playsinline style="max-width:100%;max-height:70vh;border-radius:6px;display:block;margin:0 auto;"></video>' +
        '<div style="margin-top:10px;"><a href="'+url+'" download="collage.'+ext+'" style="display:inline-block;background:#6366f1;color:#fff;padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:600;">⬇ Download '+label+' ('+mb+' MB)</a></div>' +
        noteHtml + '</div>';
      isRecording = false;
      updateExportBtnLabel();
      setStatus('');
      if (window.TQ) window.TQ.markUsed();
      cancelAnimationFrame(rafId); rafId = null; startPreviewLoop();
    };

    function drawExp() { if (!isRecording) return; drawFrame(expCtx, state.outW, state.outH, false); requestAnimationFrame(drawExp); }

    isRecording = true;
    updateExportBtnLabel();
    var progEl = document.getElementById('vc-rec-prog');
    if (progEl) { progEl.value = 0; progEl.hidden = false; }
    mediaRecorder.start(120); drawExp();

    var elapsed = 0, interval = 200;
    var timer = setInterval(function () {
      if (!isRecording) { clearInterval(timer); return; }
      elapsed += interval;
      var pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      if (progEl) progEl.value = pct;
      var rem = Math.ceil((totalMs - elapsed) / 1000);
      setStatus('Recording MP4... ' + pct + '% (' + (rem > 0 ? rem + 's remaining' : 'finishing') + ')');
      if (elapsed >= totalMs) { clearInterval(timer); stopRecord(); }
    }, interval);
  }

  function stopRecord() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    isRecording = false;
    var progEl = document.getElementById('vc-rec-prog');
    if (progEl) progEl.hidden = true;
    var items = isFree() ? state.freeItems : state.cells;
    items.forEach(function (it) { if (it.type === 'video' && it.el) it.el.pause(); });
    updateExportBtnLabel();
    setStatus('Processing...');
  }

  function setStatus(msg) { var el = document.getElementById('vc-rec-status'); if (el) el.textContent = msg; }

  /* ─── SVG thumbs (matches selected output aspect ratio) ────────── */
  function getThumbDims() {
    if (state.outH > state.outW) {
      var w = Math.max(26, Math.round(58 * (state.outW / state.outH)));
      return { w: w, h: 58 };
    }
    if (state.outW > state.outH) {
      var h = Math.max(26, Math.round(58 * (state.outH / state.outW)));
      return { w: 58, h: h };
    }
    return { w: 46, h: 46 };
  }

  function makeSvgThumb(cells) {
    var ns = 'http://www.w3.org/2000/svg';
    var dim = getThumbDims();
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + dim.w + ' ' + dim.h);
    svg.setAttribute('width', String(dim.w));
    svg.setAttribute('height', String(dim.h));
    var pad = 2, gap = 1.5;
    cells.forEach(function (d) {
      var rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', pad + d.x * (dim.w - pad * 2) + gap);
      rect.setAttribute('y', pad + d.y * (dim.h - pad * 2) + gap);
      rect.setAttribute('width', Math.max(2, d.w * (dim.w - pad * 2) - gap * 2));
      rect.setAttribute('height', Math.max(2, d.h * (dim.h - pad * 2) - gap * 2));
      rect.setAttribute('rx', '2');
      rect.setAttribute('fill', '#6366f1');
      svg.appendChild(rect);
    });
    return svg;
  }

  /* ─── CSS ──────────────────────────────────────────────────────── */
  function injectCSS() {
    if (document.getElementById('vc-style')) return;
    var style = document.createElement('style');
    style.id = 'vc-style';
    style.textContent = [
      '.vc-section{margin-bottom:20px}',
      '.vc-label{font-size:.85rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#a0aec0;margin:0 0 10px}',
      '.vc-autogen{background:#121826;border:1px solid #2d3748;border-radius:12px;padding:14px;margin-bottom:18px}',
      '.vc-autogen-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 12px;margin-bottom:10px}',
      '.vc-autogen-sub{font-size:12px;color:#718096}',
      '.vc-autogen-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}',
      '.vc-count-lbl{display:inline-flex;align-items:center;gap:6px;margin-bottom:0;font-size:13px;font-weight:600;color:#e2e8f0}',
      '.vc-count-lbl input[type=number]{width:62px;background:#1a202c;border:1px solid #4a5568;border-radius:6px;color:#e2e8f0;padding:6px 8px;font-size:14px;font-weight:700;text-align:center}',
      '.vc-style-btn{padding:6px 12px !important;font-size:12px !important;color:#e2e8f0 !important;border-color:#6366f1 !important}',
      '.vc-bulk-btn{background:#0f766e;color:#fff;border:none;border-radius:6px;padding:7px 13px;cursor:pointer;font-size:13px;font-weight:600}',
      '.vc-bulk-btn:hover{background:#0d9488}',
      '.vc-quick-counts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;color:#718096}',
      '.vc-qnum{background:#1a202c;border:1px solid #2d3748;border-radius:6px;padding:3px 10px;color:#cbd5e1;font-size:12px;font-weight:700;cursor:pointer}',
      '.vc-qnum:hover{border-color:#6366f1;color:#fff}',
      '.vc-qnum.active{background:#6366f1;border-color:#6366f1;color:#fff}',
      '.vc-layout-grid{display:flex;flex-wrap:wrap;gap:8px}',
      '.vc-layout-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:8px 10px;border:2px solid #2d3748;border-radius:8px;background:#1a202c;cursor:pointer;color:#e2e8f0;font-size:11px;transition:border-color .15s}',
      '.vc-layout-btn:hover{border-color:#6366f1}',
      '.vc-layout-btn.active{border-color:#6366f1;background:#2d2f52}',
      '.vc-free-icon{font-size:22px;display:block;text-align:center;color:#6366f1}',
      '.vc-settings-row{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:center;margin-bottom:16px;font-size:13px}',
      '.vc-settings-row label{display:inline-flex;align-items:center;gap:6px;margin-bottom:0;font-weight:600}',
      '.vc-settings-row select{width:auto;background:#1a202c;border:1px solid #4a5568;border-radius:6px;color:#e2e8f0;padding:5px 8px;font-size:13px}',
      '.vc-settings-row input[type=number]{width:54px;background:#1a202c;border:1px solid #4a5568;border-radius:6px;color:#e2e8f0;padding:5px 6px;font-size:13px}',
      '.vc-free-toolbar{display:flex;align-items:center;gap:14px;margin-bottom:12px;flex-wrap:wrap}',
      '.vc-free-hint{font-size:12px;color:#718096}',
      '.vc-free-list{display:flex;flex-direction:column;gap:6px;margin-bottom:14px}',
      '.vc-free-row{display:flex;align-items:center;gap:10px;background:#1a202c;border:1px solid #2d3748;border-radius:8px;padding:8px 10px;cursor:pointer;transition:border-color .15s}',
      '.vc-free-row:hover{border-color:#4a5568}',
      '.vc-free-row.selected{border-color:#6366f1;background:#2d2f52}',
      '.vc-free-thumb{width:40px;height:30px;border-radius:4px;background:#2d3748;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:16px;overflow:hidden}',
      '.vc-free-info{flex:1;min-width:0;font-size:12px;color:#a0aec0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.vc-free-btns{display:flex;gap:5px;flex-shrink:0}',
      '.vc-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:12px;margin-bottom:16px}',
      '.vc-slot-card{background:#1a202c;border:1px solid #2d3748;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.vc-slot-num{font-size:11px;font-weight:700;text-transform:uppercase;color:#718096}',
      '.vc-slot-thumb{width:100%;height:80px;border-radius:6px;background:#2d3748;display:flex;align-items:center;justify-content:center;font-size:28px;overflow:hidden}',
      '.vc-slot-empty span{font-size:26px;color:#4a5568}',
      '.vc-slot-name{font-size:11px;color:#a0aec0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.vc-slot-hint{font-size:10px;color:#718096}',
      '.vc-pick-btn{background:#6366f1;color:#fff;border:none;border-radius:6px;padding:7px 14px;cursor:pointer;font-size:13px;font-weight:600}',
      '.vc-pick-btn:hover{background:#4f46e5}',
      '.vc-mute-btn{border:1px solid #4a5568;border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer;background:#2d3748;color:#e2e8f0}',
      '.vc-mute-btn.muted{background:#2d2f52;color:#818cf8;border-color:#6366f1}',
      '.vc-small-btn{background:transparent;border:1px solid #4a5568;border-radius:6px;padding:3px 8px;font-size:12px;color:#a0aec0;cursor:pointer}',
      '.vc-small-btn:hover{border-color:#718096;color:#e2e8f0}',
      '.vc-remove-btn{color:#fc8181 !important;border-color:#c53030 !important}',
      '.vc-canvas-wrap{width:100%;display:flex;justify-content:center;align-items:center;background:#0d1117;border:1px solid #2d3748;border-radius:10px;padding:12px;margin-bottom:16px}',
      '.vc-canvas{max-width:100%;max-height:74vh;width:auto;height:auto;border-radius:6px;display:block;cursor:crosshair;border:2px solid #2d3748;background:#000;touch-action:none}',
      '.vc-export-section{display:flex;flex-direction:column;gap:10px}',
      '.vc-btn-primary{background:#e53e3e;color:#fff;border:none;border-radius:8px;padding:10px 24px;font-size:15px;font-weight:700;cursor:pointer}',
      '.vc-btn-primary:hover{background:#c53030}',
      '#vc-rec-status{font-size:13px;color:#f6ad55}',
      '@media (max-width:600px){',
        '.vc-autogen{padding:11px}',
        '.vc-layout-grid{gap:6px}',
        '.vc-layout-btn{padding:6px 7px;font-size:10px;gap:4px}',
        '.vc-settings-row{gap:8px 10px;font-size:12px}',
        '.vc-settings-row select{max-width:160px;font-size:12px;padding:4px 6px}',
        '.vc-settings-row input[type=number]{width:48px;font-size:12px;padding:4px 5px}',
        '.vc-slots{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
        '.vc-slot-card{padding:8px;gap:6px}',
        '.vc-slot-thumb{height:64px}',
        '.vc-canvas-wrap{padding:6px}',
        '.vc-canvas{max-height:60vh}',
        '.vc-free-row{flex-wrap:wrap;gap:6px}',
      '}'
    ].join('');
    document.head.appendChild(style);
  }

  /* ─── Init ─────────────────────────────────────────────────────── */
  applyLayout();

})();
