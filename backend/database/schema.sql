CREATE DATABASE IF NOT EXISTS ticket_shop
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE ticket_shop;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    establishment_name VARCHAR(120) DEFAULT '',
    charge_price VARCHAR(40) DEFAULT '1000 FC',
    lost_token_price VARCHAR(40) DEFAULT '5 $',
    theme_color VARCHAR(20) DEFAULT '#0d6efd',
    last_ticket_number INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS generation_batches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    quantity INT NOT NULL,
    start_number INT NOT NULL,
    end_number INT NOT NULL,
    token_width_mm DECIMAL(6,2) NOT NULL,
    token_height_mm DECIMAL(6,2) NOT NULL,
    grid_cols INT NOT NULL,
    grid_rows INT NOT NULL,
    snapshot_config JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
