<?php
declare(strict_types=1);

require_once __DIR__ . '/json.php';

function start_app_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $config = load_config();
    // CODESPACES задает окружение, а не HTTP-клиент. Произвольному X-Forwarded-Proto не доверяем.
    $secure = $config['session_secure'] ??
        (getenv('CODESPACES') === 'true' || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'));
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name('recipes_session');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/', 'secure' => (bool) $secure,
        'httponly' => true, 'samesite' => 'Lax',
    ]);
    if (!session_start()) throw new RuntimeException('Не удалось открыть сессию');
    header('Cache-Control: no-store');
    if (isset($_SESSION['last_seen']) && time() - $_SESSION['last_seen'] > 1800) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['last_seen'] = time();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function require_csrf(): void
{
    start_app_session();
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($token) || $token === '' || !hash_equals($_SESSION['csrf'], $token)) {
        send_error(403, 'Обновите страницу и повторите действие');
    }
}

function current_user(): ?array
{
    start_app_session();
    $id = $_SESSION['user_id'] ?? null;
    if (!is_int($id)) return null;
    $statement = db()->prepare('SELECT id, login, name FROM users WHERE id = :id');
    $statement->execute(['id' => $id]);
    $user = $statement->fetch();
    if ($user === false) { unset($_SESSION['user_id']); return null; }
    $user['id'] = (int) $user['id'];
    return $user;
}

function require_user(): array
{
    $user = current_user();
    if ($user === null) send_error(401, 'Сначала войдите в аккаунт');
    return $user;
}

function establish_login(int $id): void
{
    // Последовательное учебное API. Обновляем ID после проверки пароля, старый ID удаляем.
    // Для production с параллельными запросами нужна стратегия смены ID из PHP Session Management.
    $_SESSION = [];
    if (!session_regenerate_id(true)) throw new RuntimeException('Не удалось обновить сессию');
    $_SESSION['user_id'] = $id;
    $_SESSION['last_seen'] = time();
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function validate_registration(array $input): array
{
    $errors = [];
    $values = [];
    foreach (['name', 'login', 'email', 'password', 'passwordRepeat'] as $key) {
        if (!isset($input[$key]) || !is_string($input[$key])) $errors[$key] = 'Заполните поле строкой';
        $values[$key] = is_string($input[$key] ?? null) ? $input[$key] : '';
    }
    $values['name'] = trim($values['name']);
    $values['login'] = strtolower(trim($values['login']));
    $values['email'] = strtolower(trim($values['email']));
    if (mb_strlen($values['name']) < 2 || mb_strlen($values['name']) > 80) $errors['name'] = 'Имя: от 2 до 80 символов';
    if (!preg_match('/\A[a-z0-9_-]{3,32}\z/', $values['login'])) $errors['login'] = 'Логин: 3–32 латинских буквы, цифры, - или _';
    if (strlen($values['email']) > 254 || !filter_var($values['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Укажите корректный email';
    // Пароль не trim(): пробелы могут быть его частью. Для bcrypt ограничиваем именно байты.
    if (mb_strlen($values['password']) < 12 || strlen($values['password']) > 72 || strpos($values['password'], "\0") !== false) {
        $errors['password'] = 'Пароль: минимум 12 символов, максимум 72 байта UTF-8, без нулевого байта';
    }
    if ($values['password'] !== $values['passwordRepeat']) $errors['passwordRepeat'] = 'Пароли не совпадают';
    return [$values, $errors];
}
