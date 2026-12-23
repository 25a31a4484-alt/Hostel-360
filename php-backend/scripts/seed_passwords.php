<?php
declare(strict_types=1);

/**
 * HOSTEL 360 - One-time CLI Password Initializer for Demo Seed Accounts
 * Run in XAMPP terminal: php php-backend/scripts/seed_passwords.php
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

require_once __DIR__ . '/../config/database.php';

$pdo = Database::getConnection();
$accounts = [
    ['admin@hostel360.demo', getenv('DEMO_ADMIN_PASS') ?: 'Admin@360'],
    ['aaliya.student@hostel360.demo', getenv('DEMO_STUDENT_PASS') ?: 'Student@360'],
    ['rohan.kumar@hostel360.demo', getenv('DEMO_STUDENT_PASS') ?: 'Student@360'],
];

$wardenPass = getenv('DEMO_WARDEN_PASS') ?: 'Warden@360';
$wardenRows = $pdo->query("SELECT email FROM users WHERE role = 'warden'")->fetchAll();
foreach ($wardenRows as $row) {
    $accounts[] = [$row['email'], $wardenPass];
}

$stmt = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE email = :email');
foreach ($accounts as [$email, $plain]) {
    $stmt->execute([
        ':hash' => password_hash($plain, PASSWORD_BCRYPT),
        ':email' => $email,
    ]);
    echo "Updated bcrypt hash for {$email}\n";
}
echo "Done. Remember to change default demo passwords before production use.\n";
