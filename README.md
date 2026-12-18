# IT-LANCE

Веб-проект, группа СИ-35.

IT-LANCE — сайт услуг для компании, которая оказывает цифровые и IT-услуги (IT-аутсорсинг, аудит инфраструктуры, информационная безопасность, поддержка офисов). Главная страница помогает потенциальному клиенту изучить направления работы и статьи, оценить компетенции команды и отправить заявку на сотрудничество.

## Стек технологий
- **Frontend:** HTML5, CSS3, JavaScript (ES6+, Fetch API, Constraint Validation API)
- **Backend:** PHP 8.4 (PDO, REST/JSON API)
- **База данных:** MySQL 8.4 (InnoDB, `utf8mb4`)

## Макет
- **Figma:** https://www.figma.com/design/dG5VF11pBpuZB1BZPXkHLz/IT-LANCE--?node-id=6-5936&t=YfTlN9a9ySByZJna-0

## Структура проекта
- `index.html`, `css/`, `scripts/script.js` — клиентская часть сайта
- `api/requests.php` — `POST`-эндпоинт для создания заявок клиентов (поддерживается выбор одного направления из блока «Для кого»; `GET`-запросы возвращают `405 Method Not Allowed`, чтобы не раскрывать данные клиентов без входа)
- `api/requests.php` — `GET` и `POST`-эндпоинты для чтения и сохранения заявок клиентов
- `server/` — подключение к MySQL через PDO (`db.php`), обработка JSON и ошибок (`json.php`), валидация и SQL-запросы (`it_lance.php`)
- `config/` — образец настроек `config.example.php` (локальный `config.php` исключён из Git через `.gitignore`)
- `database/` — SQL-скрипты структуры (`schema.sql`) и начальных данных (`seed.sql`)

## Запуск

Проект проверен в среде **GitHub Codespaces** (PHP 8.4, MySQL 8.4, phpMyAdmin). Для локального запуска также подходят **OpenServer 5** (Windows) или **MAMP** (macOS).

> **Важно:** открывать сайт нужно только через PHP-сервер. При открытии `index.html` напрямую как файла (`file://`) или через Live Server PHP-скрипты не выполняются.

### Запуск в GitHub Codespaces
1. Откройте репозиторий на ветке `lab/07-php-mysql` и создайте/запустите Codespace (**Code → Codespaces**).
2. В терминале в корне проекта создайте файл настроек из образца:
   ```bash
   cp config/config.example.php config/config.php
3. Импортируйте схему базы данных и начальные данные строго в указанном порядке:

    mariadb -h 127.0.0.1 -u root < database/schema.sql
    mariadb -h 127.0.0.1 -u root < database/seed.sql

4. Запустите встроенный веб-сервер PHP:

    php -S 0.0.0.0:8080

5. Откройте сайт во вкладке Ports (порт 8080, адрес вида https://<имя-codespace>-8080.app.github.dev/).

        Для просмотра базы в phpMyAdmin на вкладке Ports нажмите Add Port и добавьте порт 8081 (вход: пользователь root, пароль пустой).
### Автор
* Илькевич Дарий Радиевич