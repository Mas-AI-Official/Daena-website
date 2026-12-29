/* Every page: navbar, Daena's avatar and chat, the demo form. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var home = $('#story') ? '' : 'index.html';

  /* Navbar */
  var header = $('#siteHeader'), burger = $('#navBurger'), menu = $('#mobileNav');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 60); }
  function setMenu(open) {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  if (header) {
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('#siteHeader')) setMenu(false); });
  }

  /* Avatar and chat. The answers are written by us and picked by keyword: no model runs on this page,
     and nothing typed here leaves the browser. */
  var ANSWERS = [
    [/\b(price|pricing|cost|free|pay|plan)\b/i, 'Pricing isn\'t public yet. Tell us what you\'d use me for and we\'ll talk it through on a call. <a href="' + home + '#demo">Ask for a demo</a>'],
    [/\b(download|install|try|sign ?up|access|demo|call|start)\b/i, 'There\'s no public download yet. We show me on a call, on a job you bring. <a href="' + home + '#demo">Ask for a demo</a>'],
    [/\b(models?|gpt|openai|claude|anthropic|gemini|groq|llama|ollama|local|provider|keys?|codex)\b/i, 'I can use a model on your own computer, a provider through your own key, or a plan you already pay for, such as Claude Code, Codex or Gemini CLI. <a href="' + home + '#models">See the list</a>'],
    [/\b(ask|approve|approval|permission|safe|safety|control|rules?|governance|mode|modes|unleashed|balanced|governed)\b/i, 'You set how often I ask: Unleashed, Balanced or Governed. In all three, anything that can\'t be undone waits for your yes. <a href="' + home + '#modes">Compare them</a>'],
    [/\b(klyntar|security|leak|leaks|scan|vulnerab\w*)\b/i, 'Klyntar is my security side. I check a folder, repository or website you\'ve declared for exposed keys, risky code and weak settings. I never scan anything you haven\'t declared. <a href="' + home + '#limits">More</a>'],
    [/\b(memory|remember|forget|nbmf)\b/i, 'My memory has five levels, from 30 minutes to permanent. New facts fade unless they earn a move up, and each move is recorded with a reason. <a href="' + home + '#does">See the levels</a>'],
    [/\b(departments?|agents?|philattice|sunflower|teams?)\b/i, 'I have ten departments, from Engineering to Legal. Each is a room with its own brief and six roles. <a href="' + home + '#departments">See them</a>'],
    [/\b(skills?|slash)\b/i, 'I come with around 200 skills. Type a slash and the skill\'s name in the app to use one. <a href="docs.html#skills">Read how</a>'],
    [/\b(who|made|founder|company|mas-ai|masoud|origin|why)\b/i, 'I\'m made by MAS-AI Technologies in Richmond Hill, Ontario, founded by Masoud Masoori. <a href="origin.html">Read why he built me twice</a>'],
    [/\b(what|do|does|help|can)\b/i, 'I read files, search, write, edit code and run commands, on the AI models you choose. You see each step, and I stop before anything you can\'t undo. <a href="' + home + '#story">Follow one job</a>'],
    [/\b(hi|hello|hey|salam)\b/i, 'Hi. What would you like to know about me?']
  ];
  var FALLBACK = 'I only have written answers on this page, and I don\'t have one for that. Ask Masoud: <a href="mailto:masoud.masoori@mas-ai.co">masoud.masoori@mas-ai.co</a>';
  var ASKS = ['What can you do?', 'Which models?', 'When do you ask me?', 'How do I try you?'];

  if (!document.body.hasAttribute('data-no-avatar')) {
    var shell = document.createElement('div');
    shell.innerHTML =
      '<div class="welcome-toast" id="wToast"><img src="assets/img/daena-nobg.png" alt=""><div class="txt"><strong>Daena</strong><br>Ask me anything about how I work.</div><button class="x" type="button" aria-label="Close message">&times;</button></div>' +
      '<div class="avatar-wrap" id="avatarWrap"><button class="avatar-btn" id="avatarBtn" type="button" aria-label="Chat with Daena" aria-expanded="false" aria-controls="chatPanel"><img src="assets/img/daena-nobg.png" alt=""></button></div>' +
      '<div class="chat-panel" id="chatPanel" role="dialog" aria-label="Chat with Daena">' +
      '<div class="chat-head"><img src="assets/img/daena-nobg.png" alt=""><div><div class="name">Daena</div><div class="status">Written answers, not the live app</div></div><button class="chat-close" id="chatClose" type="button" aria-label="Close chat">&times;</button></div>' +
      '<div class="chat-msgs" id="chatMsgs" aria-live="polite"></div>' +
      '<div class="chat-qbtns">' + ASKS.map(function (q) { return '<button class="chat-qbtn" type="button">' + q + '</button>'; }).join('') + '</div>' +
      '<form class="chat-input"><input id="chatIn" type="text" placeholder="Ask about Daena" aria-label="Your question" autocomplete="off"><button id="chatSend" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></div>';
    while (shell.firstChild) document.body.appendChild(shell.firstChild);

    var panel = $('#chatPanel'), btn = $('#avatarBtn'), msgs = $('#chatMsgs'), input = $('#chatIn'), toast = $('#wToast');
    var say = function (text, bot) {
      var d = document.createElement('div');
      d.className = 'chat-msg ' + (bot ? 'bot' : 'user');
      if (bot) d.innerHTML = text; else d.textContent = text;
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
    };
    var ask = function (q) {
      say(q, false);
      var hit = ANSWERS.filter(function (a) { return a[0].test(q); })[0];
      setTimeout(function () { say(hit ? hit[1] : FALLBACK, true); }, 260);
    };
    var setChat = function (open) {
      panel.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      toast.style.display = 'none';
      if (open) {
        if (!msgs.children.length) say('Hi, I\'m <strong>Daena</strong>. Ask me how I work, which models I use, or when I stop and check with you.', true);
        input.focus({ preventScroll: true });
      } else (document.body.classList.contains('at-start') ? $('.desk-daena') : btn).focus({ preventScroll: true });
    };
    btn.addEventListener('click', function () { setChat(!panel.classList.contains('open')); });
    /* On the first screen of the home page the big Daena is the chat button. The small one takes over after it. */
    var big = $('.desk-daena');
    if (big) {
      big.addEventListener('click', function () { setChat(!panel.classList.contains('open')); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { document.body.classList.toggle('at-start', es[es.length - 1].isIntersecting); }, { rootMargin: '-90px 0px 0px 0px' }).observe(big);
    }
    $('#chatClose').addEventListener('click', function () { setChat(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (panel.classList.contains('open')) setChat(false);
      if (menu && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    msgs.addEventListener('click', function (e) { if (e.target.closest('a[href*="#"]') && window.innerWidth < 769) setChat(false); });
    $('.chat-qbtns', panel).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ask(b.textContent); });
    $('.chat-input', panel).addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (q) { ask(q); input.value = ''; }
    });
    $('.x', toast).addEventListener('click', function () { toast.style.display = 'none'; });
    var greeted = false;
    try { greeted = !!sessionStorage.getItem('daena:greeted'); sessionStorage.setItem('daena:greeted', '1'); } catch (e) { /* private mode */ }
    if (!greeted) setTimeout(function greet() {
      if (panel.classList.contains('open') || msgs.children.length) return;
      if (document.body.classList.contains('at-start')) { setTimeout(greet, 2500); return; }
      toast.style.display = 'flex';
      setTimeout(function () { toast.style.display = 'none'; }, 9000);
    }, 6000);
  }

  /* Demo form. It says "sent" only when the mail service confirms it. */
  var form = $('#demoForm');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var said = $('.form-said', form), send = $('button[type=submit]', form), bad = form.querySelector(':invalid');
    said.className = 'form-said';
    if (bad) {
      said.classList.add('no');
      said.textContent = bad.type === 'email' && bad.value ? 'That email address doesn\'t look complete.' : 'Please fill in your name, your email and the job.';
      bad.focus();
      return;
    }
    var data = Object.fromEntries(new FormData(form));
    send.disabled = true; send.textContent = 'Sending';
    fetch('https://formsubmit.co/ajax/masoud.masoori@mas-ai.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.assign({ _subject: 'Daena demo request: ' + data.name, _template: 'table' }, data))
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || String(j.success) !== 'true') throw new Error('not accepted'); }); })
      .then(function () { said.classList.add('ok'); said.textContent = 'Sent. Masoud will write back to ' + data.email + '.'; form.reset(); })
      .catch(function () {
        said.classList.add('no');
        said.textContent = 'That didn\'t go through. ';
        var a = document.createElement('a');
        a.href = 'mailto:masoud.masoori@mas-ai.co?subject=' + encodeURIComponent('Daena demo request') + '&body=' + encodeURIComponent(data.message + '\n\n' + data.name + (data.company ? ', ' + data.company : ''));
        a.textContent = 'Send it from your own email instead.';
        said.appendChild(a);
      })
      .then(function () { send.disabled = false; send.textContent = 'Ask for a demo'; });
  });

  /* Docs: mark the section being read */
  var docNav = $('.docs-nav');
  if (docNav && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        docNav.querySelectorAll('a').forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    document.querySelectorAll('.docs section[id]').forEach(function (s) { io.observe(s); });
  }
})();
