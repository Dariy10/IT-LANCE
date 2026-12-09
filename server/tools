<?php

declare(strict_types=1);

fwrite(STDERR, 'Введите учебный пароль (12–72 символа без пробелов) и нажмите Enter: ');
$input = fgets(STDIN);
if ($input === false) {
    fwrite(STDERR, PHP_EOL . 'Пароль не получен. Запустите команду в консоли.' . PHP_EOL);
    exit(1);
}

$password = rtrim($input, "\r\n");
if (!preg_match('/\A[\x21-\x7e]{12,72}\z/', $password)) {
    fwrite(STDERR, 'Нужны 12–72 латинские буквы, цифры или знаки без пробелов.' . PHP_EOL);
    exit(1);
}

echo password_hash($password, PASSWORD_DEFAULT), PHP_EOL;
