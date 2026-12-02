(function () {
  'use strict';

  /* ─── Transitions ──────────────────────────────────────────────── */
  var TRANSITIONS = [
    { id: 'mix',        name: 'Random Mix (Trending)' },
    { id: 'fade',       name: 'Smooth Fade' },
    { id: 'slideLeft',  name: 'Slide Left' },
    { id: 'slideUp',    name: 'Reels Swipe Up' },
    { id: 'zoomIn',     name: 'Zoom Push In' },
    { id: 'zoomOut',    name: 'Zoom Pop Out' },
    { id: 'wipe',       name: 'Clean Wipe' },
    { id: 'flash',      name: 'Flash Cut' },
    { id: 'whip',       name: 'Whip Spin' },
    { id: 'none',       name: 'No Transition (Hard Cut)' }
  ];

  var MIX_POOL = ['fade', 'slideLeft', 'slideUp', 'zoomIn', 'zoomOut', 'wipe', 'flash', 'whip'];

  /* ─── State (Default 9:16 Vertical) ────────────────────────────── */
  var state = {
    slides: [],        // { id, file, url, img, w, h, name }
    totalSeconds: 15,
    transition: 'mix',
    transDur: 0.6,     // seconds per transition (clamped <= 40% of slide dur)
    fitMode: 'blur',   // 'blur' | 'cover'
    kenBurns: true,
    bgColor: '#090d16',
    outW: 720,
    outH: 1280
  };

  var idSeq = 0;
  var dragIdx = null;
  var previewPlaying = false;
  var previewStartTs = 0;
  var previewPausedAt = 0;
  var rafId = null;
  var isExporting = false;
  var mediaRecorder = null;

  /* ─── Helpers ───────────────────────────────────────────────────── */
  function ce(tag, cls, html) {
    var el = document.createElement(tag);
    if (tag === 'button') el.type = 'button';
    if (cls) el.className = cls;
    if (html !== undefined) el.innerHTML = html;
    return el;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function showErr(msg) {
    var el = document.getElementById('pvm-err');
    if (el) { el.textContent = msg; el.hidden = false; }
    if (window.TQ) window.TQ.showError(msg);
  }
  function clearErr() {
    var el = document.getElementById('pvm-err');
    if (el) { el.hidden = true; el.textContent = ''; }
    if (window.TQ) window.TQ.clearError();
  }

  /* ─── Mount UI ──────────────────────────────────────────────────── */
  var root = document.getElementById('tool');
  if (!root) return;
  root.innerHTML = '';

  /* 1. Upload & Reorder Card */
  var upCard = ce('div', 'card pvm-card');
  upCard.innerHTML =
    '<div class="pvm-head-row">' +
      '<div>' +
        '<label for="pvm-file" style="margin-bottom:4px">1. Add &amp; arrange photos</label>' +
        '<p class="hint" style="margin:0">Pick multiple photos. Reorder them (#1, #2, #3...) by dragging or using the arrow buttons.</p>' +
      '</div>' +
      '<div class="pvm-head-btns">' +
        '<button id="pvm-add-btn" class="pvm-btn-acc">＋ Add Photos</button>' +
        '<button id="pvm-clear-btn" class="alt pvm-btn-sm" hidden>Clear All</button>' +
      '</div>' +
    '</div>' +
    '<div id="pvm-drop" class="pvm-drop" tabindex="0" role="button" aria-label="Click or drop photos here to add to slideshow">' +
      '<input id="pvm-file" type="file" accept="image/*" multiple style="display:none" />' +
      '<span class="pvm-drop-ico">🖼️</span>' +
      '<strong>Click to choose photos or drag &amp; drop here</strong>' +
      '<small>Supports JPG, PNG, WebP, GIF · Processed 100% on your device</small>' +
    '</div>' +
    '<div id="pvm-list" class="pvm-list" aria-label="Slide order list"></div>';
  root.appendChild(upCard);

  /* 2. Settings Card */
  var cfgCard = ce('div', 'card pvm-card');
  var transOptions = TRANSITIONS.map(function (t) {
    return '<option value="' + t.id + '">' + t.name + '</option>';
  }).join('');
  cfgCard.innerHTML =
    '<label style="margin-bottom:12px">2. Video timing, transitions &amp; 9:16 format</label>' +
    '<div class="pvm-cfg-grid">' +
      '<div class="pvm-field">' +
        '<label for="pvm-total-sec">Total video length (seconds)</label>' +
        '<div class="pvm-dur-wrap">' +
          '<input id="pvm-total-sec" type="number" min="2" max="300" step="1" value="15" />' +
          '<span id="pvm-per-slide" class="pvm-per-pill" role="status" aria-live="polite">Add photos to calculate</span>' +
        '</div>' +
      '</div>' +
      '<div class="pvm-field">' +
        '<label for="pvm-trans">Transition style</label>' +
        '<select id="pvm-trans">' + transOptions + '</select>' +
      '</div>' +
      '<div class="pvm-field">' +
        '<label for="pvm-size">Video size (9:16 default)</label>' +
        '<select id="pvm-size">' +
          '<option value="720x1280" selected>720×1280 (9:16 Reels / TikTok HD)</option>' +
          '<option value="1080x1920">1080×1920 (9:16 Full HD)</option>' +
          '<option value="540x960">540×960 (9:16 Fast)</option>' +
          '<option value="1080x1080">1080×1080 (1:1 Square)</option>' +
          '<option value="1280x720">1280×720 (16:9 Landscape)</option>' +
        '</select>' +
      '</div>' +
      '<div class="pvm-field">' +
        '<label for="pvm-fit">Photo framing</label>' +
        '<select id="pvm-fit">' +
          '<option value="blur" selected>Smart Fit (Blurred Background)</option>' +
          '<option value="cover">Fill Screen (Crop to 9:16)</option>' +
        '</select>' +
      '</div>' +
    '</div>' +
    '<label class="pvm-check-row">' +
      '<input id="pvm-kb" type="checkbox" checked />' +
      '<span>Smooth Ken Burns motion (gentle zoom on each photo)</span>' +
    '</label>';
  root.appendChild(cfgCard);

  /* 3. Preview & Export Card */
  var prevCard = ce('div', 'card pvm-card');
  prevCard.innerHTML =
    '<div class="pvm-prev-head">' +
      '<label style="margin:0">3. Preview &amp; export video</label>' +
      '<span id="pvm-play-info" class="pvm-play-info" role="status" aria-live="polite">0.0s / 15.0s</span>' +
    '</div>' +
    '<div class="pvm-canvas-wrap">' +
      '<canvas id="pvm-canvas" width="720" height="1280" aria-label="Slideshow 9:16 video preview"></canvas>' +
    '</div>' +
    '<input id="pvm-scrub" type="range" min="0" max="15" step="0.05" value="0" aria-label="Preview timeline scrubber" />' +
    '<div id="pvm-err" class="err pvm-err" role="alert" hidden></div>' +
    '<div class="pvm-actions">' +
      '<button id="pvm-play-btn" class="alt" disabled>▶ Preview Slideshow</button>' +
      '<button id="pvm-export-btn" disabled>🎬 Export 9:16 Video</button>' +
    '</div>' +
    '<progress id="pvm-prog" max="100" value="0" hidden></progress>' +
    '<div id="pvm-status" class="hint" role="status" aria-live="polite"></div>' +
    '<div id="pvm-result"></div>';
  root.appendChild(prevCard);

  injectCSS();

  /* ─── DOM Refs ──────────────────────────────────────────────────── */
  var fileInput = document.getElementById('pvm-file');
  var dropZone = document.getElementById('pvm-drop');
  var listEl = document.getElementById('pvm-list');
  var clearAllBtn = document.getElementById('pvm-clear-btn');
  var totalSecInput = document.getElementById('pvm-total-sec');
  var perSlideEl = document.getElementById('pvm-per-slide');
  var transSelect = document.getElementById('pvm-trans');
  var sizeSelect = document.getElementById('pvm-size');
  var fitSelect = document.getElementById('pvm-fit');
  var kbCheck = document.getElementById('pvm-kb');
  var canvas = document.getElementById('pvm-canvas');
  var ctx = canvas.getContext('2d');
  var scrubEl = document.getElementById('pvm-scrub');
  var playInfoEl = document.getElementById('pvm-play-info');
  var playBtn = document.getElementById('pvm-play-btn');
  var exportBtn = document.getElementById('pvm-export-btn');
  var progEl = document.getElementById('pvm-prog');
  var statusEl = document.getElementById('pvm-status');
  var resultEl = document.getElementById('pvm-result');

  canvas.style.aspectRatio = state.outW + ' / ' + state.outH;

  /* ─── Add & Load Photos ─────────────────────────────────────────── */
  function addFiles(files) {
    clearErr();
    var arr = Array.prototype.slice.call(files || []).filter(function (f) {
      return f && (f.type.indexOf('image/') === 0 || /\.(jpe?g|png|webp|gif|bmp|svg)$/i.test(f.name));
    });
    if (!arr.length) {
      showErr('Please select image files (JPG, PNG, WebP, or GIF).');
      return;
    }

    var pending = arr.length;
    arr.forEach(function (file) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      var slide = { id: ++idSeq, file: file, url: url, img: img, w: 0, h: 0, name: file.name };
      img.onload = function () {
        slide.w = img.naturalWidth || 720;
        slide.h = img.naturalHeight || 1280;
        pending--;
        if (pending <= 0) {
          renderSlides();
          drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        state.slides = state.slides.filter(function (s) { return s.id !== slide.id; });
        showErr('Could not open "' + file.name + '". Try JPG, PNG, or WebP.');
        pending--;
        if (pending <= 0) renderSlides();
      };
      img.src = url;
      state.slides.push(slide);
    });
    renderSlides();
  }

  document.getElementById('pvm-add-btn').addEventListener('click', function () { fileInput.click(); });
  dropZone.addEventListener('click', function () { fileInput.click(); });
  dropZone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });
  fileInput.addEventListener('change', function () {
    if (fileInput.files && fileInput.files.length) addFiles(fileInput.files);
    fileInput.value = '';
  });

  /* Dropzone file drag-and-drop */
  dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('over'); });
  dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('over'); });
  dropZone.addEventListener('drop', function (e) {
    e.preventDefault();
    dropZone.classList.remove('over');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      addFiles(e.dataTransfer.files);
    }
  });

  clearAllBtn.addEventListener('click', function () {
    stopPreview();
    state.slides.forEach(function (s) { URL.revokeObjectURL(s.url); });
    state.slides = [];
    previewPausedAt = 0;
    resultEl.innerHTML = '';
    renderSlides();
    drawAtTime(ctx, state.outW, state.outH, 0);
  });

  /* ─── Settings Listeners ────────────────────────────────────────── */
  function updateTimingUI() {
    var sec = clamp(parseFloat(totalSecInput.value) || 15, 2, 300);
    state.totalSeconds = sec;
    scrubEl.max = String(sec);
    if (previewPausedAt > sec) previewPausedAt = 0;
    scrubEl.value = String(previewPausedAt);

    var n = state.slides.length;
    if (n === 0) {
      perSlideEl.textContent = 'Add photos to calculate';
      playInfoEl.textContent = '0.0s / ' + sec.toFixed(1) + 's';
    } else {
      var each = sec / n;
      perSlideEl.textContent = n + ' ' + (n === 1 ? 'photo' : 'photos') + ' · ' + each.toFixed(2) + 's each';
      playInfoEl.textContent = previewPausedAt.toFixed(1) + 's / ' + sec.toFixed(1) + 's';
    }

    var canRun = n > 0 && !isExporting;
    playBtn.disabled = !canRun;
    exportBtn.disabled = !canRun;
    clearAllBtn.hidden = n === 0;
  }

  totalSecInput.addEventListener('input', function () {
    updateTimingUI();
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  });
  transSelect.addEventListener('change', function () {
    state.transition = this.value;
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  });
  sizeSelect.addEventListener('change', function () {
    var p = this.value.split('x');
    state.outW = +p[0]; state.outH = +p[1];
    canvas.width = state.outW; canvas.height = state.outH;
    canvas.style.aspectRatio = state.outW + ' / ' + state.outH;
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  });
  fitSelect.addEventListener('change', function () {
    state.fitMode = this.value;
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  });
  kbCheck.addEventListener('change', function () {
    state.kenBurns = this.checked;
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  });

  scrubEl.addEventListener('input', function () {
    stopPreview();
    previewPausedAt = parseFloat(this.value) || 0;
    updatePlayInfo(previewPausedAt);
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  });

  /* ─── Render & Reorder Slide List ──────────────────────────────── */
  function moveSlide(from, to) {
    if (to < 0 || to >= state.slides.length || from === to) return;
    var item = state.slides.splice(from, 1)[0];
    state.slides.splice(to, 0, item);
    renderSlides();
    drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
  }

  function renderSlides() {
    listEl.innerHTML = '';
    updateTimingUI();
    if (!state.slides.length) return;

    state.slides.forEach(function (slide, idx) {
      var item = ce('div', 'pvm-item');
      item.draggable = true;
      item.dataset.idx = String(idx);

      var badge = ce('span', 'pvm-num', '#' + (idx + 1));
      var thumb = ce('div', 'pvm-thumb');
      thumb.style.backgroundImage = 'url(' + slide.url + ')';

      var meta = ce('div', 'pvm-meta');
      var nm = ce('div', 'pvm-name');
      nm.textContent = slide.name;
      var dur = ce('div', 'pvm-dur');
      dur.textContent = (state.totalSeconds / state.slides.length).toFixed(2) + 's';
      meta.appendChild(nm);
      meta.appendChild(dur);

      var ctrls = ce('div', 'pvm-ctrls');
      var upBtn = ce('button', 'pvm-ico-btn', '↑');
      upBtn.title = 'Move earlier';
      upBtn.setAttribute('aria-label', 'Move photo ' + (idx + 1) + ' earlier');
      upBtn.disabled = idx === 0;
      upBtn.addEventListener('click', function () { moveSlide(idx, idx - 1); });

      var dnBtn = ce('button', 'pvm-ico-btn', '↓');
      dnBtn.title = 'Move later';
      dnBtn.setAttribute('aria-label', 'Move photo ' + (idx + 1) + ' later');
      dnBtn.disabled = idx === state.slides.length - 1;
      dnBtn.addEventListener('click', function () { moveSlide(idx, idx + 1); });

      var rmBtn = ce('button', 'pvm-ico-btn pvm-rm-btn', '✕');
      rmBtn.title = 'Remove photo';
      rmBtn.setAttribute('aria-label', 'Remove ' + slide.name);
      rmBtn.addEventListener('click', function () {
        URL.revokeObjectURL(slide.url);
        state.slides.splice(idx, 1);
        renderSlides();
        drawAtTime(ctx, state.outW, state.outH, previewPausedAt);
      });

      ctrls.appendChild(upBtn);
      ctrls.appendChild(dnBtn);
      ctrls.appendChild(rmBtn);

      item.appendChild(badge);
      item.appendChild(thumb);
      item.appendChild(meta);
      item.appendChild(ctrls);

      /* Drag-and-drop reorder */
      item.addEventListener('dragstart', function (e) {
        dragIdx = idx;
        item.classList.add('dragging');
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      });
      item.addEventListener('dragend', function () {
        dragIdx = null;
        item.classList.remove('dragging');
      });
      item.addEventListener('dragover', function (e) {
        e.preventDefault();
        item.classList.add('drop-target');
      });
      item.addEventListener('dragleave', function () {
        item.classList.remove('drop-target');
      });
      item.addEventListener('drop', function (e) {
        e.preventDefault();
        item.classList.remove('drop-target');
        if (dragIdx !== null && dragIdx !== idx) moveSlide(dragIdx, idx);
      });

      listEl.appendChild(item);
    });
  }

  /* ─── Canvas Drawing & Trending Transitions ────────────────────── */
  function drawSlideImage(g, W, H, slide, slideProg, offsetX, offsetY, scaleMul, rotRad, alpha) {
    if (!slide || !slide.img || !slide.w) return;
    var img = slide.img;
    var sw = slide.w, sh = slide.h;

    /* Subtle Ken Burns motion */
    var kb = state.kenBurns ? (1 + 0.08 * slideProg) : 1;

    g.save();
    g.globalAlpha = clamp(alpha, 0, 1);
    g.translate(W / 2 + (offsetX || 0), H / 2 + (offsetY || 0));
    if (rotRad) g.rotate(rotRad);
    g.scale(scaleMul || 1, scaleMul || 1);

    if (state.fitMode === 'blur') {
      /* Blurred cover backdrop */
      var bgScale = Math.max(W / sw, H / sh) * 1.12;
      var bw = sw * bgScale, bh = sh * bgScale;
      g.save();
      g.filter = 'blur(22px) brightness(0.68)';
      try { g.drawImage(img, -bw / 2, -bh / 2, bw, bh); } catch (e) {}
      g.restore();

      /* Sharp centered photo (contain) with gentle Ken Burns */
      var fgScale = Math.min(W / sw, H / sh) * kb;
      var fw = sw * fgScale, fh = sh * fgScale;
      try { g.drawImage(img, -fw / 2, -fh / 2, fw, fh); } catch (e) {}
    } else {
      /* Full bleed cover */
      var sc = Math.max(W / sw, H / sh) * kb;
      var dw = sw * sc, dh = sh * sc;
      try { g.drawImage(img, -dw / 2, -dh / 2, dw, dh); } catch (e) {}
    }

    g.restore();
  }

  function getTransitionType(index) {
    if (state.transition === 'mix') return MIX_POOL[index % MIX_POOL.length];
    return state.transition;
  }

  function drawTransition(g, W, H, fromSlide, toSlide, fromProg, toProg, tRaw, kind) {
    var t = easeInOut(clamp(tRaw, 0, 1));

    if (kind === 'none') {
      drawSlideImage(g, W, H, tRaw < 0.5 ? fromSlide : toSlide, tRaw < 0.5 ? fromProg : toProg, 0, 0, 1, 0, 1);
      return;
    }
    if (kind === 'fade') {
      drawSlideImage(g, W, H, fromSlide, fromProg, 0, 0, 1, 0, 1 - t);
      drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 1, 0, t);
      return;
    }
    if (kind === 'slideLeft') {
      var ox = easeOutCubic(tRaw);
      drawSlideImage(g, W, H, fromSlide, fromProg, -W * ox, 0, 1, 0, 1);
      drawSlideImage(g, W, H, toSlide, toProg, W * (1 - ox), 0, 1, 0, 1);
      return;
    }
    if (kind === 'slideUp') {
      var oy = easeOutCubic(tRaw);
      drawSlideImage(g, W, H, fromSlide, fromProg, 0, -H * oy, 1, 0, 1);
      drawSlideImage(g, W, H, toSlide, toProg, 0, H * (1 - oy), 1, 0, 1);
      return;
    }
    if (kind === 'zoomIn') {
      drawSlideImage(g, W, H, fromSlide, fromProg, 0, 0, 1 + 0.35 * t, 0, 1 - t);
      drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 0.72 + 0.28 * t, 0, t);
      return;
    }
    if (kind === 'zoomOut') {
      drawSlideImage(g, W, H, fromSlide, fromProg, 0, 0, 1 - 0.25 * t, 0, 1 - t);
      drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 1.35 - 0.35 * t, 0, t);
      return;
    }
    if (kind === 'wipe') {
      drawSlideImage(g, W, H, fromSlide, fromProg, 0, 0, 1, 0, 1);
      g.save();
      g.beginPath();
      g.rect(0, 0, W * t, H);
      g.clip();
      drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 1, 0, 1);
      g.restore();
      return;
    }
    if (kind === 'flash') {
      if (tRaw < 0.5) {
        drawSlideImage(g, W, H, fromSlide, fromProg, 0, 0, 1 + 0.08 * tRaw, 0, 1);
      } else {
        drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 1.06 - 0.06 * ((tRaw - 0.5) * 2), 0, 1);
      }
      var flashAlpha = 1 - Math.abs(tRaw - 0.5) * 2;
      if (flashAlpha > 0) {
        g.save();
        g.fillStyle = 'rgba(255,255,255,' + (flashAlpha * 0.88).toFixed(3) + ')';
        g.fillRect(0, 0, W, H);
        g.restore();
      }
      return;
    }
    if (kind === 'whip') {
      drawSlideImage(g, W, H, fromSlide, fromProg, 0, 0, 1 + 0.2 * t, -0.22 * t, 1 - t);
      drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 0.8 + 0.2 * t, 0.22 * (1 - t), t);
      return;
    }
    drawSlideImage(g, W, H, toSlide, toProg, 0, 0, 1, 0, 1);
  }

  function drawAtTime(g, W, H, sec) {
    g.fillStyle = state.bgColor;
    g.fillRect(0, 0, W, H);

    var n = state.slides.length;
    if (n === 0) {
      g.fillStyle = '#1e293b';
      g.font = 'bold ' + Math.round(W / 18) + 'px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('9:16 Slideshow Preview', W / 2, H / 2 - 18);
      g.fillStyle = '#64748b';
      g.font = Math.round(W / 26) + 'px sans-serif';
      g.fillText('Add photos above to begin', W / 2, H / 2 + 22);
      return;
    }

    var total = state.totalSeconds;
    var t = clamp(sec, 0, total);
    var slideDur = total / n;
    var transDur = n > 1 ? Math.min(state.transDur, slideDur * 0.42) : 0;

    var idx = Math.min(n - 1, Math.floor(t / slideDur));
    var local = t - idx * slideDur;
    var slideProg = clamp(local / slideDur, 0, 1);

    /* If inside outgoing transition window toward next slide */
    if (idx < n - 1 && transDur > 0.02 && local >= slideDur - transDur) {
      var tRaw = (local - (slideDur - transDur)) / transDur;
      var kind = getTransitionType(idx);
      drawTransition(g, W, H, state.slides[idx], state.slides[idx + 1], slideProg, 0, tRaw, kind);
    } else {
      drawSlideImage(g, W, H, state.slides[idx], slideProg, 0, 0, 1, 0, 1);
    }
  }

  /* ─── Preview Player ────────────────────────────────────────────── */
  function updatePlayInfo(t) {
    var n = state.slides.length;
    var total = state.totalSeconds;
    var slideLabel = n ? 'Slide ' + (Math.min(n, Math.floor((t / total) * n) + 1)) + '/' + n + ' · ' : '';
    playInfoEl.textContent = slideLabel + t.toFixed(1) + 's / ' + total.toFixed(1) + 's';
    scrubEl.value = String(t);
  }

  function startPreview() {
    if (!state.slides.length || isExporting) return;
    if (previewPausedAt >= state.totalSeconds - 0.05) previewPausedAt = 0;
    previewPlaying = true;
    playBtn.textContent = '⏸ Pause';
    previewStartTs = performance.now() - previewPausedAt * 1000;

    function tick(now) {
      if (!previewPlaying) return;
      var elapsed = (now - previewStartTs) / 1000;
      if (elapsed >= state.totalSeconds) {
        elapsed = state.totalSeconds;
        drawAtTime(ctx, state.outW, state.outH, elapsed);
        updatePlayInfo(elapsed);
        previewPausedAt = 0;
        stopPreview();
        return;
      }
      previewPausedAt = elapsed;
      drawAtTime(ctx, state.outW, state.outH, elapsed);
      updatePlayInfo(elapsed);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function stopPreview() {
    previewPlaying = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    playBtn.textContent = '▶ Preview Slideshow';
  }

  playBtn.addEventListener('click', function () {
    if (previewPlaying) stopPreview();
    else startPreview();
  });

  /* ─── Export Video (WebM) ───────────────────────────────────────── */
  exportBtn.addEventListener('click', function () {
    if (isExporting) return;
    clearErr();
    if (!state.slides.length) {
      showErr('Please add at least one photo before exporting.');
      return;
    }
    if (!window.MediaRecorder) {
      showErr('Your browser does not support video export (MediaRecorder). Please use Chrome, Edge, or Firefox.');
      return;
    }

    stopPreview();
    isExporting = true;
    exportBtn.disabled = true;
    playBtn.disabled = true;
    progEl.value = 0;
    progEl.hidden = false;
    statusEl.textContent = 'Rendering 9:16 video (0%)... keep this tab open.';

    var expCanvas = document.createElement('canvas');
    expCanvas.width = state.outW;
    expCanvas.height = state.outH;
    var expCtx = expCanvas.getContext('2d');

    var stream = expCanvas.captureStream(30);
    var mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8'
      : 'video/webm';

    var chunks = [];
    try {
      mediaRecorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 });
    } catch (ex) {
      mediaRecorder = new MediaRecorder(stream);
    }

    mediaRecorder.ondataavailable = function (e) {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = function () {
      var blob = new Blob(chunks, { type: 'video/webm' });
      var url = URL.createObjectURL(blob);
      var mb = (blob.size / 1048576).toFixed(2);
      resultEl.innerHTML =
        '<div class="pvm-out-box">' +
          '<video src="' + url + '" controls playsinline></video>' +
          '<div class="pvm-dl-row">' +
            '<a href="' + url + '" download="slideshow-9x16.webm" class="pvm-dl-btn">⬇ Download Video (' + mb + ' MB · WebM)</a>' +
          '</div>' +
        '</div>';
      isExporting = false;
      progEl.hidden = true;
      statusEl.textContent = 'Done! Your ' + state.totalSeconds + 's video is ready to download.';
      updateTimingUI();
      if (window.TQ) window.TQ.markUsed();
    };

    var totalMs = state.totalSeconds * 1000;
    var t0 = performance.now();
    drawAtTime(expCtx, state.outW, state.outH, 0);
    mediaRecorder.start(120);

    var exportRaf = null;
    function stepExport() {
      if (!isExporting) return;
      var elapsedMs = performance.now() - t0;
      var elapsedSec = elapsedMs / 1000;
      var pct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));

      drawAtTime(expCtx, state.outW, state.outH, elapsedSec);
      drawAtTime(ctx, state.outW, state.outH, elapsedSec);
      progEl.value = pct;
      statusEl.textContent = 'Rendering video (' + pct + '%)... ' + Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000)) + 's left';
      updatePlayInfo(Math.min(state.totalSeconds, elapsedSec));

      if (elapsedMs >= totalMs) {
        if (exportRaf) cancelAnimationFrame(exportRaf);
        statusEl.textContent = 'Finalizing video...';
        setTimeout(function () {
          if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
        }, 120);
        return;
      }
      exportRaf = requestAnimationFrame(stepExport);
    }
    exportRaf = requestAnimationFrame(stepExport);
  });

  /* ─── Styles ────────────────────────────────────────────────────── */
  function injectCSS() {
    if (document.getElementById('pvm-style')) return;
    var st = document.createElement('style');
    st.id = 'pvm-style';
    st.textContent = [
      '.pvm-head-row{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}',
      '.pvm-head-btns{display:flex;gap:8px;flex-wrap:wrap}',
      '.pvm-btn-acc{padding:9px 14px !important;font-size:.9rem !important}',
      '.pvm-btn-sm{padding:9px 12px !important;font-size:.86rem !important}',
      '.pvm-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:24px 16px;border:2px dashed var(--line);border-radius:14px;background:var(--surface2);cursor:pointer;transition:border-color .15s,background .15s}',
      '.pvm-drop:hover,.pvm-drop.over{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 8%,var(--surface2))}',
      '.pvm-drop-ico{font-size:28px;line-height:1}',
      '.pvm-drop small{color:var(--mute)}',
      '.pvm-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-top:14px}',
      '.pvm-item{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);cursor:grab;transition:border-color .15s,opacity .15s}',
      '.pvm-item.dragging{opacity:.45}',
      '.pvm-item.drop-target{border-color:var(--acc);box-shadow:0 0 0 2px var(--cat-bg)}',
      '.pvm-num{font-size:.78rem;font-weight:800;color:var(--acc);min-width:22px}',
      '.pvm-thumb{width:46px;height:58px;border-radius:8px;background-size:cover;background-position:center;background-color:#111;flex:none;border:1px solid var(--line)}',
      '.pvm-meta{flex:1;min-width:0}',
      '.pvm-name{font-size:.84rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.pvm-dur{font-size:.76rem;color:var(--mute);font-weight:600}',
      '.pvm-ctrls{display:flex;gap:4px;flex:none}',
      '.pvm-ico-btn{width:28px;height:28px;padding:0 !important;border-radius:8px !important;font-size:.82rem !important;background:var(--card) !important;color:var(--ink) !important;border:1px solid var(--line) !important}',
      '.pvm-ico-btn:hover:not(:disabled){border-color:var(--acc) !important;color:var(--acc) !important}',
      '.pvm-rm-btn:hover:not(:disabled){border-color:#e11d48 !important;color:#e11d48 !important}',
      '.pvm-cfg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}',
      '.pvm-field label{font-size:.86rem;margin-bottom:6px;color:var(--mute)}',
      '.pvm-dur-wrap{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.pvm-dur-wrap input{width:92px;flex:none}',
      '.pvm-per-pill{font-size:.82rem;font-weight:700;color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,transparent);padding:6px 10px;border-radius:999px}',
      '.pvm-check-row{display:inline-flex !important;align-items:center;gap:8px;margin:14px 0 0 !important;font-weight:600 !important;font-size:.92rem;cursor:pointer}',
      '.pvm-check-row input{width:17px;height:17px;accent-color:var(--acc)}',
      '.pvm-prev-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap}',
      '.pvm-play-info{font-size:.85rem;font-weight:700;color:var(--mute)}',
      '.pvm-canvas-wrap{display:flex;justify-content:center;align-items:center;background:#070b12;border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px}',
      '#pvm-canvas{max-width:100%;max-height:68vh;width:auto;height:auto;border-radius:8px;display:block;background:#000}',
      '#pvm-scrub{width:100%;margin:4px 0 12px;accent-color:var(--acc)}',
      '.pvm-actions{display:flex;gap:10px;flex-wrap:wrap}',
      '.pvm-actions button{flex:1 1 180px}',
      '.pvm-err{margin:0 0 10px;font-weight:600}',
      '.pvm-out-box{margin-top:14px;padding:12px;border-radius:12px;background:var(--surface2);border:1px solid var(--line);text-align:center}',
      '.pvm-out-box video{max-height:66vh;width:auto;max-width:100%;margin:0 auto;display:block}',
      '.pvm-dl-row{margin-top:10px}',
      '.pvm-dl-btn{display:inline-block;padding:10px 18px;border-radius:10px;background:var(--acc);color:var(--accink);font-weight:700;text-decoration:none}',
      '@media (max-width:600px){.pvm-cfg-grid{grid-template-columns:1fr}.pvm-list{grid-template-columns:1fr}#pvm-canvas{max-height:56vh}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ─── Init ─────────────────────────────────────────────────────── */
  updateTimingUI();
  drawAtTime(ctx, state.outW, state.outH, 0);
})();
