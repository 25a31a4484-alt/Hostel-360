<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/security.php';
require_once __DIR__ . '/../services/GeminiService.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode((string)file_get_contents('php://input'), true) ?: $_POST;
$pdo = Database::getConnection();

if ($method === 'GET') {
    $user = Security::requireRole(['union_leader', 'warden', 'student']);
    if ($user['role'] === 'union_leader') {
        $stmt = $pdo->query('SELECT * FROM complaints ORDER BY created_at DESC');
    } elseif ($user['role'] === 'warden') {
        $stmt = $pdo->prepare('SELECT * FROM complaints WHERE hostel_id = :hid ORDER BY created_at DESC');
        $stmt->execute([':hid' => $user['hostel_id']]);
    } else {
        $stmt = $pdo->prepare('SELECT * FROM complaints WHERE student_id = :sid ORDER BY created_at DESC');
        $stmt->execute([':sid' => $user['student_record_id']]);
    }
    Security::jsonResponse(200, ['complaints' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    if (!Security::verifyCsrf($input['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        Security::jsonResponse(403, ['error' => 'Invalid CSRF token.']);
    }
    $user = Security::requireRole(['student']);
    $title = trim((string)($input['title'] ?? ''));
    $desc = trim((string)($input['description'] ?? ''));
    $category = (string)($input['category'] ?? 'Other');
    $priority = (string)($input['priority'] ?? 'Medium');

    $allowedCats = ['Food', 'Cleanliness', 'Maintenance', 'Facilities', 'Security', 'Other'];
    $allowedPrios = ['Low', 'Medium', 'High', 'Urgent'];
    if ($title === '' || $desc === '' || !in_array($category, $allowedCats, true) || !in_array($priority, $allowedPrios, true)) {
        Security::jsonResponse(400, ['error' => 'Invalid complaint fields.']);
    }

    $sStmt = $pdo->prepare('SELECT s.current_hostel_id, r.room_number FROM students s LEFT JOIN rooms r ON r.id = s.current_room_id WHERE s.id = :sid');
    $sStmt->execute([':sid' => $user['student_record_id']]);
    $stu = $sStmt->fetch();

    $ins = $pdo->prepare(
        'INSERT INTO complaints (student_id, hostel_id, room_number, title, category, priority, description)
         VALUES (:sid, :hid, :room, :title, :cat, :prio, :desc)'
    );
    $ins->execute([
        ':sid' => $user['student_record_id'],
        ':hid' => $stu['current_hostel_id'],
        ':room' => $stu['room_number'] ?: 'TBD',
        ':title' => $title,
        ':cat' => $category,
        ':prio' => $priority,
        ':desc' => $desc,
    ]);
    Security::jsonResponse(201, ['ok' => true, 'id' => (int)$pdo->lastInsertId()]);
}

Security::jsonResponse(405, ['error' => 'Method not allowed.']);
