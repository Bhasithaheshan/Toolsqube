(function () {
  const tool = $('tool');

  tool.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <input type="file" id="cpFile" accept="image/*" style="width:100%">
    </div>

    <div class="card" id="pickCard" hidden>
      <p class="hint">Move over the image to preview. Click to lock a colour.</p>

      <div style="position:relative;display:inline-block;max-width:100%">
        <canvas id="imgCv" style="max-width:100%;display:block;cursor:crosshair;border-radius:12px;border:1px solid var(--line)"></canvas>
        <div id="loupe" hidden style="position:absolute;pointer-events:none;border:2px solid var(--acc);border-radius:50%;width:80px;height:80px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.3)">
          <canvas id="loupeCV" width="80" height="80"></canvas>
        </div>
      </div>

      <div class="row" style="margin-top:16px;align-items:center">
        <div id="swatch" style="width:64px;height:64px;border-radius:12px;border:1px solid var(--line);flex:none;background:#ccc"></div>
        <div>
          <p style="font-size:1.6rem;font-weight:800;margin:0" id="hexVal">#------</p>
          <p class="hint" style="margin:4px 0 0" id="rgbVal">RGB(-, -, -)</p>
          <p class="hint" style="margin:2px 0 0" id="hslVal">HSL(-, -, -)</p>
        </div>
      </div>

      <div class="row" style="margin-top:12px">
        <button id="copyHex" class="btn alt">Copy HEX</button>
        <button id="copyRgb" class="btn alt">Copy RGB</button>
        <button id="copyHsl" class="btn alt">Copy HSL</button>
      </div>

      <div style="margin-top:16px">
        <label style="margin-bottom:8px;display:block">Colour history (last 12)</label>
        <div id="history" style="display:flex;flex-wrap:wrap;gap:8px"></div>
      </div>
    </div>
  `;

  const fileInput  = $('cpFile');
  const pickCard   = $('pickCard');
  const cv         = $('imgCv');
  const ctx        = cv.getContext('2d');
  const loupeDiv   = $('loupe');
  const loupeCV    = $('loupeCV');
  const loupeCtx   = loupeCV.getContext('2d');
  const swatch     = $('swatch');
  const hexVal     = $('hexVal');
  const rgbVal     = $('rgbVal');
  const hslVal     = $('hslVal');
  const copyHex    = $('copyHex');
  const copyRgb    = $('copyRgb');
  const copyHsl    = $('copyHsl');
  const historyEl  = $('history');

  let imgCanvas = null;
  let currentHex = '';
  let currentRgb = '';
  let currentHsl = '';
  let locked = false;
  let colorHistory = [];

  loupeCtx.imageSmoothingEnabled = false;

  function toHex(v) {
    return v.toString(16).padStart(2, '0');
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s;
    const l = (max + min) / 2;
    if (max === min) {
      h = 0;
      s = 0;
    } else {
      s = l > 0.5
        ? (max - min) / (2 - max - min)
        : (max - min) / (max + min);
      if (max === r) {
        h = ((g - b) / (max - min) + 6) % 6 * 60;
      } else if (max === g) {
        h = ((b - r) / (max - min) + 2) * 60;
      } else {
        h = ((r - g) / (max - min) + 4) * 60;
      }
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }

  function drawImage() {
    if (!imgCanvas) return;
    const maxW = 800;
    let w = imgCanvas.width;
    let h = imgCanvas.height;
    if (w > maxW) {
      h = Math.round(h * maxW / w);
      w = maxW;
    }
    cv.width = w;
    cv.height = h;
    ctx.drawImage(imgCanvas, 0, 0, w, h);
  }

  function pickColor(ex, ey) {
    if (!imgCanvas) return;
    const cx = Math.floor(ex * (imgCanvas.width / cv.clientWidth));
    const cy = Math.floor(ey * (imgCanvas.height / cv.clientHeight));
    const srcCtx = imgCanvas.getContext('2d');
    const data = srcCtx.getImageData(
      Math.max(0, cx), Math.max(0, cy), 1, 1
    ).data;
    const r = data[0], g = data[1], b = data[2];
    const hex = '#' + toHex(r) + toHex(g) + toHex(b);
    const [h, s, l] = rgbToHsl(r, g, b);
    currentHex = hex.toUpperCase();
    currentRgb = `RGB(${r}, ${g}, ${b})`;
    currentHsl = `HSL(${h}, ${s}%, ${l}%)`;
    swatch.style.background = hex;
    hexVal.textContent = currentHex;
    rgbVal.textContent = currentRgb;
    hslVal.textContent = currentHsl;
    drawLoupe(cx, cy);
  }

  function drawLoupe(cx, cy) {
    if (!imgCanvas) return;
    const srcCtx = imgCanvas.getContext('2d');
    const regionSize = 7;
    const half = Math.floor(regionSize / 2);
    const sx = Math.max(0, cx - half);
    const sy = Math.max(0, cy - half);
    loupeCtx.clearRect(0, 0, 80, 80);
    loupeCtx.imageSmoothingEnabled = false;
    loupeCtx.drawImage(
      imgCanvas,
      sx, sy, regionSize, regionSize,
      0, 0, 80, 80
    );
  }

  function positionLoupe(ex, ey) {
    const offsetX = 16;
    const offsetY = 16;
    let lx = ex + offsetX;
    let ly = ey + offsetY;
    const containerW = cv.offsetWidth;
    const containerH = cv.offsetHeight;
    if (lx + 80 > containerW) lx = ex - 80 - offsetX;
    if (ly + 80 > containerH) ly = ey - 80 - offsetY;
    loupeDiv.style.left = lx + 'px';
    loupeDiv.style.top  = ly + 'px';
  }

  function addToHistory(hex) {
    if (colorHistory[0] === hex) return;
    colorHistory.unshift(hex);
    if (colorHistory.length > 12) colorHistory.length = 12;
    renderHistory();
  }

  function renderHistory() {
    historyEl.innerHTML = '';
    colorHistory.forEach(function (hex) {
      const swatch = document.createElement('div');
      swatch.style.cssText = `
        width:32px;height:32px;border-radius:8px;cursor:pointer;
        background:${hex};border:1px solid var(--line);
        flex:none;title:${hex};
      `;
      swatch.title = hex;
      swatch.addEventListener('click', function () {
        copyToClipboard(hex, null);
      });
      historyEl.appendChild(swatch);
    });
  }

  function copyToClipboard(text, btn) {
    const original = btn ? btn.textContent : null;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (btn) flashBtn(btn, original);
      }).catch(function () {
        fallbackCopy(text);
        if (btn) flashBtn(btn, original);
      });
    } else {
      fallbackCopy(text);
      if (btn) flashBtn(btn, original);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function flashBtn(btn, original) {
    btn.textContent = 'Copied!';
    setTimeout(function () { btn.textContent = original; }, 1500);
  }

  fileInput.addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) return;
    locked = false;
    IL.load(file).then(function (canvas) {
      imgCanvas = canvas;
      pickCard.hidden = false;
      drawImage();
    }).catch(function (err) {
      const errEl = document.createElement('p');
      errEl.className = 'err';
      errEl.textContent = 'Failed to load image: ' + (err && err.message ? err.message : err);
      tool.appendChild(errEl);
    });
  });

  cv.addEventListener('mousemove', function (e) {
    if (locked) return;
    pickColor(e.offsetX, e.offsetY);
    loupeDiv.hidden = false;
    positionLoupe(e.offsetX, e.offsetY);
  });

  cv.addEventListener('mouseleave', function () {
    if (!locked) {
      loupeDiv.hidden = true;
    }
  });

  cv.addEventListener('click', function (e) {
    pickColor(e.offsetX, e.offsetY);
    locked = !locked;
    if (locked && currentHex) {
      addToHistory(currentHex);
    }
    loupeDiv.hidden = locked;
  });

  copyHex.addEventListener('click', function () {
    if (currentHex) copyToClipboard(currentHex, copyHex);
  });

  copyRgb.addEventListener('click', function () {
    if (currentRgb) copyToClipboard(currentRgb, copyRgb);
  });

  copyHsl.addEventListener('click', function () {
    if (currentHsl) copyToClipboard(currentHsl, copyHsl);
  });

  window.addEventListener('resize', drawImage);
})();
