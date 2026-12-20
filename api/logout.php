<?php

declare(strict_types=1);

require_once __DIR__ . '/../server/auth.php';

require_method(['POST']);
send_no_store_headers();
start_app_session();

$input = read_json_body();
require_csrf($input);

destroy_app_session();

send_json(200, [
    'ok' => true,
    'user' => null,
]);