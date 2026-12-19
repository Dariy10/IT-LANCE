<?php

declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/json.php';

const USER_NAME_MIN = 2;
const USER_NAME_MAX = 80;
const USER_LOGIN_MIN = 3;
const USER_LOGIN_MAX = 32;
const USER_EMAIL_MAX = 190;
const PASSWORD_MIN_CHARS = 12;
const PASSWORD_MAX_BYTES = 72;
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_SECONDS = 60;

function send_no_store_headers(): void
{
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
}

function should_use_secure_cookie(): bool
{
    $config = load_config();
    $configured = $config['session_secure'] ?? null;

    if (is_bool($configured)) {
        return $configured;
    }

    // Не используем клиентские заголовки (например, X-Forwarded-Proto).
    $https = $_SERVER['HTTPS'] ?? '';
    if (is_string($https) && $https !== '' && strtolower($https) !== 'off') {
        return true;
    }

    if ((string) ($_SERVER['SERVER_PORT'] ?? '') === '443') {
        return true;
    }

    return getenv('CODESPACES') === 'true';
}

function ensure_csrf_token(): string
{
    if (empty($_SESSION['csrf']) || !is_string($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['csrf'];
}

function regenerate_csrf_token(): string
{
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}

function start_app_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        ensure_csrf_token();
        return;
    }

    $config = load_config();
    $sessionName = $config['session_name'] ?? 'it_lance_session';

    if (!is_string($sessionName) || !preg_match('/^[a-zA-Z][a-zA-Z0-9_-]{2,39}$/', $sessionName)) {
        $sessionName = 'it_lance_session';
    }

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');

    session_name($sessionName);
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => should_use_secure_cookie(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    if (!session_start()) {
        throw new RuntimeException('Не удалось запустить серверную сессию');
    }

    ensure_csrf_token();
}

function require_csrf(array $input = []): void
{
    // Если передан заголовок X-CSRF-Token, проверяем именно его (без отката к телу запроса).
    $token = array_key_exists('HTTP_X_CSRF_TOKEN', $_SERVER)
        ? $_SERVER['HTTP_X_CSRF_TOKEN']
        : ($input['csrf'] ?? null);

    $expected = ensure_csrf_token();

    if (!is_string($token) || $token === '' || !hash_equals($expected, $token)) {
        send_error(403, 'Недействительный или отсутствующий CSRF-токен. Обновите страницу и повторите попытку.');
    }
}

function destroy_app_session(): void
{
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'] !== '' ? $params['samesite'] : 'Lax',
        ]);
    }

    session_destroy();
}

function format_user(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'login' => $row['login'],
        'email' => $row['email'],
        'createdAt' => $row['created_at'],
    ];
}

function find_user_by_id(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT id, name, login, email, created_at
         FROM users
         WHERE id = :id'
    );
    $stmt->execute(['id' => $id]);
    $row = $stmt->fetch();

    return $row ? format_user($row) : null;
}

function find_user_auth_by_login(PDO $pdo, string $login): ?array
{
    $stmt = $pdo->prepare(
        'SELECT id, name, login, email, password_hash, created_at
         FROM users
         WHERE login = :login'
    );
    $stmt->execute(['login' => $login]);
    $row = $stmt->fetch();

    return $row ?: null;
}

function find_user_id_by_login(PDO $pdo, string $login): ?int
{
    $stmt = $pdo->prepare('SELECT id FROM users WHERE login = :login');
    $stmt->execute(['login' => $login]);
    $id = $stmt->fetchColumn();

    return $id === false ? null : (int) $id;
}

function find_user_id_by_email(PDO $pdo, string $email): ?int
{
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');
    $stmt->execute(['email' => $email]);
    $id = $stmt->fetchColumn();

    return $id === false ? null : (int) $id;
}

function current_user(PDO $pdo): ?array
{
    $userId = $_SESSION['user_id'] ?? null;

    if (!is_int($userId) || $userId < 1) {
        return null;
    }

    $user = find_user_by_id($pdo, $userId);
    if ($user === null) {
        unset($_SESSION['user_id']);
        return null;
    }

    return $user;
}

function require_auth(PDO $pdo): array
{
    $user = current_user($pdo);

    if ($user === null) {
        send_error(401, 'Для выполнения этого действия необходимо войти в аккаунт.');
    }

    return $user;
}

function validate_password_limits(string $password): ?string
{
    if (str_contains($password, "\0")) {
        return 'Пароль содержит недопустимый символ';
    }

    if (strlen($password) > PASSWORD_MAX_BYTES) {
        return sprintf('Пароль не должен превышать %d байт в кодировке UTF-8', PASSWORD_MAX_BYTES);
    }

    return null;
}


