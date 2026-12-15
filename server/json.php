<?php

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');

function send_json(int $status, $data): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function send_error(int $status, string $message, array $errors = [], ?string $debug = null): void
{
    $payload = ['error' => $message];

    if ($errors !== []) {
        $payload['errors'] = $errors;
    }

    if ($debug !== null) {
        $payload['debug'] = $debug;
    }

    send_json($status, $payload);
}

set_exception_handler(function (Throwable $e): void {
    error_log($e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());

    $debugMessage = null;
    $configPath = __DIR__ . '/../config/config.php';
    if (is_file($configPath)) {
        $cfg = require $configPath;
        if (is_array($cfg) && !empty($cfg['debug'])) {
            $debugMessage = $e->getMessage();
        }
    }

    send_error(500, 'Внутренняя ошибка сервера. Попробуйте позже.', [], $debugMessage);
});

function require_method(array $allowed): string
{
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        send_error(405, 'Метод ' . $method . ' не поддерживается');
    }

    return $method;
}

function read_json_body(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    if (stripos($contentType, 'application/json') !== 0) {
        send_error(415, 'Ожидается тело запроса в формате JSON (Content-Type: application/json)');
    }

    $raw = (string) file_get_contents('php://input');
    $data = json_decode($raw, true);

    if (!is_array($data)) {
        send_error(400, 'Тело запроса должно быть корректным JSON-объектом');
    }

    return $data;
}