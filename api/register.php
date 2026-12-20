<?php

declare(strict_types=1);

require_once __DIR__ . '/../server/auth.php';

require_method(['POST']);
send_no_store_headers();
start_app_session();

$input = read_json_body();
require_csrf($input);

$pdo = db();
[$clean, $errors] = validate_registration($pdo, $input);

if ($errors !== []) {
    send_error(422, 'Проверьте поля регистрации', $errors);
}

$userId = insert_user($pdo, $clean);
$created = find_user_by_id($pdo, $userId);

send_json(201, [
    'message' => 'Аккаунт успешно создан. Теперь вы можете войти.',
    'user' => $created,
]);