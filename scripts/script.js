'use strict';

// === Практика №5 / №7: Одиночный выбор направления в блоке «Для кого» ===

const cards = document.querySelectorAll('.client-card');
const clientsStatus = document.querySelector('#clients-status');
const directionError = document.querySelector('[data-direction-error]');
let selectedCard = null;

function clearDirectionError() {
  if (directionError) {
    directionError.textContent = '';
  }

  cards.forEach(function (card) {
    const button = card.querySelector('.client-card__select');
    if (button) {
      button.removeAttribute('aria-invalid');
    }
  });
}

function renderSelection() {
  cards.forEach(function (card) {
    const button = card.querySelector('.client-card__select');
    if (!button) return;

    const isSelected = selectedCard === card;
    card.classList.toggle('client-card--selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });

  if (clientsStatus) {
    if (selectedCard) {
      const title = selectedCard.querySelector('.client-card__title');
      const label = title ? title.textContent.trim() : '';
      clientsStatus.textContent = label
        ? 'Выбрано направлений: 1 (' + label + ')'
        : 'Выбрано направлений: 1';
    } else {
      clientsStatus.textContent = 'Выбрано направлений: 0';
    }
  }
}

cards.forEach(function (card) {
  const button = card.querySelector('.client-card__select');
  if (!button) return;

  const title = card.querySelector('.client-card__title');
  if (title) {
    button.setAttribute('aria-label', 'Выбрать направление: ' + title.textContent.trim());
  }

  if (directionError && directionError.id) {
    button.setAttribute('aria-describedby', directionError.id);
  }

  button.hidden = false;
  button.addEventListener('click', function () {
    selectedCard = selectedCard === card ? null : card;
    clearDirectionError();
    renderSelection();
  });
});

if (clientsStatus) {
  clientsStatus.hidden = false;
}
renderSelection();

// === Практика №5: Фиксация шапки и кнопка возврата «Наверх» ===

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

// === Элементы формы обратной связи (объявляем выше, чтобы очищать при выходе) ===

const feedbackForm = document.querySelector('.feedback-form');
const feedbackResult = document.querySelector('#feedback-result');
const feedbackJsonOutput = document.querySelector('[data-feedback-json]');
const feedbackStatus = document.querySelector('[data-feedback-status]');
const feedbackSubmitBtn = feedbackForm ? feedbackForm.querySelector('.feedback-form__submit') : null;
let isSubmittingFeedback = false;

// === Практика №8: Серверная сессия, вход, регистрация, выход и CSRF ===

const SESSION_URL = 'api/session.php';
const LOGOUT_URL = 'api/logout.php';

let currentUser = null;
let csrfToken = '';
let isSessionLoading = false;
let isLoggingOut = false;
let isSubmittingLogin = false;
let isSubmittingRegister = false;
let lastDialogTrigger = null;

const accountNameEl = document.querySelector('[data-account-name]');
const authOpenBtn = document.querySelector('[data-auth-open]');
const logoutBtn = document.querySelector('[data-logout-btn]');
const feedbackAuthBar = document.querySelector('[data-feedback-auth-bar]');
const feedbackAuthText = document.querySelector('[data-feedback-auth-text]');
const feedbackAuthBtn = document.querySelector('[data-feedback-auth-btn]');

const authDialog = document.querySelector('#auth-dialog');
const authCloseBtn = document.querySelector('[data-auth-close]');
const authTabs = document.querySelectorAll('[data-auth-tab]');
const authSwitchBtns = document.querySelectorAll('[data-auth-switch]');
const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');
const loginStatus = document.querySelector('[data-login-status]');
const registerStatus = document.querySelector('[data-register-status]');

function setFieldError(form, fieldName, message) {
  const field = form.elements[fieldName];
  if (!field) return null;

  const targetField = field instanceof RadioNodeList ? field[0] : field;
  if (!targetField) return null;

  const container = targetField.closest('[data-field]');
  const errorEl = container ? container.querySelector('[data-error]') : null;
  if (errorEl) {
    errorEl.textContent = message;
  }

  if (field instanceof RadioNodeList) {
    Array.from(field).forEach(function (radio) {
      if (message) {
        radio.setAttribute('aria-invalid', 'true');
      } else {
        radio.removeAttribute('aria-invalid');
      }
    });
  } else if (message) {
    targetField.setAttribute('aria-invalid', 'true');
  } else {
    targetField.removeAttribute('aria-invalid');
  }

  return targetField;
}

function clearFormErrors(form) {
  if (!form) return;
  form.querySelectorAll('[data-error]').forEach(function (el) {
    el.textContent = '';
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) {
    el.removeAttribute('aria-invalid');
  });
}

function setStatusMessage(el, text, isError) {
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('auth-form__status--error', Boolean(isError));
}

function renderAuthState() {
  const loggedIn = currentUser !== null;

  if (accountNameEl) {
    accountNameEl.hidden = !loggedIn;
    accountNameEl.textContent = loggedIn ? currentUser.name : '';
  }

  if (logoutBtn) {
    logoutBtn.hidden = !loggedIn;
  }

  if (authOpenBtn) {
    authOpenBtn.hidden = loggedIn;
  }

  if (feedbackAuthBar && feedbackAuthText) {
    feedbackAuthBar.classList.toggle('feedback-auth-bar--guest', !loggedIn);

    if (loggedIn) {
      feedbackAuthText.textContent =
        'Вы вошли как ' + currentUser.name + '. Заявка будет привязана к вашему аккаунту.';
      if (feedbackAuthBtn) {
        feedbackAuthBtn.hidden = true;
      }
    } else {
      feedbackAuthText.textContent =
        'Отправка заявки доступна только после входа в аккаунт.';
      if (feedbackAuthBtn) {
        feedbackAuthBtn.hidden = false;
      }
    }
  }
}

async function loadSession() {
  if (isSessionLoading) return;
  isSessionLoading = true;

  try {
    const response = await fetch(SESSION_URL, {
      method: 'GET',
      cache: 'no-store',
    });

    const data = await response.json().catch(function () {
      return null;
    });

    if (!response.ok || !data) {
      throw new Error('Ошибка получения сессии: ' + response.status);
    }

    currentUser = data.user || null;
    csrfToken = typeof data.csrf === 'string' ? data.csrf : '';
  } catch (error) {
    console.error('Не удалось проверить сессию:', error);
    currentUser = null;
    csrfToken = '';
    if (feedbackAuthText) {
      feedbackAuthText.textContent =
        'Не удалось проверить состояние входа. Проверьте соединение с сервером.';
    }
    return;
  } finally {
    isSessionLoading = false;
  }

  renderAuthState();
}

function switchAuthTab(mode) {
  const isLogin = mode === 'login';

  authTabs.forEach(function (tab) {
    tab.setAttribute('aria-selected', String(tab.dataset.authTab === mode));
  });

  if (loginForm) {
    loginForm.hidden = !isLogin;
  }
  if (registerForm) {
    registerForm.hidden = isLogin;
  }

  const targetForm = isLogin ? loginForm : registerForm;
  if (targetForm) {
    const firstInput = targetForm.querySelector('input');
    if (firstInput) {
      firstInput.focus();
    }
  }
}

function openAuthDialog(mode, triggerEl) {
  if (!authDialog) return;
  lastDialogTrigger = triggerEl || document.activeElement;
  clearFormErrors(loginForm);
  clearFormErrors(registerForm);
  setStatusMessage(loginStatus, '', false);
  setStatusMessage(registerStatus, '', false);

  if (typeof authDialog.showModal === 'function' && !authDialog.open) {
    authDialog.showModal();
  }
  switchAuthTab(mode || 'login');
}

function closeAuthDialog() {
  if (authDialog && authDialog.open) {
    authDialog.close();
  }
}

if (authDialog) {
  authDialog.addEventListener('close', function () {
    if (lastDialogTrigger && typeof lastDialogTrigger.focus === 'function' && !lastDialogTrigger.hidden) {
      lastDialogTrigger.focus();
    } else if (authOpenBtn && !authOpenBtn.hidden) {
      authOpenBtn.focus();
    } else if (logoutBtn && !logoutBtn.hidden) {
      logoutBtn.focus();
    }
  });

  authDialog.addEventListener('click', function (event) {
    if (event.target === authDialog) {
      closeAuthDialog();
    }
  });
}

if (authOpenBtn) {
  authOpenBtn.addEventListener('click', function () {
    openAuthDialog('login', authOpenBtn);
  });
}

if (feedbackAuthBtn) {
  feedbackAuthBtn.addEventListener('click', function () {
    openAuthDialog('login', feedbackAuthBtn);
  });
}

if (authCloseBtn) {
  authCloseBtn.addEventListener('click', closeAuthDialog);
}

authTabs.forEach(function (tab) {
  tab.addEventListener('click', function () {
    switchAuthTab(tab.dataset.authTab);
  });
});

authSwitchBtns.forEach(function (btn) {
  btn.addEventListener('click', function () {
    switchAuthTab(btn.dataset.authSwitch);
  });
});

function showAuthServerErrors(form, errors) {
  let firstInvalid = null;

  Object.entries(errors).forEach(function (entry) {
    const target = setFieldError(form, entry[0], String(entry[1]));
    if (target && !firstInvalid) {
      firstInvalid = target;
    }
  });

  return firstInvalid;
}

if (loginForm) {
  loginForm.addEventListener('input', function (event) {
    const target = event.target;
    if (target.name && target.getAttribute('aria-invalid') === 'true') {
      setFieldError(loginForm, target.name, '');
    }
  });

  loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (isSubmittingLogin) return;

    clearFormErrors(loginForm);
    setStatusMessage(loginStatus, '', false);

    const formData = new FormData(loginForm);
    const login = String(formData.get('login') || '').trim();
    // Пароль не обрезаем через trim().
    const password = String(formData.get('password') || '');

    let firstInvalid = null;
    if (login === '') {
      firstInvalid = setFieldError(loginForm, 'login', 'Введите логин') || firstInvalid;
    }
    if (password === '') {
      firstInvalid = setFieldError(loginForm, 'password', 'Введите пароль') || firstInvalid;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const submitBtn = loginForm.querySelector('.auth-form__submit');
    isSubmittingLogin = true;
    if (submitBtn) {
      submitBtn.setAttribute('aria-disabled', 'true');
    }
    setStatusMessage(loginStatus, 'Выполняем вход…', false);

    try {
      const response = await fetch(loginForm.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ login: login, password: password }),
      });

      const data = await response.json().catch(function () {
        return null;
      });

      if (response.status === 200 && data && data.user) {
        currentUser = data.user;
        if (typeof data.csrf === 'string') {
          csrfToken = data.csrf;
        }
        loginForm.reset();
        setStatusMessage(loginStatus, '', false);
        renderAuthState();
        closeAuthDialog();
      } else if (response.status === 422 && data && data.errors) {
        setStatusMessage(loginStatus, data.error || 'Проверьте заполнение полей', true);
        const badField = showAuthServerErrors(loginForm, data.errors);
        if (badField) badField.focus();
      } else if (response.status === 401 || response.status === 429) {
        setStatusMessage(loginStatus, (data && data.error) || 'Не удалось выполнить вход', true);
      } else if (response.status === 403) {
        setStatusMessage(
          loginStatus,
          (data && data.error) || 'Токен безопасности устарел. Обновляем…',
          true
        );
        await loadSession();
      } else {
        setStatusMessage(loginStatus, 'Ошибка сервера. Попробуйте позже.', true);
      }
    } catch (error) {
      console.error('Ошибка входа:', error);
      setStatusMessage(loginStatus, 'Сбой сети или сервера. Попробуйте ещё раз.', true);
    } finally {
      isSubmittingLogin = false;
      if (submitBtn) {
        submitBtn.removeAttribute('aria-disabled');
      }
    }
  });
}

