<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/security.php';
require_once __DIR__ . '/../services/StudentIdService.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode((string)file_get_contents('php://input'), true) ?: $_POST;
$pdo = Database::getConnection();

if ($method === 'GET') {
    $user = Security::requireRole(['union_leader', 'warden']);
    if ($user['role'] === 'union_leader') {
        $stmt = $pdo->query('SELECT * FROM joining_requests ORDER BY created_at DESC');
    } else {
        $stmt = $pdo->prepare('SELECT * FROM joining_requests WHERE preferred_hostel_id = :hid ORDER BY created_at DESC');
        $stmt->execute([':hid' => $user['hostel_id']]);
    }
    Security::jsonResponse(200, ['joining_requests' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    if (!Security::verifyCsrf($input['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        Security::jsonResponse(403, ['error' => 'Invalid CSRF token.']);
    }

    $action = $input['action'] ?? 'apply';

    if ($action === 'approve') {
        $user = Security::requireRole(['warden', 'union_leader']);
        $requestId = (int)($input['request_id'] ?? 0);
        $roomId = (int)($input['room_id'] ?? 0);

        $pdo->beginTransaction();
        try {
            $reqStmt = $pdo->prepare('SELECT * FROM joining_requests WHERE id = :id FOR UPDATE');
            $reqStmt->execute([':id' => $requestId]);
            $req = $reqStmt->fetch();
            if (!$req || $req['status'] === 'Approved') {
                throw new RuntimeException('Application not found or already approved.');
            }
            if ($user['role'] === 'warden' && (int)$user['hostel_id'] !== (int)$req['preferred_hostel_id']) {
                throw new RuntimeException('Wardens may only approve applications for their assigned hostel.');
            }

            $dup = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
            $dup->execute([':email' => $req['email']]);
            if ($dup->fetchColumn()) {
                throw new RuntimeException('Duplicate registration blocked: email already registered.');
            }

            $rStmt = $pdo->prepare('SELECT * FROM rooms WHERE id = :rid AND hostel_id = :hid FOR UPDATE');
            $rStmt->execute([':rid' => $roomId, ':hid' => $req['preferred_hostel_id']]);
            $room = $rStmt->fetch();
            if (!$room || (int)$room['occupied'] >= (int)$room['capacity']) {
                throw new RuntimeException('Selected room is full or invalid.');
            }

            $permanentId = StudentIdService::generate($pdo);
            $vrfToken = StudentIdService::generateVerificationToken($permanentId);

            $uStmt = $pdo->prepare("INSERT INTO users (email, password_hash, role, full_name) VALUES (:e, :h, 'student', :n)");
            $uStmt->execute([':e' => $req['email'], ':h' => $req['password_hash'], ':n' => $req['full_name']]);
            $newUserId = (int)$pdo->lastInsertId();

            $sStmt = $pdo->prepare(
                "INSERT INTO students (permanent_student_id, user_id, current_hostel_id, current_room_id, phone, emergency_contact_name, emergency_contact_phone, department, year_of_study, verification_token, joining_date, status)
                 VALUES (:pid, :uid, :hid, :rid, :ph, :ecn, :ecp, :dept, :yr, :vrf, :dt, 'Active')"
            );
            $sStmt->execute([
                ':pid' => $permanentId,
                ':uid' => $newUserId,
                ':hid' => $req['preferred_hostel_id'],
                ':rid' => $roomId,
                ':ph' => $req['phone'],
                ':ecn' => $req['emergency_contact_name'],
                ':ecp' => $req['emergency_contact_phone'],
                ':dept' => $req['department'],
                ':yr' => $req['year_of_study'],
                ':vrf' => $vrfToken,
                ':dt' => date('Y-m-d'),
            ]);
            $studentId = (int)$pdo->lastInsertId();

            $pdo->prepare(
                "INSERT INTO student_hostel_history (student_id, permanent_student_id, hostel_id, room_number, joining_date, transfer_reason, approved_by_user_id, status)
                 VALUES (:sid, :pid, :hid, :rnum, :dt, 'Initial admission approval', :approver, 'Active')"
            )->execute([
                ':sid' => $studentId,
                ':pid' => $permanentId,
                ':hid' => $req['preferred_hostel_id'],
                ':rnum' => $room['room_number'],
                ':dt' => date('Y-m-d'),
                ':approver' => $user['id'],
            ]);

            $nextOcc = (int)$room['occupied'] + 1;
            $pdo->prepare('UPDATE rooms SET occupied = :o, status = :s WHERE id = :rid')
                ->execute([':o' => $nextOcc, ':s' => $nextOcc >= (int)$room['capacity'] ? 'Full' : 'Available', ':rid' => $roomId]);
            $pdo->prepare('UPDATE hostels SET occupied = occupied + 1 WHERE id = :hid')->execute([':hid' => $req['preferred_hostel_id']]);
            $pdo->prepare("UPDATE joining_requests SET status = 'Approved', reviewed_by_user_id = :u, generated_student_id = :pid WHERE id = :id")
                ->execute([':u' => $user['id'], ':pid' => $permanentId, ':id' => $requestId]);

            $pdo->commit();
            Security::jsonResponse(200, ['ok' => true, 'permanent_student_id' => $permanentId]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            Security::jsonResponse(400, ['error' => $e->getMessage()]);
        }
    }
}

Security::jsonResponse(405, ['error' => 'Method not allowed.']);
