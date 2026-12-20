<?php

/*
  Пример настроек подключения к базе данных.

  1. Скопируйте этот файл в config/config.php (рядом).
  2. Укажите в config.php значения своего окружения (таблица ниже).

  config/config.php перечислен в .gitignore и в репозиторий не попадает:
  пароли и адреса реальных серверов не хранят в Git.

  | Окружение               | host      | port | user | password |
  |-------------------------|-----------|------|------|----------|
  | GitHub Codespaces       | 127.0.0.1 | 3306 | root | ''       |
  | OpenServer 5 (Windows)  | 127.0.0.1 | 3306 | root | ''       |
  | MAMP (macOS)            | 127.0.0.1 | 8889 | root | 'root'   |

  Указывайте 127.0.0.1, а не localhost:
  с localhost PHP подключается через сокет и номер порта не учитывает.
*/

return [
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => 'it_lance',
        'user' => 'root',
        'password' => '',
    ],

    // Подробности исключений пишутся только в журнал ошибок PHP, не в HTTP-ответ.
    'debug' => false,

    'session_name' => 'it_lance_session',

    // null: автоматически HTTPS или Codespaces; true: доверенная HTTPS-среда за proxy.
    // Для локального HTTP оставьте null. X-Forwarded-Proto не используется.
    'session_secure' => null,
];