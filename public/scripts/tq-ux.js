(function () {
  'use strict';

  var FAV_KEY = 'tq_favs';
  var RECENT_KEY = 'tq_recent';
  var MAX_RECENT = 6;
  var LARGE_BYTES = 5 * 1024 * 1024; // 5 MB

  function readList(key) {
    try {
      var raw = localStorage.getItem(key);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeList(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) {
      /* ignore storage quota / private mode */
    }
  }

  function fmtBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  function announce(msg) {
    var live = document.getElementById('tq-sr-live');
    if (!live || !msg) return;
    live.textContent = '';
    setTimeout(function () {
      live.textContent = msg;
    }, 30);
  }

  function friendlyError(err) {
    var msg = typeof err === 'string' ? err : (err && err.message ? err.message : String(err || ''));
    var lower = msg.toLowerCase();
    if (!msg) return 'Something went wrong while processing your file. Please check the file format and try again.';
    if (lower.indexOf('password') !== -1 || lower.indexOf('encrypted') !== -1) {
      return 'This PDF is password-protected or encrypted. Unlock the PDF first before editing it here.';
    }
    if (lower.indexOf('invalid pdf') !== -1 || lower.indexOf('pdf header') !== -1) {
      return 'This file does not appear to be a valid PDF document. Check the file and try another PDF.';
    }
    if (lower.indexOf('memory') !== -1 || lower.indexOf('allocation') !== -1 || lower.indexOf('rangeerror') !== -1) {
      return 'This file is too large for available browser memory. Try a smaller file or lower output resolution.';
    }
    if (lower.indexOf('decode') !== -1 || lower.indexOf('encodingerror') !== -1) {
      return 'Your browser could not decode this media file. Try converting it to MP3, WAV, MP4, JPG, or PNG.';
    }
    if (lower.indexOf('mediarecorder') !== -1 || lower.indexOf('notsupported') !== -1) {
      return 'Your browser does not support recording this format. Please use an up-to-date Chrome, Edge, or Firefox browser.';
    }
    return msg;
  }

  /* ─── Favorites ──────────────────────────────────────────────── */
  function getFavs() {
    return readList(FAV_KEY).filter(function (s) { return typeof s === 'string'; });
  }

  function syncFavButtons() {
    var favSet = {};
    getFavs().forEach(function (s) { favSet[s] = true; });
    var btns = document.querySelectorAll('[data-fav]');
    Array.prototype.forEach.call(btns, function (btn) {
      var slug = btn.getAttribute('data-fav');
      var on = !!favSet[slug];
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('is-fav', on);
      if (btn.id === 'page-fav-btn') {
        var span = btn.querySelector('span');
        if (span) span.textContent = on ? 'Saved in favorites' : 'Save to favorites';
        btn.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + 'this tool from favorites');
      } else {
        var wrap = btn.closest('.tile-wrap');
        var titleEl = wrap ? wrap.querySelector('b') : null;
        var name = titleEl ? titleEl.textContent : 'tool';
        btn.setAttribute('aria-label', (on ? 'Remove ' : 'Add ') + name + (on ? ' from favorites' : ' to favorites'));
        btn.title = on ? 'Remove from favorites' : 'Add to favorites';
      }
    });
  }

  function toggleFav(slug) {
    if (!slug) return;
    var favs = getFavs();
    var idx = favs.indexOf(slug);
    var added = idx === -1;
    if (added) favs.unshift(slug);
    else favs.splice(idx, 1);
    writeList(FAV_KEY, favs);
    syncFavButtons();
    renderHomePersonalSections();
    announce(added ? 'Added tool to favorites.' : 'Removed tool from favorites.');
  }

  /* ─── Recently Used ──────────────────────────────────────────── */
  function recordRecent(slug) {
    if (!slug) return;
    var list = readList(RECENT_KEY).filter(function (item) {
      return item && item.slug && item.slug !== slug;
    });
    list.unshift({ slug: slug, ts: Date.now() });
    if (list.length > MAX_RECENT) list = list.slice(0, MAX_RECENT);
    writeList(RECENT_KEY, list);
  }

  /* ─── Homepage: Render Favorites & Recently Used from #grid ──── */
  function renderHomePersonalSections() {
    var pool = document.getElementById('grid');
    if (!pool) return;

    function fillSection(secId, gridId, slugs) {
      var sec = document.getElementById(secId);
      var target = document.getElementById(gridId);
      if (!sec || !target) return;
      target.innerHTML = '';
      var count = 0;
      slugs.forEach(function (slug) {
        var orig = pool.querySelector('.tile-wrap[data-slug="' + CSS.escape(slug) + '"]');
        if (!orig) return;
        var clone = orig.cloneNode(true);
        clone.style.display = '';
        target.appendChild(clone);
        count++;
      });
      sec.hidden = count === 0;
    }

    fillSection('fav-sec', 'fav-grid', getFavs());
    fillSection('recent-sec', 'recent-grid', readList(RECENT_KEY).map(function (r) { return r && r.slug; }).filter(Boolean));
    syncFavButtons();
  }

  /* ─── Tool Page: Progress, Clear Errors, Related Tools ───────── */
  function setupToolPage() {
    var toolRoot = document.getElementById('tool');
    if (!toolRoot) return;

    var slug = toolRoot.getAttribute('data-tool-slug');
    if (slug) recordRecent(slug);

    var progBox = document.getElementById('tq-file-progress');
    var progLabel = document.getElementById('tq-progress-label');
    var progMeta = document.getElementById('tq-progress-meta');
    var progBar = document.getElementById('tq-progress-bar');
    var errAlert = document.getElementById('tq-error-alert');
    var afterBox = document.getElementById('after-use-related');
    var usedRevealed = false;
    var lastFileMeta = '';

    function showProgress(label, pct, meta) {
      if (!progBox || !progBar) return;
      if (progLabel) progLabel.textContent = label || 'Processing on your device...';
      if (progMeta) progMeta.textContent = meta !== undefined ? meta : lastFileMeta;
      if (typeof pct === 'number' && isFinite(pct)) {
        progBar.value = Math.max(0, Math.min(100, Math.round(pct)));
      } else {
        progBar.removeAttribute('value');
      }
      progBox.hidden = false;
    }

    function hideProgress() {
      if (progBox) progBox.hidden = true;
    }

    function showError(msg) {
      if (!errAlert) return;
      errAlert.textContent = friendlyError(msg);
      errAlert.hidden = false;
    }

    function clearError() {
      if (!errAlert) return;
      errAlert.hidden = true;
      errAlert.textContent = '';
    }

    function revealRelatedAfterUse() {
      if (usedRevealed || !afterBox) return;
      usedRevealed = true;
      afterBox.hidden = false;
      syncFavButtons();
      announce('Tool finished. Related tools are now suggested below.');
    }

    /* Expose clean helper API for scripts */
    window.TQ = {
      showProgress: showProgress,
      hideProgress: hideProgress,
      showError: showError,
      clearError: clearError,
      friendlyError: friendlyError,
      announce: announce,
      markUsed: revealRelatedAfterUse
    };

    /* Monitor file inputs for large-file status & validation */
    toolRoot.addEventListener('change', function (e) {
      var input = e.target;
      if (!input || input.type !== 'file' || !input.files || !input.files.length) return;
      clearError();
      var total = 0;
      for (var i = 0; i < input.files.length; i++) total += input.files[i].size || 0;
      var countText = input.files.length === 1 ? input.files[0].name : (input.files.length + ' files');
      lastFileMeta = fmtBytes(total);
      if (total >= LARGE_BYTES) {
        showProgress('Large file selected (' + lastFileMeta + ') — preparing locally...', 15, countText);
        setTimeout(function () {
          if (!errAlert || errAlert.hidden) hideProgress();
        }, 2500);
      } else {
        hideProgress();
      }
    });

    /* Monitor action button clicks for processing indicator */
    var lastTotalBytes = 0;
    toolRoot.addEventListener('change', function (e) {
      var input = e.target;
      if (input && input.type === 'file' && input.files && input.files.length) {
        var sum = 0;
        for (var i = 0; i < input.files.length; i++) sum += input.files[i].size || 0;
        lastTotalBytes = sum;
      }
    });

    toolRoot.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || btn.disabled) return;
      var txt = (btn.textContent || '').trim();
      var isAction = btn.id === 'go' || btn.id === 'vc-rec-btn' || /^(split|cut|join|merge|compress|resize|convert|export|record|apply|extract|remove|rotate|sign|crop|save|make|build|create pdf)/i.test(txt);
      if (!isAction || btn.classList.contains('alt')) return;
      clearError();
      if (lastTotalBytes >= LARGE_BYTES) {
        showProgress('Processing large file (' + lastFileMeta + ') locally...', null, 'Please keep this tab open');
        setTimeout(function () {
          var stillBusy = btn.disabled || !!toolRoot.querySelector('progress:not([hidden])') || (document.getElementById('vc-rec-btn') && (document.getElementById('vc-rec-btn').textContent || '').indexOf('Stop') !== -1);
          if (!stillBusy) hideProgress();
        }, 1800);
      }
    });

    /* Enhance ARIA on existing dynamic elements + detect completion/errors */
    function scanToolDOM() {
      var liveIds = ['status', 'info', 'res', 'vc-rec-status', 'bcInfo', 'cnt'];
      liveIds.forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.hasAttribute('aria-live')) {
          el.setAttribute('role', 'status');
          el.setAttribute('aria-live', 'polite');
        }
      });

      /* Native progress bar sync */
      var innerProg = toolRoot.querySelector('progress:not([hidden])');
      if (innerProg && innerProg.hasAttribute('value')) {
        var max = parseFloat(innerProg.getAttribute('max') || '1') || 1;
        var val = parseFloat(innerProg.value || '0') || 0;
        var pct = Math.round((val / max) * 100);
        if (pct > 0 && pct < 100) {
          showProgress('Processing (' + pct + '%)...', pct, lastFileMeta);
        }
      }

      /* Error detection & clarity */
      var errEl = toolRoot.querySelector('.err');
      if (errEl && errEl.textContent && errEl.textContent.trim()) {
        if (!errEl.hasAttribute('role')) errEl.setAttribute('role', 'alert');
        errEl.textContent = friendlyError(errEl.textContent.trim());
        hideProgress();
      }

      /* Detect output completion to hide spinner & reveal Related Tools */
      var out = document.getElementById('out');
      var outs = document.getElementById('outs');
      var parts = document.getElementById('parts');
      var vcRes = document.getElementById('vc-result');
      var blobDl = toolRoot.querySelector('a[download][href^="blob:"]');
      var done =
        (out && !out.hidden) ||
        (outs && !outs.hidden) ||
        (parts && parts.children.length > 0) ||
        (vcRes && vcRes.children.length > 0) ||
        !!blobDl;

      if (done) {
        hideProgress();
        revealRelatedAfterUse();
      }
    }

    var obsTimer = null;
    var observer = new MutationObserver(function () {
      if (obsTimer) return;
      obsTimer = setTimeout(function () {
        obsTimer = null;
        scanToolDOM();
      }, 80);
    });
    observer.observe(toolRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'value', 'class'] });
    scanToolDOM();
  }

  /* ─── Global Event Delegation ────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var favBtn = e.target && e.target.closest ? e.target.closest('[data-fav]') : null;
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleFav(favBtn.getAttribute('data-fav'));
      return;
    }
    if (e.target && e.target.id === 'fav-clear') {
      writeList(FAV_KEY, []);
      syncFavButtons();
      renderHomePersonalSections();
      announce('Cleared all favorite tools.');
      return;
    }
    if (e.target && e.target.id === 'recent-clear') {
      writeList(RECENT_KEY, []);
      renderHomePersonalSections();
      announce('Cleared recently used tools history.');
    }
  });

  /* ─── Init ───────────────────────────────────────────────────── */
  renderHomePersonalSections();
  syncFavButtons();
  setupToolPage();
})();
