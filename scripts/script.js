'use strict';


const clientCards = document.querySelectorAll('.client-card');
const clientsStatus = document.querySelector('#clients-status');
const messageField = document.querySelector('#contact-message');

const selectedCategories = [];

function updateSelectionUI() {
  if (clientsStatus) {
    clientsStatus.textContent = 'Выбрано направлений для расчёта: ' + selectedCategories.length;
  }

  if (messageField) {
    if (selectedCategories.length > 0) {
      messageField.value = 'Интересует IT-обслуживание для: ' + selectedCategories.join(', ') + '.';
    } else {
      messageField.value = '';
    }
  }
}

clientCards.forEach(function (card) {
  const selectButton = card.querySelector('.client-card__select');
  const cardTitle = card.querySelector('.client-card__title');

  if (!selectButton || !cardTitle) {
    return;
  }

  selectButton.addEventListener('click', function () {
    const categoryName = cardTitle.textContent.trim();
    const existingIndex = selectedCategories.indexOf(categoryName);

    if (existingIndex === -1) {
      selectedCategories.push(categoryName);
      card.classList.add('client-card--selected');
      selectButton.setAttribute('aria-pressed', 'true');
      selectButton.textContent = 'Выбрано ✓';
    } else {
      selectedCategories.splice(existingIndex, 1);
      card.classList.remove('client-card--selected');
      selectButton.setAttribute('aria-pressed', 'false');
      selectButton.textContent = 'Выбрать для расчёта';
    }

    updateSelectionUI();
  });
});

const langSwitchButton = document.querySelector('.lang-switch');
const navLinks = document.querySelectorAll('.main-nav__link');
const headerCtaButton = document.querySelector('.site-header__actions .button');

let currentLang = 'ru';

const translations = {
  ru: {
    buttonLabel: 'РУС',
    ariaLabel: 'Переключить язык на английский',
    cta: 'Отправить заявку',
    nav: ['Наши услуги', 'Статьи', 'Информация', 'О нас', 'Контакты']
  },
  en: {
    buttonLabel: 'ENG',
    ariaLabel: 'Switch language to Russian',
    cta: 'Send request',
    nav: ['Our Services', 'Articles', 'Information', 'About Us', 'Contacts']
  }
};

if (langSwitchButton) {
  langSwitchButton.setAttribute('aria-pressed', 'false');

  langSwitchButton.addEventListener('click', function () {
    currentLang = currentLang === 'ru' ? 'en' : 'ru';
    const dict = translations[currentLang];

    langSwitchButton.textContent = dict.buttonLabel;
    langSwitchButton.setAttribute('aria-label', dict.ariaLabel);
    langSwitchButton.setAttribute('aria-pressed', String(currentLang === 'en'));

    if (headerCtaButton) {
      headerCtaButton.textContent = dict.cta;
    }

    navLinks.forEach(function (link, index) {
      if (dict.nav[index]) {
        link.textContent = dict.nav[index];
      }
    });
  });
}

const siteHeader = document.querySelector('.site-header');
const scrollTopButton = document.querySelector('.scroll-top');

window.addEventListener('scroll', function () {
  const isScrolled = window.scrollY > 250;

  if (siteHeader) {
    siteHeader.classList.toggle('site-header--scrolled', window.scrollY > 20);
  }

  if (scrollTopButton) {
    scrollTopButton.hidden = !isScrolled;
  }
});

if (scrollTopButton) {
  scrollTopButton.addEventListener('click', function () {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
  });
}