'use strict';

const cards = document.querySelectorAll('.client-card');
const clientsStatus = document.querySelector('#clients-status');
const selectedCards = [];

function renderSelection() {
  cards.forEach(function (card) {
    const button = card.querySelector('.client-card__select');
    if (!button) return;

    const isSelected = selectedCards.includes(card);
    card.classList.toggle('client-card--selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });

  if (clientsStatus) {
    clientsStatus.textContent = 'Выбрано направлений: ' + selectedCards.length;
  }
}

cards.forEach(function (card) {
  const button = card.querySelector('.client-card__select');
  if (!button) return;

  const title = card.querySelector('.client-card__title');
  if (title) {
    button.setAttribute('aria-label', 'Выбрать направление: ' + title.textContent.trim());
  }

  button.hidden = false;
  button.addEventListener('click', function () {
    const index = selectedCards.indexOf(card);

    if (index === -1) {
      selectedCards.push(card);
    } else {
      selectedCards.splice(index, 1);
    }

    renderSelection();
  });
});

if (clientsStatus) {
  clientsStatus.hidden = false;
}
renderSelection();

const siteHeader = document.querySelector('.site-header');
const scrollTopButton = document.querySelector('.scroll-top');

function updateScroll() {
  if (siteHeader) {
    siteHeader.classList.toggle('site-header--scrolled', window.scrollY > 20);
  }

  if (scrollTopButton) {
    scrollTopButton.hidden = window.scrollY <= 250;
  }
}

function updateHeaderHeight() {
  if (siteHeader) {
    document.documentElement.style.setProperty('--header-height', siteHeader.offsetHeight + 12 + 'px');
  }
}

window.addEventListener('scroll', updateScroll);
window.addEventListener('resize', updateHeaderHeight);
window.addEventListener('load', updateHeaderHeight);
updateScroll();
updateHeaderHeight();

if (scrollTopButton) {
  scrollTopButton.addEventListener('click', function () {
    const logo = document.querySelector('.site-header__logo');
    if (logo) {
      logo.focus({ preventScroll: true });
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
}
