<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/security.php';

Security::startSecureSession();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$input = json_decode((string)file_get_contents('php://input'), true) ?: $_POST;

if ($method === 'GET' && $action === 'csrf') {
    Security::jsonResponse(200, ['csrf_token' => Security::csrfToken()]);
}

if ($method === 'POST' && $action === 'login') {
    if (!Security::verifyCsrf($input['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        Security::jsonResponse(403, ['error' => 'Invalid CSRF token.']);
    }

    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
        Security::jsonResponse(400, ['error' => 'Valid email and password are required.']);
    }

    $pdo = Database::getConnection();
    $stmt = $pdo->prepare(
        'SELECT u.id, u.email, u.password_hash, u.role, u.full_name, u.is_active,
                w.hostel_id AS warden_hostel_id, s.id AS student_record_id, s.permanent_student_id
         FROM users u
         LEFT JOIN wardens w ON w.user_id = u.id
         LEFT JOIN students s ON s.user_id = u.id
         WHERE u.email = :email LIMIT 1'
    );
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    if (!$user || !(int)$user['is_active'] || !password_verify($password, $user['password_hash'])) {
        Security::jsonResponse(401, ['error' => 'Invalid credentials or inactive account.']);
    }

    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id' => (int)$user['id'],
        'email' => $user['email'],
        'role' => $user['role'],
        'name' => $user['full_name'],
        'hostel_id' => $user['warden_hostel_id'] ? (int)$user['warden_hostel_id'] : null,
        'student_record_id' => $user['student_record_id'] ? (int)$user['student_record_id'] : null,
        'permanent_student_id' => $user['permanent_student_id'] ?? null,
    ];

    Security::logActivity($pdo, (int)$user['id'], $user['role'], 'Signed In', (string)$user['id'], "Authenticated via password_verify.");
    Security::jsonResponse(200, ['user' => $_SESSION['user']]);
}

if ($method === 'POST' && $action === 'logout') {
    $_SESSION = [];
    session_destroy();
    Security::jsonResponse(200, ['ok' => true]);
}

Security::jsonResponse(404, ['error' => 'Unknown auth action.']);
