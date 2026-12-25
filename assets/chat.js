(function () {
  var API = 'https://physic4kurd-chat.mohsen13-8b.workers.dev', root = document.body.dataset.root || '';
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  var btn = el('button', 'p4c-btn'); btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'p4c');
  btn.innerHTML = '<i class="fa fa-comments"></i> <span>پرسیار بکە</span>';
  var box = el('section', 'p4c'); box.id = 'p4c'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'پرسیار لە فیزیک بۆ کورد');
  box.innerHTML = '<header><b>پرسیار لە فیزیک بۆ کورد</b><button type="button" aria-label="داخستن"><i class="fa fa-times"></i></button></header>' +
    '<div class="p4c-log" aria-live="polite"></div><form><input name="q" maxlength="400" autocomplete="off" placeholder="پرسیارێکی زانستی بنووسە..." aria-label="پرسیارەکەت"><button aria-label="ناردن"><i class="fa fa-paper-plane"></i></button></form>' +
    '<p class="p4c-note">وەڵامەکان بە ژیریی دەستکرد نووسراون و لەوانەیە هەڵەیان تێدا بێت. زانیاریی کەسی مەنووسە.</p>';
  document.body.appendChild(btn); document.body.appendChild(box);
  var log = box.querySelector('.p4c-log'), form = box.querySelector('form'), inp = form.q, prev = '', busy = false, idx = null;

  var say = function (cls, text) { var d = el('div', 'p4c-m ' + cls); if (text) d.appendChild(el('p', '', text)); log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
  var hello = function () {
    if (log.firstChild) return;
    var d = say('bot', 'سڵاو! پرسیارێک لەسەر فیزیا، گەردوون یان بیرکاری بکە. لە بابەتەکانی ماڵپەڕەکەوە وەڵامت دەدەمەوە.');
    ['چاڵە-ڕەش چییە؟', 'تیۆری ڕێژەیی بە سادەیی چییە؟', 'بیگ-بانگ چۆن ڕوویدا؟'].forEach(function (t) {
      var b = el('button', 'p4c-try', t); b.type = 'button'; b.onclick = function () { send(t); }; d.appendChild(b);
    });
  };
  var open = function (o) { box.hidden = !o; btn.hidden = o; btn.setAttribute('aria-expanded', String(o)); if (o) { hello(); inp.focus(); load(); } else btn.focus(); };
  btn.onclick = function () { open(true); };
  box.querySelector('header button').onclick = function () { open(false); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) open(false); });

  // ---- find the passages that match the question, in the visitor's browser
  var norm = function (s) {
    return s.toLowerCase().replace(/[هھ]\u200c/g, 'ە').replace(/[\u200b-\u200f\u064b-\u0652ـ]/g, '').replace(/ك/g, 'ک').replace(/[يى]/g, 'ی').replace(/ھ/g, 'ه').replace(/ڕ/g, 'ر').replace(/ڵ/g, 'ل')
      .replace(/ێ/g, 'ی').replace(/ۆ/g, 'و').replace(/وو/g, 'و').replace(/(^|[^\w\u0600-\u06ff])([\u0600-\u06ff]+)ه(?=$|[^\w\u0600-\u06ff])/g, '$1$2ە');
  };
  var STOP = {}; norm('چییە چیە چی چۆن بۆچی بۆ لە بە کە و یان ئەم ئەو ئەمە ئەوە هەیە نییە لەسەر سەبارەت دەربارەی باسی بکە پێم بڵێ ڕوون بکەوە ئایا کێ کەی کوێ هەر وەک لەگەڵ بەڵام من تۆ ئێمە دەبێت دەکات دەتوانیت بە شێوەیەکی سادە سادەیی what is the a an of how why who when does do are in on and to explain tell me about')
    .split(/\s+/).forEach(function (w) { STOP[w] = 1; });
  var SAME = [['چالە', 'کونە', 'کونی', 'سیاچالە', 'black'], ['بیگ', 'بانگ', 'bang'], ['ریژەیی', 'نسبی', 'نسبییەت', 'relativity'], ['کوانتەم', 'کوانتەمی', 'کوانتم', 'quantum'], ['کیشکردن', 'gravity', 'راکیشان'],
    ['روناکی', 'light'], ['ئەستیرە', 'star', 'stars'], ['گەردون', 'universe', 'cosmos'], ['ئەتوم', 'گەردیلە', 'atom'], ['وزە', 'energy'], ['زەمەن', 'کات', 'time'], ['ئاینشتاین', 'ئانیشتاین', 'ئەنشتاین', 'einstein'],
    ['نیوتن', 'newton'], ['هوکین', 'هوکینگ', 'هاوکینگ', 'hawking'], ['فاینمان', 'فینمان', 'feynman'], ['گالیلو', 'galileo'], ['تەنولکە', 'particle', 'particles'], ['ماتماتیک', 'بیرکاری', 'mathematics', 'math'], ['خور', 'sun'], ['هەسارە', 'planet', 'planets'], ['هیگز', 'higgs']].map(function (g) { return g.map(function (w) { return norm(w); }); });
  var words = function (s) { return (norm(s).match(/[a-z0-9\u0600-\u06ff]{2,}/g) || []); };
  var load = function () {
    if (!idx) idx = fetch(root + 'assets/ask.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) {
      var P = [];
      a.forEach(function (x) { x[2].forEach(function (p, k) { var w = words(p); P.push({ id: x[0], t: x[1], k: k, w: ' ' + w.join(' ') + ' ', n: w.length, h: ' ' + words(x[1]).join(' ') + ' ' }); }); });
      return P;
    }).catch(function () { idx = null; return []; });
    return idx;
  };
  var count = function (s, w) { var n = 0, i = -1; w = ' ' + w; while ((i = s.indexOf(w, i + 1)) > -1 && n < 9) n++; return n; };
  var find = function (P, q) {
    var ws = words(q).filter(function (w) { return !STOP[w]; }).filter(function (w, i, a) { return a.indexOf(w) === i; }).slice(0, 10), S = P.map(function () { return 0; }), hit = 0;
    ws.forEach(function (w) {
      var alt = [w.length > 6 ? w.slice(0, w.length - 2) : w.length > 4 ? w.slice(0, w.length - 1) : w];
      SAME.forEach(function (g) { if (g.some(function (x) { return x === w || (x.length > 3 && w.indexOf(x) === 0); })) alt = alt.concat(g); });
      var tf = P.map(function (p) { var a = 0, b = 0; alt.forEach(function (x) { a = Math.max(a, count(p.w, x)); b = Math.max(b, count(p.h, x)); }); return [a, b]; });
      var df = tf.filter(function (x) { return x[0] || x[1]; }).length; if (!df) return; hit++;
      var idf = Math.log(1 + P.length / df);
      tf.forEach(function (x, i) { S[i] += idf * (x[0] * 2.2 / (x[0] + .5 + .7 * P[i].n / 130) + (x[1] ? 1.6 : 0)); });
    });
    var used = {}, out = [];
    P.map(function (p, i) { return [S[i], p]; }).sort(function (a, b) { return b[0] - a[0]; }).some(function (x, i, a) {
      if (!hit || x[0] < a[0][0] * .45 || out.length === 5) return true;
      used[x[1].id] = (used[x[1].id] || 0) + 1; if (used[x[1].id] <= 2) out.push(x[1]);
    });
    return out;
  };

  // ---- show the answer
  var inline = function (p, s, refs, seen) {
    s.split(/(\*\*[^*]+\*\*|\[\d+(?:\s*[,،]\s*\d+)*\])/).forEach(function (x) {
      var b = x.match(/^\*\*(.+)\*\*$/), r = x.match(/^\[([\d\s,،]+)\]$/);
      if (b) p.appendChild(el('b', '', b[1]));
      else if (r) r[1].split(/[,،]/).forEach(function (n) { var f = refs[+n - 1]; if (!f) return; seen[f.id] = f; var a = el('a', 'p4c-ref', String(+n)); a.href = root + 'p/' + f.id + '.html'; a.title = f.t; p.appendChild(a); });
      else if (x) p.appendChild(document.createTextNode(x));
    });
  };
  var draw = function (d, text, refs, end) {
    var seen = {}, stick = log.scrollHeight - log.scrollTop - log.clientHeight < 60; d.textContent = '';
    text.split(/\n+/).forEach(function (l) { l = l.replace(/^#+\s*/, '').replace(/^\s*[*-]\s+/, '• ').trim(); if (l) { var p = el('p'); inline(p, l, refs, seen); d.appendChild(p); } });
    var ids = Object.keys(seen);
    if (end && ids.length) { var s = el('div', 'p4c-src'); s.appendChild(el('span', '', 'بابەتەکان:')); ids.forEach(function (i) { var a = el('a', '', seen[i].t); a.href = root + 'p/' + i + '.html'; s.appendChild(a); }); d.appendChild(s); }
    if (stick) log.scrollTop = log.scrollHeight;
  };
  var MSG = { busy: 'پرسیارەکان زۆر بوون. تکایە خولەکێک چاوەڕێ بکە.', daily: 'بەشی ئەمڕۆی وەڵامە خۆڕاییەکان تەواو بوو. تکایە سبەی هەوڵ بدەوە.' };
  var fallback = function (d, code, refs) {
    d.textContent = ''; d.appendChild(el('p', '', MSG[code] || 'ببورە، ئێستا وەڵامدانەوە کار ناکات. تکایە دواتر هەوڵ بدەوە.'));
    var seen = {}; refs.forEach(function (f) { seen[f.id] = f; });
    if (refs.length) { var s = el('div', 'p4c-src'); s.appendChild(el('span', '', 'ئەم بابەتانە یارمەتیت دەدەن:')); Object.keys(seen).forEach(function (i) { var a = el('a', '', seen[i].t); a.href = root + 'p/' + i + '.html'; s.appendChild(a); }); d.appendChild(s); }
  };
  var send = async function (q) {
    q = q.trim(); if (busy || q.length < 2) return; busy = true; inp.value = '';
    say('me', q); var d = say('bot'); d.classList.add('wait'); d.appendChild(el('p', '', 'دەگەڕێم...')); var refs = [];
    try {
      refs = find(await load(), q);
      var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, 70000);
      var r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: ctl.signal, body: JSON.stringify({ q: q, prev: prev, refs: refs.map(function (f) { return [f.id, f.k]; }) }) });
      if (!r.ok) { var e = await r.json().catch(function () { return {}; }); clearTimeout(tm); fallback(d, e.error, refs); }
      else {
        var rd = r.body.getReader(), dec = new TextDecoder(), buf = '', text = '';
        for (;;) {
          var c = await rd.read(); if (c.done) break; buf += dec.decode(c.value, { stream: true });
          var L = buf.split('\n'); buf = L.pop();
          L.forEach(function (l) { if (l.indexOf('data:') || /\[DONE\]/.test(l)) return; try { var j = JSON.parse(l.slice(5)), o = j.choices && j.choices[0]; text += (o ? (o.delta && o.delta.content) || '' : j.response) || ''; } catch (x) {} });
          if (text) { d.classList.remove('wait'); draw(d, text, refs); }
        }
        clearTimeout(tm); if (text.trim()) { draw(d, text, refs, true); prev = q; } else fallback(d, 'ai', refs);
      }
    } catch (x) { fallback(d, 'net', refs); }
    d.classList.remove('wait'); busy = false;
  };
  form.onsubmit = function (e) { e.preventDefault(); send(inp.value); };
  var ask = document.getElementById('p4ask');          // the AI button in the search bar
  if (ask) {
    ask.onclick = function () { var f = ask.form.elements.q, t = f.value; open(true); if (t.trim().length > 1) { send(t); f.value = ''; } };
    ask.hidden = false;
  }
  // ---- a short summary of the article, on request
  var art = location.pathname.match(/\/p\/(\d+)\.html$/), ent = document.querySelector('.single .entry-inner'), by = document.querySelector('.post-byline');
  if (art && ent && by && ent.textContent.trim().length > 700) {
    var sb = el('div', 'p4sum'), go = el('button', '', 'کورتەی بابەتەکە'), out = el('div', 'p4sum-t'), got = false;
    go.type = 'button'; go.setAttribute('aria-expanded', 'false'); out.hidden = true; out.setAttribute('aria-live', 'polite'); sb.appendChild(go); sb.appendChild(out);
    var after = document.querySelector('.p4say') || by; after.parentNode.insertBefore(sb, after.nextSibling);
    go.onclick = async function () {
      if (go.disabled) return;
      if (got) { out.hidden = !out.hidden; go.setAttribute('aria-expanded', String(!out.hidden)); go.textContent = out.hidden ? 'کورتەی بابەتەکە' : 'شاردنەوەی کورتە'; return; }
      go.disabled = true; go.textContent = 'کورتە ئامادە دەکرێت...'; out.textContent = '';
      var err = 'ببورە، ئێستا کورتەکە ئامادە نەکرا. تکایە دواتر هەوڵ بدەوە.', lines = [];
      try {
        var r = await fetch(API + '/sum', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: +art[1] }) }), j = await r.json();
        if (j.s) lines = j.s.split(/\n+/).map(function (l) { return l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/\*\*/g, '').trim(); }).filter(Boolean); else err = MSG[j.error] || err;
      } catch (e) {}
      go.disabled = false; out.hidden = false;
      if (!lines.length) { out.appendChild(el('p', '', err)); go.textContent = 'کورتەی بابەتەکە'; return; }
      got = true; var ul = el('ul'); lines.forEach(function (l) { ul.appendChild(el('li', '', l)); }); out.appendChild(ul); out.appendChild(el('small', '', 'ئەم کورتەیە بە ژیریی دەستکرد نووسراوە و لەوانەیە هەڵەی تێدا بێت.'));
      go.textContent = 'شاردنەوەی کورتە'; go.setAttribute('aria-expanded', 'true');
    };
  }
  window.p4find = async function (q) { return find(await load(), q).map(function (f) { return f.id + '/' + f.k + ' ' + f.t; }); };
})();
