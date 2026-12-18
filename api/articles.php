<?php

declare(strict_types=1);

require __DIR__ . '/../server/json.php';
require __DIR__ . '/../server/it_lance.php';

require_method(['GET']);

send_json(200, find_articles(db()));