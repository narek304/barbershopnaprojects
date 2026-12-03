// =========================================
// 0. HULPFUNCTIES
// =========================================
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

// Heeft de bezoeker "minder beweging" ingesteld op zijn apparaat?
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// =========================================
// 1. SCROLLEN: navigatiebalk, hero-parallax, onderbalk
// =========================================
const navbar = $('#navbar');
const heroMedia = $('#heroMedia');
const mobileBar = $('#mobileBar');
let ticking = false;

function onScroll() {
  const y = window.scrollY;

  // Achtergrond van de navigatiebalk
  navbar.classList.toggle('scrolled', y > 50);

  // Vaste onderbalk op mobiel pas tonen na wat scrollen
  mobileBar.classList.toggle('show', y > 500);

  // Subtiel parallax-effect op de hero-foto
  if (heroMedia && !reduceMotion && y < window.innerHeight * 1.2) {
    heroMedia.style.transform = 'translate3d(0,' + (y * 0.15) + 'px,0)';
  }

  ticking = false;
}

window.addEventListener('scroll', function () {
  if (!ticking) {
    requestAnimationFrame(onScroll);
    ticking = true;
  }
}, { passive: true });

onScroll();

// =========================================
// 2. MOBIEL MENU (hamburger)
// =========================================
const hamburger = $('#hamburger');
const nav = $('#nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  hamburger.classList.toggle('active', open);
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
  document.body.classList.toggle('menu-open', open);
}

hamburger.addEventListener('click', function () {
  setMenu(!nav.classList.contains('open'));
});

// Menu sluiten als je op een link klikt
$$('.nav-link').forEach(function (link) {
  link.addEventListener('click', function () {
    setMenu(false);
  });
});

// Menu sluiten als het scherm breder wordt
window.addEventListener('resize', function () {
  if (window.innerWidth > 960) {
    setMenu(false);
  }
});

// =========================================
// 3. ACTIEVE MENU-LINK (markeert de sectie waar je bent)
// =========================================
const navLinks = $$('.nav-link');

const spy = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      navLinks.forEach(function (link) {
        link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
      });
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });

$$('main section[id]').forEach(function (section) {
  spy.observe(section);
});

// =========================================
// 4. SCROLL-ANIMATIES
// =========================================
const revealElements = $$('.reveal');

// Geef elementen die naast elkaar staan een kleine vertraging
revealElements.forEach(function (el) {
  const siblings = Array.from(el.parentElement.children).filter(function (child) {
    return child.classList.contains('reveal');
  });
  el.style.setProperty('--d', siblings.indexOf(el) * 0.1 + 's');
});

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealElements.forEach(function (el) {
    el.classList.add('visible');
  });
} else {
  const revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target); // maar één keer animeren
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealElements.forEach(function (el) {
    revealObserver.observe(el);
  });
}

// =========================================
// 5. TELLERS (cijfers tellen op bij scrollen)
// =========================================
const counters = $$('.count');

function animateCounter(el) {
  const target = Number(el.dataset.target);
  const suffix = el.dataset.suffix || '';
  const duration = 1600;
  const start = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // vertraagt aan het einde
    el.textContent = Math.round(target * eased) + suffix;
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

if (!reduceMotion && 'IntersectionObserver' in window) {
  const counterObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  counters.forEach(function (el) {
    counterObserver.observe(el);
  });
}

// =========================================
// 6. AFSPRAAK-POPUP (MODAL)
// =========================================
const modal = $('#bookingModal');
const closeBtn = $('#closeModal');
const bookingForm = $('#bookingForm');
const formMessage = $('#formMessage');
const treatmentSelect = $('#treatment');
const dateInput = $('#date');
let lastFocused = null;
let closeTimer = null;

function openModal(treatment) {
  lastFocused = document.activeElement;
  clearTimeout(closeTimer);

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  formMessage.textContent = '';
  formMessage.classList.remove('error');

  // Als de knop een behandeling heeft, vul die alvast in
  if (treatment) {
    treatmentSelect.value = treatment;
  }

  // Zet de cursor in het eerste veld
  setTimeout(function () {
    $('#name').focus();
  }, 80);
}

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  if (lastFocused) {
    lastFocused.focus();
  }
}

// Alle knoppen met de class "open-booking" openen de popup
$$('.open-booking').forEach(function (button) {
  button.addEventListener('click', function () {
    setMenu(false);
    openModal(button.dataset.treatment);
  });
});

closeBtn.addEventListener('click', closeModal);

// Sluiten door buiten de popup te klikken
modal.addEventListener('click', function (event) {
  if (event.target === modal) {
    closeModal();
  }
});

