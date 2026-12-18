# Протокол проверок (практическая работа №8)

- **Среда:** GitHub Codespaces (PHP 8.4.28, расширения `pdo_mysql`, `mbstring`; MySQL 8.4.13; закрытый HTTPS-порт `8080`, phpMyAdmin на порту `8081`)
- **Ветка:** `lab/08-auth-security`
- **Исходный коммит (до изменений №8):** `83648bb` (слитый PR #7)
- **Проверяемый коммит кода:** `1f45cfd` (включает `1f260ea`, `4ec60a7`, `1f45cfd`)

> В отчёт не включаются пароли, хеши паролей, значения cookie, CSRF-токены и содержимое `config/config.php`.

## Исходное состояние и миграция

- **До миграции (версия №7):**
  - `GET /api/articles.php` (`curl`) → `200 OK`, JSON-массив из 4 статей с категориями.
  - `POST /api/requests.php` (через форму) → `201 Created`, заявка `id = 3`, имя `Тест 07`, `direction = null`, `createdAt = "2026-12-18 19:22:31"`.
  - Резервная копия создана командой `mariadb-dump --single-transaction --databases it_lance` вне каталога проекта и Git (`it_lance-before-08-20261218-193639.sql`, размер `9.5K`).
  - `requests_before = 3`: `id = 1` (`Алексей Смирнов`, `direction_id = 2`), `id = 2` (`Марина Ковалёва`, `direction_id = 4`), `id = 3` (`Тест 07`, `direction_id = NULL`).
  - Запросы `SHOW TABLES LIKE 'users'` и `SHOW COLUMNS FROM requests LIKE 'user_id'` вернули пустой результат.
- **Проверка синтаксиса:** `php -l` прошёл без ошибок для `server/it_lance.php`, `server/auth.php`, `api/session.php`, `api/register.php`, `api/login.php`, `api/logout.php`, `api/requests.php`.
- **После `database/migration_08_auth.sql`:**
  - `requests_after = 3`, прежние ID и имена сохранились, у всех строк `user_id = NULL`, `AUTO_INCREMENT = 4`.
  - Создана таблица `users` (`InnoDB`, `utf8mb4_unicode_ci`) с `UNIQUE KEY uq_users_login (login)`, `UNIQUE KEY uq_users_email (email)` и `password_hash varchar(255)`.
  - В `requests` добавлены столбец `user_id int unsigned DEFAULT NULL`, индекс `idx_requests_user` и внешний ключ `fk_requests_user` на `users (id)` (`ON DELETE SET NULL ON UPDATE CASCADE`).
  - В phpMyAdmin подтверждены 5 таблиц (`articles`, `article_categories`, `directions`, `requests`, `users`) в кодировке `utf8mb4_unicode_ci` (движок `InnoDB`).

## Проверки сценариев (5.1–5.10)

| № | Начальное состояние | Действие и запрос | Ожидание | Факт (статус, UI, Response) | SQL-проверка |
|---|---|---|---|---|---|
| 5.1 | Гость | `GET /api/session.php` (`curl` и PHP-скрипт), `GET /api/articles.php` | `200`, `user: null`, `Cache-Control: no-store`, 4 статьи | `GET /api/session.php` (`curl`) → `200 OK`, `Cache-Control: no-store, no-cache, must-revalidate`, `Pragma: no-cache`, тело с `user: null` и CSRF-токеном; `Set-Cookie` для `it_lance_session` содержит `secure; HttpOnly; SameSite=Lax`. `GET /api/articles.php` → `200 OK`, `count=4`. | Новых записей в `requests` нет. |
| 5.2 | Гость | Регистрация `dariy10` в браузере и временного аккаунта с именем 80 символов (`POST /api/register.php`) | `201`, без пароля и хеша в ответе; сохраняется хеш | Регистрация временного аккаунта (80 символов) → `HTTP 201`, `"Аккаунт успешно создан. Теперь вы можете войти."`; регистрация `dariy10` выполнена через форму. Пароль и хеш в ответах не возвращаются. | В `users` запись `id = 1`, `login = dariy10`, `CHAR_LENGTH(password_hash) = 60` (bcrypt). Временный аккаунт удалён после теста. |
| 5.3 | Гость | Несовпадающие пароли, дубль `dariy10`, имя 81 символ (`POST /api/register.php`, PHP-скрипт) | `422` с `errors` у соответствующего поля | Несовпадающие пароли → `422` (`errors=passwordConfirm`); дубль `dariy10` → `422` (`errors=login`); имя 81 символ → `422` (`errors=name`); сообщение `"Проверьте поля регистрации"`. Граница 80 символов принята (`201`, см. 5.2). | После очистки в `users` осталась `1` строка (`dariy10`). |
| 5.4 | Гость | Неверный пароль для `dariy10` и несуществующий логин `no_such_user_99`, затем верный вход, `GET /api/session.php`, режим инкогнито | Отказы — `401` с одинаковым текстом; успех — `200`, смена ID сессии и CSRF; в инкогнито — гость | Неверный пароль и `no_such_user_99` → оба `HTTP 401`, `"Неверный логин или пароль"` (`same_msg=yes`). Верный вход → `HTTP 200`, `sid_changed=yes`, `csrf_changed=yes`; `GET /api/session.php` → `HTTP 200`, `user_id=2`. В окне инкогнито браузера пользователь остался неавторизованным. Проверка сохранения имени после `F5` и визуальный просмотр `Application → Cookies` в браузере отдельно не фиксировались (флаги `secure; HttpOnly; SameSite=Lax` подтверждены заголовком `Set-Cookie` в `curl`). | Состояние `users` не изменилось при ошибках входа. |
| 5.5 | Гость | `POST /api/requests.php` без входа (PHP-скрипт и отправка формы в браузере) | `401`, сообщение об отказе без записи в БД | PHP-скрипт и `curl` → `HTTP 401`, `"Для выполнения этого действия необходимо войти в аккаунт."`. В браузере гостю показано то же сообщение об отказе. | Новых строк в `requests` не появилось. |
| 5.6 | Гость / вошедший | Отсутствующий и заведомо неверный `X-CSRF-Token` на `register`, `login`, `logout`, `requests` (PHP-скрипт) | `403` на каждом запросе; при отказе выхода сессия сохраняется | Все 8 запросов (без заголовка и с `X-CSRF-Token: wrong` на 4 маршрутах) → `HTTP 403`, `"Недействительный или отсутствующий CSRF-токен. Обновите страницу и повторите попытку."`. После отклонённого `logout` запрос `GET /api/session.php` вернул `HTTP 200` (`user_id=2`). | `users` и `requests` не изменились. |
| 5.7 | Вошедший | `POST /api/requests.php`: `urgent` + `devices = 60` + неверное направление; валидный запрос с лишним `user_id = 999`; штатная заявка в браузере | `422` (`errors.devices`, `errors.direction`); `201` с `userId` из сессии | `urgent` + `60` + `"Несуществующее"` → `HTTP 422` (`errors=devices,direction`, `"Проверьте заполнение полей заявки"`). Запрос с `user_id = 999` → `HTTP 201` (`id = 5`, `userId = 2`, ожидаемый `id = 2`; подмена проигнорирована). Через форму под `dariy10` создана заявка `id = 4` (`ТЕСТИК 8`). Двойной клик при `Slow 3G` отдельно в браузере не проверялся в этом сеансе (блокировка `isSubmittingFeedback` реализована в `scripts/script.js`). | В `requests`: `id 1–3` с `user_id = NULL`, `id = 4` (`ТЕСТИК 8`) с `user_id = 1`; временная строка `id = 5` удалена. |
| 5.8 | Вошедший | `POST /api/logout.php`, `GET /api/session.php`, повтор `POST /api/requests.php`, `GET /api/logout.php` | Выход `200`, гостевая сессия, заявка `401`, `GET logout.php` → `405` (`Allow: POST`) | `POST /api/logout.php` → `HTTP 200`. Последующий `GET /api/session.php` → `HTTP 200` (в тестовом скрипте проверка через `??` вывела `user="MISSING"` вместо `null`, но следующий запрос подтвердил сброс сессии); повторный `POST /api/requests.php` → `HTTP 401`. `GET /api/logout.php` → `HTTP 405`, `Allow: POST`. | Дополнительных строк в `requests` нет. |
| 5.9 | Стендовая проверка | `text/plain` → `415`, JSON `[]` → `400`, `GET /api/requests.php` → `405`, 6-я попытка неверного пароля за минуту → `429`, дубликат `UNIQUE` при `INSERT` → `409` | Соответствующие статусы и JSON `error` | `register` и `requests` с `Content-Type: text/plain` → `415`; с телом `[]` → `400`; `GET /api/requests.php` → `405` (`Allow: POST`); 6-я неверная попытка входа → `429` (`Retry-After: 59`, `"Слишком много неудачных попыток входа. Подождите 59 сек. и попробуйте снова."`). Прямой вызов `insert_user()` для дубликата `dariy10` (CLI) перехватил ошибку `UNIQUE` (`23000` / `1062`) и вывел `{"error":"Аккаунт с таким логином или email уже существует."}` (в HTTP-обработчике вызывается `send_error(409, ...)`; код статуса CLI не печатает). | Лишние строки не созданы (`users = 1`, `requests = 4`). |
| 5.10 | Вошедший | Временная смена порта БД на `3307` в `config/config.php` → `POST /api/requests.php`, возврат `3306` и повтор | `500` с общим JSON без деталей, сохранение полей, восстановление `201` | На ветке `lab/08-auth-security` отдельно не прогонялось в этом сеансе (код обработки сбоев и `debug => false` перенесены без изменений из принятой практики №7; планируется перепроверить перед защитой). | Изменений в БД нет. |

## Регрессия практик №5–7

- **API статей (`GET /api/articles.php`):** проверено, возвращает `200 OK` и 4 записи с категориями.
- **Серверная проверка направления (`422`):** проверено в сценарии 5.7 (`errors=direction` при значении `"Несуществующее"`).
- **UI-сценарии (одиночный выбор карточки и клавиатура, кнопка «Наверх», вывод `#direction-error` с фокусом, буквальный вывод `<script>` через `textContent`, восстановление статей кнопкой «Повторить»):** отдельно в браузере на ветке `lab/08-auth-security` в этом сеансе не перепроверялись; логика сохранена из принятой практики №7 и намечена к показу перед защитой.

## Итоговое состояние базы данных (после очистки тестовых записей скрипта)

- `users`: `1` запись (`id = 1`, `login = dariy10`, `CHAR_LENGTH(password_hash) = 60`).
- `requests`: `4` записи (`id = 1, 2, 3` с `user_id = NULL`; `id = 4`, `ТЕСТИК 8` с `user_id = 1`).
- `config/config.php` и дамп БД находятся вне Git (`git check-ignore config/config.php` подтверждён).