// Menu sul telefono
var menuBtn = document.getElementById('menu-btn');
var nav = document.getElementById('nav');

if (menuBtn && nav) {
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

// Parole che ruotano nel titolo
var words = ['siti web', 'applicazioni PHP', 'dashboard', 'bot e automazioni'];
var typed = document.getElementById('typed');

if (typed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  var wordIndex = 0;
  var charIndex = words[0].length;
  var deleting = true;

  function tick() {
    if (deleting) {
      charIndex--;
      if (charIndex === 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
      }
    } else {
      charIndex++;
      if (charIndex === words[wordIndex].length) {
        deleting = true;
        typed.textContent = words[wordIndex];
        setTimeout(tick, 2200);
        return;
      }
    }
    typed.textContent = words[wordIndex].slice(0, charIndex);
    setTimeout(tick, deleting ? 35 : 70);
  }

  setTimeout(tick, 2200);
}
