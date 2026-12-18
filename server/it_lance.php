<?php

declare(strict_types=1);

require_once __DIR__ . '/db.php';

const ALLOWED_URGENCY = ['planned', 'normal', 'urgent'];

function find_articles(PDO $pdo): array
{
    $sql = 'SELECT a.id, a.title, a.summary, a.details,
                   c.slug AS category, c.title AS categoryTitle
            FROM articles AS a
            JOIN article_categories AS c ON c.id = a.category_id
            ORDER BY a.id ASC';

    $rows = $pdo->query($sql)->fetchAll();

    return array_map(static function (array $row): array {
        return [
            'id' => (int) $row['id'],
            'title' => $row['title'],
            'summary' => $row['summary'],
            'details' => $row['details'],
            'category' => $row['category'],
            'categoryTitle' => $row['categoryTitle'],
        ];
    }, $rows);
}

function find_direction_id(PDO $pdo, string $titleOrSlug): ?int
{
    $stmt = $pdo->prepare(
        'SELECT id FROM directions WHERE slug = :slug OR title = :title LIMIT 1'
    );
    $stmt->execute([
        'slug' => $titleOrSlug,
        'title' => $titleOrSlug,
    ]);

    $id = $stmt->fetchColumn();
    return $id === false ? null : (int) $id;
}

function validate_request(PDO $pdo, array $input): array
{
    $errors = [];
    $clean = [];

    $name = $input['name'] ?? null;
    if (!is_string($name) || trim($name) === '') {
        $errors['name'] = 'Заполните это поле';
    } else {
        $name = trim($name);
        $len = mb_strlen($name);
        if ($len < 2 || $len > 50) {
            $errors['name'] = 'Имя должно содержать от 2 до 50 символов';
        } else {
            $clean['client_name'] = $name;
        }
    }

    $phone = $input['phone'] ?? null;
    if (!is_string($phone) || trim($phone) === '') {
        $errors['phone'] = 'Заполните это поле';
    } else {
        $phone = trim($phone);
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (!preg_match('/^\+?[0-9\s\-\(\)]{10,18}$/', $phone) || strlen($digits) < 10 || strlen($digits) > 15) {
            $errors['phone'] = 'Укажите корректный телефон (от 10 до 15 цифр)';
        } else {
            $clean['phone'] = $phone;
        }
    }

    $email = $input['email'] ?? null;
    if (!is_string($email) || trim($email) === '') {
        $errors['email'] = 'Заполните это поле';
    } else {
        $email = trim($email);
        if (mb_strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $errors['email'] = 'Введите корректный адрес электронной почты';
        } else {
            $clean['email'] = $email;
        }
    }

    $urgency = $input['urgency'] ?? null;
    if (!is_string($urgency) || !in_array($urgency, ALLOWED_URGENCY, true)) {
        $errors['urgency'] = 'Выберите допустимую срочность задачи';
    } else {
        $clean['urgency'] = $urgency;
    }

    $devices = $input['devices'] ?? null;
    if (!is_int($devices)) {
        $errors['devices'] = 'Укажите количество устройств целым числом';
    } elseif ($devices < 1 || $devices > 500) {
        $errors['devices'] = 'Количество устройств должно быть от 1 до 500';
    } elseif (($clean['urgency'] ?? '') === 'urgent' && $devices > 50) {
        $errors['devices'] = 'Срочный выезд доступен для инфраструктуры до 50 устройств';
    } else {
        $clean['devices_count'] = $devices;
    }

    $message = $input['message'] ?? null;
    if (!is_string($message) || trim($message) === '') {
        $errors['message'] = 'Заполните это поле';
    } else {
        $message = trim($message);
        $len = mb_strlen($message);
        if ($len < 15 || $len > 1000) {
            $errors['message'] = 'Описание задачи должно содержать от 15 до 1000 символов';
        } else {
            $clean['message'] = $message;
        }
    }

    // Проверка существования направления в таблице directions (правило, которое знает только сервер)
    $direction = $input['direction'] ?? null;
    if ($direction === null || $direction === '') {
        $clean['direction_id'] = null;
    } elseif (!is_string($direction)) {
        $errors['direction'] = 'Некорректный формат направления';
    } else {
        $directionId = find_direction_id($pdo, trim($direction));
        if ($directionId === null) {
            $errors['direction'] = 'Выбранное направление не найдено в справочнике';
        } else {
            $clean['direction_id'] = $directionId;
        }
    }

    return [$clean, $errors];
}

function insert_request(PDO $pdo, array $data): int
{
    $stmt = $pdo->prepare(
        'INSERT INTO requests (user_id, direction_id, client_name, phone, email, devices_count, urgency, message)
         VALUES (:user_id, :direction_id, :client_name, :phone, :email, :devices_count, :urgency, :message)'
    );

    // user_id задаёт серверный обработчик из сессии; клиентское значение сюда не попадает.
    $stmt->execute([
        'user_id' => $data['user_id'] ?? null,
        'direction_id' => $data['direction_id'],
        'client_name' => $data['client_name'],
        'phone' => $data['phone'],
        'email' => $data['email'],
        'devices_count' => $data['devices_count'],
        'urgency' => $data['urgency'],
        'message' => $data['message'],
    ]);

    return (int) $pdo->lastInsertId();
}

function find_request(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT r.id, r.user_id, u.name AS user_name,
                r.client_name, r.phone, r.email, r.devices_count, r.urgency, r.message, r.created_at,
                d.slug AS direction, d.title AS directionTitle
         FROM requests AS r
         LEFT JOIN users AS u ON u.id = r.user_id
         LEFT JOIN directions AS d ON d.id = r.direction_id
         WHERE r.id = :id'
    );
    $stmt->execute(['id' => $id]);
    $row = $stmt->fetch();

    if ($row === false) {
        return null;
    }

    return [
        'id' => (int) $row['id'],
        'userId' => $row['user_id'] === null ? null : (int) $row['user_id'],
        'userName' => $row['user_name'],
        'name' => $row['client_name'],
        'phone' => $row['phone'],
        'email' => $row['email'],
        'devices' => (int) $row['devices_count'],
        'urgency' => $row['urgency'],
        'message' => $row['message'],
        'direction' => $row['direction'],
        'directionTitle' => $row['directionTitle'],
        'createdAt' => $row['created_at'],
    ];
}