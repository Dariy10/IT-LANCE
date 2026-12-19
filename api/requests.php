<?php

declare(strict_types=1);

require_once __DIR__ . '/../server/auth.php';
require_once __DIR__ . '/../server/it_lance.php';

require_method(['POST']);
send_no_store_headers();
start_app_session();

$pdo = db();
$user = require_auth($pdo);

$input = read_json_body();
require_csrf($input);

[$clean, $errors] = validate_request($pdo, $input);

if ($errors !== []) {
    send_error(422, 'Проверьте заполнение полей заявки', $errors);
}

// Автор заявки назначается строго сервером из сессии; любой user_id из тела запроса игнорируется.
$clean['user_id'] = (int) $user['id'];

$id = insert_request($pdo, $clean);

send_json(201, find_request($pdo, $id));