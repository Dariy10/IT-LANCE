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

const ARTICLES_URL = 'data/articles.json';
const articlesList = document.querySelector('[data-articles-list]');
const articlesStatus = document.querySelector('[data-articles-status]');
const articlesRetry = document.querySelector('[data-articles-retry]');
const articleTemplate = document.querySelector('#article-card-template');

function createArticleCard(article) {
  const card = articleTemplate.content.firstElementChild.cloneNode(true);
  card.querySelector('.info-card__title').textContent = article.title;
  card.querySelector('.info-card__summary').textContent = article.summary;
  card.querySelector('.info-card__text').textContent = article.details;
  return card;
}

async function fetchArticles() {
  const response = await fetch(ARTICLES_URL);
  if (!response.ok) {
    throw new Error('Ошибка HTTP: ' + response.status);
  }
  return response.json();
}

async function loadArticles() {
  if (!articlesList || !articlesStatus || !articleTemplate) return;

  articlesList.setAttribute('aria-busy', 'true');
  articlesStatus.classList.remove('articles-state__status--error');
  articlesStatus.textContent = 'Загружаем статьи…';
  if (articlesRetry) {
    articlesRetry.hidden = true;
  }

  try {
    const articles = await fetchArticles();

    if (!Array.isArray(articles) || articles.length === 0) {
      articlesList.replaceChildren();
      articlesStatus.textContent = 'Статей пока нет.';
      return;
    }

    const cardsFragment = articles.map(createArticleCard);
    articlesList.replaceChildren(...cardsFragment);
    articlesStatus.textContent = '';
  } catch (error) {
    console.error('Не удалось загрузить статьи:', error);
    articlesList.replaceChildren();
    articlesStatus.classList.add('articles-state__status--error');
    articlesStatus.textContent = 'Не удалось загрузить статьи. Проверьте соединение или запуск через HTTP-сервер.';
    if (articlesRetry) {
      articlesRetry.hidden = false;
    }
  } finally {
    articlesList.removeAttribute('aria-busy');
  }
}

if (articlesRetry) {
  articlesRetry.addEventListener('click', loadArticles);
}

loadArticles();

const feedbackForm = document.querySelector('.feedback-form');
const feedbackResult = document.querySelector('#feedback-result');
const feedbackJsonOutput = document.querySelector('[data-feedback-json]');

function checkCustomRules(form) {
  const nameField = form.elements.name;
  const phoneField = form.elements.phone;
  const messageField = form.elements.message;
  const devicesField = form.elements.devices;
  const urgencyValue = form.elements.urgency.value;

  const isBlankName = nameField.value !== '' && nameField.value.trim() === '';
  nameField.setCustomValidity(isBlankName ? 'Имя не может состоять только из пробелов' : '');

  const phoneDigits = phoneField.value.replace(/\D/g, '');
  const isInvalidPhoneDigits = phoneField.value !== '' && (phoneDigits.length < 10 || phoneDigits.length > 15);
  phoneField.setCustomValidity(
    isInvalidPhoneDigits
      ? 'Номер телефона должен содержать от 10 до 15 цифр (сейчас ' + phoneDigits.length + ')'
      : ''
  );

  const isBlankMessage = messageField.value !== '' && messageField.value.trim() === '';
  messageField.setCustomValidity(isBlankMessage ? 'Описание задачи не может состоять только из пробелов' : '');

  const devicesCount = Number(devicesField.value);
  const isTooManyForUrgent = urgencyValue === 'urgent' && devicesField.value !== '' && devicesCount > 50;
  devicesField.setCustomValidity(
    isTooManyForUrgent
      ? 'Срочный выезд доступен для инфраструктуры до 50 устройств (сейчас ' + devicesCount + ')'
      : ''
  );
}

function getFieldErrorMessage(field) {
  const { validity } = field;
  if (validity.valid) return '';

  if (validity.valueMissing) {
    if (field.type === 'radio') {
      return 'Выберите срочность задачи';
    }
    return 'Заполните это поле';
  }

  if (validity.tooShort) {
    return 'Минимум ' + field.minLength + ' символов (сейчас ' + field.value.length + ')';
  }

  if (validity.typeMismatch && field.type === 'email') {
    return 'Введите корректный адрес электронной почты (например, name@company.ru)';
  }

  if (validity.patternMismatch && field.type === 'tel') {
    return 'Допустимы только цифры, пробелы, скобки, дефис и знак + (от 10 до 15 цифр)';
  }

  if (validity.rangeUnderflow) {
    return 'Значение должно быть не меньше ' + field.min;
  }

  if (validity.rangeOverflow) {
    return 'Значение должно быть не больше ' + field.max;
  }

  if (validity.stepMismatch) {
    return 'Введите целое число устройств';
  }

  return field.validationMessage;
}

function validateField(field, form) {
  const message = getFieldErrorMessage(field);
  const container = field.closest('[data-field]');
  const errorElement = container ? container.querySelector('[data-error]') : null;

  if (errorElement) {
    errorElement.textContent = message;
  }

  if (field.type === 'radio') {
    const radios = form.querySelectorAll('input[name="' + field.name + '"]');
    radios.forEach(function (radio) {
      if (message) {
        radio.setAttribute('aria-invalid', 'true');
      } else {
        radio.removeAttribute('aria-invalid');
      }
    });
  } else if (message) {
    field.setAttribute('aria-invalid', 'true');
  } else {
    field.removeAttribute('aria-invalid');
  }

  return message === '';
}

function validateForm(form) {
  checkCustomRules(form);
  let firstInvalid = null;
  const checkedRadioGroups = new Set();

  Array.from(form.elements).forEach(function (field) {
    if (!field.willValidate) return;

    if (field.type === 'radio') {
      if (checkedRadioGroups.has(field.name)) return;
      checkedRadioGroups.add(field.name);
    }

    const isValid = validateField(field, form);
    if (!isValid && !firstInvalid) {
      firstInvalid = field;
    }
  });

  return firstInvalid;
}

function collectFeedbackData(form) {
  const formData = new FormData(form);
  const selectedDirections = selectedCards.map(function (card) {
    const title = card.querySelector('.client-card__title');
    return title ? title.textContent.trim() : '';
  }).filter(Boolean);

  return {
    name: formData.get('name').trim(),
    phone: formData.get('phone').trim(),
    email: formData.get('email').trim(),
    devices: Number(formData.get('devices')),
    urgency: formData.get('urgency'),
    message: formData.get('message').trim(),
    selectedDirections: selectedDirections
  };
}

if (feedbackForm) {
  const revalidateOnEdit = function (event) {
    const target = event.target;
    checkCustomRules(feedbackForm);

    if (target.willValidate && target.getAttribute('aria-invalid') === 'true') {
      validateField(target, feedbackForm);
    }

    const devicesField = feedbackForm.elements.devices;
    if (target.name === 'urgency' && devicesField && devicesField.getAttribute('aria-invalid') === 'true') {
      validateField(devicesField, feedbackForm);
    }
  };

  feedbackForm.addEventListener('input', revalidateOnEdit);
  feedbackForm.addEventListener('change', revalidateOnEdit);

  feedbackForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const firstInvalid = validateForm(feedbackForm);
    if (firstInvalid) {
      if (feedbackResult) {
        feedbackResult.hidden = true;
      }
      firstInvalid.focus();
      return;
    }

    const payload = collectFeedbackData(feedbackForm);
    if (feedbackResult && feedbackJsonOutput) {
      feedbackJsonOutput.textContent = JSON.stringify(payload, null, 2);
      feedbackResult.hidden = false;
    }
  });
}