if (registerForm) {
  registerForm.addEventListener('input', function (event) {
    const target = event.target;
    if (target.name && target.getAttribute('aria-invalid') === 'true') {
      setFieldError(registerForm, target.name, '');
    }
  });

  registerForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (isSubmittingRegister) return;

    clearFormErrors(registerForm);
    setStatusMessage(registerStatus, '', false);

    const formData = new FormData(registerForm);
    const name = String(formData.get('name') || '').trim();
    const login = String(formData.get('login') || '').trim();
    const email = String(formData.get('email') || '').trim();
    // Пароль и его повтор не обрезаем через trim().
    const password = String(formData.get('password') || '');
    const passwordConfirm = String(formData.get('passwordConfirm') || '');

    let firstInvalid = null;
    if (name.length < 2 || name.length > 80) {
      firstInvalid = setFieldError(registerForm, 'name', 'Имя — от 2 до 80 символов') || firstInvalid;
    }
    if (!/^[a-zA-Z0-9_-]{3,32}$/.test(login)) {
      firstInvalid =
        setFieldError(
          registerForm,
          'login',
          'Логин — 3–32 символа: латиница, цифры, дефис или подчёркивание'
        ) || firstInvalid;
    }
    if (email === '' || !registerForm.elements.email.validity.valid) {
      firstInvalid =
        setFieldError(registerForm, 'email', 'Введите корректный адрес электронной почты') ||
        firstInvalid;
    }
    const passwordBytes = new TextEncoder().encode(password).length;
    if (password.length < 12) {
      firstInvalid =
        setFieldError(registerForm, 'password', 'Пароль должен содержать минимум 12 символов') ||
        firstInvalid;
    } else if (passwordBytes > 72) {
      firstInvalid =
        setFieldError(registerForm, 'password', 'Пароль не должен превышать 72 байта UTF-8') ||
        firstInvalid;
    }
    if (passwordConfirm === '') {
      firstInvalid =
        setFieldError(registerForm, 'passwordConfirm', 'Повторите пароль') || firstInvalid;
    } else if (password !== passwordConfirm) {
      firstInvalid =
        setFieldError(registerForm, 'passwordConfirm', 'Пароли не совпадают') || firstInvalid;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const submitBtn = registerForm.querySelector('.auth-form__submit');
    isSubmittingRegister = true;
    if (submitBtn) {
      submitBtn.setAttribute('aria-disabled', 'true');
    }
    setStatusMessage(registerStatus, 'Создаём аккаунт…', false);

    try {
      const response = await fetch(registerForm.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          name: name,
          login: login,
          email: email,
          password: password,
          passwordConfirm: passwordConfirm,
        }),
      });

      const data = await response.json().catch(function () {
        return null;
      });

      if (response.status === 201 && data) {
        const createdLogin = data.user && data.user.login ? data.user.login : login;
        registerForm.reset();
        setStatusMessage(registerStatus, '', false);
        switchAuthTab('login');
        if (loginForm && loginForm.elements.login) {
          loginForm.elements.login.value = createdLogin;
          loginForm.elements.password.focus();
        }
        setStatusMessage(
          loginStatus,
          data.message || 'Аккаунт создан. Теперь войдите с вашим логином и паролем.',
          false
        );
      } else if (response.status === 422 && data && data.errors) {
        setStatusMessage(registerStatus, data.error || 'Проверьте поля регистрации', true);
        const badField = showAuthServerErrors(registerForm, data.errors);
        if (badField) badField.focus();
      } else if (response.status === 409) {
        setStatusMessage(registerStatus, (data && data.error) || 'Аккаунт уже существует', true);
      } else if (response.status === 403) {
        setStatusMessage(
          registerStatus,
          (data && data.error) || 'Токен безопасности устарел. Обновляем…',
          true
        );
        await loadSession();
      } else {
        setStatusMessage(registerStatus, 'Ошибка сервера. Попробуйте позже.', true);
      }
    } catch (error) {
      console.error('Ошибка регистрации:', error);
      setStatusMessage(registerStatus, 'Сбой сети или сервера. Попробуйте ещё раз.', true);
    } finally {
      isSubmittingRegister = false;
      if (submitBtn) {
        submitBtn.removeAttribute('aria-disabled');
      }
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', async function () {
    if (isLoggingOut) return;
    isLoggingOut = true;
    logoutBtn.setAttribute('aria-disabled', 'true');

    try {
      const response = await fetch(LOGOUT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({}),
      });

      if (response.ok) {
        currentUser = null;
        csrfToken = '';
        if (feedbackResult) {
          feedbackResult.hidden = true;
        }
        if (feedbackJsonOutput) {
          feedbackJsonOutput.textContent = '';
        }
        if (feedbackStatus) {
          feedbackStatus.textContent = '';
        }
        await loadSession();
      } else if (response.status === 403) {
        await loadSession();
      } else {
        throw new Error('Ошибка выхода: ' + response.status);
      }
    } catch (error) {
      console.error('Не удалось выйти:', error);
    } finally {
      isLoggingOut = false;
      logoutBtn.removeAttribute('aria-disabled');
    }
  });
}

