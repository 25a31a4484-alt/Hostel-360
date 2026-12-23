<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/security.php';
require_once __DIR__ . '/../services/TransferService.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode((string)file_get_contents('php://input'), true) ?: $_POST;

if ($method === 'GET') {
    $user = Security::requireRole(['union_leader', 'warden', 'student']);
    $pdo = Database::getConnection();

    if ($user['role'] === 'union_leader') {
        $stmt = $pdo->query('SELECT * FROM transfer_requests ORDER BY created_at DESC');
    } elseif ($user['role'] === 'warden') {
        $stmt = $pdo->prepare('SELECT * FROM transfer_requests WHERE destination_hostel_id = :hid OR source_hostel_id = :hid2 ORDER BY created_at DESC');
        $stmt->execute([':hid' => $user['hostel_id'], ':hid2' => $user['hostel_id']]);
    } else {
        $stmt = $pdo->prepare('SELECT * FROM transfer_requests WHERE student_id = :sid ORDER BY created_at DESC');
        $stmt->execute([':sid' => $user['student_record_id']]);
    }
    Security::jsonResponse(200, ['transfers' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    if (!Security::verifyCsrf($input['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        Security::jsonResponse(403, ['error' => 'Invalid CSRF token.']);
    }

    $action = $input['action'] ?? 'create';

    if ($action === 'approve') {
        $user = Security::requireRole(['warden', 'union_leader']);
        $result = TransferService::approveTransfer(
            (int)($input['transfer_id'] ?? 0),
            (int)($input['room_id'] ?? 0),
            $user,
            trim((string)($input['remarks'] ?? ''))
        );
        Security::jsonResponse($result['ok'] ? 200 : 400, $result);
    }

    if ($action === 'create') {
        $user = Security::requireRole(['student']);
        $pdo = Database::getConnection();

        $dup = $pdo->prepare("SELECT id FROM transfer_requests WHERE student_id = :sid AND status IN ('Pending','Under Review') LIMIT 1");
        $dup->execute([':sid' => $user['student_record_id']]);
        if ($dup->fetchColumn()) {
            Security::jsonResponse(409, ['error' => 'Duplicate active transfer request blocked.']);
        }

        $sStmt = $pdo->prepare('SELECT current_hostel_id, permanent_student_id FROM students WHERE id = :sid LIMIT 1');
        $sStmt->execute([':sid' => $user['student_record_id']]);
        $student = $sStmt->fetch();
        $destId = (int)($input['destination_hostel_id'] ?? 0);
        $reason = trim((string)($input['reason'] ?? ''));

        if (!$student || $destId === (int)$student['current_hostel_id'] || strlen($reason) < 10) {
            Security::jsonResponse(400, ['error' => 'Select a valid different hostel and enter a clear reason.']);
        }

        $ins = $pdo->prepare(
            "INSERT INTO transfer_requests (student_id, permanent_student_id, source_hostel_id, destination_hostel_id, reason, status)
             VALUES (:sid, :pid, :src, :dst, :reason, 'Pending')"
        );
        $ins->execute([
            ':sid' => $user['student_record_id'],
            ':pid' => $student['permanent_student_id'],
            ':src' => $student['current_hostel_id'],
            ':dst' => $destId,
            ':reason' => $reason,
        ]);

        Security::jsonResponse(201, ['ok' => true, 'transfer_id' => (int)$pdo->lastInsertId()]);
    }
}

Security::jsonResponse(405, ['error' => 'Method not allowed.']);
