(function () {
  document.documentElement.classList.add('js');

  // Menu sul telefono
  var menuBtn = document.getElementById('menu-btn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal leggero: il contenuto resta visibile anche senza JS
  var revealEls = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  // Anteprima fotografica che segue il cursore sulle righe dei lavori (solo PC)
  var preview = document.getElementById('work-preview');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (preview && fine && !reduced) {
    var img = preview.querySelector('img');
    var rows = document.querySelectorAll('.work-row[data-img]');
    rows.forEach(function (row) {
      var pre = new Image();
      pre.src = row.dataset.img;
      row.addEventListener('mouseenter', function () {
        img.src = row.dataset.img;
        preview.classList.add('on');
      });
      row.addEventListener('mouseleave', function () {
        preview.classList.remove('on');
      });
    });
    document.addEventListener('mousemove', function (e) {
      var w = 340, h = 240;
      var x = Math.min(e.clientX + 28, window.innerWidth - w - 16);
      var y = Math.max(16, Math.min(e.clientY - h / 2, window.innerHeight - h - 16));
      preview.style.left = x + 'px';
      preview.style.top = y + 'px';
    });
  }
})();
