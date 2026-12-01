(function () {
  const tool = $('tool');
  tool.innerHTML = `
    <div class="card">
      <label for="bcText">Text or number to encode</label>
      <input type="text" id="bcText" placeholder="Enter text or numbers">
      <div class="row">
        <div>
          <label for="bcType">Barcode type</label>
          <select id="bcType">
            <option value="code128">Code 128</option>
            <option value="code39">Code 39</option>
            <option value="ean13">EAN-13 (13 digits)</option>
          </select>
        </div>
        <div>
          <label for="bcW">Width (px)</label>
          <input type="number" id="bcW" value="400" min="100" max="1200">
        </div>
        <div>
          <label for="bcH">Height (px)</label>
          <input type="number" id="bcH" value="100" min="30" max="400">
        </div>
      </div>
      <div class="row">
        <div>
          <label for="barColor">Bar colour</label>
          <input type="color" id="barColor" value="#000000">
        </div>
        <div>
          <label for="bgColor">Background</label>
          <input type="color" id="bgColor" value="#ffffff">
        </div>
        <div style="display:flex;align-items:center;gap:8px;padding-top:28px">
          <input type="checkbox" id="showText" checked style="width:20px;height:20px">
          <label for="showText" style="margin:0;font-weight:400">Show text below</label>
        </div>
      </div>
      <button id="bcBtn" type="button" class="btn">Generate barcode</button>
      <p id="bcErr" class="err" hidden></p>
    </div>
    <div class="card" id="bcOut" hidden>
      <canvas id="bcCanvas" style="display:block;border-radius:8px;border:1px solid var(--line);max-width:100%"></canvas>
      <a id="bcDl" style="display:inline-block;margin-top:12px;padding:12px 20px;border-radius:12px;background:var(--acc);color:var(--accink);font-weight:700;text-decoration:none">Download PNG</a>
      <p class="hint" id="bcInfo" style="margin-top:8px"></p>
    </div>
  `;

  // --- Code 128 patterns (107 symbols, indices 0-106) ---
  const C128 = [
    [2,1,2,2,2,2],[2,2,2,1,2,2],[2,2,2,2,2,1],[1,2,1,2,2,3],[1,2,1,3,2,2],
    [1,3,1,2,2,2],[1,2,2,2,1,3],[1,2,2,3,1,2],[1,3,2,2,1,2],[2,2,1,2,1,3],
    [2,2,1,3,1,2],[2,3,1,2,1,2],[1,1,2,2,3,2],[1,2,2,1,3,2],[1,2,2,2,3,1],
    [1,1,3,2,2,2],[1,2,3,1,2,2],[1,2,3,2,2,1],[2,2,3,2,1,1],[2,2,1,1,3,2],
    [2,2,1,2,3,1],[2,1,3,2,1,2],[2,2,3,1,1,2],[3,1,2,1,3,1],[3,1,1,2,2,2],
    [3,2,1,1,2,2],[3,2,1,2,2,1],[3,1,2,2,1,2],[3,2,2,1,1,2],[3,2,2,2,1,1],
    [2,1,2,1,2,3],[2,1,2,3,2,1],[2,3,2,1,2,1],[1,1,1,3,2,3],[1,3,1,1,2,3],
    [1,3,1,3,2,1],[1,1,2,3,1,3],[1,3,2,1,1,3],[1,3,2,3,1,1],[2,1,1,3,1,3],
    [2,3,1,1,1,3],[2,3,1,3,1,1],[1,1,3,1,2,3],[1,1,3,3,2,1],[1,3,3,1,2,1],
    [1,1,2,1,3,3],[1,1,2,3,3,1],[1,3,2,1,3,1],[1,1,3,1,3,2],[1,3,3,1,1,2],
    [1,3,1,1,3,2],[2,1,1,1,3,3],[2,1,3,1,1,3],[2,1,3,3,1,1],[2,1,1,3,3,1],
    [2,3,1,1,3,1],[2,1,3,1,3,1],[3,1,1,1,2,3],[3,1,1,3,2,1],[3,3,1,1,2,1],
    [3,1,2,1,1,3],[3,1,2,3,1,1],[3,3,2,1,1,1],[3,1,4,1,1,1],[2,2,1,4,1,1],
    [4,3,1,1,1,1],[1,1,1,2,2,4],[1,1,1,4,2,2],[1,2,1,1,2,4],[1,2,1,4,2,1],
    [1,4,1,1,2,2],[1,4,1,2,2,1],[1,1,2,2,1,4],[1,1,2,4,1,2],[1,2,2,1,1,4],
    [1,2,2,4,1,1],[1,4,2,1,1,2],[1,4,2,2,1,1],[2,4,1,2,1,1],[2,2,1,1,1,4],
    [4,1,3,1,1,1],[2,4,1,1,1,2],[1,3,4,1,1,1],[1,1,1,2,4,2],[1,2,1,1,4,2],
    [1,2,1,2,4,1],[1,1,4,2,1,2],[1,2,4,1,1,2],[1,2,4,2,1,1],[4,1,1,2,1,2],
    [4,2,1,1,1,2],[4,2,1,2,1,1],[2,1,2,1,4,1],[2,1,4,1,2,1],[4,1,2,1,2,1],
    [1,1,1,1,4,3],[1,1,1,3,4,1],[1,3,1,1,4,1],[1,1,4,1,1,3],[1,1,4,3,1,1],
    [4,1,1,1,1,3],[4,1,1,3,1,1],[1,1,3,1,4,1],[1,1,4,1,3,1],[3,1,1,1,4,1],
    [4,1,1,1,3,1],[2,1,1,4,1,2],[2,1,1,2,1,4],[2,1,1,2,3,2],[2,3,3,1,1,1],
  ];

  // --- Code 39 patterns ---
  const C39 = {
    '0':[1,1,1,3,3,1,3,1,1], '1':[3,1,1,3,1,1,1,1,3], '2':[1,1,3,3,1,1,1,1,3],
    '3':[3,1,3,3,1,1,1,1,1], '4':[1,1,1,3,3,1,1,1,3], '5':[3,1,1,3,3,1,1,1,1],
    '6':[1,1,3,3,3,1,1,1,1], '7':[1,1,1,3,1,1,3,1,3], '8':[3,1,1,3,1,1,3,1,1],
    '9':[1,1,3,3,1,1,3,1,1], 'A':[3,1,1,1,1,3,1,1,3], 'B':[1,1,3,1,1,3,1,1,3],
    'C':[3,1,3,1,1,3,1,1,1], 'D':[1,1,1,1,3,3,1,1,3], 'E':[3,1,1,1,3,3,1,1,1],
    'F':[1,1,3,1,3,3,1,1,1], 'G':[1,1,1,1,1,3,3,1,3], 'H':[3,1,1,1,1,3,3,1,1],
    'I':[1,1,3,1,1,3,3,1,1], 'J':[1,1,1,1,3,3,3,1,1], 'K':[3,1,1,1,1,1,1,3,3],
    'L':[1,1,3,1,1,1,1,3,3], 'M':[3,1,3,1,1,1,1,3,1], 'N':[1,1,1,1,3,1,1,3,3],
    'O':[3,1,1,1,3,1,1,3,1], 'P':[1,1,3,1,3,1,1,3,1], 'Q':[1,1,1,1,1,1,3,3,3],
    'R':[3,1,1,1,1,1,3,3,1], 'S':[1,1,3,1,1,1,3,3,1], 'T':[1,1,1,1,3,1,3,3,1],
    'U':[3,3,1,1,1,1,1,1,3], 'V':[1,3,3,1,1,1,1,1,3], 'W':[3,3,3,1,1,1,1,1,1],
    'X':[1,3,1,1,3,1,1,1,3], 'Y':[3,3,1,1,3,1,1,1,1], 'Z':[1,3,3,1,3,1,1,1,1],
    '-':[1,3,1,1,1,1,3,1,3], '.':[3,3,1,1,1,1,3,1,1], ' ':[1,3,3,1,1,1,3,1,1],
    '$':[1,3,1,3,1,3,1,1,1], '/':[1,3,1,3,1,1,1,3,1], '+':[1,3,1,1,1,3,1,3,1],
    '%':[1,1,1,3,1,3,1,3,1], '*':[1,3,1,1,3,1,3,1,1],
  };

  // --- EAN-13 L-codes ---
  const EAN_L = [
    [3,2,1,1],[2,2,2,1],[2,1,2,2],[1,4,1,1],[1,1,3,2],
    [1,2,3,1],[1,1,1,4],[1,3,1,2],[1,2,1,3],[3,1,1,2]
  ];

  // R-code = complement widths at same positions (bars/spaces swapped)
  function eanR(d) {
    // R pattern is complement of L (invert bar/space by reversing)
    return EAN_L[d].slice().reverse();
  }

  // G-code = R-code reversed = L reversed
  function eanG(d) {
    return EAN_L[d].slice().reverse();
  }

  // EAN-13 parity table: for first digit 0-9, which of 6 left digits use G (true) vs L (false)
  const EAN_PARITY = [
    [false,false,false,false,false,false], // 0: LLLLLL
    [false,false,true, false,true, true],  // 1: LLGLGG
    [false,false,true, true, false,true],  // 2: LLGGLG
    [false,false,true, true, true, false], // 3: LLGGGL
    [false,true, false,false,true, true],  // 4: LGLLGG
    [false,true, true, false,false,true],  // 5: LGGLLG
    [false,true, true, true, false,false], // 6: LGGGLL
    [false,true, false,true, false,true],  // 7: LGLGLG
    [false,true, false,true, true, false], // 8: LGLGGL
    [false,true, true, false,true, false], // 9: LGGLGL
  ];

  function showErr(msg) {
    const e = $('bcErr');
    e.textContent = msg;
    e.hidden = !msg;
  }

  function encodeCode128(text) {
    // Validate: ASCII 32-127
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c < 32 || c > 127) {
        throw new Error('Code 128 supports ASCII characters 32–127 only.');
      }
    }
    const chars = text.split('');
    const dataSymbols = chars.map(c => c.charCodeAt(0) - 32);
    // checksum: startB=104, then each data symbol * position (1-based)
    let checkVal = 104;
    dataSymbols.forEach((v, i) => { checkVal += v * (i + 1); });
    const checkSymbol = checkVal % 103;
    const symbols = [104, ...dataSymbols, checkSymbol, 106]; // 106 = stop

    // Build modules array: [width, isBar] pairs
    const modules = [];
    for (let si = 0; si < symbols.length; si++) {
      const sym = symbols[si];
      const pattern = C128[sym];
      for (let pi = 0; pi < pattern.length; pi++) {
        modules.push({ w: pattern[pi], bar: (pi % 2 === 0) });
      }
      // Stop symbol: append extra 2-module termination bar
      if (sym === 106) {
        modules.push({ w: 2, bar: true });
      }
    }
    return modules;
  }

  function encodeCode39(text) {
    const upper = text.toUpperCase();
    const valid = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
    for (let i = 0; i < upper.length; i++) {
      if (!C39[upper[i]]) {
        throw new Error(`Code 39: invalid character "${upper[i]}". Allowed: 0-9, A-Z, - . space $ / + %`);
      }
    }
    const chars = ['*', ...upper.split(''), '*'];
    const modules = [];
    for (let ci = 0; ci < chars.length; ci++) {
      const pattern = C39[chars[ci]];
      for (let pi = 0; pi < pattern.length; pi++) {
        modules.push({ w: pattern[pi], bar: (pi % 2 === 0) });
      }
      // Inter-character gap (narrow space) between chars, not after last
      if (ci < chars.length - 1) {
        modules.push({ w: 1, bar: false });
      }
    }
    return modules;
  }

  function encodeEAN13(text) {
    if (!/^\d{13}$/.test(text)) {
      throw new Error('EAN-13 requires exactly 13 digits (0-9).');
    }
    const digits = text.split('').map(Number);
    // Validate check digit
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += digits[i] * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    if (check !== digits[12]) {
      throw new Error(`EAN-13 check digit mismatch. Expected ${check}, got ${digits[12]}.`);
    }

    const firstDigit = digits[0];
    const parity = EAN_PARITY[firstDigit];
    const modules = [];

    // Helper: push pattern as bar/space sequence starting with given isBar
    function pushPattern(pattern, startBar) {
      pattern.forEach((w, i) => {
        modules.push({ w, bar: (i % 2 === 0) ? startBar : !startBar });
      });
    }

    // Quiet zone (11 modules)
    modules.push({ w: 11, bar: false });

    // Start guard: 1,0,1 (bar,space,bar)
    modules.push({ w: 1, bar: true });
    modules.push({ w: 1, bar: false });
    modules.push({ w: 1, bar: true });

    // Left group: digits 1-6 (indices 1-6)
    for (let i = 1; i <= 6; i++) {
      const d = digits[i];
      const useG = parity[i - 1];
      let pattern;
      if (useG) {
        // G-code: reverse of L
        pattern = eanG(d);
      } else {
        // L-code
        pattern = EAN_L[d].slice();
      }
      // L-code starts with space (even index = space for L); G-code also starts with space
      // EAN L-code: pattern elements are [space,bar,space,bar] widths? No:
      // L-code: bar=false for first element? Let's clarify:
      // L-code patterns define bar widths in order: space,bar,space,bar
      // Actually EAN digit patterns define: bar1,space1,bar2,space2 for R; and
      // for L-code: space1,bar1,space2,bar2
      // Standard: L starts with space; R starts with bar
      // So for L-code, startBar = false; for R-code, startBar = true
      // G-code is R-code reversed, starts with bar? No, G is mirror of R.
      // Let's be explicit:
      // L[d] = [s1,b1,s2,b2] widths
      // R[d] = L[d].reverse() = [b2,s2,b1,s1] — starts bar
      // G[d] = R[d].reverse() = L[d] — but encoded as bar-first? No.
      // Standard EAN-13:
      // L-code: starts with space (odd parity)
      // G-code: starts with bar (even parity, reverse of R which is bar-first)
      // R-code: starts with bar (even parity)
      if (useG) {
        pushPattern(pattern, true); // G starts with bar
      } else {
        pushPattern(pattern, false); // L starts with space
      }
    }

    // Center guard: 0,1,0,1,0 (space,bar,space,bar,space)
    modules.push({ w: 1, bar: false });
    modules.push({ w: 1, bar: true });
    modules.push({ w: 1, bar: false });
    modules.push({ w: 1, bar: true });
    modules.push({ w: 1, bar: false });

    // Right group: digits 7-12 (R-code, starts with bar)
    for (let i = 7; i <= 12; i++) {
      const d = digits[i];
      const pattern = eanR(d);
      pushPattern(pattern, true); // R starts with bar
    }

    // End guard: 1,0,1
    modules.push({ w: 1, bar: true });
    modules.push({ w: 1, bar: false });
    modules.push({ w: 1, bar: true });

    // Quiet zone end (7 modules)
    modules.push({ w: 7, bar: false });

    return modules;
  }

  function renderBarcode(modules, canvasEl, canvasW, canvasH, barColor, bgColor, showText, text) {
    const fontSize = 14;
    const textAreaH = showText ? fontSize + 10 : 0;
    const totalModules = modules.reduce((s, m) => s + m.w, 0);
    const moduleW = canvasW / totalModules;
    canvasEl.width = canvasW;
    canvasEl.height = canvasH + textAreaH;

    const ctx = canvasEl.getContext('2d');

    // Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);

    // Draw bars
    ctx.fillStyle = barColor;
    let x = 0;
    for (const m of modules) {
      const pixW = m.w * moduleW;
      if (m.bar) {
        ctx.fillRect(Math.round(x), 0, Math.max(1, Math.round(pixW)), canvasH);
      }
      x += pixW;
    }

    // Text below
    if (showText) {
      ctx.fillStyle = barColor;
      ctx.font = `${fontSize}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(text, canvasW / 2, canvasH + 4);
    }
  }

  $('bcBtn').addEventListener('click', function () {
    showErr('');
    const text = $('bcText').value.trim();
    const type = $('bcType').value;
    const canvasW = Math.max(100, Math.min(1200, parseInt($('bcW').value) || 400));
    const canvasH = Math.max(30,  Math.min(400,  parseInt($('bcH').value) || 100));
    const barColor = $('barColor').value;
    const bgColor  = $('bgColor').value;
    const showText = $('showText').checked;

    if (!text) { showErr('Please enter text or numbers to encode.'); return; }

    let modules;
    try {
      if (type === 'code128') {
        modules = encodeCode128(text);
      } else if (type === 'code39') {
        modules = encodeCode39(text);
      } else if (type === 'ean13') {
        modules = encodeEAN13(text);
      }
    } catch (err) {
      showErr(err.message);
      return;
    }

    const canvasEl = $('bcCanvas');
    renderBarcode(modules, canvasEl, canvasW, canvasH, barColor, bgColor, showText, text);

    const outCard = $('bcOut');
    outCard.hidden = false;

    // Download link
    const dl = $('bcDl');
    dl.href = canvasEl.toDataURL('image/png');
    const safeName = text.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'barcode';
    dl.download = `${safeName}_${type}.png`;
    dl.textContent = 'Download PNG';

    // Info
    const totalMods = modules.reduce((s, m) => s + m.w, 0);
    $('bcInfo').textContent = `${type.toUpperCase()} · ${canvasW}×${canvasEl.height}px · ${totalMods} modules`;
  });

  // Allow Enter key to generate
  $('bcText').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') $('bcBtn').click();
  });
})();
