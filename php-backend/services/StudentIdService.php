<?php
declare(strict_types=1);

/**
 * HOSTEL 360 - Permanent Unique Student ID Generator
 * Generates immutable IDs in format H360-YYYY-XXXX.
 */
final class StudentIdService
{
    public static function generate(PDO $pdo, string $prefix = 'H360'): string
    {
        $year = date('Y');
        $stmt = $pdo->prepare(
            "SELECT permanent_student_id FROM students
             WHERE permanent_student_id LIKE :pattern
             ORDER BY id DESC LIMIT 1"
        );
        $stmt->execute([':pattern' => "{$prefix}-{$year}-%"]);
        $last = $stmt->fetchColumn();

        $nextSeq = 1;
        if ($last) {
            $parts = explode('-', (string)$last);
            $nextSeq = ((int)end($parts)) + 1;
        }

        return sprintf('%s-%s-%04d', $prefix, $year, $nextSeq);
    }

    public static function generateVerificationToken(string $permanentStudentId): string
    {
        return 'VRF-' . strtoupper(bin2hex(random_bytes(3))) . '-' . substr($permanentStudentId, -4);
    }
}
