SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS it_lance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE it_lance;

DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS directions;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS article_categories;

CREATE TABLE article_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(40) NOT NULL,
  title VARCHAR(80) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_article_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE articles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  summary VARCHAR(300) NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_articles_category (category_id),
  CONSTRAINT fk_articles_category
    FOREIGN KEY (category_id) REFERENCES article_categories (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE directions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(40) NOT NULL,
  title VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_directions_slug (slug),
  UNIQUE KEY uq_directions_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  login VARCHAR(32) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_login (login),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  direction_id INT UNSIGNED NULL,
  client_name VARCHAR(50) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  email VARCHAR(254) NOT NULL,
  devices_count SMALLINT UNSIGNED NOT NULL,
  urgency ENUM('planned', 'normal', 'urgent') NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_requests_user (user_id),
  KEY idx_requests_direction (direction_id),
  CONSTRAINT fk_requests_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT fk_requests_direction
    FOREIGN KEY (direction_id) REFERENCES directions (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT chk_requests_devices CHECK (devices_count BETWEEN 1 AND 500)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;