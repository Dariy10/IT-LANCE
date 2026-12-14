// === Практика №6: Загрузка статей из JSON через fetch ===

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

// === Практика №6: Валидация формы обратной связи и сбор данных ===

const feedbackForm = document.querySelector('.feedback-form');
const feedbackResult = document.querySelector('#feedback-result');
const feedbackJsonOutput = document.querySelector('[data-feedback-json]');

function checkCustomRules(form) {
  const nameField = form.elements.name;
  const messageField = form.elements.message;
  const devicesField = form.elements.devices;
  const urgencyValue = form.elements.urgency.value;

  const isBlankName = nameField.value !== '' && nameField.value.trim() === '';
  nameField.setCustomValidity(isBlankName ? 'Имя не может состоять только из пробелов' : '');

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
    return 'Введите корректный номер телефона (10–18 символов: цифры, пробелы, скобки, дефис)';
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
  const selectedDirections = Array.from(document.querySelectorAll('.client-card--selected .client-card__title'))
    .map(function (title) {
      return title.textContent.trim();
    });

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