// === Практика №7: Загрузка статей из MySQL через api/articles.php (публично) ===

const ARTICLES_URL = 'api/articles.php';
const articlesList = document.querySelector('[data-articles-list]');
const articlesStatus = document.querySelector('[data-articles-status]');
const articlesRetry = document.querySelector('[data-articles-retry]');
const articleTemplate = document.querySelector('#article-card-template');

function createArticleCard(article) {
  const card = articleTemplate.content.firstElementChild.cloneNode(true);
  const categoryEl = card.querySelector('.info-card__category');
  if (categoryEl) {
    categoryEl.textContent = article.categoryTitle || '';
  }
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
    articlesStatus.textContent = 'Не удалось загрузить статьи с сервера. Проверьте подключение к базе данных.';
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

loadSession();
loadArticles();

// === Практика №7 / №8: Валидация формы, защищённая отправка на api/requests.php ===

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

function showServerErrors(form, errors) {
  let firstInvalid = null;
  const unmappedMessages = [];

  Object.entries(errors).forEach(function (entry) {
    const fieldName = entry[0];
    const message = String(entry[1]);

    if (fieldName === 'direction') {
      if (directionError) {
        directionError.textContent = message;
      }

      const targetCard = selectedCard || cards[0] || null;
      const targetBtn = targetCard ? targetCard.querySelector('.client-card__select') : null;
      if (targetBtn) {
        targetBtn.setAttribute('aria-invalid', 'true');
        if (!firstInvalid) {
          firstInvalid = targetBtn;
        }
      } else {
        unmappedMessages.push('Направление: ' + message);
      }
      return;
    }

    const targetField = setFieldError(form, fieldName, message);
    if (!targetField) {
      unmappedMessages.push(message);
      return;
    }

    if (!firstInvalid) {
      firstInvalid = targetField;
    }
  });

  if (unmappedMessages.length > 0 && feedbackStatus) {
    feedbackStatus.textContent += ' (' + unmappedMessages.join('; ') + ')';
  }

  return firstInvalid;
}

function collectFeedbackData(form) {
  const formData = new FormData(form);
  const titleEl = selectedCard ? selectedCard.querySelector('.client-card__title') : null;
  const direction = titleEl ? titleEl.textContent.trim() : null;

  return {
    name: String(formData.get('name') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    devices: Number(formData.get('devices')),
    urgency: formData.get('urgency'),
    message: String(formData.get('message') || '').trim(),
    direction: direction,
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

  feedbackForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    if (isSubmittingFeedback) return;

    const firstInvalid = validateForm(feedbackForm);
    if (firstInvalid) {
      if (feedbackResult) {
        feedbackResult.hidden = true;
      }
      if (feedbackStatus) {
        feedbackStatus.textContent = '';
      }
      firstInvalid.focus();
      return;
    }

    clearDirectionError();
    isSubmittingFeedback = true;
    if (feedbackSubmitBtn) {
      feedbackSubmitBtn.setAttribute('aria-disabled', 'true');
    }
    if (feedbackStatus) {
      feedbackStatus.classList.remove('feedback-status--error');
      feedbackStatus.textContent = 'Отправляем заявку…';
    }

    try {
      const response = await fetch(feedbackForm.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(collectFeedbackData(feedbackForm)),
      });

      const data = await response.json().catch(function () {
        return null;
      });

      if (response.status === 201 && data) {
        feedbackForm.reset();
        selectedCard = null;
        clearDirectionError();
        renderSelection();
        if (feedbackResult && feedbackJsonOutput) {
          feedbackJsonOutput.textContent = JSON.stringify(data, null, 2);
          feedbackResult.hidden = false;
        }
        if (feedbackStatus) {
          feedbackStatus.textContent = 'Заявка №' + data.id + ' успешно сохранена в базе данных.';
        }
      } else if (response.status === 401) {
        if (feedbackResult) {
          feedbackResult.hidden = true;
        }
        if (feedbackStatus) {
          feedbackStatus.classList.add('feedback-status--error');
          feedbackStatus.textContent =
            (data && data.error) || 'Чтобы отправить заявку, войдите в аккаунт.';
        }
        await loadSession();
      } else if (response.status === 403) {
        if (feedbackResult) {
          feedbackResult.hidden = true;
        }
        if (feedbackStatus) {
          feedbackStatus.classList.add('feedback-status--error');
          feedbackStatus.textContent =
            (data && data.error) || 'CSRF-токен устарел. Повторите отправку.';
        }
        await loadSession();
      } else if (response.status === 422 && data && data.errors) {
        if (feedbackResult) {
          feedbackResult.hidden = true;
        }
        if (feedbackStatus) {
          feedbackStatus.classList.add('feedback-status--error');
          feedbackStatus.textContent = data.error || 'Сервер не принял данные: исправьте отмеченные поля.';
        }
        const serverFirstInvalid = showServerErrors(feedbackForm, data.errors);
        if (serverFirstInvalid) {
          serverFirstInvalid.focus();
        }
      } else {
        throw new Error('Сервер ответил статусом ' + response.status);
      }
    } catch (error) {
      console.error('Ошибка отправки заявки:', error);
      if (feedbackStatus) {
        feedbackStatus.classList.add('feedback-status--error');
        feedbackStatus.textContent =
          'Не удалось сохранить заявку из-за сбоя сервера или сети. Введённые данные сохранены — попробуйте ещё раз.';
      }
    } finally {
      isSubmittingFeedback = false;
      if (feedbackSubmitBtn) {
        feedbackSubmitBtn.removeAttribute('aria-disabled');
      }
    }
  });
}