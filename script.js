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

  // Effetti: solo miglioramento progressivo.
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('js');

  // Entrate morbide.
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealIO.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    revealIO.observe(el);
  });
  // Sicurezza: dopo 2,5s tutto visibile comunque.
  setTimeout(function () {
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      el.classList.add('in');
    });
  }, 2500);

  // Scroll 3D leggero: tilt sulle visuali progetto + parallasse.
  var visuals = Array.prototype.slice.call(document.querySelectorAll('[data-tilt]'));
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var active = new Set();
  var ticking = false;

  var visIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) active.add(entry.target);
      else {
        active.delete(entry.target);
        entry.target.style.transform = '';
      }
    });
    requestTick();
  }, { rootMargin: '18% 0px 18% 0px' });
  visuals.forEach(function (el) { visIO.observe(el); });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var small = window.innerWidth < 760;
    var tiltAmt = small ? 0.45 : 1; // sul telefono effetti ridotti

    active.forEach(function (el) {
      var r = el.getBoundingClientRect();
      // progress: 0 quando entra dal basso, 1 quando è centrato/oltre
      var p = clamp((vh - r.top) / (vh * 0.85), 0, 1);
      var ease = 1 - Math.pow(1 - p, 3);
      var flip = el.closest('.project') && el.closest('.project').classList.contains('flip');
      var ry = (flip ? 5 : -5) * (1 - ease) * tiltAmt;
      var rx = 7 * (1 - ease) * tiltAmt;
      var ty = 34 * (1 - ease) * tiltAmt;
      var sc = 0.965 + 0.035 * ease;
      el.style.transform =
        'translateY(' + ty.toFixed(1) + 'px) rotateX(' + rx.toFixed(2) +
        'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      // parallasse interna sullo screenshot
      var img = el.querySelector('.shot img');
      if (img) {
        var center = (r.top + r.height / 2 - vh / 2) / vh; // -0.5..0.5 circa
        img.style.transform =
          'scale(1.09) translateY(' + clamp(center * -22, -16, 16).toFixed(1) + 'px)';
      }
    });

    // Parallasse hero (testo di sfondo e foto).
    var sy = window.scrollY || 0;
    if (sy < vh * 1.2) {
      parallaxEls.forEach(function (el) {
        var f = parseFloat(el.getAttribute('data-parallax')) || 0;
        el.style.transform = 'translateY(' + (sy * f).toFixed(1) + 'px)';
      });
    }
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  requestTick();
})();
