(function () {
  var btn = document.getElementById('menu-btn');
  var nav = document.getElementById('nav');
  function closeNav() {
    if (!nav || !btn) return;
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        closeNav();
        btn.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !e.target.closest('.top')) closeNav();
    });
  }

  // "Adesso siamo aperti / chiusi" in base agli orari della lista
  var stato = document.getElementById('stato');
  var rows = document.querySelectorAll('#hours li');
  if (stato && rows.length) {
    var now = new Date();
    var day = now.getDay();
    var min = now.getHours() * 60 + now.getMinutes();
    var open = false;
    rows.forEach(function (li) {
      var days = li.dataset.days.split(',').map(Number);
      if (days.indexOf(day) < 0 || !li.dataset.open) return;
      li.dataset.open.split(',').forEach(function (range) {
        var p = range.split('-').map(function (t) {
          var x = t.split(':');
          return Number(x[0]) * 60 + Number(x[1]);
        });
        if (min >= p[0] && min < p[1]) open = true;
      });
    });
    stato.textContent = open
      ? (stato.dataset.si || 'Adesso siamo aperti.')
      : (stato.dataset.no || 'Adesso siamo chiusi.');
    stato.classList.toggle('open', open);
    stato.classList.toggle('closed', !open);
  }
})();
