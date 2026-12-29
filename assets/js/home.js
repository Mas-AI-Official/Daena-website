/* Home page: the job you follow down the page, the departments and the modes. No dependencies.
   Without this file the page still reads from top to bottom. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- The job ---- */
  var JOBS = {
    refund: {
      name: 'Refund for order 1042',
      ask: 'Mara wants a refund for order 1042. Check it against our policy and write back to her.',
      files: ['orders.csv', 'refund-policy.txt'],
      work: [['Read the email', 'from Mara'], ['Found the order', 'orders.csv, line 1042'], ['Checked the rule', 'refund-policy.txt'], ['Writing the reply']],
      hold: 'Send this reply to Mara?', refuse: 'Don\'t send',
      body: 'Hi Mara,\nI\'m sorry about the lamp. You\'ll get the full $84\nback, and there\'s no need to return it.',
      yes: 'Sent to Mara. The refund itself stays with you.',
      no: 'Not sent. The draft is still there for you to change.',
      log: ['You asked for a reply about order 1042', 'Read 1 email and 2 files', 'Asked to send the reply'],
      did: ['You approved it', 'Sent the reply to Mara'], forged: 'Read 1 email and 0 files'
    },
    test: {
      name: 'Failing signup test', refuse: 'Don\'t change it',
      ask: 'The signup test fails. Find out why and fix it.',
      files: ['AGENTS.md', 'src/signup.py', 'tests/test_signup.py'],
      work: [['Read your project rules', 'AGENTS.md'], ['Opened a file', 'tests/test_signup.py'], ['Searched the code', 'normalize_email'], ['Found it: capital letters are kept, so one person can sign up twice']],
      hold: 'Change one line in src/signup.py?',
      body: '- return email.strip()\n+ return email.strip().lower()',
      yes: 'Changed. Running the test again is a command, so she would ask you about that next.',
      no: 'Nothing was changed. You still have the reason the test fails.',
      log: ['You asked for a fix to the signup test', 'Opened 2 files, searched for normalize_email', 'Asked to edit src/signup.py'],
      did: ['You approved it', 'Changed 1 line in src/signup.py'], forged: 'Opened 1 file'
    },
    keys: {
      name: 'Check shop-site for keys', refuse: 'Keep the file',
      ask: 'Check this project for leaked keys before I share it.',
      files: ['shop-site/'],
      work: [['Checked the target is one you declared', 'shop-site'], ['Looked for 14 kinds of secret', 'shop-site/'], ['Found a live key', '.env.backup, line 3'], ['Working out what to do about it']],
      hold: 'Delete .env.backup?',
      body: '.env.backup   line 3\nA payment key that looks real.\nThe same key is already in .env.',
      yes: 'Deleted. Someone may have copied that key already, so change it with the provider too.',
      no: 'The file is still there. Don\'t share the project until the key is out of it.',
      log: ['You asked for a check before sharing', 'Scanned shop-site, 1 key found', 'Asked to delete .env.backup'],
      did: ['You approved it', 'Deleted .env.backup'], forged: 'Scanned shop-site, 0 keys found'
    }
  };
  var job = JOBS.refund, said = null, forged = false;
  var el = function (tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  var panels = $$('[data-panel]');
  var state = function (n, text, cls) {
    var p = panels[n - 1]; $('[data-state]', p).textContent = text; $('.win-bar .dot', p).className = 'dot ' + cls;
  };

  function drawJob() {
    said = null; forged = false;
    $$('[data-job-name]').forEach(function (n) { n.textContent = job.name; });
    $('[data-say=no]').textContent = job.refuse;
    $('[data-ask]').textContent = job.ask;
    $('[data-files]').replaceChildren.apply($('[data-files]'), job.files.map(function (f) { return el('li', f); }));
    $('[data-work]').replaceChildren.apply($('[data-work]'), job.work.map(function (w, i) {
      var li = el('li', null, i === job.work.length - 1 ? 'live' : ''), s = el('span');
      s.appendChild(el('b', w[0])); if (w[1]) s.appendChild(el('code', w[1]));
      li.appendChild(el('i')); li.appendChild(s); return li;
    }));
    $('[data-hold-title]').textContent = job.hold;
    $('[data-hold-body]').textContent = job.body;
    drawHold(); drawLog();
  }
  function drawHold() {
    var hold = $('[data-hold]');
    if (said) hold.setAttribute('data-said', said); else hold.removeAttribute('data-said');
    $('[data-said-text]').textContent = said ? job[said] : '';
    $$('[data-say]').forEach(function (b) { b.hidden = said ? b.dataset.say !== 'undo' : b.dataset.say === 'undo'; });
    if (!said) state(3, 'Waiting for you', 'you'); else state(3, said === 'yes' ? 'Approved' : 'Declined', said === 'yes' ? 'ok' : '');
  }

  /* The log is a real chain: each line's fingerprint is SHA-256 of its text plus the line before. */
  function sha(text) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    });
  }
  function chain(lines) {
    return lines.reduce(function (p, line) {
      return p.then(function (out) { return sha((out[out.length - 1] || '') + line).then(function (h) { out.push(h); return out; }); });
    }, Promise.resolve([]));
  }
  var drawn = 0;
  function drawLog() {
    var turn = ++drawn;
    var real = job.log.concat(said === 'yes' ? job.did : said === 'no' ? ['You declined it', 'Nothing was changed'] : ['Waiting for your decision']);
    var shown = real.slice(); if (forged) shown[1] = job.forged;
    var canHash = window.crypto && crypto.subtle;
    (canHash ? Promise.all([chain(real), chain(shown)]) : Promise.resolve([[], []])).then(function (r) {
      if (turn !== drawn) return;
      $('[data-log]').replaceChildren.apply($('[data-log]'), shown.map(function (t, i) {
        var ok = r[0][i] === r[1][i], li = el('li', null, ok ? '' : 'bad');
        li.appendChild(el('span', t));
        if (canHash) { li.appendChild(el('em', ok ? 'matches' : 'doesn\'t match')); li.appendChild(el('code', r[0][i].slice(0, 16))); }
        return li;
      }));
      $('.log-act').hidden = !canHash;
      state(4, forged ? 'Changed after the fact' : 'Matches', forged ? 'bad' : 'ok');
      $('[data-tamper]').textContent = forged ? 'Put it back' : 'Change line 2';
      $('[data-tamper-text]').textContent = forged ? 'Line 2 now says something else, so every line from there on gives you away.' : 'These are real SHA-256 fingerprints, worked out in your browser.';
    });
  }

  $$('[data-job]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-job]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      job = JOBS[b.dataset.job]; drawJob();
    });
  });
  var undo = el('button', 'Decide again', 'btn btn-line'); undo.type = 'button'; undo.dataset.say = 'undo';
  $('.hold-act').appendChild(undo);
  $('.hold-act').addEventListener('click', function (e) {
    var b = e.target.closest('[data-say]'); if (!b) return;
    said = b.dataset.say === 'undo' ? null : b.dataset.say; forged = false;
    drawHold(); drawLog();
    (said ? undo : $('[data-say=yes]')).focus({ preventScroll: true });
  });
  $('[data-tamper]').addEventListener('click', function () { forged = !forged; drawLog(); });

  /* On wide screens the panel stays put while the text moves. On phones each panel sits under its step. */
  var story = $('#story'), stage = $('.stage-in'), steps = $$('.step'), wide = matchMedia('(min-width: 960px) and (min-height: 640px)');
  function place() {
    story.classList.toggle('pinned', wide.matches);
    panels.forEach(function (p, i) { (wide.matches ? stage : steps[i].firstElementChild).appendChild(p); });
  }
  function show(i) {
    steps.forEach(function (s, n) { s.classList.toggle('now', n === i); });
    panels.forEach(function (p, n) { p.classList.toggle('now', n === i); });
  }
  if ('IntersectionObserver' in window) {
    place(); show(0);
    wide.addEventListener('change', place);
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) show(steps.indexOf(e.target)); }); }, { rootMargin: '-49% 0px -49% 0px' });
    steps.forEach(function (s) { io.observe(s); });
  }
  /* Tabbing into a window that isn't showing brings its step into view first. */
  panels.forEach(function (p, i) {
    p.addEventListener('focusin', function () { if (story.classList.contains('pinned') && !p.classList.contains('now')) { show(i); steps[i].scrollIntoView({ block: 'center' }); } });
  });
  drawJob();

  /* ---- Departments: sixty points in a sunflower spiral, gathered into ten cells by scrolling ---- */
  var box = $('#lattice'), names = $$('.dept-list b').map(function (b) { return b.textContent; }), texts = $$('.dept-list li').map(function (li) { return li.lastChild.textContent; });
  if (box) {
    var NS = 'http://www.w3.org/2000/svg', R = 86, W = R * Math.sqrt(3), CX = 320, CY = 236;
    var svgEl = function (t, a) { var n = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { n.setAttribute(k, a[k]); }); return n; };
    var svg = svgEl('svg', { viewBox: '0 0 640 472', role: 'group', 'aria-label': 'Daena\'s ten departments' });
    var centres = [];
    [3, 4, 3].forEach(function (n, row) { for (var i = 0; i < n; i++) centres.push([CX + (i - (n - 1) / 2) * (W + 6), CY + (row - 1) * (R * 1.5 + 5)]); });
    var hex = function (r, turn) { return [0, 1, 2, 3, 4, 5].map(function (k) { var a = Math.PI / 3 * k + turn; return [r * Math.cos(a), r * Math.sin(a)]; }); };
    var pick = function (i) {
      cells.forEach(function (c, n) { c.setAttribute('aria-pressed', String(n === i)); });
      $('[data-dept-name]').textContent = names[i]; $('[data-dept-text]').textContent = texts[i];
    };
    var cells = centres.map(function (c, i) {
      var g = svgEl('g', { 'class': 'cell', role: 'button', tabindex: 0, 'aria-pressed': 'false', 'aria-label': names[i], transform: 'translate(' + c + ')' });
      g.appendChild(svgEl('path', { d: 'M' + hex(R, Math.PI / 6).map(function (p) { return p.map(function (v) { return v.toFixed(1); }); }).join('L') + 'Z' }));
      var words = names[i].replace(' & ', ' &\u00a0').split(' ');
      words.forEach(function (w, n) { var t = svgEl('text', { y: 5 + (n - (words.length - 1) / 2) * 18 }); t.textContent = w; g.appendChild(t); });
      g.addEventListener('click', function () { pick(i); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
      svg.appendChild(g); return g;
    });
    var ends = []; centres.forEach(function (c) { hex(66, Math.PI / 6).forEach(function (p) { ends.push([c[0] + p[0], c[1] + p[1]]); }); });
    var free = ends.map(function (_, i) { var a = i * 137.508 * Math.PI / 180, r = 25 * Math.sqrt(i + .5); return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; });
    var seeds = ends.map(function (e) {
      var best = 0, d = Infinity;
      free.forEach(function (f, i) { var q = Math.pow(f[0] - e[0], 2) + Math.pow(f[1] - e[1], 2); if (q < d) { d = q; best = i; } });
      var from = free.splice(best, 1)[0], dot = svgEl('circle', { 'class': 'seed', r: 3.4 });
      svg.appendChild(dot); return { from: from, to: e, dot: dot };
    });
    box.appendChild(svg); pick(0);
    var last = -1, queued = false;
    var gather = function () {
      queued = false;
      var r = box.getBoundingClientRect(), vh = window.innerHeight;
      var p = calm ? 1 : Math.min(1, Math.max(0, (vh * .8 - r.top) / (vh * .5)));
      if (p === last) return; last = p;
      var k = p * p * (3 - 2 * p);
      seeds.forEach(function (s) { s.dot.setAttribute('cx', (s.from[0] + (s.to[0] - s.from[0]) * k).toFixed(1)); s.dot.setAttribute('cy', (s.from[1] + (s.to[1] - s.from[1]) * k).toFixed(1)); });
      var o = Math.max(0, (p - .55) / .45); cells.forEach(function (c) { c.style.opacity = o; });
    };
    gather();
    if (!calm) ['scroll', 'resize'].forEach(function (ev) { window.addEventListener(ev, function () { if (!queued) { queued = true; requestAnimationFrame(gather); } }, { passive: true }); });
  }

  /* ---- Modes ---- */
  var ASKS_FROM = { unleashed: 3, balanced: 2, governed: 1 };
  $$('input[name=mode]').forEach(function (r) {
    r.addEventListener('change', function () {
      $$('[data-risk] li').forEach(function (li, i) {
        var waits = i >= ASKS_FROM[r.value];
        li.classList.toggle('waits', waits); $('b', li).textContent = waits ? 'Waits for you' : 'Goes ahead';
      });
    });
  });
})();
