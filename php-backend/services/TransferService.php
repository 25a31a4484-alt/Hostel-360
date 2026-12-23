<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/security.php';

/**
 * HOSTEL 360 - Transactional Inter-Hostel Transfer Engine
 * Enforces:
 *  - Destination warden authorization
 *  - Destination room capacity validation
 *  - Permanent Student ID preservation
 *  - Non-destructive student_hostel_history archiving
 *  - Atomic room/hostel occupancy adjustments
 *  - Role-specific notifications & audit logging
 */
final class TransferService
{
    public static function approveTransfer(int $transferId, int $destinationRoomId, array $actorUser, string $remarks = ''): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();

        try {
            $stmt = $pdo->prepare('SELECT * FROM transfer_requests WHERE id = :id FOR UPDATE');
            $stmt->execute([':id' => $transferId]);
            $transfer = $stmt->fetch();

            if (!$transfer) {
                throw new RuntimeException('Transfer request not found.');
            }
            if (!in_array($transfer['status'], ['Pending', 'Under Review'], true)) {
                throw new RuntimeException('Transfer request is already finalized.');
            }
            if ($actorUser['role'] === 'warden' && (int)$actorUser['hostel_id'] !== (int)$transfer['destination_hostel_id']) {
                throw new RuntimeException('Only the destination hostel warden or Union Leader can approve this transfer.');
            }

            // Lock destination room & validate capacity
            $rStmt = $pdo->prepare('SELECT * FROM rooms WHERE id = :rid AND hostel_id = :hid FOR UPDATE');
            $rStmt->execute([':rid' => $destinationRoomId, ':hid' => $transfer['destination_hostel_id']]);
            $destRoom = $rStmt->fetch();
            if (!$destRoom || (int)$destRoom['occupied'] >= (int)$destRoom['capacity']) {
                throw new RuntimeException('Destination room is unavailable or at full capacity.');
            }

            // Lock student record
            $sStmt = $pdo->prepare('SELECT * FROM students WHERE id = :sid FOR UPDATE');
            $sStmt->execute([':sid' => $transfer['student_id']]);
            $student = $sStmt->fetch();
            if (!$student) {
                throw new RuntimeException('Student record not found.');
            }

            $today = date('Y-m-d');
            $oldRoomId = $student['current_room_id'];

            // 1. Close previous active hostel history row (never delete history!)
            $closeHist = $pdo->prepare(
                "UPDATE student_hostel_history
                 SET status = 'Transferred', leaving_date = :today
                 WHERE student_id = :sid AND status = 'Active'"
            );
            $closeHist->execute([':today' => $today, ':sid' => $student['id']]);

            // 2. Append new active history row keeping the SAME permanent_student_id
            $newHist = $pdo->prepare(
                "INSERT INTO student_hostel_history
                 (student_id, permanent_student_id, hostel_id, room_number, joining_date, transfer_reason, approved_by_user_id, status)
                 VALUES (:sid, :pid, :hid, :rnum, :today, :reason, :approver, 'Active')"
            );
            $newHist->execute([
                ':sid' => $student['id'],
                ':pid' => $student['permanent_student_id'],
                ':hid' => $transfer['destination_hostel_id'],
                ':rnum' => $destRoom['room_number'],
                ':today' => $today,
                ':reason' => $transfer['reason'],
                ':approver' => $actorUser['id'],
            ]);

            // 3. Decrement old room & hostel occupancy
            if ($oldRoomId) {
                $pdo->prepare("UPDATE rooms SET occupied = GREATEST(0, occupied - 1), status = 'Available' WHERE id = :rid")
                    ->execute([':rid' => $oldRoomId]);
            }
            $pdo->prepare('UPDATE hostels SET occupied = GREATEST(0, occupied - 1) WHERE id = :hid')
                ->execute([':hid' => $transfer['source_hostel_id']]);

            // 4. Increment destination room & hostel occupancy
            $newOcc = (int)$destRoom['occupied'] + 1;
            $newRoomStatus = $newOcc >= (int)$destRoom['capacity'] ? 'Full' : 'Available';
            $pdo->prepare('UPDATE rooms SET occupied = :occ, status = :st WHERE id = :rid')
                ->execute([':occ' => $newOcc, ':st' => $newRoomStatus, ':rid' => $destinationRoomId]);
            $pdo->prepare('UPDATE hostels SET occupied = occupied + 1 WHERE id = :hid')
                ->execute([':hid' => $transfer['destination_hostel_id']]);

            // 5. Update student current allocation (permanent_student_id remains untouched)
            $pdo->prepare('UPDATE students SET current_hostel_id = :hid, current_room_id = :rid WHERE id = :sid')
                ->execute([':hid' => $transfer['destination_hostel_id'], ':rid' => $destinationRoomId, ':sid' => $student['id']]);

            // 6. Complete transfer request
            $pdo->prepare(
                "UPDATE transfer_requests
                 SET status = 'Completed', allocated_room_id = :rid, reviewed_by_user_id = :uid, remarks = :remarks
                 WHERE id = :tid"
            )->execute([
                ':rid' => $destinationRoomId,
                ':uid' => $actorUser['id'],
                ':remarks' => $remarks ?: 'Approved. Permanent Student ID preserved.',
                ':tid' => $transferId,
            ]);

            // 7. Notify student
            $pdo->prepare(
                "INSERT INTO notifications (target_role, target_user_id, category, title, message)
                 VALUES ('student', :uid, 'Transfer', 'Hostel Transfer Completed', :msg)"
            )->execute([
                ':uid' => $student['user_id'],
                ':msg' => "Your transfer to Room {$destRoom['room_number']} is complete. Permanent ID {$student['permanent_student_id']} remains unchanged.",
            ]);

            Security::logActivity(
                $pdo,
                (int)$actorUser['id'],
                $actorUser['role'],
                'Completed Transfer',
                $student['permanent_student_id'],
                "Transferred from hostel #{$transfer['source_hostel_id']} to #{$transfer['destination_hostel_id']} room {$destRoom['room_number']}."
            );

            $pdo->commit();
            return ['ok' => true, 'permanent_student_id' => $student['permanent_student_id'], 'room_number' => $destRoom['room_number']];
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }
}
