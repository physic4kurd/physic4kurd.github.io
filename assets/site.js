(function () {
  var root = document.body.dataset.root || '';
  var $ = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); };

  // old addresses such as /?p=2779, /?cat=28 or /?page_id=1960 open the right page
  var q = new URLSearchParams(location.search), home = /(^|\/)(index\.html)?$/.test(location.pathname);
  if (home && !q.has('q') && (q.has('p') || q.has('cat') || q.has('page_id') || q.has('tag') || q.has('s'))) {
    fetch(root + 'assets/map.json').then(function (r) { return r.json(); }).then(function (m) {
      var p = +q.get('p'), c = +q.get('cat'), g = +q.get('page_id');
      p = m.al[p] || p; g = m.pal[g] || g;
      if (m.p.indexOf(p) > -1) location.replace(root + 'p/' + p + '.html');
      else if (m.cat[c]) location.replace(root + 'category/' + m.cat[c] + '.html');
      else if (m.page.indexOf(g) > -1) location.replace(root + 'page/' + g + '.html');
      else if (q.get('tag') || q.get('s')) location.replace(root + 'search.html?q=' + encodeURIComponent((q.get('tag') || q.get('s')).replace(/-/g, ' ')));
    }).catch(function () {});
  }

  // read the article aloud
  $('.p4say').forEach(function (d) {
    var b = $('.p4play', d)[0], ic = $('i', b)[0], tx = $('span', b)[0], tm = $('.p4time', d)[0], more = $('.p4more', d)[0], bar = $('input', d)[0], rt = $('.p4rate', d)[0], R = [1, 1.25, 1.5, 0.8], k = 0, A = null, drag = false;
    var clock = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    var show = function () { var on = A && !A.paused; ic.className = 'fa fa-' + (on ? 'pause' : 'play'); tx.textContent = on ? 'وەستان' : A && A.currentTime > 0 && !A.ended ? 'بەردەوام بە' : 'گوێ بگرە'; };
    var tick = function () { var n = A.duration || +d.dataset.n; bar.max = n; if (!drag) bar.value = A.currentTime; tm.textContent = clock(drag ? bar.value : A.currentTime) + ' / ' + clock(n); };
    b.addEventListener('click', function () {
      if (!A) {
        A = new Audio(d.dataset.src); more.hidden = false; tx.textContent = '...';
        ['play', 'pause', 'ended'].forEach(function (e) { A.addEventListener(e, show); });
        ['timeupdate', 'loadedmetadata'].forEach(function (e) { A.addEventListener(e, tick); });
        A.addEventListener('error', function () { tx.textContent = 'دەنگەکە بار نەبوو'; });
        if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: $('h1.post-title')[0].textContent, artist: 'فیزیک بۆ کورد' });
      }
      if (A.paused) { A.playbackRate = R[k]; var p = A.play(); if (p) p.catch(show); } else A.pause();
    });
    bar.addEventListener('input', function () { drag = true; tick(); });
    bar.addEventListener('change', function () { drag = false; A.currentTime = +bar.value; tick(); });
    rt.addEventListener('click', function () { k = (k + 1) % R.length; A.playbackRate = R[k]; rt.textContent = R[k] + '×'; });
  });

  // menus
  $('.nav-toggle').forEach(function (t) {
    var go = function () { t.parentNode.classList.toggle('open'); };
    t.addEventListener('click', go);
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  // on phones, a menu with sub-items opens on tap
  $('#nav-header .menu-item-has-children').forEach(function (li, n) {
    var b = document.createElement('button'), u = $('ul', li)[0];
    b.type = 'button'; b.className = 'sub-toggle'; b.setAttribute('aria-label', 'کردنەوەی ' + li.firstChild.textContent); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<i class="fa fa-angle-down"></i>'; li.insertBefore(b, u);
    b.addEventListener('click', function () { b.setAttribute('aria-expanded', String(li.classList.toggle('sub-open'))); });
  });
  // font and text size, kept in this browser
  var aa = document.getElementById('p4aa'), mn = document.getElementById('p4menu'), st = {};
  try { st = JSON.parse(localStorage.p4read || '{}'); } catch (e) {}
  if (aa) {
    var mark = function () { $('button', mn).forEach(function (b) { b.setAttribute('aria-pressed', String((st[b.parentNode.dataset.k] || '') === b.dataset.v)); }); };
    var shut = function () { mn.hidden = true; aa.setAttribute('aria-expanded', 'false'); };
    mark();
    aa.addEventListener('click', function () { mn.hidden = !mn.hidden; aa.setAttribute('aria-expanded', String(!mn.hidden)); });
    mn.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.parentNode.dataset.k, a = k === 'f' ? 'font' : 'size'; st[k] = b.dataset.v;
      if (b.dataset.v) document.documentElement.dataset[a] = b.dataset.v; else delete document.documentElement.dataset[a];
      try { localStorage.p4read = JSON.stringify(st); } catch (e2) {}
      mark();
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.p4set')) shut(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  }
  // side columns on medium screens
  $('.sidebar-toggle').forEach(function (t) {
    t.addEventListener('click', function () {
      var s = t.parentNode, one = s.classList.contains('s1') ? 's1' : 's2', other = one === 's1' ? 's2' : 's1';
      var open = s.classList.contains('expanded');
      document.body.classList.remove(other + '-expand'); document.body.classList.add(other + '-collapse');
      $('.sidebar.' + other).forEach(function (o) { o.classList.remove('expanded'); });
      document.body.classList.toggle(one + '-expand', !open); document.body.classList.toggle(one + '-collapse', open);
      s.classList.toggle('expanded', !open);
    });
  });
  $('#back-to-top').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); }); });

  // a picture that no longer loads becomes a coloured card or a short note
  var lost = function (im) {
    var s = document.createElement('span');
    if (im.classList.contains('wp-post-image')) {
      s.className = 'nopic'; s.style.setProperty('--h', im.dataset.hue || 200); s.innerHTML = '<i class="fa fa-lightbulb-o"></i>';
    } else { s.className = 'lost-img'; s.textContent = 'وێنەکە چیتر بەردەست نییە'; }
    im.replaceWith(s);
  };
  document.addEventListener('error', function (e) { if (e.target.tagName === 'IMG' && !e.target.classList.contains('site-image')) lost(e.target); }, true);
  $('img').forEach(function (im) { if (im.complete && !im.naturalWidth && im.src && im.loading !== 'lazy') lost(im); });

  // search
  var box = document.getElementById('results');
  if (!box) return;
  var inp = document.querySelector('#bigsearch .search'), count = document.getElementById('count'), data = null;
  // the same letter is typed in several ways in Kurdish; treat them as one
  var norm = function (s) {
    return s.toLowerCase().replace(/[هھ]\u200c/g, 'ە').replace(/[\u200b-\u200f\u0640\u064b-\u0652]/g, '').replace(/ك/g, 'ک').replace(/[يى]/g, 'ی').replace(/ھ/g, 'ه').replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/\s+/g, ' ').trim();
  };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  var show = function () {
    var words = norm(inp.value).split(' ').filter(Boolean); box.textContent = '';
    if (!words.length || !data) { count.textContent = ''; return; }
    var hits = data.map(function (a) {
      var s = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], n = (a.nt.indexOf(w) > -1 ? 10 : 0) + (a.ng.indexOf(w) > -1 ? 4 : 0) + (a.nx.indexOf(w) > -1 ? 1 : 0);
        if (!n) return null; s += n;
      }
      return { a: a, s: s };
    }).filter(Boolean).sort(function (x, y) { return y.s - x.s; });
    count.textContent = hits.length ? hits.length + ' بابەت دۆزرایەوە' : 'هیچ بابەتێک نەدۆزرایەوە';
    hits.slice(0, 60).forEach(function (h, k) {
      if (k % 2 === 0) box.appendChild(el('div', 'post-row'));
      var a = h.a, url = root + 'p/' + a.i + '.html', art = el('article', 'group grid-item post'), inr = el('div', 'post-inner post-hover');
      var th = el('div', 'post-thumbnail'), ln = el('a'); ln.href = url;
      if (a.p) { var im = el('img', 'wp-post-image'); im.src = /^http/.test(a.p) ? a.p : root + a.p; im.alt = ''; im.dataset.hue = a.h; ln.appendChild(im); }
      else { var np = el('span', 'nopic'); np.style.setProperty('--h', a.h); np.appendChild(el('i', 'fa fa-lightbulb-o')); ln.appendChild(np); }
      th.appendChild(ln); inr.appendChild(th);
      var h2 = el('h2', 'post-title entry-title'), t = el('a', '', a.t); t.href = url; h2.appendChild(t); inr.appendChild(h2);
      var pos = Math.max(0, a.nx.indexOf(words[0]) - 40), ex = el('div', 'entry excerpt');
      ex.appendChild(el('p', '', (pos ? '...' : '') + a.x.slice(pos, pos + 160) + '...')); inr.appendChild(ex);
      art.appendChild(inr); box.lastChild.appendChild(art);
    });
  };
  document.getElementById('bigsearch').addEventListener('submit', function (e) { e.preventDefault(); show(); });
  inp.addEventListener('input', show);
  inp.value = q.get('q') || '';
  count.textContent = '...';
  fetch(root + 'assets/search.json').then(function (r) { return r.json(); }).then(function (d) {
    d.forEach(function (a) { a.nt = norm(a.t); a.ng = norm(a.g + ' ' + a.a); a.nx = norm(a.x); }); data = d; show(); inp.focus();
  }).catch(function () { count.textContent = 'گەڕان ئێستا بەردەست نییە'; });
})();
