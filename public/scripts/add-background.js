(function () {
  // --- Inject HTML ---
  $('tool').innerHTML = `
    <div class="card">
      <label class="row" style="gap:8px;align-items:center;cursor:pointer;">
        <strong>Image file</strong>
        <input type="file" id="fileIn" accept="image/*" style="flex:1;">
      </label>
    </div>

    <div class="card" id="opts" hidden>
      <div class="tabs" id="modeTabs">
        <button type="button" id="tabSolid">Solid color</button>
        <button type="button" id="tabGrad"  class="alt">Gradient</button>
        <button type="button" id="tabTrans" class="alt">Keep transparent (PNG only)</button>
      </div>

      <div id="pSolid" style="margin-top:12px;">
        <label class="row" style="gap:8px;align-items:center;">
          Background color:
          <input type="color" id="solid" value="#ffffff">
        </label>
      </div>

      <div id="pGrad" style="margin-top:12px;" hidden>
        <div class="row" style="gap:16px;flex-wrap:wrap;">
          <label style="display:flex;gap:6px;align-items:center;">
            Color 1: <input type="color" id="g1" value="#4f46e5">
          </label>
          <label style="display:flex;gap:6px;align-items:center;">
            Color 2: <input type="color" id="g2" value="#06b6d4">
          </label>
          <label style="display:flex;gap:6px;align-items:center;">
            Direction:
            <select id="gdir">
              <option value="lr">Left → Right</option>
              <option value="tb">Top → Bottom</option>
              <option value="diag">Diagonal (↘)</option>
            </select>
          </label>
        </div>
      </div>

      <div style="margin-top:16px;">
        <div class="hint" style="margin-bottom:6px;">Live preview</div>
        <canvas id="prev" style="
          max-width:100%;
          border-radius:6px;
          border:1px solid #e5e7eb;
          background: repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0 / 16px 16px;
        "></canvas>
      </div>

      <div style="margin-top:16px;">
        <button class="btn" id="applyBtn" type="button">Apply background</button>
      </div>
    </div>

    <div class="card" id="out" hidden></div>
  `;

  // --- State ---
  let srcCanvas = null;
  let mode = 'solid'; // 'solid' | 'grad' | 'trans'

  // --- Element refs ---
  const fileIn   = $('fileIn');
  const opts     = $('opts');
  const outCard  = $('out');
  const prev     = $('prev');
  const applyBtn = $('applyBtn');

  const tabSolid = $('tabSolid');
  const tabGrad  = $('tabGrad');
  const tabTrans = $('tabTrans');

  const pSolid   = $('pSolid');
  const pGrad    = $('pGrad');

  const solidIn  = $('solid');
  const g1In     = $('g1');
  const g2In     = $('g2');
  const gdirIn   = $('gdir');

  // --- Tab switching ---
  function setMode(m) {
    mode = m;
    // reset all tabs to inactive
    tabSolid.className = 'alt';
    tabGrad.className  = 'alt';
    tabTrans.className = 'alt';
    pSolid.hidden = true;
    pGrad.hidden  = true;

    if (m === 'solid') {
      tabSolid.className = '';
      pSolid.hidden = false;
    } else if (m === 'grad') {
      tabGrad.className = '';
      pGrad.hidden = false;
    } else {
      tabTrans.className = '';
    }
    updatePreview();
  }

  tabSolid.addEventListener('click', () => setMode('solid'));
  tabGrad.addEventListener('click',  () => setMode('grad'));
  tabTrans.addEventListener('click', () => setMode('trans'));

  // --- Color input listeners ---
  solidIn.addEventListener('input', updatePreview);
  g1In.addEventListener('input', updatePreview);
  g2In.addEventListener('input', updatePreview);
  gdirIn.addEventListener('change', updatePreview);

  // --- File input ---
  fileIn.addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    IL.load(file).then(function (canvas) {
      srcCanvas = canvas;
      opts.hidden = false;
      outCard.hidden = true;
      setMode('solid');   // also calls updatePreview
    }).catch(function (err) {
      outCard.hidden = false;
      outCard.innerHTML = `<div class="err">Failed to load image: ${err.message || err}</div>`;
    });
  });

  // --- Draw background helper ---
  function drawBackground(ctx, w, h) {
    if (mode === 'solid') {
      ctx.fillStyle = solidIn.value;
      ctx.fillRect(0, 0, w, h);
    } else if (mode === 'grad') {
      const dir = gdirIn.value;
      let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
      if (dir === 'lr')   { x1 = 0; y1 = 0; x2 = w;  y2 = 0; }
      else if (dir === 'tb') { x1 = 0; y1 = 0; x2 = 0;  y2 = h; }
      else                { x1 = 0; y1 = 0; x2 = w;  y2 = h; } // diagonal
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, g1In.value);
      grad.addColorStop(1, g2In.value);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    // 'trans' → no fill
  }

  // --- Update preview ---
  function updatePreview() {
    if (!srcCanvas) return;

    const MAX = 600;
    const srcW = srcCanvas.width;
    const srcH = srcCanvas.height;
    let pW = srcW, pH = srcH;
    if (pW > MAX) { pH = Math.round(pH * MAX / pW); pW = MAX; }

    prev.width  = pW;
    prev.height = pH;

    const ctx = prev.getContext('2d');
    ctx.clearRect(0, 0, pW, pH);
    drawBackground(ctx, pW, pH);
    ctx.drawImage(srcCanvas, 0, 0, pW, pH);
  }

  // --- Apply button ---
  applyBtn.addEventListener('click', function () {
    if (!srcCanvas) return;

    const w = srcCanvas.width;
    const h = srcCanvas.height;

    const out = document.createElement('canvas');
    out.width  = w;
    out.height = h;
    const ctx = out.getContext('2d');

    ctx.clearRect(0, 0, w, h);
    drawBackground(ctx, w, h);
    ctx.drawImage(srcCanvas, 0, 0);

    const origName = fileIn.files[0] ? fileIn.files[0].name : 'image.png';
    const baseName = origName.replace(/\.[^.]+$/, '');
    const outName  = baseName + '-bg.png';

    IL.blob(out, 'image/png', 1).then(function (blob) {
      IL.show(blob, outName, 'Background applied!', `${w} × ${h} px`);
    }).catch(function (err) {
      outCard.hidden = false;
      outCard.innerHTML = `<div class="err">Export failed: ${err.message || err}</div>`;
    });
  });
})();
