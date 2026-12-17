/* Edit mode, for marking up the test site. Not part of the website:
   - it never runs on routeboardapp.com
   - to take it out completely, set REVIEW = False in build.py, build, and delete this file
   Notes stay in this browser until they are cleared. */
(function () {
  if (/(^|\.)routeboardapp\.com$/.test(location.hostname)) return;
  var KEY = 'rb-edits', ON = 'rb-edit-on', notes = [], on = false, picked = null, editing = null;
  var page = location.pathname.replace(/index\.html$/, '');
  try { notes = JSON.parse(localStorage.getItem(KEY)) || []; on = sessionStorage.getItem(ON) === '1'; } catch (e) {}
  function store() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {} }

  /* ---- marks on the page itself ---- */
  var css = document.createElement('style');
  css.textContent = '[data-rb-mark]{outline:3px dashed #B35C00!important;outline-offset:3px!important}' +
    '[data-rb-mark=remove]{outline-color:#C0261C!important;opacity:.45!important}' +
    '[data-rb-hover]{outline:3px solid #1F4FE0!important;outline-offset:3px!important}' +
    '.rb-on,.rb-on *{cursor:crosshair!important}';
  document.head.appendChild(css);

  /* ---- the controls, kept apart from the site's own styles ---- */
  var host = document.createElement('div'), root = host.attachShadow({ mode:'open' });
  host.style.cssText = 'position:fixed;inset:auto 16px 16px auto;z-index:2147483000;cursor:auto';
  root.innerHTML = '<style>' +
    '*{box-sizing:border-box;font-family:Figtree,system-ui,sans-serif;cursor:auto}button{cursor:pointer}' +
    '.bar{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}' +
    'button{font-size:15px;font-weight:700;line-height:1;border:1px solid #C3CFE3;background:#fff;color:#14213D;border-radius:999px;padding:13px 17px}' +
    'button:hover{border-color:#14213D}button:focus-visible,textarea:focus-visible{outline:3px solid #1F4FE0;outline-offset:2px}' +
    '.main{background:#14213D;color:#fff;border-color:#14213D;box-shadow:0 8px 24px -6px rgba(20,33,61,.5)}.main[aria-pressed=true]{background:#1F4FE0;border-color:#1F4FE0}' +
    '.go{background:#1F4FE0;color:#fff;border-color:#1F4FE0}' +
    '.card{background:#fff;color:#14213D;border:1px solid #DCE4F2;border-radius:20px;box-shadow:0 18px 50px -12px rgba(20,33,61,.5);padding:18px;width:min(360px,calc(100vw - 32px));margin-left:auto}' +
    '.card[hidden]{display:none}h2{font-size:18px;margin:0 0 4px}p{margin:0 0 12px;font-size:15px;line-height:1.4;color:#4F5D78}' +
    '.q{color:#14213D;background:#EDF3FF;border-radius:10px;padding:9px 11px;max-height:74px;overflow:auto;overflow-wrap:anywhere}' +
    '.seg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:10px}.seg button{padding:11px 4px}.seg button[aria-pressed=true]{background:#14213D;color:#fff;border-color:#14213D}' +
    'textarea{width:100%;min-height:84px;font-size:16px;line-height:1.4;border:1px solid #8496B4;border-radius:12px;padding:10px 12px;resize:vertical;color:inherit}' +
    '.row{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.row .go{margin-left:auto}.link{border:0;padding:10px 4px;text-decoration:underline;font-weight:600;background:none}' +
    'ol{list-style:none;margin:0 0 4px;padding:0;max-height:44vh;overflow:auto}li{border-top:1px solid #DCE4F2;padding:10px 0;font-size:14px;line-height:1.4}' +
    'li b{display:block}li .r{color:#A3200D}li .c{color:#7A4300}li .a{color:#14603E}li button{font-size:13px;padding:7px 11px;margin:6px 6px 0 0}' +
    '</style>' +
    '<div class="card" id="ed" hidden role="dialog" aria-label="Edit this part">' +
      '<h2 id="what"></h2><p class="q" id="quote"></p>' +
      '<div class="seg"><button data-k="change">Change</button><button data-k="remove">Remove</button><button data-k="add">Add here</button></div>' +
      '<textarea id="note" aria-label="Note"></textarea>' +
      '<div class="row"><button class="link" id="up">Select a bigger area</button><button class="link" id="no">Cancel</button><button class="go" id="ok">Save</button></div></div>' +
    '<div class="card" id="all" hidden role="dialog" aria-label="Your edits"><h2 id="n"></h2><p id="tip"></p><ol id="list"></ol>' +
      '<textarea id="out" hidden readonly aria-label="Your edits as text"></textarea>' +
      '<div class="row"><button class="link" id="clear">Delete all</button><button class="go" id="copy">Copy all</button></div></div>' +
    '<div class="bar"><button id="show"></button><button class="main" id="tog"></button></div>';
  document.body.appendChild(host);
  var $ = function (id) { return root.getElementById(id); }, kind = 'change', clearing = false;

  /* ---- describing what was clicked ---- */
  function target(el) {
    if (!el || el === document.body || el === document.documentElement) return null;
    return el.closest('a,button,select,summary,svg') || el;
  }
  function path(el) {
    var out = [];
    while (el && el !== document.body) {
      if (el.id) { out.unshift('#' + el.id); break; }
      var tag = el.tagName.toLowerCase(), same = [].filter.call(el.parentNode.children, function (c) { return c.tagName === el.tagName; });
      var cls = [].slice.call(el.classList).filter(function (c) { return c.indexOf('rb-') !== 0; })[0];
      out.unshift(tag + (cls ? '.' + cls : '') + (same.length > 1 ? ':nth-of-type(' + (same.indexOf(el) + 1) + ')' : ''));
      el = el.parentElement;
    }
    return out.join(' > ');
  }
  function type(el) {
    var t = el.tagName.toLowerCase();
    return /^h\d$/.test(t) ? 'Heading' : t === 'a' || t === 'button' ? 'Button or link' : t === 'p' ? 'Text' : t === 'svg' || t === 'img' ? 'Picture or icon' :
      t === 'li' ? 'List item' : t === 'table' || t === 'tr' || t === 'td' || t === 'th' ? 'Table' : t === 'section' ? 'Whole section' : t === 'header' ? 'Top bar' : t === 'footer' ? 'Footer' : 'Area';
  }
  function words(el) {
    var s = (el.getAttribute('aria-label') && el.tagName === 'svg' ? el.getAttribute('aria-label') : el.innerText || el.textContent || el.alt || '').replace(/\s+/g, ' ').trim();
    return s.length > 110 ? s.slice(0, 107) + '...' : s || '(no words)';
  }

  /* ---- drawing ---- */
  function marks() {
    document.querySelectorAll('[data-rb-mark]').forEach(function (e) { e.removeAttribute('data-rb-mark'); });
    notes.forEach(function (n) {
      if (n.page !== page) return;
      try { var e = document.querySelector(n.path); if (e) e.setAttribute('data-rb-mark', n.kind); } catch (x) {}
    });
  }
  function hover(el) {
    document.querySelectorAll('[data-rb-hover]').forEach(function (e) { e.removeAttribute('data-rb-hover'); });
    if (el) el.setAttribute('data-rb-hover', '');
  }
  var LABEL = { change:'Change', remove:'Remove', add:'Add here' };
  function draw() {
    $('tog').textContent = on ? 'Done editing' : 'Edit this site';
    $('tog').setAttribute('aria-pressed', on);
    $('show').textContent = notes.length === 1 ? '1 edit' : notes.length + ' edits';
    $('show').hidden = !notes.length && !on;
    document.documentElement.classList.toggle('rb-on', on);
    $('n').textContent = notes.length ? 'Your edits' : 'No edits yet';
    $('tip').textContent = notes.length ? 'Copy these and paste them into the chat.' : 'Press "Edit this site", then click anything on the page.';
    $('copy').hidden = $('clear').hidden = !notes.length;
    $('list').textContent = '';
    notes.forEach(function (n, i) {
      var li = document.createElement('li'), b = document.createElement('b'), t = document.createElement('span');
      b.className = n.kind[0]; b.textContent = LABEL[n.kind] + ', ' + n.title;
      t.textContent = '"' + n.quote + '"' + (n.note ? ' Note: ' + n.note : '');
      li.append(b, t, document.createElement('br'));
      [['Go to it', function () { go(n); }], ['Edit note', function () { go(n, true); }], ['Delete', function () { notes.splice(i, 1); store(); marks(); draw(); }]].forEach(function (x) {
        var k = document.createElement('button'); k.textContent = x[0]; k.onclick = x[1]; li.append(k);
      });
      $('list').append(li);
    });
    marks();
  }
  function go(n, edit) {
    if (n.page !== page) {
      try { sessionStorage.setItem('rb-go', JSON.stringify({ path:n.path, edit:!!edit })); } catch (e) {}
      location.href = n.page; return;
    }
    var el; try { el = document.querySelector(n.path); } catch (e) {}
    $('all').hidden = true;
    if (!el) return;
    el.scrollIntoView({ block:'center' });
    if (edit) open(el, n); else { hover(el); setTimeout(function () { hover(null); }, 1600); }
  }
  function setKind(k) {
    kind = k;
    root.querySelectorAll('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === k); });
    $('note').placeholder = k === 'remove' ? 'Why, or anything to keep (optional)' : k === 'add' ? 'What should go here?' : 'What should it say or look like?';
  }
  function open(el, n) {
    picked = el; editing = n || notes.filter(function (x) { return x.page === page && x.path === path(el); })[0] || null;
    $('all').hidden = true; $('ed').hidden = false; hover(el); place(el);
    $('what').textContent = type(el); $('quote').textContent = words(el);
    setKind(editing ? editing.kind : 'change'); $('note').value = editing ? editing.note : '';
    $('note').focus({ preventScroll:true });
  }
  // Sit at whichever end of the screen the chosen thing is not.
  function place(el) {
    var b = el && el.getBoundingClientRect(), top = b && (Math.max(b.top, 0) + Math.min(b.bottom, innerHeight)) / 2 > innerHeight / 2;
    host.style.inset = top ? '16px 16px auto auto' : 'auto 16px 16px auto';
  }
  function shut() { place(null); picked = editing = null; $('ed').hidden = true; hover(null); }

  /* ---- buttons ---- */
  $('tog').onclick = function () {
    on = !on; shut(); $('all').hidden = on || !notes.length;
    try { sessionStorage.setItem(ON, on ? '1' : '0'); } catch (e) {}
    draw();
  };
  $('show').onclick = function () { shut(); $('all').hidden = !$('all').hidden; $('out').hidden = true; };
  root.querySelectorAll('.seg button').forEach(function (b) { b.onclick = function () { setKind(b.dataset.k); $('note').focus(); }; });
  $('no').onclick = shut;
  $('up').onclick = function () {
    var p = picked && picked.parentElement;
    if (!p || p === document.body || p.tagName === 'MAIN') return;
    var keep = $('note').value, k = kind; open(p); if (!editing) { $('note').value = keep; setKind(k); }
  };
  $('ok').onclick = function () {
    var note = $('note').value.trim();
    if (!note && kind !== 'remove') { $('note').placeholder = 'Type a note first'; $('note').focus(); return; }
    var n = editing || { page:page, title:page === '/' ? 'Home' : (document.querySelector('nav [aria-current]') || { textContent:document.title.split(' | ')[0] }).textContent, path:path(picked), quote:words(picked), what:type(picked) };
    n.kind = kind; n.note = note;
    if (!editing) notes.push(n);
    store(); shut(); draw();
  };
  $('clear').onclick = function () {
    if (!clearing) { clearing = true; $('clear').textContent = 'Really delete all?'; setTimeout(function () { clearing = false; $('clear').textContent = 'Delete all'; }, 4000); return; }
    clearing = false; $('clear').textContent = 'Delete all'; notes = []; store(); draw();
  };
  function text() {
    var by = {}, order = [], i = 0;
    notes.forEach(function (n) { if (!by[n.page]) { by[n.page] = []; order.push(n.page); } by[n.page].push(n); });
    return 'Route Board website edits (' + notes.length + ')\n' + order.map(function (p) {
      return '\nPAGE ' + p + '\n' + by[p].map(function (n) {
        i++;
        return i + '. ' + LABEL[n.kind].toUpperCase() + ' - ' + n.what + ': "' + n.quote + '"' + (n.note ? '\n   Note: ' + n.note : '') + '\n   Where: ' + n.path;
      }).join('\n');
    }).join('\n') + '\n';
  }
  $('copy').onclick = function () {
    var t = text();
    function done() { $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy all'; }, 2000); }
    function byHand() { $('out').hidden = false; $('out').value = t; $('out').focus(); $('out').select(); $('tip').textContent = 'Copy the text below and paste it into the chat.'; }
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, byHand); else byHand();
  };

  /* ---- picking: while editing, clicks choose things instead of using the site ---- */
  function ours(e) { return e.composedPath().indexOf(host) >= 0; }
  ['pointerdown', 'mousedown', 'mouseup', 'touchend', 'click', 'submit'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (!on || ours(e)) return;
      if (ev !== 'touchend' && ev !== 'pointerdown') e.preventDefault();
      e.stopPropagation();
      if (ev === 'click') { var t = target(e.target); if (t) open(t); }
    }, true);
  });
  document.addEventListener('mouseover', function (e) { if (on && !picked && !ours(e)) hover(target(e.target)); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { shut(); $('all').hidden = true; } });

  draw();
  try {
    var jump = JSON.parse(sessionStorage.getItem('rb-go')); sessionStorage.removeItem('rb-go');
    if (jump) setTimeout(function () { var n = notes.filter(function (x) { return x.page === page && x.path === jump.path; })[0]; if (n) go(n, jump.edit); }, 400);
  } catch (e) {}
})();
