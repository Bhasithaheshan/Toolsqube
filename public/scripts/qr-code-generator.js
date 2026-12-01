(function () {
  'use strict';

  /* ── GF(256) arithmetic ─────────────────────────────────────────── */
  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (var i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }
  function gfPow(a, n) {
    return GF_EXP[(GF_LOG[a] * n) % 255];
  }

  /* ── Reed-Solomon ───────────────────────────────────────────────── */
  function rsGenerator(nEC) {
    var g = [1];
    for (var i = 0; i < nEC; i++) {
      var root = gfPow(2, i);
      var ng = new Array(g.length + 1).fill(0);
      for (var j = 0; j < g.length; j++) {
        ng[j] ^= g[j];
        ng[j + 1] ^= gfMul(g[j], root);
      }
      g = ng;
    }
    return g;
  }

  function rsEncode(data, nEC) {
    var gen = rsGenerator(nEC);
    var msg = data.slice();
    for (var i = 0; i < nEC; i++) msg.push(0);
    for (var i = 0; i < data.length; i++) {
      var coef = msg[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) {
          msg[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return msg.slice(data.length);
  }

  /* ── Version / capacity tables ──────────────────────────────────── */
  // dataCap[version-1][ecIndex] = data codewords
  var DATA_CAP = [
    [19, 16, 13, 9],    // v1
    [34, 28, 22, 16],   // v2
    [55, 44, 34, 26],   // v3
    [80, 64, 48, 36],   // v4
    [108, 86, 62, 46],  // v5
    [136, 108, 76, 60], // v6
    [156, 124, 88, 66], // v7
    [194, 154, 110, 86],// v8
    [232, 182, 132, 100],// v9
    [274, 216, 154, 122] // v10
  ];

  // EC codewords config: [nBlocks, nEC, nData] or for split versions: [[g1blocks, g1nec, g1data], [g2blocks, g2nec, g2data]]
  // ecBlocks[version-1][ecIndex] = {groups: [{count, nData, nEC},...]}
  var EC_BLOCKS = [
    // v1
    [
      {groups: [{count:1, nData:19, nEC:7}]},  // L
      {groups: [{count:1, nData:16, nEC:10}]}, // M
      {groups: [{count:1, nData:13, nEC:13}]}, // Q
      {groups: [{count:1, nData:9,  nEC:17}]}  // H
    ],
    // v2
    [
      {groups: [{count:1, nData:34, nEC:10}]},
      {groups: [{count:1, nData:28, nEC:16}]},
      {groups: [{count:1, nData:22, nEC:22}]},
      {groups: [{count:2, nData:8,  nEC:28}]}
    ],
    // v3
    [
      {groups: [{count:1, nData:55, nEC:15}]},
      {groups: [{count:1, nData:44, nEC:26}]},
      {groups: [{count:2, nData:17, nEC:18}]},
      {groups: [{count:2, nData:13, nEC:22}]}
    ],
    // v4
    [
      {groups: [{count:1, nData:80, nEC:20}]},
      {groups: [{count:2, nData:32, nEC:18}]},
      {groups: [{count:2, nData:24, nEC:26}]},
      {groups: [{count:4, nData:9,  nEC:16}]}
    ],
    // v5
    [
      {groups: [{count:1, nData:108, nEC:26}]},
      {groups: [{count:2, nData:43,  nEC:24}]},
      {groups: [{count:2, nData:15,  nEC:18}, {count:2, nData:16, nEC:18}]},
      {groups: [{count:2, nData:11,  nEC:22}, {count:2, nData:12, nEC:22}]}
    ],
    // v6
    [
      {groups: [{count:2, nData:68, nEC:18}]},
      {groups: [{count:4, nData:27, nEC:16}]},
      {groups: [{count:4, nData:19, nEC:24}]},
      {groups: [{count:4, nData:15, nEC:28}]}
    ],
    // v7
    [
      {groups: [{count:2, nData:78, nEC:20}]},
      {groups: [{count:4, nData:31, nEC:18}]},
      {groups: [{count:2, nData:14, nEC:18}, {count:4, nData:15, nEC:18}]},
      {groups: [{count:4, nData:13, nEC:26}, {count:1, nData:14, nEC:26}]}
    ],
    // v8
    [
      {groups: [{count:2, nData:97, nEC:24}]},
      {groups: [{count:2, nData:38, nEC:22}, {count:2, nData:39, nEC:22}]},
      {groups: [{count:4, nData:18, nEC:22}, {count:2, nData:19, nEC:22}]},
      {groups: [{count:4, nData:14, nEC:26}, {count:2, nData:15, nEC:26}]}
    ],
    // v9
    [
      {groups: [{count:2, nData:116, nEC:30}]},
      {groups: [{count:3, nData:36,  nEC:22}, {count:2, nData:37, nEC:22}]},
      {groups: [{count:4, nData:16,  nEC:20}, {count:4, nData:17, nEC:20}]},
      {groups: [{count:4, nData:12,  nEC:24}, {count:4, nData:13, nEC:24}]}
    ],
    // v10
    [
      {groups: [{count:2, nData:68,  nEC:18}, {count:2, nData:69,  nEC:18}]},
      {groups: [{count:4, nData:43,  nEC:26}, {count:1, nData:44,  nEC:26}]},
      {groups: [{count:6, nData:19,  nEC:24}, {count:2, nData:20,  nEC:24}]},
      {groups: [{count:6, nData:15,  nEC:28}, {count:2, nData:16,  nEC:28}]}
    ]
  ];

  var EC_INDEX = {L: 0, M: 1, Q: 2, H: 3};

  /* ── Alignment pattern centers ──────────────────────────────────── */
  var ALIGN_POS = [
    [],           // v1
    [6, 18],      // v2
    [6, 22],      // v3
    [6, 26],      // v4
    [6, 30],      // v5
    [6, 34],      // v6
    [6, 22, 38],  // v7
    [6, 24, 42],  // v8
    [6, 26, 46],  // v9
    [6, 28, 50]   // v10
  ];

  /* ── UTF-8 encode ───────────────────────────────────────────────── */
  function toUTF8(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var cp = str.charCodeAt(i);
      if (cp < 0x80) {
        bytes.push(cp);
      } else if (cp < 0x800) {
        bytes.push(0xC0 | (cp >> 6));
        bytes.push(0x80 | (cp & 0x3F));
      } else if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < str.length) {
        var hi = cp, lo = str.charCodeAt(++i);
        cp = 0x10000 + ((hi - 0xD800) << 10) + (lo - 0xDC00);
        bytes.push(0xF0 | (cp >> 18));
        bytes.push(0x80 | ((cp >> 12) & 0x3F));
        bytes.push(0x80 | ((cp >> 6)  & 0x3F));
        bytes.push(0x80 | (cp & 0x3F));
      } else {
        bytes.push(0xE0 | (cp >> 12));
        bytes.push(0x80 | ((cp >> 6) & 0x3F));
        bytes.push(0x80 | (cp & 0x3F));
      }
    }
    return bytes;
  }

  /* ── Build data codewords ───────────────────────────────────────── */
  function buildDataCodewords(bytes, version, ecLevel) {
    var ecIdx = EC_INDEX[ecLevel];
    var totalData = DATA_CAP[version - 1][ecIdx];
    var bits = [];

    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }

    // Mode: byte = 0100
    pushBits(4, 4);
    // Character count
    var ccLen = version <= 9 ? 8 : 16;
    pushBits(bytes.length, ccLen);
    // Data
    for (var i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    // Terminator
    for (var i = 0; i < 4 && bits.length < totalData * 8; i++) bits.push(0);
    // Pad to byte
    while (bits.length % 8 !== 0) bits.push(0);
    // Pad bytes
    var pads = [0xEC, 0x11];
    var pi = 0;
    while (bits.length < totalData * 8) {
      pushBits(pads[pi % 2], 8);
      pi++;
    }

    // Convert to codewords
    var cw = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | (bits[i + j] || 0);
      cw.push(b);
    }
    return cw;
  }

  /* ── Interleave blocks ──────────────────────────────────────────── */
  function interleaveBlocks(dataCW, version, ecLevel) {
    var ecIdx = EC_INDEX[ecLevel];
    var config = EC_BLOCKS[version - 1][ecIdx];

    // Build blocks
    var blocks = [];
    var idx = 0;
    for (var g = 0; g < config.groups.length; g++) {
      var grp = config.groups[g];
      for (var b = 0; b < grp.count; b++) {
        var block = dataCW.slice(idx, idx + grp.nData);
        idx += grp.nData;
        blocks.push({data: block, ec: rsEncode(block, grp.nEC)});
      }
    }

    // Interleave data
    var result = [];
    var maxData = 0;
    for (var i = 0; i < blocks.length; i++) maxData = Math.max(maxData, blocks[i].data.length);
    for (var i = 0; i < maxData; i++)
      for (var b = 0; b < blocks.length; b++)
        if (i < blocks[b].data.length) result.push(blocks[b].data[i]);

    // Interleave EC
    var maxEC = 0;
    for (var i = 0; i < blocks.length; i++) maxEC = Math.max(maxEC, blocks[i].ec.length);
    for (var i = 0; i < maxEC; i++)
      for (var b = 0; b < blocks.length; b++)
        if (i < blocks[b].ec.length) result.push(blocks[b].ec[i]);

    return result;
  }

  /* ── Matrix helpers ─────────────────────────────────────────────── */
  function makeMatrix(size) {
    var m = [];
    for (var i = 0; i < size; i++) {
      m.push(new Int8Array(size)); // 0=white, 1=black, -1=reserved
    }
    return m;
  }

  function placeFinder(m, row, col) {
    var pat = [
      [1,1,1,1,1,1,1],
      [1,0,0,0,0,0,1],
      [1,0,1,1,1,0,1],
      [1,0,1,1,1,0,1],
      [1,0,1,1,1,0,1],
      [1,0,0,0,0,0,1],
      [1,1,1,1,1,1,1]
    ];
    for (var r = 0; r < 7; r++)
      for (var c = 0; c < 7; c++)
        m[row + r][col + c] = pat[r][c] ? 1 : 0;
  }

  function placeSeparator(m, size) {
    // Top-left
    for (var i = 0; i < 8; i++) { m[7][i] = 0; m[i][7] = 0; }
    // Top-right
    for (var i = 0; i < 8; i++) { m[7][size - 8 + i] = 0; m[i][size - 8] = 0; }
    // Bottom-left
    for (var i = 0; i < 8; i++) { m[size - 8][i] = 0; m[size - 8 + i][7] = 0; }
  }

  function reserveFormatInfo(m, size) {
    // Top-left
    for (var i = 0; i < 9; i++) { if (m[8][i] === 0) m[8][i] = -1; if (m[i][8] === 0) m[i][8] = -1; }
    // Top-right
    for (var i = 0; i < 8; i++) { if (m[8][size - 1 - i] === 0) m[8][size - 1 - i] = -1; }
    // Bottom-left
    for (var i = 0; i < 7; i++) { if (m[size - 1 - i][8] === 0) m[size - 1 - i][8] = -1; }
  }

  function placeTimingPatterns(m, size) {
    for (var i = 8; i < size - 8; i++) {
      var v = (i % 2 === 0) ? 1 : 0;
      if (m[6][i] === 0) m[6][i] = v;
      if (m[i][6] === 0) m[i][6] = v;
    }
  }

  function placeAlignmentPatterns(m, version) {
    var pos = ALIGN_POS[version - 1];
    if (!pos || pos.length === 0) return;
    var size = 4 * version + 17;
    for (var ri = 0; ri < pos.length; ri++) {
      for (var ci = 0; ci < pos.length; ci++) {
        var r = pos[ri], c = pos[ci];
        // Skip if overlapping finder
        if (r <= 8 && c <= 8) continue;          // top-left
        if (r <= 8 && c >= size - 9) continue;   // top-right
        if (r >= size - 9 && c <= 8) continue;   // bottom-left
        // Place 5x5 alignment pattern
        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            var v;
            if (Math.abs(dr) === 2 || Math.abs(dc) === 2) v = 1;
            else if (dr === 0 && dc === 0) v = 1;
            else v = 0;
            m[r + dr][c + dc] = v;
          }
        }
      }
    }
  }

  /* ── BCH for format info ─────────────────────────────────────────── */
  function bchFormatInfo(data) {
    // generator: 10100110111 = 0x537
    var d = data << 10;
    var gen = 0x537;
    for (var i = 14; i >= 10; i--) {
      if (d & (1 << i)) d ^= gen << (i - 10);
    }
    return (data << 10) | (d & 0x3FF);
  }

  function formatInfoBits(ecLevel, maskPattern) {
    var ecBits = {L: 0x01, M: 0x00, Q: 0x03, H: 0x02};
    var data = (ecBits[ecLevel] << 3) | maskPattern;
    var bch = bchFormatInfo(data);
    return bch ^ 0x5412; // mask 101010000010010
  }

  function placeFormatInfo(m, size, fiBits) {
    // Top-left horizontal (cols 0-8, row 8) and vertical (rows 0-8, col 8)
    var seq = [0,1,2,3,4,5,7,8,7,8,8,8,8,8,8]; // col/row indices
    // Actually place bit by bit
    // Format string: bits 14..0
    // Top-left block: row 8, cols 0,1,2,3,4,5,7,8 (skip col 6)
    //                 col 8, rows 7,5,4,3,2,1,0
    var hcols = [0,1,2,3,4,5,7,8];
    var vrows = [7,5,4,3,2,1,0];
    for (var i = 0; i < 8; i++) {
      var bit = (fiBits >> (14 - i)) & 1;
      m[8][hcols[i]] = bit;
    }
    // row 8, col 8 = bit 7
    m[8][8] = (fiBits >> 7) & 1;
    // col 8, rows 7 downto 0 (skipping 6)
    for (var i = 0; i < 7; i++) {
      var bit = (fiBits >> i) & 1;
      m[vrows[i]][8] = bit;
    }

    // Top-right: row 8, cols size-1 downto size-8 = bits 0..7
    for (var i = 0; i < 8; i++) {
      m[8][size - 1 - i] = (fiBits >> i) & 1;
    }
    // Bottom-left: col 8, rows size-7 to size-1 = bits 14..8
    for (var i = 0; i < 7; i++) {
      m[size - 7 + i][8] = (fiBits >> (14 - i)) & 1;
    }
  }

  /* ── Data placement (zigzag) ─────────────────────────────────────── */
  function placeData(m, size, codewords) {
    var bits = [];
    for (var i = 0; i < codewords.length; i++)
      for (var j = 7; j >= 0; j--) bits.push((codewords[i] >> j) & 1);

    var bi = 0;
    var right = true; // direction within column pair
    var col = size - 1;

    while (col > 0) {
      if (col === 6) col--; // skip timing column

      var upward = true;
      // determine direction: columns alternate up/down
      // col index from right: (size-1-col)/2
      var pairIdx = Math.floor((size - 1 - col) / 2);
      upward = (pairIdx % 2 === 0);

      var rowStart = upward ? size - 1 : 0;
      var rowEnd   = upward ? -1 : size;
      var rowStep  = upward ? -1 : 1;

      for (var row = rowStart; row !== rowEnd; row += rowStep) {
        for (var dc = 0; dc < 2; dc++) {
          var c = col - dc;
          if (c < 0) continue;
          if (m[row][c] !== 0 && m[row][c] !== 1) continue; // skip reserved (but we init to 0 so check differently)
          // We need to know if cell is "data cell" - check with reserved flag
          // We'll use a separate reserved matrix; for now check if m[row][c] was reserved with -1
          // Actually let's re-check: we init matrix to 0, reserved cells are -1
          if (m[row][c] === -1) continue;
          if (bi < bits.length) {
            m[row][c] = bits[bi++];
          } else {
            m[row][c] = 0;
          }
        }
      }
      col -= 2;
    }
  }

  /* ── Masking ─────────────────────────────────────────────────────── */
  function applyMask(m, size, maskNum, reserved) {
    var masks = [
      function(r,c){return (r+c)%2===0;},
      function(r,c){return r%2===0;},
      function(r,c){return c%3===0;},
      function(r,c){return (r+c)%3===0;},
      function(r,c){return (Math.floor(r/2)+Math.floor(c/3))%2===0;},
      function(r,c){return (r*c)%2+(r*c)%3===0;},
      function(r,c){return ((r*c)%2+(r*c)%3)%2===0;},
      function(r,c){return ((r+c)%2+(r*c)%3)%2===0;}
    ];
    var fn = masks[maskNum];
    var nm = [];
    for (var r = 0; r < size; r++) {
      nm.push(new Int8Array(m[r]));
      for (var c = 0; c < size; c++) {
        if (!reserved[r][c] && fn(r, c)) {
          nm[r][c] ^= 1;
        }
      }
    }
    return nm;
  }

  function penalty(m, size) {
    var p = 0;

    // Rule 1: 5+ consecutive same color in row/col
    for (var r = 0; r < size; r++) {
      var run = 1, cur = m[r][0];
      for (var c = 1; c < size; c++) {
        if (m[r][c] === cur) { run++; }
        else { if (run >= 5) p += run - 2; run = 1; cur = m[r][c]; }
      }
      if (run >= 5) p += run - 2;
    }
    for (var c = 0; c < size; c++) {
      var run = 1, cur = m[0][c];
      for (var r = 1; r < size; r++) {
        if (m[r][c] === cur) { run++; }
        else { if (run >= 5) p += run - 2; run = 1; cur = m[r][c]; }
      }
      if (run >= 5) p += run - 2;
    }

    // Rule 2: 2x2 blocks
    for (var r = 0; r < size - 1; r++)
      for (var c = 0; c < size - 1; c++) {
        var v = m[r][c];
        if (m[r][c+1]===v && m[r+1][c]===v && m[r+1][c+1]===v) p += 3;
      }

    // Rule 3: pattern 1011101 with 0000 on either side
    var p3a = [1,0,1,1,1,0,1,0,0,0,0]; // 10111010000
    var p3b = [0,0,0,0,1,0,1,1,1,0,1]; // 00001011101
    function checkPat(arr, pat) {
      var n = pat.length;
      outer: for (var i = 0; i <= arr.length - n; i++) {
        for (var j = 0; j < n; j++) if (arr[i+j] !== pat[j]) continue outer;
        p += 40;
      }
    }
    for (var r = 0; r < size; r++) {
      var row = Array.from(m[r]);
      checkPat(row, p3a); checkPat(row, p3b);
    }
    for (var c = 0; c < size; c++) {
      var col = [];
      for (var r = 0; r < size; r++) col.push(m[r][c]);
      checkPat(col, p3a); checkPat(col, p3b);
    }

    // Rule 4: dark module proportion
    var dark = 0, total = size * size;
    for (var r = 0; r < size; r++) for (var c = 0; c < size; c++) if (m[r][c] === 1) dark++;
    var pct = dark / total;
    p += 10 * Math.abs(Math.ceil((pct - 0.5) * 20));

    return p;
  }

  /* ── Build reserved map ─────────────────────────────────────────── */
  function buildReservedMap(size, version) {
    var res = [];
    for (var r = 0; r < size; r++) res.push(new Uint8Array(size));

    // Finders + separators
    for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) res[r][c] = 1; // top-left
    for (var r = 0; r < 9; r++) for (var c = size-8; c < size; c++) res[r][c] = 1; // top-right
    for (var r = size-8; r < size; r++) for (var c = 0; c < 9; c++) res[r][c] = 1; // bottom-left

    // Timing
    for (var i = 6; i < size - 6; i++) { res[6][i] = 1; res[i][6] = 1; }

    // Alignment patterns
    var apos = ALIGN_POS[version - 1];
    if (apos && apos.length) {
      for (var ri = 0; ri < apos.length; ri++) {
        for (var ci = 0; ci < apos.length; ci++) {
          var r = apos[ri], c = apos[ci];
          if (res[r][c]) continue; // overlaps finder
          for (var dr = -2; dr <= 2; dr++)
            for (var dc = -2; dc <= 2; dc++)
              res[r+dr][c+dc] = 1;
        }
      }
    }

    // Dark module
    res[4 * version + 9][8] = 1;

    return res;
  }

  /* ── Full QR encode ─────────────────────────────────────────────── */
  function encodeQR(text, ecLevel) {
    var bytes = toUTF8(text);
    var ecIdx = EC_INDEX[ecLevel];

    // Find version
    var version = -1;
    for (var v = 1; v <= 10; v++) {
      var cap = DATA_CAP[v - 1][ecIdx];
      // Byte mode header: 4 + 8 (or 16 for v>=10) + bytes*8 bits, padded to cap bytes
      var maxBytes = cap - 3; // rough: 4+8 bits overhead = ~1.5 bytes
      // Exact calculation
      var headerBits = 4 + (v <= 9 ? 8 : 16);
      var totalBits = headerBits + bytes.length * 8;
      if (totalBits <= cap * 8) { version = v; break; }
    }
    if (version === -1) throw new Error('Text too long (max ~270 bytes for version 10)');

    var size = 4 * version + 17;
    var dataCW = buildDataCodewords(bytes, version, ecLevel);
    var allCW  = interleaveBlocks(dataCW, version, ecLevel);

    // Build base matrix (finders, separators, timing, alignment, dark module)
    var m = makeMatrix(size);
    // Init all to -1 (unset)
    for (var r = 0; r < size; r++) for (var c = 0; c < size; c++) m[r][c] = -1;

    // Place finders
    placeFinder(m, 0, 0);
    placeFinder(m, 0, size - 7);
    placeFinder(m, size - 7, 0);

    // Separators (white border around finders)
    // Top-left
    for (var i = 0; i < 8; i++) { m[7][i] = 0; m[i][7] = 0; }
    m[7][7] = 0;
    // Top-right
    for (var i = 0; i < 8; i++) { m[7][size-8+i] = 0; m[i][size-8] = 0; }
    // Bottom-left
    for (var i = 0; i < 8; i++) { m[size-8][i] = 0; m[size-8+i][7] = 0; }

    // Format info areas (reserve as -1, they already are from init)
    // We'll mark them more explicitly
    // row 8, cols 0-8; col 8, rows 0-8; row 8, cols size-8..size-1; col 8, rows size-7..size-1
    // These are already -1 from init

    // Timing
    for (var i = 8; i < size - 8; i++) {
      m[6][i] = (i % 2 === 0) ? 1 : 0;
      m[i][6] = (i % 2 === 0) ? 1 : 0;
    }

    // Alignment patterns
    placeAlignmentPatterns(m, version);

    // Dark module
    m[4 * version + 9][8] = 1;

    // Build reserved map
    var reserved = buildReservedMap(size, version);

    // Place data bits (zigzag)
    // First, convert -1 (unreserved, unset) to 0 so placeData can fill
    // We use reserved map to skip reserved cells
    // For data placement, treat cells where reserved[r][c]==0 && m[r][c]==-1 as fillable
    // Replace all -1 with 0 first (format info placeholders and other reserved areas)
    for (var r = 0; r < size; r++)
      for (var c = 0; c < size; c++)
        if (m[r][c] === -1) m[r][c] = 0;

    // Place data in zigzag, skipping reserved cells
    var bits = [];
    for (var i = 0; i < allCW.length; i++)
      for (var j = 7; j >= 0; j--) bits.push((allCW[i] >> j) & 1);

    var bi = 0;
    var col = size - 1;
    var pairIdx = 0;

    while (col > 0) {
      if (col === 6) { col--; continue; }

      var upward = (pairIdx % 2 === 0);
      pairIdx++;

      var rowStart = upward ? size - 1 : 0;
      var rowEnd   = upward ? -1 : size;
      var rowStep  = upward ? -1 : 1;

      for (var row = rowStart; row !== rowEnd; row += rowStep) {
        for (var dc = 0; dc < 2; dc++) {
          var c = col - dc;
          if (!reserved[row][c]) {
            m[row][c] = bi < bits.length ? bits[bi++] : 0;
          }
        }
      }
      col -= 2;
    }

    // Try all 8 masks, pick lowest penalty
    var bestMask = 0, bestPenalty = Infinity, bestMatrix = null;
    for (var mask = 0; mask < 8; mask++) {
      var masked = applyMask(m, size, mask, reserved);
      var fi = formatInfoBits(ecLevel, mask);
      placeFormatInfo(masked, size, fi);
      var pen = penalty(masked, size);
      if (pen < bestPenalty) {
        bestPenalty = pen;
        bestMask = mask;
        bestMatrix = masked;
      }
    }

    return {matrix: bestMatrix, size: size, version: version, mask: bestMask};
  }

  /* ── Render to canvas ───────────────────────────────────────────── */
  function renderQR(matrix, size, canvas, outputSize, fgColor, bgColor) {
    var quietZone = 4;
    var totalModules = size + quietZone * 2;
    var moduleSize = Math.floor(outputSize / totalModules);
    var actualSize = moduleSize * totalModules;

    canvas.width  = actualSize;
    canvas.height = actualSize;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, actualSize, actualSize);

    ctx.fillStyle = fgColor;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (matrix[r][c] === 1) {
          ctx.fillRect(
            (quietZone + c) * moduleSize,
            (quietZone + r) * moduleSize,
            moduleSize, moduleSize
          );
        }
      }
    }

    return actualSize;
  }

  /* ── UI ─────────────────────────────────────────────────────────── */
  var tool = $('tool');
  tool.innerHTML = `
    <div class="card">
      <label for="qrText">Text or URL</label>
      <input type="text" id="qrText" placeholder="https://example.com" style="font-size:1.1rem;width:100%;box-sizing:border-box;margin-top:4px">
      <div class="row" style="margin-top:16px;flex-wrap:wrap;gap:12px">
        <div>
          <label for="ecLevel">Error correction</label><br>
          <select id="ecLevel" style="margin-top:4px">
            <option value="L">L — 7%</option>
            <option value="M" selected>M — 15%</option>
            <option value="Q">Q — 25%</option>
            <option value="H">H — 30%</option>
          </select>
        </div>
        <div>
          <label for="qrSize">Output size (px)</label><br>
          <select id="qrSize" style="margin-top:4px">
            <option value="200">200</option>
            <option value="300" selected>300</option>
            <option value="400">400</option>
            <option value="600">600</option>
            <option value="800">800</option>
          </select>
        </div>
        <div>
          <label for="fgColor">Foreground</label><br>
          <input type="color" id="fgColor" value="#000000" style="margin-top:4px;height:36px;width:60px;cursor:pointer">
        </div>
        <div>
          <label for="bgColor">Background</label><br>
          <input type="color" id="bgColor" value="#ffffff" style="margin-top:4px;height:36px;width:60px;cursor:pointer">
        </div>
      </div>
      <button id="genBtn" type="button" class="btn" style="margin-top:20px">Generate QR code</button>
      <p id="qrErr" class="err" hidden></p>
    </div>

    <div class="card" id="qrOut" hidden style="display:none;text-align:center">
      <canvas id="qrCanvas" style="display:block;margin:0 auto;border-radius:12px;border:1px solid var(--line);image-rendering:pixelated"></canvas>
      <a id="qrDl" style="display:inline-block;margin-top:12px;padding:12px 20px;border-radius:12px;background:var(--acc);color:var(--accink);font-weight:700;text-decoration:none">Download PNG</a>
      <p class="hint" id="qrInfo" style="margin-top:8px"></p>
    </div>
  `;

  var genBtn   = $('genBtn');
  var qrText   = $('qrText');
  var ecLevel  = $('ecLevel');
  var qrSize   = $('qrSize');
  var fgColor  = $('fgColor');
  var bgColor  = $('bgColor');
  var qrErr    = $('qrErr');
  var qrOut    = $('qrOut');
  var qrCanvas = $('qrCanvas');
  var qrDl     = $('qrDl');
  var qrInfo   = $('qrInfo');

  function showErr(msg) {
    qrErr.textContent = msg;
    qrErr.hidden = false;
    qrOut.style.display = 'none';
    qrOut.hidden = true;
  }

  function generate() {
    var text = qrText.value.trim();
    qrErr.hidden = true;

    if (!text) { showErr('Please enter some text or a URL.'); return; }

    try {
      var result = encodeQR(text, ecLevel.value);
      var outPx = parseInt(qrSize.value, 10);
      var actualSize = renderQR(result.matrix, result.size, qrCanvas, outPx, fgColor.value, bgColor.value);

      qrOut.hidden = false;
      qrOut.style.display = '';

      qrInfo.textContent =
        'Version ' + result.version + ' · ' +
        result.size + '×' + result.size + ' modules · ' +
        'Mask ' + result.mask + ' · ' +
        actualSize + '×' + actualSize + ' px';

      qrDl.href = qrCanvas.toDataURL('image/png');
      var safeName = text.replace(/[^a-z0-9]/gi, '_').slice(0, 32) || 'qrcode';
      qrDl.download = 'qrcode_' + safeName + '.png';

    } catch (e) {
      showErr(e.message || 'QR generation failed.');
    }
  }

  genBtn.addEventListener('click', generate);
  qrText.addEventListener('keydown', function(e) { if (e.key === 'Enter') generate(); });

  // Live regeneration on option change if already generated
  function regenIfShown() {
    if (!qrOut.hidden && qrText.value.trim()) generate();
  }
  ecLevel.addEventListener('change', regenIfShown);
  qrSize.addEventListener('change', regenIfShown);
  fgColor.addEventListener('input', regenIfShown);
  bgColor.addEventListener('input', regenIfShown);

})();
