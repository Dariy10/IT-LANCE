<?php

declare(strict_types=1);

require_once __DIR__ . '/../server/auth.php';

require_method(['GET']);
send_no_store_headers();
start_app_session();

$user = current_user(db());

send_json(200, [
    'user' => $user,
    'csrf' => ensure_csrf_token(),
]);