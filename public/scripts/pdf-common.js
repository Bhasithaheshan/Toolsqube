/* Shared helpers for the PDF tools. */
if(typeof pdfjsLib !== "undefined") pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";
const PL = {
  url: null,
  sz: b => b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB",
  dl(blob, name){ const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); },
  crcT: (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })(),
  crc32(u8){ let c = 0xFFFFFFFF; for(let i = 0; i < u8.length; i++) c = PL.crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; },
  async zip(files){
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    for(const f of files){
      const data = new Uint8Array(await f.blob.arrayBuffer()), nm = enc.encode(f.name), crc = PL.crc32(data), len = data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, len, true); lh.setUint32(22, len, true); lh.setUint16(26, nm.length, true);
      parts.push(lh, nm, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, len, true); ch.setUint32(24, len, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      central.push(ch, nm); off += 30 + nm.length + len;
    }
    const cd = central.reduce((t, p) => t + p.byteLength, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cd, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, end], {type:"application/zip"});
  },
  /* "1-3, 5, 8-10" -> {groups:[[0,1,2],[4],[7,8,9]]} (0-based). */
  ranges(s, n){
    const groups = [];
    for(const part of s.split(",").map(x => x.trim()).filter(Boolean)){
      const m = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if(!m) return {err:'"' + part + '" is not valid. Use something like 1-3, 5, 8-10.'};
      let a = +m[1], b = m[2] ? +m[2] : a; if(a > b) [a, b] = [b, a];
      if(a < 1 || b > n) return {err:"Pages must be between 1 and " + n + "."};
      const g = []; for(let p = a; p <= b; p++) g.push(p - 1); groups.push(g);
    }
    return groups.length ? {groups} : {err:"Type the pages you want, for example 1-3."};
  },
  dims(page){ const {width:W, height:H} = page.getSize(), r = ((page.getRotation().angle % 360) + 360) % 360; return {W, H, r, Wd:r % 180 ? H : W, Hd:r % 180 ? W : H}; },
  toPage(d, x, y){ return d.r === 0 ? [x, y] : d.r === 90 ? [d.W - y, x] : d.r === 180 ? [d.W - x, d.H - y] : [y, d.H - x]; },
  async render(doc, no, canvas, width){
    const page = await doc.getPage(no), base = page.getViewport({scale:1}), vp = page.getViewport({scale:width / base.width});
    canvas.width = vp.width; canvas.height = vp.height; await page.render({canvasContext:canvas.getContext("2d"), viewport:vp}).promise;
  },
  async preview(bytes, no, canvas, width){ const doc = await pdfjsLib.getDocument({data:bytes.slice()}).promise; await PL.render(doc, Math.min(no, doc.numPages), canvas, width); doc.destroy(); },
  resultCard: `<div class="card" id="out" hidden>
    <p id="res" style="font-size:1.1rem;font-weight:700;margin:0 0 12px"></p>
    <canvas id="pv" style="max-width:100%;max-height:420px;border:1px solid var(--line);border-radius:10px;background:#fff;display:block;margin-bottom:12px"></canvas>
    <a id="dl" style="text-decoration:none;display:inline-block;padding:12px 20px;border-radius:12px;background:var(--acc);color:var(--accink);font-weight:700">Download</a></div>`,
  async finish(bytes, fname, text, previewPage, noPreview){
    if(window.TQ) window.TQ.showProgress("Preparing PDF download...", 95, fname);
    const blob = new Blob([bytes], {type:"application/pdf"}); if(PL.url) URL.revokeObjectURL(PL.url); PL.url = URL.createObjectURL(blob);
    $("dl").href = PL.url; $("dl").download = fname; $("dl").textContent = "Download " + fname;
    $("res").textContent = text + " (" + PL.sz(blob.size) + ")"; $("out").hidden = false;
    if(noPreview) $("pv").hidden = true; else try{ await PL.preview(bytes, previewPage || 1, $("pv"), 420); }catch(e){ $("pv").hidden = true; }
    if(window.TQ) window.TQ.hideProgress();
    $("dl").click(); $("out").scrollIntoView({behavior:"smooth"});
  },
  PVCSS: `<style>
  .pv-grid{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:16px;align-items:start}
  .pv-card{position:sticky;top:84px}
  .pv-card canvas{width:100%;height:auto;display:block;border:1px solid var(--line);border-radius:8px;background:#fff}
  @media (max-width:900px){.pv-grid{grid-template-columns:1fr}.pv-card{position:static;order:-1}}
  </style>`,
  /* Live preview: renders one page and lets the tool draw on top of it. */
  makePreview(drawOverlay){
    let pd = null, base = null, baseNo = 0, cur = 1, n = 0, W = 0, H = 0, sc = 1, tok = 0;
    const cv = () => $("pvc");
    async function draw(){
      if(!pd) return; const my = ++tok;
      if(baseNo !== cur){
        const page = await pd.getPage(cur), v1 = page.getViewport({scale:1}), s = 720 / v1.width, vp = page.getViewport({scale:s}), b = document.createElement("canvas");
        b.width = vp.width; b.height = vp.height; await page.render({canvasContext:b.getContext("2d"), viewport:vp}).promise;
        if(my !== tok) return; base = b; baseNo = cur; W = v1.width; H = v1.height; sc = s;
      }
      const c = cv(), g = c.getContext("2d"); c.width = base.width; c.height = base.height; g.drawImage(base, 0, 0);
      const note = drawOverlay(g, {page:cur, n, W, H, sc}); $("pvnote").textContent = note || ""; $("pvl").textContent = "Page " + cur + " of " + n;
      $("pvp").disabled = cur <= 1; $("pvn").disabled = cur >= n;
    }
    return {
      async open(bytes){ if(pd) pd.destroy(); pd = await pdfjsLib.getDocument({data:bytes.slice()}).promise; n = pd.numPages; cur = 1; baseNo = 0; await draw(); },
      go(p){ cur = Math.max(1, Math.min(n, p)); draw(); }, step(d){ this.go(cur + d); }, refresh(){ draw(); }, page(){ return cur; },
      destroy(){ if(pd) pd.destroy(); pd = null; },
    };
  },
  pvCard: `<div class="card pv-card"><label>Preview</label><canvas id="pvc" width="10" height="10"></canvas>
    <div class="row" style="margin-top:10px;align-items:center"><div><button id="pvp" class="alt" type="button">←</button></div><div style="text-align:center"><span id="pvl" style="font-weight:700"></span></div><div style="text-align:right"><button id="pvn" class="alt" type="button">→</button></div></div>
    <p id="pvnote" class="hint" style="margin:8px 0 0"></p></div>`,
  corner(cx, cy, w, h, deg){ const r = deg * Math.PI / 180, c = Math.cos(r), n = Math.sin(r); return [cx - (w / 2) * c + (h / 2) * n, cy - (w / 2) * n - (h / 2) * c]; },
  /* Draw an embedded page upright, scaled to fit (or fill) a box on another page. d = PL.dims(sourcePage). */
  drawFit(page, emb, d, bx, by, bw, bh, fill){
    const s = fill ? Math.max(bw / d.Wd, bh / d.Hd) : Math.min(bw / d.Wd, bh / d.Hd), w = d.W * s, h = d.H * s, th = (360 - d.r) % 360, [x, y] = PL.corner(bx + bw / 2, by + bh / 2, w, h, th);
    page.drawPage(emb, {x, y, width:w, height:h, rotate:PDFLib.degrees(th)}); return s;
  },
  /* Crop rectangle in page space from margins f = {l,t,r,b} (fractions of the displayed page). */
  cropRect(page, f){
    const mb = page.getMediaBox(), d = PL.dims(page), x0 = f.l * d.Wd, x1 = d.Wd - f.r * d.Wd, y0 = f.b * d.Hd, y1 = d.Hd - f.t * d.Hd, a = PL.toPage(d, x0, y0), b = PL.toPage(d, x1, y1);
    return {x:mb.x + Math.min(a[0], b[0]), y:mb.y + Math.min(a[1], b[1]), w:Math.abs(b[0] - a[0]), h:Math.abs(b[1] - a[1])};
  },
  SIZES: {a4:[595.28, 841.89], a3:[841.89, 1190.55], a5:[419.53, 595.28], letter:[612, 792], legal:[612, 1008]},
  cleanup(){ if(PL.url) URL.revokeObjectURL(PL.url); PL.url = null; },
};
