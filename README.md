# IT-LANCE

Веб-проект, группа СИ-35.

IT-LANCE — сайт услуг для компании, которая оказывает цифровые и IT-услуги (IT-аутсорсинг, аудит инфраструктуры, информационная безопасность, поддержка офисов). Главная страница помогает потенциальному клиенту изучить направления работы и статьи, оценить компетенции команды и отправить заявку на сотрудничество.

## Стек технологий
- **Frontend:** HTML5, CSS3, JavaScript (ES6+, Fetch API, Constraint Validation API)
- **Backend:** PHP 8.4 (PDO, REST/JSON API)
- **База данных:** MySQL 8.4 (InnoDB, `utf8mb4`)

## Макет
- **Figma:** [https://www.figma.com/design/dG5VF11pBpuZB1BZPXkHLz/IT-LANCE--?node-id=6-5936&t=YfTlN9a9ySByZJna-0](https://www.figma.com/design/dG5VF11pBpuZB1BZPXkHLz/IT-LANCE--?node-id=6-5936&t=YfTlN9a9ySByZJna-0)

## Структура проекта
- `index.html`, `css/style.css`, `css/auth.css`, `scripts/script.js` — клиентская часть сайта и модальное окно входа/регистрации
- `api/articles.php` — публичный `GET`-эндпоинт списка статей с категориями
- `api/session.php`, `api/register.php`, `api/login.php`, `api/logout.php` — маршруты серверной сессии, регистрации, входа и выхода
- `api/requests.php` — защищённый `POST`-эндпоинт для создания заявок клиентов (требует вход и CSRF-токен; `GET` возвращает `405 Method Not Allowed`)
- `server/` — подключение к MySQL через PDO (`db.php`), JSON-ответы и обработка ошибок (`json.php`), валидация и SQL-запросы (`it_lance.php`), сессия, пароли и CSRF (`auth.php`)
- `config/` — образец настроек `config.example.php` (локальный `config.php` исключён из Git через `.gitignore`)
- `database/` — SQL-скрипты чистой схемы (`schema.sql`), начальных данных (`seed.sql`) и миграции с практики №7 (`migration_08_auth.sql`)
- `docs/auth-checks.md` — протокол фактических проверок

## Доступ и авторизация
- **Публичное действие (без входа):** чтение статей с категориями (`GET api/articles.php`) и проверка состояния сессии (`GET api/session.php`).
- **Защищённое действие (только после входа + валидный CSRF-токен `X-CSRF-Token`):** отправка заявки клиента (`POST api/requests.php`). Новая строка сохраняется в таблицу `requests`, а `user_id` назначается строго сервером из сессии (клиентский `user_id` игнорируется). В форме можно выбрать одно направление из блока «Для кого».
- **Закрытое чтение:** `GET api/requests.php` возвращает `405 Method Not Allowed` (`Allow: POST`) без данных клиентов.
- **Маршруты авторизации:**
  - `GET api/session.php` — текущая сессия (`user` или `null`) и CSRF-токен (`Cache-Control: no-store`).
  - `POST api/register.php` — регистрация (проверка типов, длин, пароля ≥ 12 символов и ≤ 72 байт UTF-8 без `trim()` и нулевого байта, `password_hash`, `201` / `422` / `409` / `403`).
  - `POST api/login.php` — вход (те же ограничения формата пароля до `password_verify`, смена ID сессии и CSRF-токена, лимит 5 попыток за минуту → `429`, общий отказ `401`).
  - `POST api/logout.php` — выход (`POST` + CSRF, очистка сессии и cookie, `200`; `GET` → `405`).

## База данных (чистая установка и миграция)
- **Чистый стенд:** импортировать `database/schema.sql`, затем `database/seed.sql` (отдельную миграцию не запускать).
- **Существующая база №7 (с сохранением записей):** сделать бэкап `mariadb-dump`, затем один раз выполнить `mariadb -h 127.0.0.1 -u root < database/migration_08_auth.sql` (создаёт таблицу `users` и добавляет nullable `requests.user_id` со ссылкой на `users.id`).
- **Настройки:** скопировать `config/config.example.php` в `config/config.php` (`session_secure => null` определяет `Secure` по HTTPS / порту `443` / переменной `CODESPACES`).
- Протокол проверок: `docs/auth-checks.md`.

## Запуск

Проект проверен в среде **GitHub Codespaces** (PHP 8.4, MySQL 8.4, phpMyAdmin). Для локального запуска также подходят **OpenServer 5** (Windows) или **MAMP** (macOS).

> **Важно:** открывать сайт нужно только через PHP-сервер. При открытии `index.html` напрямую как файла (`file://`) или через Live Server PHP-скрипты не выполняются.

### Запуск в GitHub Codespaces
1. Откройте репозиторий на ветке `lab/08-auth-security` и создайте/запустите Codespace (**Code → Codespaces**).
2. В терминале в корне проекта создайте файл настроек из образца:
   ```bash
   cp config/config.example.php config/config.php
   ```
3. Импортируйте схему базы данных и начальные данные строго в указанном порядке:
   ```bash
   mariadb -h 127.0.0.1 -u root < database/schema.sql
   mariadb -h 127.0.0.1 -u root < database/seed.sql
   ```
4. Запустите встроенный веб-сервер PHP:
   ```bash
   php -S 0.0.0.0:8080
   ```
5. Откройте сайт во вкладке **Ports** (порт `8080`, адрес вида `https://<имя-codespace>-8080.app.github.dev/`).

> Для просмотра базы в phpMyAdmin на вкладке **Ports** нажмите **Add Port** и добавьте порт `8081` (пользователь `root`, пароль пустой).

### Автор
* Илькевич Дарий Радиевич