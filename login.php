<?php

declare(strict_types=1);

require_once __DIR__ . '/server/auth.php';

header('Content-Type: text/html; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];
$error = '';
$csrf = '';

try {
    start_app_session();

    if (current_user() !== null) {
        header('Location: ./index.php', true, 303);
        exit;
    }

    if ($method === 'POST') {
        $token = $_POST['csrf'] ?? '';
        $login = $_POST['login'] ?? '';
        $password = $_POST['password'] ?? '';

        if (!is_string($token) || $token === '' || !hash_equals($_SESSION['csrf'], $token)) {
            http_response_code(403);
            $error = 'Форма устарела. Обновите страницу и повторите вход.';
        } elseif (
            is_string($login) && is_string($password)
            && preg_match('/\A[a-z0-9_-]{3,32}\z/i', trim($login))
            && strlen($password) >= 12 && strlen($password) <= 72 && strpos($password, "\0") === false
        ) {
            $stmt = db()->prepare('SELECT id, password_hash FROM users WHERE login = :login');
            $stmt->execute(['login' => strtolower(trim($login))]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($row && password_verify($password, $row['password_hash'])) {
                establish_login((int) $row['id']);
                header('Location: ./index.php', true, 303);
                exit;
            }

            http_response_code(401);
            $error = 'Неверный логин или пароль.';
        } else {
            http_response_code(401);
            $error = 'Неверный логин или пароль.';
        }
    } elseif ($method !== 'GET' && $method !== 'HEAD') {
        header('Allow: GET, HEAD, POST');
        http_response_code(405);
        $error = 'Этот метод не поддерживается.';
    }

    $csrf = $_SESSION['csrf'];
} catch (Throwable $failure) {
    error_log('IT-LANCE login: ' . $failure->getMessage());
    http_response_code(500);
    $error = 'Сервис входа недоступен. Проверьте подключение к базе данных.';
}

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
?>
<!doctype html>
<html lang="ru">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Вход в личный кабинет — IT-LANCE</title>
  <link rel="stylesheet" href="css/style.css">
</head>

<body class="auth-page">

  <header class="site-header">
    <div class="container site-header__inner">
      <a class="site-header__logo" href="index.php" aria-label="IT-LANCE — на главную страницу">
        <img src="assets/images/logo.png" alt="Логотип IT-LANCE" width="160" height="40">
      </a>
      <div class="site-header__actions">
        <a class="button button--outline" href="index.php">На главную</a>
      </div>
    </div>
  </header>

  <main class="auth-main">
    <div class="container auth-main__inner">
      <section class="auth-card" aria-labelledby="auth-title">
        <h1 class="auth-card__title" id="auth-title">Вход в личный кабинет</h1>
        <p class="auth-card__subtitle">Авторизуйтесь, чтобы отправить заявку на решение IT-задачи</p>

        <?php if ($error !== ''): ?>
          <p class="auth-card__error" role="alert"><?= escape($error) ?></p>
        <?php endif; ?>

        <form class="auth-form" method="post" action="login.php">
          <input type="hidden" name="csrf" value="<?= escape($csrf) ?>">

          <div class="auth-form__field">
            <label class="auth-form__label" for="login">Логин</label>
            <input class="auth-form__input" id="login" name="login" type="text"
              autocomplete="username" maxlength="32" placeholder="Введите логин" required>
          </div>

          <div class="auth-form__field">
            <label class="auth-form__label" for="password">Пароль</label>
            <input class="auth-form__input" id="password" name="password" type="password"
              autocomplete="current-password" maxlength="72" placeholder="От 12 символов" required>
          </div>

          <button class="button button--accent auth-form__submit" type="submit">Войти</button>
        </form>
      </section>
    </div>
  </main>

</body>

</html>