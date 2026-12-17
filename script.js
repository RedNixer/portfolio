(function () {
  'use strict';

  // Menu sul telefono.
  var menuBtn = document.getElementById('menu-btn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    var closeMenu = function () {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  // Scrollytelling 3D: solo miglioramento progressivo.
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js');

  // Entrate morbide, con rete di sicurezza.
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealIO.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { revealIO.observe(el); });
  setTimeout(function () {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
  }, 2500);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function list(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  var projects = list('.project');
  var results = list('.results p');
  var parallaxEls = list('[data-parallax]');
  var term = document.getElementById('term3d');
  var progress = document.getElementById('scroll-progress');
  var tplScroll = document.getElementById('tpl-scroll');
  var tplStrip = document.getElementById('tpl-strip');
  var ticking = false;

  // Galleria template: su PC/tablet lo scroll verticale la muove in
  // orizzontale (sezione sticky); su telefono resta lo swipe nativo.
  function layoutTpl() {
    if (!tplScroll || !tplStrip) return;
    if (window.innerWidth < 760) { tplScroll.style.height = ''; tplStrip.style.transform = ''; return; }
    var travel = Math.max(0, tplStrip.scrollWidth - tplScroll.clientWidth);
    tplScroll.style.height = (tplStrip.offsetHeight + travel) + 'px';
  }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var small = window.innerWidth < 760;
    var amt = small ? 0.62 : 1; // telefono: ridotti rispetto a PC, ma spinti
    var sy = window.scrollY || 0;

    // Barra di avanzamento lettura.
    if (progress) {
      var max = document.documentElement.scrollHeight - vh;
      progress.style.width = (max > 0 ? clamp(sy / max, 0, 1) * 100 : 0) + '%';
    }

    // Logo terminale 3D: giro ampio e continuo con lo scroll della hero,
    // strati profondi e ombra dinamica che segue la rotazione.
    if (term) {
      var hp = clamp(sy / (vh * 0.75), 0, 1);
      var ry = (-58 + hp * 176) * (small ? 0.72 : 1);
      var rx = (20 - hp * 34) * (small ? 0.72 : 1);
      term.style.transform = 'translateY(' + (hp * -26 * amt).toFixed(1) +
        'px) rotateY(' + ry.toFixed(1) + 'deg) rotateX(' + rx.toFixed(1) +
        'deg) scale(' + (1 + Math.sin(hp * Math.PI) * 0.16).toFixed(3) + ')';
      term.style.filter = 'drop-shadow(' + (Math.sin(ry * Math.PI / 180) * -22).toFixed(1) +
        'px ' + (18 + hp * 22).toFixed(1) + 'px 18px rgba(29,26,22,.38))';
    }

    // Parallasse hero a velocità diverse: scritta, foto, titolo, numeri.
    if (sy < vh * 1.2) {
      parallaxEls.forEach(function (el) {
        var f = parseFloat(el.getAttribute('data-parallax')) || 0;
        el.style.transform = 'translateY(' + (sy * f * amt).toFixed(1) + 'px)';
      });
      var h1 = document.querySelector('.hero h1');
      if (h1) h1.style.transform = 'translateY(' + (sy * -0.07 * amt).toFixed(1) + 'px)';
      var stats = document.querySelector('.stats');
      if (stats) stats.style.transform = 'translateY(' + (sy * 0.1 * amt).toFixed(1) + 'px)';
    }

    // Viaggio nei progetti: continuo, legato al centro del viewport.
    projects.forEach(function (proj) {
      var r = proj.getBoundingClientRect();
      if (r.bottom < -vh * 0.4 || r.top > vh * 1.4) return;
      var p = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1, 1); // 1 sotto, 0 centro, -1 sopra
      var a = Math.abs(p);
      var flip = proj.classList.contains('flip') ? 1 : -1;
      var visual = proj.querySelector('.visual');
      var text = proj.querySelector('.project-text');
      if (visual) {
        visual.style.transform =
          'translateY(' + (p * 86 * amt).toFixed(1) + 'px) translateZ(' +
          (-a * 170 * amt).toFixed(1) + 'px) rotateX(' +
          (p * 17 * amt).toFixed(2) + 'deg) rotateY(' +
          (flip * p * 26 * amt).toFixed(2) + 'deg) rotateZ(' +
          (flip * p * 2.2 * amt).toFixed(2) + 'deg) scale(' +
          (1 - a * 0.15).toFixed(3) + ')';
        visual.style.opacity = (1 - a * 0.45).toFixed(3);
      }
      if (text) {
        // Testo in controfase evidente rispetto all'immagine.
        text.style.transform = 'translateY(' + (-p * 42 * amt).toFixed(1) +
          'px) translateX(' + (flip * -p * 18 * amt).toFixed(1) +
          'px) scale(' + (1 - a * 0.05).toFixed(3) + ')';
        text.style.opacity = (1 - a * 0.35).toFixed(3);
        var num = text.querySelector('.num');
        if (num) {
          num.style.transform = 'translateY(' + (-p * 74 * amt).toFixed(1) +
            'px) scale(' + (1 + a * 1.5).toFixed(3) + ')';
          num.style.opacity = (0.35 + a * 0.65).toFixed(3);
        }
      }
    });

    // Risultati kickboxing in primo piano.
    results.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1, 1);
      var a = Math.abs(p);
      el.style.transform = 'translateY(' + (p * 58 * amt).toFixed(1) +
        'px) translateZ(' + ((1 - a) * 90 * amt).toFixed(1) +
        'px) rotateX(' + (p * 11 * amt).toFixed(2) +
        'deg) scale(' + (1.14 - a * 0.24).toFixed(3) + ')';
      el.style.opacity = (1 - a * 0.42).toFixed(3);
    });

    // Template: traslazione orizzontale guidata dallo scroll (solo >=760px).
    if (tplScroll && tplStrip && window.innerWidth >= 760) {
      var travel = Math.max(0, tplStrip.scrollWidth - tplScroll.clientWidth);
      var rect = tplScroll.getBoundingClientRect();
      var span = Math.max(1, tplScroll.offsetHeight - tplStrip.offsetHeight);
      var tp = clamp((76 - rect.top) / span, 0, 1);
      tplStrip.style.transform = 'translateX(' + (-travel * tp).toFixed(1) + 'px)';
    }

    // Anteprime galleria in 3D secondo la posizione (PC pinnata e swipe mobile).
    if (tplStrip) {
      var vw = window.innerWidth;
      list('.tpl').forEach(function (card) {
        var cr = card.getBoundingClientRect();
        if (cr.right < -80 || cr.left > vw + 80) return;
        var d = clamp(((cr.left + cr.width / 2) - vw / 2) / (vw / 2), -1, 1);
        var ad = Math.abs(d);
        card.style.transform = 'translateY(' + (ad * 26 * amt).toFixed(1) +
          'px) translateZ(' + (-ad * 150 * amt).toFixed(1) +
          'px) rotateY(' + (-d * 21 * amt).toFixed(2) +
          'deg) scale(' + (1 - ad * 0.13).toFixed(3) + ')';
        card.style.opacity = (1 - ad * 0.3).toFixed(3);
      });
    }

    // Contatti: email che sale in primo piano.
    var mail = document.querySelector('.mail a');
    if (mail) {
      var mr = mail.getBoundingClientRect();
      if (mr.bottom > 0 && mr.top < vh) {
        var mp = clamp(((mr.top + mr.height / 2) - vh / 2) / vh, -1, 1);
        var ma = Math.abs(mp);
        mail.style.transform = 'translateY(' + (mp * 40 * amt).toFixed(1) +
          'px) scale(' + (1.07 - ma * 0.13).toFixed(3) + ')';
        mail.style.opacity = (1 - ma * 0.35).toFixed(3);
      }
    }
  }

  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', requestTick, { passive: true });
  if (tplStrip) tplStrip.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', function () { layoutTpl(); requestTick(); });
  window.addEventListener('load', function () { layoutTpl(); requestTick(); });
  layoutTpl();
  requestTick();
})();
