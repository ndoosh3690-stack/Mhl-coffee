<?php
declare(strict_types=1);

const DB_HOST = '127.0.0.1';
const DB_NAME = 'mhl_coffee';
const DB_USER = 'root';
const DB_PASS = '';

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]
    );
    return $pdo;
}

function json_response(array $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function request_data(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '[]', true);
    return is_array($data) ? $data : [];
}

function ensure_customer_reviews(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS customer_reviews (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        reviewer_name VARCHAR(120) NOT NULL,
        rating TINYINT UNSIGNED NOT NULL,
        review_text TEXT NOT NULL,
        is_visible TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_reviews_created(created_at)
    ) ENGINE=InnoDB");

    $column = $pdo->query("SHOW COLUMNS FROM customer_reviews LIKE 'is_visible'")->fetch();
    if (!$column) {
        $pdo->exec("ALTER TABLE customer_reviews ADD COLUMN is_visible TINYINT(1) NOT NULL DEFAULT 1 AFTER review_text");
    }
}

function clean_phone(mixed $phone): string {
    $digits = preg_replace('/\D+/', '', (string)$phone);
    if (!preg_match('/^\d{8}$/', $digits)) throw new InvalidArgumentException('Phone must contain exactly 8 digits after +966 5.');
    return '+9665' . $digits;
}

function customer_id(PDO $pdo, string $name, string $phone): int {
    $stmt = $pdo->prepare('INSERT INTO customers(name, phone) VALUES(?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), id = LAST_INSERT_ID(id)');
    $stmt->execute([$name, $phone]);
    return (int)$pdo->lastInsertId();
}
