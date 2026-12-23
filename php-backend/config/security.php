<?php
declare(strict_types=1);

/**
 * HOSTEL 360 - Session, CSRF, XSS, RBAC, File Upload & Audit Helpers
 */
final class Security
{
    public static function startSecureSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $config = require __DIR__ . '/config.php';
        $s = $config['session'];

        session_name($s['name']);
        session_set_cookie_params([
            'lifetime' => $s['lifetime'],
            'path' => '/',
            'httponly' => true,
            'secure' => $s['secure'],
            'samesite' => $s['samesite'],
        ]);
        session_start();

        if (!isset($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
    }

    public static function csrfToken(): string
    {
        self::startSecureSession();
        return (string)$_SESSION['csrf_token'];
    }

    public static function verifyCsrf(?string $token): bool
    {
        self::startSecureSession();
        if (!$token || empty($_SESSION['csrf_token'])) {
            return false;
        }
        return hash_equals((string)$_SESSION['csrf_token'], $token);
    }

    public static function requireRole(array $allowedRoles): array
    {
        self::startSecureSession();
        if (empty($_SESSION['user']) || !in_array($_SESSION['user']['role'], $allowedRoles, true)) {
            http_response_code(403);
            header('Content-Type: application/json');
            echo json_encode(['error' => 'Access denied for this role.']);
            exit;
        }
        return $_SESSION['user'];
    }

    public static function e(?string $value): string
    {
        return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function jsonResponse(int $status, array $payload): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload);
        exit;
    }

    public static function logActivity(PDO $pdo, ?int $actorId, string $role, string $action, string $entityRef, string $details): void
    {
        $stmt = $pdo->prepare(
            'INSERT INTO activity_logs (actor_user_id, actor_role, action, entity_ref, details, ip_address)
             VALUES (:uid, :role, :action, :entity, :details, :ip)'
        );
        $stmt->execute([
            ':uid' => $actorId,
            ':role' => $role,
            ':action' => $action,
            ':entity' => $entityRef,
            ':details' => $details,
            ':ip' => $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
    }
}
