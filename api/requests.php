<?php

declare(strict_types=1);

require __DIR__ . '/../server/json.php';
require __DIR__ . '/../server/it_lance.php';

$method = require_method(['GET', 'POST']);
$pdo = db();

if ($method === 'GET' && isset($_GET['id'])) {
    $id = filter_var($_GET['id'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $found = $id === false ? null : find_request($pdo, $id);

    if ($found === null) {
        send_error(404, 'Заявка не найдена');
    }

    send_json(200, $found);
}

if ($method === 'GET') {
    $rows = $pdo->query(
        'SELECT r.id, r.client_name, r.devices_count, r.urgency, r.created_at, d.title AS directionTitle
         FROM requests AS r
         LEFT JOIN directions AS d ON d.id = r.direction_id
         ORDER BY r.id DESC
         LIMIT 20'
    )->fetchAll();

    send_json(200, $rows);
}

$input = read_json_body();
[$clean, $errors] = validate_request($pdo, $input);

if ($errors !== []) {
    send_error(422, 'Проверьте заполнение полей заявки', $errors);
}

$id = insert_request($pdo, $clean);

header('Location: requests.php?id=' . $id);
send_json(201, find_request($pdo, $id));