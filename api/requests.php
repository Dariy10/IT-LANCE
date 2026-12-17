<?php

declare(strict_types=1);

require __DIR__ . '/../server/json.php';
require __DIR__ . '/../server/it_lance.php';

require_method(['POST']);
$pdo = db();

$input = read_json_body();
[$clean, $errors] = validate_request($pdo, $input);

if ($errors !== []) {
    send_error(422, 'Проверьте заполнение полей заявки', $errors);
}

$id = insert_request($pdo, $clean);

send_json(201, find_request($pdo, $id));