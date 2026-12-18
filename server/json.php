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

function send_error(int $status, string $message, array $errors = []): void
{
    $payload = ['error' => $message];

    if ($errors !== []) {
        $payload['errors'] = $errors;
    }

    send_json($status, $payload);
}

set_exception_handler(function (Throwable $e): void {
    error_log($e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    send_error(500, 'Внутренняя ошибка сервера. Попробуйте позже.');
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

    if (stripos(trim($contentType), 'application/json') !== 0) {
        send_error(415, 'Ожидается тело запроса в формате JSON (Content-Type: application/json)');
    }

    $raw = (string) file_get_contents('php://input');
    $decoded = json_decode($raw, false);

    // stdClass получается только для JSON-объекта ({} или {...}).
    // JSON-массивы ([] / [1, 2]), строки, числа, null и битый JSON дают 400.
    if (json_last_error() !== JSON_ERROR_NONE || !($decoded instanceof stdClass)) {
        send_error(400, 'Тело запроса должно быть корректным JSON-объектом');
    }

    return get_object_vars($decoded);
}