/* ===================== TOOL: Photo & Video Collage Maker ===================== */
(function () {
  'use strict';

  const $ = typeof globalThis.$ === 'function'
    ? globalThis.$
    : function (id) { return document.getElementById(id); };

  const root = document.getElementById('tool');
  if (!root) return;

  /* -------------------------------------------------------------------------
   * Layout Templates (10 options)
   * ---------------------------------------------------------------------- */
  const LAYOUTS = {
    'full':  { label: 'Full',               cols: 1, rows: 1, cells: [{ x: 0, y: 0, w: 1, h: 1 }] },
    'lr':    { label: 'Side by side',       cols: 2, rows: 1, cells: [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
    'tb':    { label: 'Top / Bottom',       cols: 1, rows: 2, cells: [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] },
    '2x2':   { label: '2 × 2',              cells: [{ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0.5, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0.5, w: 0.5, h: 0.5 }, { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }] },
    '3col':  { label: '3 columns',          cells: [{ x: 0, y: 0, w: 1 / 3, h: 1 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 1 }] },
    '3row':  { label: '3 rows',             cells: [{ x: 0, y: 0, w: 1, h: 1 / 3 }, { x: 0, y: 1 / 3, w: 1, h: 1 / 3 }, { x: 0, y: 2 / 3, w: 1, h: 1 / 3 }] },
    'big-r': { label: 'Big + 2 right',      cells: [{ x: 0, y: 0, w: 0.6, h: 1 }, { x: 0.6, y: 0, w: 0.4, h: 0.5 }, { x: 0.6, y: 0.5, w: 0.4, h: 0.5 }] },
    'big-l': { label: '2 left + Big',       cells: [{ x: 0, y: 0, w: 0.4, h: 0.5 }, { x: 0, y: 0.5, w: 0.4, h: 0.5 }, { x: 0.4, y: 0, w: 0.6, h: 1 }] },
    'pip':   { label: 'Picture-in-picture', cells: [{ x: 0, y: 0, w: 1, h: 1 }, { x: 0.65, y: 0.6, w: 0.32, h: 0.35 }] },
    '3x2':   { label: '3 × 2',              cells: [{ x: 0, y: 0, w: 1 / 3, h: 0.5 }, { x: 1 / 3, y: 0, w: 1 / 3, h: 0.5 }, { x: 2 / 3, y: 0, w: 1 / 3, h: 0.5 }, { x: 0, y: 0.5, w: 1 / 3, h: 0.5 }, { x: 1 / 3, y: 0.5, w: 1 / 3, h: 0.5 }, { x: 2 / 3, y: 0.5, w: 1 / 3, h: 0.5 }] }
  };

  /* -------------------------------------------------------------------------
   * Application State
   * ---------------------------------------------------------------------- */
  const state = {
    layoutKey: 'lr',
    cells: [],
    bgColor: '#000000',
    gap: 6,
    radius: 0,
    outputW: 1280,
    outputH: 720,
    photoDuration: 10,
    recording: false,
    raf: null,
    actx: null,
    exportUrl: null,
    activeRecorder: null
  };

  const interaction = {
    hoverCellIdx: -1,
    activePointers: new Map(),
    drag: null,
    pinch: null
  };

  /* -------------------------------------------------------------------------
   * UI Markup Injection
   * ---------------------------------------------------------------------- */
  root.innerHTML = `
    <style>
      .card .vc-layout-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 6px;
        border-radius: 12px;
        border: 2px solid var(--line);
        background: var(--surface2);
        color: var(--ink);
        font-size: 0.78rem;
        font-weight: 600;
        line-height: 1.2;
        text-align: center;
        cursor: pointer;
        transition: border-color .15s, background .15s, transform .12s;
      }
      .card .vc-layout-btn:hover:not(:disabled) {
        background: var(--surface2);
        border-color: var(--acc);
        transform: translateY(-1px);
      }
      .card .vc-layout-btn.active {
        border: 2px solid var(--acc);
        background: color-mix(in srgb, var(--acc) 10%, transparent);
      }
      .vc-layout-btn svg {
        display: block;
        width: 80px;
        height: 50px;
      }
      .vc-slot {
        border: 2px dashed var(--line);
        border-radius: 12px;
        padding: 12px;
        min-height: 100px;
        text-align: center;
        position: relative;
        cursor: pointer;
        background: var(--surface2);
        transition: border-color .15s, background .15s;
      }
      .vc-slot:hover,
      .vc-slot.dragover {
        border-color: var(--acc);
        background: color-mix(in srgb, var(--acc) 8%, var(--surface2));
      }
      .vc-slot.filled {
        border-style: solid;
        cursor: default;
      }
      .vc-slot-actions button {
        font-size: 0.8rem;
        padding: 4px 10px;
      }
      #previewCanvas {
        touch-action: none;
        user-select: none;
      }
    </style>

    <!-- Section 1: Layout picker -->
    <div class="card">
      <label>Choose a layout</label>
      <div id="layoutGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:10px;margin-top:10px"></div>
    </div>

    <!-- Section 2: Global settings -->
    <div class="card">
      <div class="row">
        <div>
          <label for="outSize">Output size</label>
          <select id="outSize">
            <option value="1280x720">1280 × 720 (HD)</option>
            <option value="1920x1080">1920 × 1080 (Full HD)</option>
            <option value="1080x1080">1080 × 1080 (Square)</option>
            <option value="720x1280">720 × 1280 (Portrait)</option>
            <option value="1080x1920">1080 × 1920 (Portrait HD)</option>
          </select>
        </div>
        <div>
          <label for="gapSlider">Gap between cells (px)</label>
          <input type="range" id="gapSlider" min="0" max="40" value="6" style="width:100%;accent-color:var(--acc)">
          <p class="hint" id="gapVal" style="margin:2px 0 0">6 px</p>
        </div>
        <div>
          <label for="radiusSlider">Corner radius (px)</label>
          <input type="range" id="radiusSlider" min="0" max="40" value="0" style="width:100%;accent-color:var(--acc)">
          <p class="hint" id="radiusVal" style="margin:2px 0 0">0 px</p>
        </div>
        <div>
          <label for="bgColor">Background colour</label>
          <input type="color" id="bgColor" value="#000000" style="width:60px;height:36px;padding:2px;border-radius:8px;border:1px solid var(--line);background:var(--surface2);cursor:pointer">
        </div>
      </div>
    </div>

    <!-- Section 3: Cell slots -->
    <div class="card">
      <label>Assign media to each cell</label>
      <div id="slotGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-top:12px"></div>
      <p id="slotErr" class="hint err" hidden style="margin:10px 0 0"></p>
    </div>

    <!-- Section 4: Live preview canvas -->
    <div class="card" style="padding:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:8px;flex-wrap:wrap">
        <label style="margin:0">Preview</label>
        <div style="display:flex;gap:8px;align-items:center">
          <button id="playAllBtn" class="alt" type="button">▶ Play all</button>
          <button id="pauseAllBtn" class="alt" type="button">⏸ Pause all</button>
        </div>
      </div>
      <div style="position:relative;background:#111;border-radius:12px;overflow:hidden">
        <canvas id="previewCanvas" style="display:block;max-width:100%;height:auto;margin:0 auto;cursor:crosshair"></canvas>
      </div>
      <p class="hint" style="margin:8px 0 0">Drag inside a cell to pan · Scroll or pinch to zoom · Double-click filled cell to reset · Click empty cell to assign media</p>
    </div>

    <!-- Section 5: Export -->
    <div class="card">
      <label>Export collage as video</label>
      <div class="row" style="margin-top:10px">
        <div>
          <label for="photoDur">Duration (seconds) — only used when all cells are photos</label>
          <input type="number" id="photoDur" value="10" min="1" max="300">
        </div>
        <div style="display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap">
          <button id="recordBtn" type="button">⬤ Record &amp; Export</button>
          <button id="stopRecBtn" class="alt" type="button" hidden>■ Stop early</button>
        </div>
      </div>
      <progress id="recProgress" value="0" max="100" style="width:100%;margin-top:12px;display:none"></progress>
      <p id="recStatus" class="hint" style="margin:6px 0 0"></p>
      <div id="exportOut" hidden style="margin-top:12px">
        <a id="exportDl" style="display:inline-block;padding:12px 20px;border-radius:12px;background:var(--acc);color:var(--accink);font-weight:700;text-decoration:none">⬇ Download video</a>
        <p class="hint" id="exportInfo" style="margin:6px 0 0"></p>
        <video id="exportPreview" controls playsinline style="margin-top:12px;display:none"></video>
      </div>
    </div>
  `;

  const previewCanvas = $('previewCanvas');

  /* -------------------------------------------------------------------------
   * Utility Helpers
   * ---------------------------------------------------------------------- */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function setSlotError(msg) {
    const el = $('slotErr');
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = msg;
    }
  }

  function setRecStatus(msg, isError) {
    const el = $('recStatus');
    if (!el) return;
    el.className = isError ? 'hint err' : 'hint';
    el.textContent = msg || '';
  }

  function getCellRect(def, W, H, gap) {
    return {
      cx: def.x * W + gap / 2,
      cy: def.y * H + gap / 2,
      cw: def.w * W - gap,
      ch: def.h * H - gap
    };
  }

  function traceRoundedRect(g, x, y, w, h, r) {
    g.beginPath();
    if (r > 0) {
      const rr = Math.max(0, Math.min(r, w / 2, h / 2));
      g.moveTo(x + rr, y);
      g.arcTo(x + w, y, x + w, y + h, rr);
      g.arcTo(x + w, y + h, x, y + h, rr);
      g.arcTo(x, y + h, x, y, rr);
      g.arcTo(x, y, x + w, y, rr);
      g.closePath();
    } else {
      g.rect(x, y, w, h);
    }
  }

  function clampCellPan(cell) {
    if (!cell || !cell.media) return;
    const el = cell.media.el;
    const mw = el.videoWidth || el.naturalWidth;
    const mh = el.videoHeight || el.naturalHeight;
    if (!mw || !mh) return;

    const rect = getCellRect(cell.def, state.outputW, state.outputH, state.gap);
    if (rect.cw <= 0 || rect.ch <= 0) return;

    const baseScale = Math.max(rect.cw / mw, rect.ch / mh) * cell.zoom;
    const dw = mw * baseScale;
    const dh = mh * baseScale;
    const maxPanX = Math.max(dw, rect.cw) / 2;
    const maxPanY = Math.max(dh, rect.ch) / 2;

    cell.pan.x = clamp(cell.pan.x, -maxPanX, maxPanX);
    cell.pan.y = clamp(cell.pan.y, -maxPanY, maxPanY);
  }

  function detectMediaKind(file) {
    if (!file) return null;
    if (file.type && file.type.startsWith('video/')) return 'video';
    if (file.type && file.type.startsWith('image/')) return 'image';
    const name = (file.name || '').toLowerCase();
    if (/\.(mp4|webm|mov|m4v|ogv|ogg|mkv|avi)$/.test(name)) return 'video';
    if (/\.(png|jpe?g|gif|webp|bmp|svg|avif|heic|heif)$/.test(name)) return 'image';
    return null;
  }

  function disposeMedia(media) {
    if (!media) return;
    if (media.type === 'video' && media.el) {
      try { media.el.pause(); } catch (_) {}
      media.el.onloadedmetadata = null;
      media.el.onloadeddata = null;
      media.el.onseeked = null;
      media.el.onerror = null;
      try {
        if (media.gainNode) media.gainNode.disconnect();
        if (media.audioSrc) media.audioSrc.disconnect();
      } catch (_) {}
      try {
        media.el.removeAttribute('src');
        media.el.load();
      } catch (_) {}
    } else if (media.el) {
      media.el.onload = null;
      media.el.onerror = null;
      media.el.src = '';
    }
    if (media.url) {
      try { URL.revokeObjectURL(media.url); } catch (_) {}
    }
  }

  /* -------------------------------------------------------------------------
   * Layout Picker & SVG Preview Icons
   * ---------------------------------------------------------------------- */
  function buildLayoutSVG(layoutKey, layout) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 80 50');
    svg.setAttribute('width', '80');
    svg.setAttribute('height', '50');
    svg.setAttribute('aria-hidden', 'true');

    const pad = 1.5;
    const W = 80;
    const H = 50;

    layout.cells.forEach((def, idx) => {
      const rect = document.createElementNS(svgNS, 'rect');
      const x = def.x * W + pad;
      const y = def.y * H + pad;
      const w = Math.max(2, def.w * W - pad * 2);
      const h = Math.max(2, def.h * H - pad * 2);
      rect.setAttribute('x', x.toFixed(2));
      rect.setAttribute('y', y.toFixed(2));
      rect.setAttribute('width', w.toFixed(2));
      rect.setAttribute('height', h.toFixed(2));
      rect.setAttribute('rx', '2.5');

      if (layoutKey === 'pip' && idx === 1) {
        rect.setAttribute('fill', 'var(--acc)');
        rect.setAttribute('fill-opacity', '0.85');
        rect.setAttribute('stroke', 'var(--card)');
        rect.setAttribute('stroke-width', '1.5');
      } else {
        rect.setAttribute('fill', 'var(--acc)');
        rect.setAttribute('fill-opacity', idx % 2 === 0 ? '0.38' : '0.54');
        rect.setAttribute('stroke', 'var(--acc)');
        rect.setAttribute('stroke-opacity', '0.75');
        rect.setAttribute('stroke-width', '1');
      }
      svg.appendChild(rect);
    });

    return svg;
  }

  function renderLayoutPicker() {
    const grid = $('layoutGrid');
    grid.innerHTML = '';

    Object.keys(LAYOUTS).forEach(key => {
      const layout = LAYOUTS[key];
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = key === state.layoutKey;
      btn.className = isActive ? 'vc-layout-btn active' : 'vc-layout-btn alt';
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      btn.dataset.layout = key;

      btn.appendChild(buildLayoutSVG(key, layout));

      const lbl = document.createElement('span');
      lbl.textContent = layout.label;
      btn.appendChild(lbl);

      btn.addEventListener('click', () => {
        if (state.recording || state.layoutKey === key) return;
        setLayout(key);
      });

      grid.appendChild(btn);
    });
  }

  function updateLayoutActiveUI() {
    const buttons = $('layoutGrid').querySelectorAll('button[data-layout]');
    buttons.forEach(btn => {
      const active = btn.dataset.layout === state.layoutKey;
      btn.classList.toggle('active', active);
      btn.classList.toggle('alt', !active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  /* -------------------------------------------------------------------------
   * Cell & Slot Management
   * ---------------------------------------------------------------------- */
  function rebuildCellsForLayout(layoutKey) {
    const layout = LAYOUTS[layoutKey];
    const oldCells = state.cells;
    const nextCells = [];

    for (let i = 0; i < layout.cells.length; i++) {
      const def = layout.cells[i];
      if (i < oldCells.length && oldCells[i]) {
        const prev = oldCells[i];
        nextCells.push({
          def: def,
          media: prev.media,
          pan: { x: 0, y: 0 },
          zoom: prev.zoom || 1
        });
      } else {
        nextCells.push({
          def: def,
          media: null,
          pan: { x: 0, y: 0 },
          zoom: 1
        });
      }
    }

    for (let i = layout.cells.length; i < oldCells.length; i++) {
      if (oldCells[i] && oldCells[i].media) {
        disposeMedia(oldCells[i].media);
      }
    }

    state.cells = nextCells;
  }

  function buildSlotsUI() {
    const grid = $('slotGrid');
    grid.innerHTML = '';

    state.cells.forEach((_, i) => {
      const slot = document.createElement('div');
      slot.id = 'slot-' + i;
      slot.className = 'vc-slot';
      slot.innerHTML = `
        <div id="slot-empty-${i}">
          <div style="font-size:2rem;color:var(--mute);line-height:1.1">+</div>
          <p style="margin:4px 0 0;color:var(--mute);font-size:.9rem">Cell ${i + 1}<br>Click to add photo or video</p>
          <input type="file" id="slotFile-${i}" accept="image/*,video/*" style="display:none">
        </div>
        <div id="slot-filled-${i}" hidden>
          <div style="position:relative;width:100%;padding-bottom:56.25%;background:#111;border-radius:8px;overflow:hidden;margin-bottom:8px">
            <canvas id="slotThumb-${i}" style="position:absolute;top:0;left:0;width:100%;height:100%"></canvas>
            <span id="slotType-${i}" style="position:absolute;top:4px;left:4px;background:rgba(0,0,0,.65);color:#fff;font-size:.72rem;padding:2px 6px;border-radius:6px;font-weight:700"></span>
          </div>
          <p style="margin:0 0 6px;font-size:.8rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" id="slotName-${i}"></p>
          <div class="vc-slot-actions" style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">
            <button class="alt" type="button" id="slotMute-${i}">🔊 Sound on</button>
            <button class="alt" type="button" id="slotChange-${i}">↺ Change</button>
            <button class="alt" type="button" id="slotRemove-${i}" style="color:var(--warn)">✕ Remove</button>
          </div>
        </div>
      `;

      grid.appendChild(slot);
      wireSlotEvents(i);
      updateSlotUI(i);
    });
  }

  function wireSlotEvents(i) {
    const slot = $('slot-' + i);
    const fileInput = $('slotFile-' + i);
    const muteBtn = $('slotMute-' + i);
    const changeBtn = $('slotChange-' + i);
    const removeBtn = $('slotRemove-' + i);

    fileInput.addEventListener('click', e => e.stopPropagation());

    fileInput.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || state.recording) return;
      assignMedia(i, file);
    });

    slot.addEventListener('click', () => {
      if (state.recording) return;
      const cell = state.cells[i];
      if (!cell || !cell.media) {
        fileInput.click();
      }
    });

    slot.addEventListener('dragover', e => {
      e.preventDefault();
      if (!state.recording) slot.classList.add('dragover');
    });

    slot.addEventListener('dragleave', () => {
      slot.classList.remove('dragover');
    });

    slot.addEventListener('drop', e => {
      e.preventDefault();
      slot.classList.remove('dragover');
      if (state.recording) return;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) assignMedia(i, file);
    });

    muteBtn.addEventListener('click', e => {
      e.stopPropagation();
      toggleMute(i);
    });

    changeBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (!state.recording) fileInput.click();
    });

    removeBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (!state.recording) removeMedia(i);
    });
  }

  function drawThumb(cellIdx, el) {
    const c = $('slotThumb-' + cellIdx);
    if (!c) return;
    c.width = 320;
    c.height = 180;
    const ctx = c.getContext('2d');
    const mw = el.videoWidth || el.naturalWidth;
    const mh = el.videoHeight || el.naturalHeight;

    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, c.width, c.height);
    if (!mw || !mh) return;

    const scale = Math.max(c.width / mw, c.height / mh);
    const dw = mw * scale;
    const dh = mh * scale;
    ctx.drawImage(el, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
  }

  function updateSlotUI(cellIdx) {
    const cell = state.cells[cellIdx];
    const slot = $('slot-' + cellIdx);
    const emptyEl = $('slot-empty-' + cellIdx);
    const filledEl = $('slot-filled-' + cellIdx);
    const typeEl = $('slotType-' + cellIdx);
    const nameEl = $('slotName-' + cellIdx);
    const muteBtn = $('slotMute-' + cellIdx);
    if (!slot || !emptyEl || !filledEl) return;

    if (cell && cell.media) {
      emptyEl.hidden = true;
      filledEl.hidden = false;
      slot.classList.add('filled');

      const isVideo = cell.media.type === 'video';
      typeEl.textContent = isVideo ? '▶ VIDEO' : 'PHOTO';
      nameEl.textContent = cell.media.name || (isVideo ? 'Video' : 'Image');
      nameEl.title = cell.media.name || '';

      muteBtn.hidden = !isVideo;
      if (isVideo) {
        muteBtn.textContent = cell.media.muted ? '🔇 Muted' : '🔊 Sound on';
        muteBtn.classList.toggle('alt', !cell.media.muted);
      }

      const el = cell.media.el;
      if ((isVideo && el.readyState >= 2) || (!isVideo && el.complete && el.naturalWidth)) {
        drawThumb(cellIdx, el);
      }
    } else {
      emptyEl.hidden = false;
      filledEl.hidden = true;
      slot.classList.remove('filled');
      nameEl.textContent = '';
      typeEl.textContent = '';
      const thumb = $('slotThumb-' + cellIdx);
      if (thumb) {
        const ctx = thumb.getContext('2d');
        ctx.clearRect(0, 0, thumb.width, thumb.height);
      }
    }
  }

  function assignMedia(cellIdx, file) {
    const cell = state.cells[cellIdx];
    if (!cell) return;

    const type = detectMediaKind(file);
    if (!type) {
      setSlotError('Unsupported file "' + (file.name || 'file') + '". Please choose a photo or video.');
      return;
    }

    setSlotError('');
    if (cell.media) {
      disposeMedia(cell.media);
      cell.media = null;
    }

    const url = URL.createObjectURL(file);
    cell.pan = { x: 0, y: 0 };
    cell.zoom = 1;

    if (type === 'video') {
      const el = document.createElement('video');
      el.loop = true;
      el.muted = false;
      el.playsInline = true;
      el.preload = 'auto';

      const mediaObj = { type: 'video', el: el, name: file.name, url: url, muted: false, audioSrc: null, gainNode: null };
      cell.media = mediaObj;
      updateSlotUI(cellIdx);

      let thumbCaptured = false;
      el.onloadeddata = () => {
        if (state.cells[cellIdx]?.media !== mediaObj) return;
        const seekTime = (Number.isFinite(el.duration) && el.duration > 0)
          ? Math.min(0.1, el.duration * 0.1)
          : 0;

        if (seekTime > 0 && !thumbCaptured) {
          el.onseeked = () => {
            el.onseeked = null;
            if (state.cells[cellIdx]?.media !== mediaObj) return;
            thumbCaptured = true;
            drawThumb(cellIdx, el);
            updateSlotUI(cellIdx);
            el.play().catch(() => {});
          };
          try {
            el.currentTime = seekTime;
          } catch (_) {
            drawThumb(cellIdx, el);
            updateSlotUI(cellIdx);
            el.play().catch(() => {});
          }
        } else {
          drawThumb(cellIdx, el);
          updateSlotUI(cellIdx);
          el.play().catch(() => {});
        }
      };

      el.onerror = () => {
        if (state.cells[cellIdx]?.media !== mediaObj) return;
        disposeMedia(mediaObj);
        cell.media = null;
        updateSlotUI(cellIdx);
        setSlotError('Could not load video "' + file.name + '". Try MP4 or WebM.');
      };

      el.src = url;
    } else {
      const el = new Image();
      const mediaObj = { type: 'image', el: el, name: file.name, url: url, muted: true, audioSrc: null, gainNode: null };
      cell.media = mediaObj;
      updateSlotUI(cellIdx);

      el.onload = () => {
        if (state.cells[cellIdx]?.media !== mediaObj) return;
        drawThumb(cellIdx, el);
        updateSlotUI(cellIdx);
      };

      el.onerror = () => {
        if (state.cells[cellIdx]?.media !== mediaObj) return;
        disposeMedia(mediaObj);
        cell.media = null;
        updateSlotUI(cellIdx);
        setSlotError('Could not load image "' + file.name + '".');
      };

      el.src = url;
    }
  }

  function removeMedia(cellIdx) {
    const cell = state.cells[cellIdx];
    if (!cell) return;
    if (cell.media) {
      disposeMedia(cell.media);
      cell.media = null;
    }
    cell.pan = { x: 0, y: 0 };
    cell.zoom = 1;
    const inp = $('slotFile-' + cellIdx);
    if (inp) inp.value = '';
    setSlotError('');
    updateSlotUI(cellIdx);
  }

  function toggleMute(cellIdx) {
    const cell = state.cells[cellIdx];
    if (!cell || !cell.media || cell.media.type !== 'video') return;
    cell.media.muted = !cell.media.muted;
    cell.media.el.muted = cell.media.muted;
    if (cell.media.gainNode && state.actx) {
      cell.media.gainNode.gain.setValueAtTime(cell.media.muted ? 0 : 1, state.actx.currentTime);
    }
    const btn = $('slotMute-' + cellIdx);
    if (btn) {
      btn.textContent = cell.media.muted ? '🔇 Muted' : '🔊 Sound on';
      btn.classList.toggle('alt', !cell.media.muted);
    }
  }

  function setLayout(key) {
    if (!LAYOUTS[key]) return;
    state.layoutKey = key;
    rebuildCellsForLayout(key);
    updateLayoutActiveUI();
    buildSlotsUI();
  }

  /* -------------------------------------------------------------------------
   * Canvas Drawing & Preview Loop
   * ---------------------------------------------------------------------- */
  function drawFrame(canvas, preview) {
    const W = canvas.width;
    const H = canvas.height;
    const g = canvas.getContext('2d');
    const gap = state.gap;
    const r = state.radius;

    g.fillStyle = state.bgColor;
    g.fillRect(0, 0, W, H);

    const layout = LAYOUTS[state.layoutKey];
    const scaleFactor = Math.max(1, Math.min(W, H) / 720);

    layout.cells.forEach((def, i) => {
      const cell = state.cells[i];
      if (!cell) return;

      const { cx, cy, cw, ch } = getCellRect(def, W, H, gap);
      if (cw <= 0 || ch <= 0) return;

      // For PiP overlay cell, paint a clean separator border in bgColor when gap > 0
      if (state.layoutKey === 'pip' && i > 0 && gap > 0) {
        g.save();
        traceRoundedRect(g, cx - gap / 2, cy - gap / 2, cw + gap, ch + gap, r > 0 ? r + gap / 2 : 0);
        g.fillStyle = state.bgColor;
        g.fill();
        g.restore();
      }

      g.save();
      traceRoundedRect(g, cx, cy, cw, ch, r);
      g.clip();

      if (cell.media) {
        const el = cell.media.el;
        const isVideo = cell.media.type === 'video';
        const isReady = isVideo
          ? (el.readyState >= 2 && el.videoWidth > 0 && el.videoHeight > 0)
          : (el.complete && el.naturalWidth > 0 && el.naturalHeight > 0);

        if (isReady) {
          const mw = el.videoWidth || el.naturalWidth;
          const mh = el.videoHeight || el.naturalHeight;
          const baseScale = Math.max(cw / mw, ch / mh) * cell.zoom;
          const dw = mw * baseScale;
          const dh = mh * baseScale;
          const dx = cx + cw / 2 - dw / 2 + cell.pan.x;
          const dy = cy + ch / 2 - dh / 2 + cell.pan.y;

          g.fillStyle = state.bgColor;
          g.fillRect(cx, cy, cw, ch);
          g.drawImage(el, dx, dy, dw, dh);
        } else {
          g.fillStyle = '#15202d';
          g.fillRect(cx, cy, cw, ch);
          if (preview) {
            g.fillStyle = '#6c85a0';
            g.font = '600 ' + Math.round(14 * scaleFactor) + 'px "DM Sans", sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText('Loading media…', cx + cw / 2, cy + ch / 2);
          }
        }
      } else {
        g.fillStyle = '#1a2635';
        g.fillRect(cx, cy, cw, ch);
        if (preview) {
          const titlePx = Math.round(clamp(Math.min(cw, ch) * 0.08, 13, 30));
          const subPx = Math.round(clamp(titlePx * 0.78, 11, 22));
          g.fillStyle = '#3a5068';
          g.font = 'bold ' + titlePx + 'px "DM Sans", sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('Cell ' + (i + 1), cx + cw / 2, cy + ch / 2 - titlePx * 0.65);

          g.fillStyle = '#5a7090';
          g.font = subPx + 'px "DM Sans", sans-serif';
          g.fillText('click slot to add media', cx + cw / 2, cy + ch / 2 + titlePx * 0.65);
        }
      }

      g.restore();

      if (preview && !state.recording && (interaction.drag?.cellIdx === i || interaction.hoverCellIdx === i)) {
        g.save();
        traceRoundedRect(g, cx + 1, cy + 1, Math.max(0, cw - 2), Math.max(0, ch - 2), r);
        g.strokeStyle = 'rgba(255, 176, 32, 0.75)';
        g.lineWidth = Math.max(2, Math.round(2 * scaleFactor));
        g.stroke();
        g.restore();
      }
    });
  }

  function syncPreviewCanvasSize() {
    if (previewCanvas.width !== state.outputW || previewCanvas.height !== state.outputH) {
      previewCanvas.width = state.outputW;
      previewCanvas.height = state.outputH;
    }
    const container = previewCanvas.parentElement;
    if (!container) return;
    const availW = container.clientWidth || 640;
    const maxH = Math.max(260, Math.round((window.innerHeight || 800) * 0.72));
    const scale = Math.min(availW / state.outputW, maxH / state.outputH);
    const dispW = Math.max(1, Math.round(state.outputW * scale)) + 'px';
    const dispH = Math.max(1, Math.round(state.outputH * scale)) + 'px';
    if (previewCanvas.style.width !== dispW) previewCanvas.style.width = dispW;
    if (previewCanvas.style.height !== dispH) previewCanvas.style.height = dispH;
  }

  function startLoop() {
    if (state.raf) cancelAnimationFrame(state.raf);
    const loop = () => {
      syncPreviewCanvasSize();
      drawFrame(previewCanvas, true);
      state.raf = requestAnimationFrame(loop);
    };
    state.raf = requestAnimationFrame(loop);
  }

  /* -------------------------------------------------------------------------
   * Preview Canvas Pan, Zoom & Click Interaction
   * ---------------------------------------------------------------------- */
  function toCanvasPoint(e) {
    const rect = previewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: (e.clientX - rect.left) * (previewCanvas.width / rect.width),
      y: (e.clientY - rect.top) * (previewCanvas.height / rect.height)
    };
  }

  function cellAtPoint(canvasX, canvasY) {
    const W = previewCanvas.width;
    const H = previewCanvas.height;
    const layout = LAYOUTS[state.layoutKey];
    for (let i = layout.cells.length - 1; i >= 0; i--) {
      const def = layout.cells[i];
      const cx = def.x * W;
      const cy = def.y * H;
      const cw = def.w * W;
      const ch = def.h * H;
      if (canvasX >= cx && canvasX < cx + cw && canvasY >= cy && canvasY < cy + ch) {
        return i;
      }
    }
    return -1;
  }

  function updateCanvasCursor(cellIdx) {
    if (interaction.drag && interaction.drag.moved && state.cells[interaction.drag.cellIdx]?.media) {
      previewCanvas.style.cursor = 'grabbing';
      return;
    }
    if (cellIdx >= 0) {
      const cell = state.cells[cellIdx];
      previewCanvas.style.cursor = (cell && cell.media) ? 'grab' : 'pointer';
    } else {
      previewCanvas.style.cursor = 'crosshair';
    }
  }

  previewCanvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (previewCanvas.setPointerCapture) {
      try { previewCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    }

    const pt = toCanvasPoint(e);
    interaction.activePointers.set(e.pointerId, pt);

    if (interaction.activePointers.size === 1) {
      const idx = cellAtPoint(pt.x, pt.y);
      interaction.hoverCellIdx = idx;
      if (idx >= 0) {
        const cell = state.cells[idx];
        interaction.drag = {
          cellIdx: idx,
          startX: pt.x,
          startY: pt.y,
          origPanX: cell.pan.x,
          origPanY: cell.pan.y,
          moved: false
        };
        interaction.pinch = null;
      }
    } else if (interaction.activePointers.size === 2) {
      const pts = Array.from(interaction.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const idx = interaction.drag ? interaction.drag.cellIdx : cellAtPoint(midX, midY);
      const cell = idx >= 0 ? state.cells[idx] : null;
      if (cell && cell.media && dist > 4) {
        interaction.pinch = {
          cellIdx: idx,
          startDist: dist,
          startZoom: cell.zoom,
          startMidX: midX,
          startMidY: midY,
          origPanX: cell.pan.x,
          origPanY: cell.pan.y
        };
        interaction.drag = null;
      }
    }
    updateCanvasCursor(interaction.hoverCellIdx);
  });

  previewCanvas.addEventListener('pointermove', e => {
    const pt = toCanvasPoint(e);
    interaction.hoverCellIdx = cellAtPoint(pt.x, pt.y);

    if (!interaction.activePointers.has(e.pointerId)) {
      updateCanvasCursor(interaction.hoverCellIdx);
      return;
    }
    interaction.activePointers.set(e.pointerId, pt);

    if (interaction.pinch && interaction.activePointers.size === 2) {
      const pts = Array.from(interaction.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const cell = state.cells[interaction.pinch.cellIdx];
      if (cell && cell.media) {
        const rect = getCellRect(cell.def, state.outputW, state.outputH, state.gap);
        const cellMidX = rect.cx + rect.cw / 2;
        const cellMidY = rect.cy + rect.ch / 2;
        const nextZoom = clamp(interaction.pinch.startZoom * (dist / interaction.pinch.startDist), 0.3, 5);
        const ratio = nextZoom / interaction.pinch.startZoom;

        cell.zoom = nextZoom;
        cell.pan.x = (midX - cellMidX) - (interaction.pinch.startMidX - cellMidX - interaction.pinch.origPanX) * ratio;
        cell.pan.y = (midY - cellMidY) - (interaction.pinch.startMidY - cellMidY - interaction.pinch.origPanY) * ratio;
        clampCellPan(cell);
      }
    } else if (interaction.drag && interaction.activePointers.size === 1) {
      const dx = pt.x - interaction.drag.startX;
      const dy = pt.y - interaction.drag.startY;
      if (Math.hypot(dx, dy) >= 5) {
        interaction.drag.moved = true;
      }
      const cell = state.cells[interaction.drag.cellIdx];
      if (interaction.drag.moved && cell && cell.media) {
        cell.pan.x = interaction.drag.origPanX + dx;
        cell.pan.y = interaction.drag.origPanY + dy;
        clampCellPan(cell);
      }
    }
    updateCanvasCursor(interaction.hoverCellIdx);
  });

  function handlePointerRelease(e) {
    const wasTap = interaction.drag && !interaction.drag.moved && interaction.activePointers.size === 1;
    const tapCellIdx = interaction.drag ? interaction.drag.cellIdx : -1;

    interaction.activePointers.delete(e.pointerId);
    if (interaction.activePointers.size < 2) interaction.pinch = null;
    if (interaction.activePointers.size === 0) interaction.drag = null;

    if (wasTap && e.type === 'pointerup' && !state.recording && tapCellIdx >= 0) {
      const cell = state.cells[tapCellIdx];
      if (cell && !cell.media) {
        const inp = $('slotFile-' + tapCellIdx);
        if (inp) inp.click();
      }
    }
    updateCanvasCursor(interaction.hoverCellIdx);
  }

  previewCanvas.addEventListener('pointerup', handlePointerRelease);
  previewCanvas.addEventListener('pointercancel', handlePointerRelease);
  previewCanvas.addEventListener('pointerleave', () => {
    if (interaction.activePointers.size === 0) {
      interaction.hoverCellIdx = -1;
      updateCanvasCursor(-1);
    }
  });

  previewCanvas.addEventListener('dblclick', e => {
    const pt = toCanvasPoint(e);
    const idx = cellAtPoint(pt.x, pt.y);
    if (idx < 0) return;
    const cell = state.cells[idx];
    if (cell && cell.media) {
      cell.pan = { x: 0, y: 0 };
      cell.zoom = 1;
    }
  });

  previewCanvas.addEventListener('wheel', e => {
    const pt = toCanvasPoint(e);
    const idx = cellAtPoint(pt.x, pt.y);
    if (idx < 0) return;
    const cell = state.cells[idx];
    if (!cell || !cell.media) return;

    e.preventDefault();

    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= 400;

    const oldZoom = cell.zoom;
    const factor = Math.exp(-dy * 0.0015);
    const nextZoom = clamp(oldZoom * factor, 0.3, 5);
    if (nextZoom === oldZoom) return;

    const rect = getCellRect(cell.def, state.outputW, state.outputH, state.gap);
    const midX = rect.cx + rect.cw / 2;
    const midY = rect.cy + rect.ch / 2;
    const ratio = nextZoom / oldZoom;

    cell.zoom = nextZoom;
    cell.pan.x = (pt.x - midX) - (pt.x - midX - cell.pan.x) * ratio;
    cell.pan.y = (pt.y - midY) - (pt.y - midY - cell.pan.y) * ratio;
    clampCellPan(cell);
  }, { passive: false });

  /* -------------------------------------------------------------------------
   * Global Settings & Playback Controls
   * ---------------------------------------------------------------------- */
  $('outSize').addEventListener('change', e => {
    const parts = String(e.target.value).split('x').map(Number);
    if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
      const prevW = state.outputW;
      const prevH = state.outputH;
      state.outputW = parts[0];
      state.outputH = parts[1];
      const sx = state.outputW / prevW;
      const sy = state.outputH / prevH;
      state.cells.forEach(cell => {
        if (cell.media) {
          cell.pan.x *= sx;
          cell.pan.y *= sy;
          clampCellPan(cell);
        }
      });
    }
  });

  $('gapSlider').addEventListener('input', e => {
    state.gap = Number(e.target.value) || 0;
    $('gapVal').textContent = state.gap + ' px';
    state.cells.forEach(clampCellPan);
  });

  $('radiusSlider').addEventListener('input', e => {
    state.radius = Number(e.target.value) || 0;
    $('radiusVal').textContent = state.radius + ' px';
  });

  $('bgColor').addEventListener('input', e => {
    state.bgColor = e.target.value || '#000000';
  });

  $('photoDur').addEventListener('input', e => {
    const val = Number(e.target.value);
    if (Number.isFinite(val)) {
      state.photoDuration = clamp(val, 1, 300);
    }
  });

  $('photoDur').addEventListener('change', e => {
    const val = clamp(Number(e.target.value) || 10, 1, 300);
    state.photoDuration = val;
    e.target.value = String(val);
  });

  $('playAllBtn').addEventListener('click', () => {
    if (state.recording) return;
    if (state.actx && state.actx.state === 'suspended') {
      state.actx.resume().catch(() => {});
    }
    state.cells.forEach(c => {
      if (c.media && c.media.type === 'video') {
        c.media.el.loop = true;
        c.media.el.play().catch(() => {});
      }
    });
  });

  $('pauseAllBtn').addEventListener('click', () => {
    if (state.recording) return;
    state.cells.forEach(c => {
      if (c.media && c.media.type === 'video') {
        c.media.el.pause();
      }
    });
  });

  /* -------------------------------------------------------------------------
   * WebM Export (canvas.captureStream + Web Audio API + MediaRecorder)
   * ---------------------------------------------------------------------- */
  function pickMimeType(hasAudio) {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    const candidates = hasAudio
      ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return candidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
  }

  function seekVideoToStart(el) {
    return new Promise(resolve => {
      try {
        el.pause();
        if (el.readyState < 1 || el.currentTime <= 0.001) {
          if (el.readyState >= 1) el.currentTime = 0;
          resolve();
          return;
        }
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve();
        };
        const timer = setTimeout(finish, 400);
        el.addEventListener('seeked', finish, { once: true });
        el.currentTime = 0;
      } catch (_) {
        resolve();
      }
    });
  }

  function ensureAudioNodes(cell) {
    if (!state.actx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      state.actx = new AudioCtx();
    }
    if (!cell.media.audioSrc) {
      cell.media.audioSrc = state.actx.createMediaElementSource(cell.media.el);
      cell.media.gainNode = state.actx.createGain();
      cell.media.audioSrc.connect(cell.media.gainNode);
      cell.media.gainNode.connect(state.actx.destination);
    }
    cell.media.gainNode.gain.setValueAtTime(cell.media.muted ? 0 : 1, state.actx.currentTime);
    return cell.media.gainNode;
  }

  function setControlsLocked(locked) {
    $('outSize').disabled = locked;
    $('gapSlider').disabled = locked;
    $('radiusSlider').disabled = locked;
    $('bgColor').disabled = locked;
    $('photoDur').disabled = locked;
    $('playAllBtn').disabled = locked;
    $('pauseAllBtn').disabled = locked;
    $('layoutGrid').querySelectorAll('button').forEach(b => { b.disabled = locked; });
    $('slotGrid').querySelectorAll('button').forEach(b => { b.disabled = locked; });
  }

  async function startExport() {
    if (state.recording) return;

    const hasMedia = state.cells.some(c => c.media !== null);
    if (!hasMedia) {
      setRecStatus('Please add at least one photo or video before exporting.', true);
      return;
    }

    const oc = document.createElement('canvas');
    oc.width = state.outputW;
    oc.height = state.outputH;

    if (typeof oc.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setRecStatus('Video export is not supported in this browser. Please try Chrome or Edge.', true);
      return;
    }

    // Determine export duration: longest video if any video exists, else photoDuration
    let hasVideo = false;
    let maxVideoDuration = 0;
    state.cells.forEach(c => {
      if (c.media && c.media.type === 'video') {
        hasVideo = true;
        const d = c.media.el.duration;
        if (Number.isFinite(d) && d > 0) {
          maxVideoDuration = Math.max(maxVideoDuration, d);
        }
      }
    });
    const fallbackDur = clamp(Number($('photoDur').value) || state.photoDuration || 10, 1, 300);
    state.photoDuration = fallbackDur;
    const duration = (hasVideo && maxVideoDuration > 0) ? maxVideoDuration : fallbackDur;

    state.recording = true;
    setControlsLocked(true);
    $('recordBtn').disabled = true;
    $('recordBtn').textContent = 'Recording…';
    $('stopRecBtn').hidden = false;
    $('recProgress').value = 0;
    $('recProgress').style.display = 'block';
    $('exportOut').hidden = true;
    setRecStatus('Preparing media…', false);

    // Seek all videos back to 0 cleanly before recording starts
    const videoCells = state.cells.filter(c => c.media && c.media.type === 'video');
    await Promise.all(videoCells.map(c => seekVideoToStart(c.media.el)));

    // Set up Web Audio mixing for unmuted video cells
    let audioStream = null;
    let exportDest = null;
    const connectedGains = [];
    const unmutedVideos = videoCells.filter(c => !c.media.muted);

    if (unmutedVideos.length > 0) {
      try {
        unmutedVideos.forEach(c => {
          const gain = ensureAudioNodes(c);
          if (gain) {
            if (!exportDest) exportDest = state.actx.createMediaStreamDestination();
            gain.connect(exportDest);
            connectedGains.push(gain);
          }
        });
        if (state.actx && state.actx.state === 'suspended') {
          await state.actx.resume();
        }
        if (exportDest && exportDest.stream.getAudioTracks().length > 0) {
          audioStream = exportDest.stream;
        }
      } catch (_) {
        audioStream = null;
      }
    }

    // Capture canvas stream and merge mixed audio tracks
    const videoStream = oc.captureStream(30);
    if (audioStream) {
      audioStream.getAudioTracks().forEach(t => videoStream.addTrack(t));
    }

    const hasAudio = Boolean(audioStream && audioStream.getAudioTracks().length > 0);
    const mimeType = pickMimeType(hasAudio);
    let recorder;
    try {
      const opts = mimeType
        ? { mimeType: mimeType, videoBitsPerSecond: 8_000_000 }
        : { videoBitsPerSecond: 8_000_000 };
      recorder = new MediaRecorder(videoStream, opts);
    } catch (_) {
      try {
        recorder = new MediaRecorder(videoStream);
      } catch (err) {
        connectedGains.forEach(g => { try { g.disconnect(exportDest); } catch (_) {} });
        state.recording = false;
        setControlsLocked(false);
        $('recordBtn').disabled = false;
        $('recordBtn').textContent = '⬤ Record & Export';
        $('stopRecBtn').hidden = true;
        $('recProgress').style.display = 'none';
        setRecStatus('Could not start MediaRecorder in this browser.', true);
        return;
      }
    }

    state.activeRecorder = recorder;
    const chunks = [];
    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const startTime = performance.now();

    function cleanupExportUI(errMsg) {
      connectedGains.forEach(g => {
        try { g.disconnect(exportDest); } catch (_) {}
      });
      videoStream.getTracks().forEach(t => {
        try { t.stop(); } catch (_) {}
      });
      state.recording = false;
      state.activeRecorder = null;
      setControlsLocked(false);
      $('recordBtn').disabled = false;
      $('recordBtn').textContent = '⬤ Record & Export';
      $('stopRecBtn').hidden = true;
      $('recProgress').style.display = 'none';
      if (errMsg) setRecStatus(errMsg, true);
      videoCells.forEach(c => {
        c.media.el.loop = true;
        c.media.el.play().catch(() => {});
      });
    }

    recorder.onerror = () => {
      cleanupExportUI('Recording failed. Try a different layout or browser (Chrome/Edge).');
    };

    recorder.onstop = () => {
      const actualDur = Math.max(0.1, (performance.now() - startTime) / 1000);
      const outType = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: outType });

      if (state.exportUrl) {
        try { URL.revokeObjectURL(state.exportUrl); } catch (_) {}
      }
      const url = URL.createObjectURL(blob);
      state.exportUrl = url;

      $('exportDl').href = url;
      $('exportDl').download = 'collage.webm';
      $('exportInfo').textContent = (blob.size / 1024 / 1024).toFixed(1) + ' MB · ' + Math.min(duration, actualDur).toFixed(1) + 's';

      const expPreview = $('exportPreview');
      if (expPreview) {
        expPreview.src = url;
        expPreview.style.display = 'block';
      }

      $('exportOut').hidden = false;
      setRecStatus('Done!', false);
      cleanupExportUI('');
    };

    // Draw initial frame before starting recorder so frame 0 is ready
    drawFrame(oc, false);
    recorder.start(100);

    // Start all videos together
    videoCells.forEach(c => {
      c.media.el.loop = false;
      c.media.el.play().catch(() => {});
    });

    function exportLoop() {
      if (!state.recording) return;
      drawFrame(oc, false);
      const elapsed = (performance.now() - startTime) / 1000;
      $('recProgress').value = Math.min(100, (elapsed / duration) * 100);
      setRecStatus('Recording… ' + Math.min(elapsed, duration).toFixed(1) + 's / ' + duration.toFixed(1) + 's (keep this tab open)', false);
      if (elapsed >= duration) {
        state.recording = false;
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }
      requestAnimationFrame(exportLoop);
    }
    requestAnimationFrame(exportLoop);
  }

  $('recordBtn').addEventListener('click', () => {
    startExport();
  });

  $('stopRecBtn').addEventListener('click', () => {
    if (!state.recording || !state.activeRecorder) return;
    state.recording = false;
    if (state.activeRecorder.state !== 'inactive') {
      state.activeRecorder.stop();
    }
  });

  /* -------------------------------------------------------------------------
   * Initialization
   * ---------------------------------------------------------------------- */
  renderLayoutPicker();
  setLayout('lr');
  startLoop();
})();
