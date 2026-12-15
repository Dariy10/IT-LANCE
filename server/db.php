<?php

declare(strict_types=1);

function load_config(): array
{
    $path = __DIR__ . '/../config/config.php';

    if (!is_file($path)) {
        throw new RuntimeException('Файл настроек config/config.php не найден. Скопируйте его из config/config.example.php.');
    }

    $config = require $path;

    if (!is_array($config) || !isset($config['db']) || !is_array($config['db'])) {
        throw new RuntimeException('Некорректный формат файла config/config.php.');
    }

    return $config;
}

function db(): PDO
{
    static $pdo = null;

    if ($pdo === null) {
        $db = load_config()['db'];

        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            $db['host'] ?? '127.0.0.1',
            (int) ($db['port'] ?? 3306),
            $db['name'] ?? 'it_lance'
        );

        $pdo = new PDO($dsn, (string) ($db['user'] ?? 'root'), (string) ($db['password'] ?? ''), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }

    return $pdo;
}