function validate_registration(PDO $pdo, array $input): array
{
    $errors = [];
    $clean = [];

    $name = $input['name'] ?? null;
    if (!is_string($name) || trim($name) === '') {
        $errors['name'] = 'Заполните имя';
    } else {
        $name = trim($name);
        $len = mb_strlen($name, 'UTF-8');
        if ($len < USER_NAME_MIN || $len > USER_NAME_MAX) {
            $errors['name'] = sprintf('Имя — от %d до %d символов', USER_NAME_MIN, USER_NAME_MAX);
        } else {
            $clean['name'] = $name;
        }
    }

    $login = $input['login'] ?? null;
    if (!is_string($login) || trim($login) === '') {
        $errors['login'] = 'Укажите логин';
    } else {
        $login = strtolower(trim($login));
        $len = strlen($login);
        if ($len < USER_LOGIN_MIN || $len > USER_LOGIN_MAX) {
            $errors['login'] = sprintf('Логин — от %d до %d символов', USER_LOGIN_MIN, USER_LOGIN_MAX);
        } elseif (!preg_match('/^[a-z0-9_-]+$/', $login)) {
            $errors['login'] = 'Логин может содержать только латинские буквы, цифры, дефис и подчёркивание';
        } elseif (find_user_id_by_login($pdo, $login) !== null) {
            $errors['login'] = 'Этот логин уже занят';
        } else {
            $clean['login'] = $login;
        }
    }

    $email = $input['email'] ?? null;
    if (!is_string($email) || trim($email) === '') {
        $errors['email'] = 'Укажите электронную почту';
    } else {
        $email = mb_strtolower(trim($email), 'UTF-8');
        if (mb_strlen($email, 'UTF-8') > USER_EMAIL_MAX || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $errors['email'] = 'Введите корректный адрес электронной почты';
        } elseif (find_user_id_by_email($pdo, $email) !== null) {
            $errors['email'] = 'Этот email уже зарегистрирован';
        } else {
            $clean['email'] = $email;
        }
    }

    // Пароль не обрезаем через trim(): пробелы могут быть частью парольной фразы.
    $password = $input['password'] ?? null;
    if (!is_string($password) || $password === '') {
        $errors['password'] = 'Заполните пароль';
    } elseif (($passwordLimitError = validate_password_limits($password)) !== null) {
        $errors['password'] = $passwordLimitError;
    } elseif (mb_strlen($password, 'UTF-8') < PASSWORD_MIN_CHARS) {
        $errors['password'] = sprintf('Пароль должен содержать минимум %d символов', PASSWORD_MIN_CHARS);
    } else {
        $clean['password'] = $password;
    }

    $passwordConfirm = $input['passwordConfirm'] ?? null;
    if (!is_string($passwordConfirm) || $passwordConfirm === '') {
        $errors['passwordConfirm'] = 'Повторите пароль';
    } elseif (is_string($password) && !hash_equals($password, $passwordConfirm)) {
        $errors['passwordConfirm'] = 'Пароли не совпадают';
    }

    return [$clean, $errors];
}

function insert_user(PDO $pdo, array $clean): int
{
    $stmt = $pdo->prepare(
        'INSERT INTO users (name, login, email, password_hash)
         VALUES (:name, :login, :email, :password_hash)'
    );

    try {
        $stmt->execute([
            'name' => $clean['name'],
            'login' => $clean['login'],
            'email' => $clean['email'],
            'password_hash' => password_hash($clean['password'], PASSWORD_DEFAULT),
        ]);
    } catch (PDOException $e) {
        $sqlState = (string) $e->getCode();
        $driverCode = (int) ($e->errorInfo[1] ?? 0);

        if ($sqlState === '23000' && $driverCode === 1062) {
            send_error(409, 'Аккаунт с таким логином или email уже существует.');
        }

        throw $e;
    }

    return (int) $pdo->lastInsertId();
}

function recent_login_failures(): array
{
    $now = time();
    $stored = $_SESSION['login_failed_at'] ?? [];

    if (!is_array($stored)) {
        $stored = [];
    }

    $recent = array_values(array_filter(
        $stored,
        static fn($ts): bool => is_int($ts) && ($now - $ts) < LOGIN_WINDOW_SECONDS
    ));

    $_SESSION['login_failed_at'] = $recent;
    return $recent;
}

function check_login_rate_limit(): void
{
    $recent = recent_login_failures();

    if (count($recent) >= LOGIN_MAX_ATTEMPTS) {
        $retryAfter = max(1, LOGIN_WINDOW_SECONDS - (time() - min($recent)));
        header('Retry-After: ' . $retryAfter);
        send_error(429, sprintf('Слишком много неудачных попыток входа. Подождите %d сек. и попробуйте снова.', $retryAfter));
    }
}

function record_login_failure(): void
{
    $recent = recent_login_failures();
    $recent[] = time();
    $_SESSION['login_failed_at'] = $recent;
}

function clear_login_failures(): void
{
    unset($_SESSION['login_failed_at']);
}

function complete_user_login(int $userId): string
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
    clear_login_failures();
    return regenerate_csrf_token();
}
