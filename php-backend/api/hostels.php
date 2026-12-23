<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/security.php';

$pdo = Database::getConnection();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $pdo->query(
        'SELECT h.*, u.full_name AS warden_name, u.email AS warden_email, w.phone AS warden_phone
         FROM hostels h
         LEFT JOIN wardens w ON w.hostel_id = h.id
         LEFT JOIN users u ON u.id = w.user_id
         ORDER BY h.code ASC'
    )->fetchAll();
    Security::jsonResponse(200, ['hostels' => $rows]);
}

Security::jsonResponse(405, ['error' => 'Method not allowed.']);
