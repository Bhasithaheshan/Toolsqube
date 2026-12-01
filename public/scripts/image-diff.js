(function () {
  const tool = $('tool');
  tool.innerHTML = `
    <div class="card">
      <div class="row">
        <div>
          <label>Image 1 (Before)</label>
          <input type="file" id="f1" accept="image/*">
        </div>
        <div>
          <label>Image 2 (After)</label>
          <input type="file" id="f2" accept="image/*">
        </div>
      </div>
    </div>

    <div class="card" id="optCard" hidden>
      <div class="row">
        <div>
          <label>Sensitivity (pixel threshold)</label>
          <input type="range" id="thresh" min="1" max="80" value="15" style="width:100%">
          <p class="hint" id="threshVal">Threshold: 15 / 255</p>
        </div>
        <div>
          <label>Highlight colour</label>
          <input type="color" id="hlColor" value="#ff0000">
        </div>
        <div>
          <label>Highlight opacity</label>
          <input type="range" id="opacity" min="20" max="100" value="80" style="width:100%">
          <p class="hint" id="opVal">80%</p>
        </div>
      </div>
      <button class="btn" id="compareBtn" type="button">Compare images</button>
    </div>

    <div class="card" id="res" hidden>
      <p id="simPct" style="font-size:1.3rem;font-weight:800;margin:0 0 4px"></p>
      <p class="hint" id="diffInfo" style="margin:0 0 16px"></p>
      <div class="row">
        <div>
          <p style="font-weight:700;margin:0 0 6px">Original</p>
          <img id="orig" style="max-width:100%;border-radius:10px;border:1px solid var(--line)">
        </div>
        <div>
          <p style="font-weight:700;margin:0 0 6px">Differences highlighted</p>
          <img id="diffImg" style="max-width:100%;border-radius:10px;border:1px solid var(--line)">
        </div>
      </div>
      <a id="dlDiff" style="display:inline-block;margin-top:12px;padding:12px 20px;border-radius:12px;background:var(--acc);color:var(--accink);font-weight:700;text-decoration:none">Download diff image</a>
    </div>
  `;

  let c1 = null, c2 = null;

  const f1 = $('f1');
  const f2 = $('f2');
  const optCard = $('optCard');
  const threshSlider = $('thresh');
  const threshVal = $('threshVal');
  const opacitySlider = $('opacity');
  const opVal = $('opVal');
  const compareBtn = $('compareBtn');
  const resCard = $('res');
  const simPct = $('simPct');
  const diffInfo = $('diffInfo');
  const origImg = $('orig');
  const diffImg = $('diffImg');
  const dlDiff = $('dlDiff');

  function checkBothLoaded() {
    if (c1 && c2) {
      optCard.hidden = false;
    }
  }

  f1.addEventListener('change', function () {
    if (!f1.files[0]) return;
    IL.load(f1.files[0]).then(function (canvas) {
      c1 = canvas;
      checkBothLoaded();
    });
  });

  f2.addEventListener('change', function () {
    if (!f2.files[0]) return;
    IL.load(f2.files[0]).then(function (canvas) {
      c2 = canvas;
      checkBothLoaded();
    });
  });

  threshSlider.addEventListener('input', function () {
    threshVal.textContent = 'Threshold: ' + threshSlider.value + ' / 255';
  });

  opacitySlider.addEventListener('input', function () {
    opVal.textContent = opacitySlider.value + '%';
  });

  compareBtn.addEventListener('click', function () {
    if (!c1 || !c2) return;

    const threshold = parseInt(threshSlider.value, 10);
    const opacity = parseInt(opacitySlider.value, 10) / 100;
    const hlColorHex = $('hlColor').value;

    const hlR = parseInt(hlColorHex.slice(1, 3), 16);
    const hlG = parseInt(hlColorHex.slice(3, 5), 16);
    const hlB = parseInt(hlColorHex.slice(5, 7), 16);

    const scaledC2 = IL.resize(c2, c1.width, c1.height);

    const ctx1 = c1.getContext('2d');
    const ctx2 = scaledC2.getContext('2d');

    const imgData1 = ctx1.getImageData(0, 0, c1.width, c1.height);
    const imgData2 = ctx2.getImageData(0, 0, scaledC2.width, scaledC2.height);

    const d1 = imgData1.data;
    const d2 = imgData2.data;
    const total = c1.width * c1.height;

    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = c1.width;
    diffCanvas.height = c1.height;
    const diffCtx = diffCanvas.getContext('2d');
    const diffData = diffCtx.createImageData(c1.width, c1.height);
    const out = diffData.data;

    let diffPx = 0;

    for (let i = 0; i < d1.length; i += 4) {
      const dr = d1[i]     - d2[i];
      const dg = d1[i + 1] - d2[i + 1];
      const db = d1[i + 2] - d2[i + 2];
      const dist = Math.sqrt((dr * dr + dg * dg + db * db) / 3);

      out[i + 3] = 255;

      if (dist > threshold) {
        diffPx++;
        const alpha = opacity;
        out[i]     = Math.round(d1[i]     * (1 - alpha) + hlR * alpha);
        out[i + 1] = Math.round(d1[i + 1] * (1 - alpha) + hlG * alpha);
        out[i + 2] = Math.round(d1[i + 2] * (1 - alpha) + hlB * alpha);
      } else {
        out[i]     = d1[i];
        out[i + 1] = d1[i + 1];
        out[i + 2] = d1[i + 2];
      }
    }

    diffCtx.putImageData(diffData, 0, 0);

    const similarity = ((total - diffPx) / total * 100).toFixed(1);

    origImg.src = c1.toDataURL();
    diffImg.src = diffCanvas.toDataURL();

    simPct.textContent = similarity + '% similar';
    diffInfo.textContent =
      diffPx.toLocaleString() + ' pixels differ out of ' + total.toLocaleString() + ' total';

    IL.blob(diffCanvas, 'image/png', 1).then(function (blob) {
      const url = URL.createObjectURL(blob);
      dlDiff.href = url;
      dlDiff.download = 'diff.png';
    });

    resCard.hidden = false;
  });
})();
