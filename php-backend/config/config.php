<?php
declare(strict_types=1);

/**
 * HOSTEL 360 - Environment & Application Configuration
 * Read secrets strictly from server environment variables or local untracked .env file.
 */
return [
    'app_name' => 'HOSTEL 360',
    'app_env' => getenv('APP_ENV') ?: 'development',
    'db' => [
        'host' => getenv('DB_HOST') ?: '127.0.0.1',
        'port' => getenv('DB_PORT') ?: '3306',
        'name' => getenv('DB_NAME') ?: 'hostel360_db',
        'user' => getenv('DB_USER') ?: 'root',
        'pass' => getenv('DB_PASS') ?: '',
        'charset' => 'utf8mb4',
    ],
    'session' => [
        'name' => 'HOSTEL360_SESSID',
        'secure' => filter_var(getenv('SESSION_SECURE') ?: 'false', FILTER_VALIDATE_BOOLEAN),
        'samesite' => 'Lax',
        'lifetime' => 3600,
    ],
    'gemini' => [
        'api_key' => getenv('GEMINI_API_KEY') ?: '',
        'model' => 'gemini-helium',
    ],
    'uploads' => [
        'max_bytes' => 5 * 1024 * 1024, // 5 MB
        'allowed_mimes' => ['image/jpeg', 'image/png', 'application/pdf'],
        'dir' => __DIR__ . '/../uploads/',
    ],
];
