<?php

declare(strict_types=1);

require_once __DIR__ . '/../server/auth.php';

require_method(['POST']);
send_no_store_headers();
start_app_session();

$input = read_json_body();
require_csrf($input);

check_login_rate_limit();

$errors = [];
$rawLogin = $input['login'] ?? null;
$rawPassword = $input['password'] ?? null;

if (!is_string($rawLogin) || trim($rawLogin) === '') {
    $errors['login'] = 'Введите логин';
}

// Пароль не обрезаем через trim().
if (!is_string($rawPassword) || $rawPassword === '') {
    $errors['password'] = 'Введите пароль';
}

if ($errors !== []) {
    send_error(422, 'Заполните логин и пароль', $errors);
}

// Отклоняем пароль с нулевым байтом или длиннее 72 байт до password_verify() (ограничение bcrypt).
if (validate_password_limits($rawPassword) !== null) {
    record_login_failure();
    send_error(401, 'Неверный логин или пароль');
}

$login = strtolower(trim($rawLogin));
$pdo = db();
$account = find_user_auth_by_login($pdo, $login);

if ($account === null) {
    // Выравниваем время ответа, чтобы не выдавать факт существования логина.
    password_verify($rawPassword, password_hash('__invalid__', PASSWORD_DEFAULT));
    record_login_failure();
    send_error(401, 'Неверный логин или пароль');
}

if (!password_verify($rawPassword, $account['password_hash'])) {
    record_login_failure();
    send_error(401, 'Неверный логин или пароль');
}

$newCsrf = complete_user_login((int) $account['id']);

send_json(200, [
    'user' => format_user($account),
    'csrf' => $newCsrf,
]);