// Toetsenbord binnen de popup houden (Tab blijft in de popup)
modal.addEventListener('keydown', function (event) {
  if (event.key !== 'Tab') return;

  const focusable = $$('button, input, select, a[href]', modal).filter(function (el) {
    return !el.disabled && el.offsetParent !== null;
  });
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

// Voorkom dat je een datum in het verleden kiest
const today = new Date();
const yyyy = today.getFullYear();
const mm = String(today.getMonth() + 1).padStart(2, '0');
const dd = String(today.getDate()).padStart(2, '0');
dateInput.min = yyyy + '-' + mm + '-' + dd;

// Formulier verwerken (er wordt niets echt verstuurd, dit is een oefenwebsite)
bookingForm.addEventListener('submit', function (event) {
  event.preventDefault();

  const name = $('#name').value.trim();
  const treatment = treatmentSelect.value;

  // Controleer of de gekozen dag een openingsdag is
  const chosenDay = new Date(dateInput.value + 'T12:00:00').getDay();
  const dayRow = $('.hours-table tr[data-day="' + chosenDay + '"]');

  if (dayRow && !dayRow.dataset.open) {
    formMessage.classList.add('error');
    formMessage.textContent = 'Op maandag en zondag zijn we gesloten. Kies een andere dag.';
    return;
  }

  formMessage.classList.remove('error');
  formMessage.textContent =
    'Bedankt ' + name + '! Je afspraak voor "' + treatment + '" is ontvangen.';

  bookingForm.reset();

  // Popup na 3 seconden automatisch sluiten
  closeTimer = setTimeout(closeModal, 3000);
});

// =========================================
// 7. OPENINGSTIJDEN: vandaag markeren + "nu open/gesloten"
// =========================================
const openStatus = $('#openStatus');

function timeToMinutes(time) {
  const parts = time.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function updateHours() {
  const now = new Date();
  const currentDay = now.getDay(); // 0 = zondag, 1 = maandag, ...
  const row = $('.hours-table tr[data-day="' + currentDay + '"]');

  // Rij van vandaag markeren
  $$('.hours-table tr').forEach(function (r) {
    r.classList.toggle('today', r === row);
  });

  if (!row || !openStatus) return;

  const text = $('.status-text', openStatus);
  const open = row.dataset.open;
  const close = row.dataset.close;
  const minutes = now.getHours() * 60 + now.getMinutes();

  openStatus.classList.remove('is-open', 'is-closed');

  if (!open) {
    openStatus.classList.add('is-closed');
    text.textContent = 'Vandaag gesloten';
  } else if (minutes >= timeToMinutes(open) && minutes < timeToMinutes(close)) {
    openStatus.classList.add('is-open');
    text.textContent = 'Nu geopend \u00B7 tot ' + close;
  } else if (minutes < timeToMinutes(open)) {
    openStatus.classList.add('is-closed');
    text.textContent = 'Gesloten \u00B7 opent om ' + open;
  } else {
    openStatus.classList.add('is-closed');
    text.textContent = 'Nu gesloten';
  }
}

updateHours();
setInterval(updateHours, 60000); // elke minuut bijwerken

// =========================================
// 8. LIGHTBOX (galerijfoto's vergroten)
// =========================================
const lightbox = $('#lightbox');
const lightboxImg = $('#lightboxImg');
const lightboxCaption = $('#lightboxCaption');
const lightboxClose = $('#lightboxClose');

function openLightbox(item) {
  const img = $('img', item);
  if (!img) return; // geen foto beschikbaar, dus niets vergroten

  lightboxImg.src = img.currentSrc || img.src;
  lightboxImg.alt = img.alt;
  lightboxCaption.textContent = $('figcaption', item).textContent;

  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.classList.add('lightbox-open');
  lightboxClose.focus();
}

function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lightbox-open');
}

$$('.gallery-item').forEach(function (item) {
  item.addEventListener('click', function () {
    openLightbox(item);
  });

  // Ook bruikbaar met het toetsenbord
  item.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openLightbox(item);
    }
  });
});

lightboxClose.addEventListener('click', closeLightbox);

lightbox.addEventListener('click', function (event) {
  if (event.target === lightbox) {
    closeLightbox();
  }
});

// =========================================
// 9. ESCAPE-TOETS: sluit wat er open staat
// =========================================
document.addEventListener('keydown', function (event) {
  if (event.key !== 'Escape') return;

  if (lightbox.classList.contains('open')) {
    closeLightbox();
  } else if (modal.classList.contains('open')) {
    closeModal();
  } else if (nav.classList.contains('open')) {
    setMenu(false);
  }
});

// =========================================
// 10. FOOTER: jaartal automatisch bijwerken
// =========================================
$('#year').textContent = new Date().getFullYear();