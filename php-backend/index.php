<?php
declare(strict_types=1);
require_once __DIR__ . '/config/security.php';
Security::startSecureSession();
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HOSTEL 360 — Centralized Multi-Hostel Management</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet" />
  <style>
    :root { --h360-navy: #142B4A; --h360-teal: #14B8A6; --h360-bg: #F4F6FA; }
    body { background: var(--h360-bg); color: #263238; }
    .bg-navy { background-color: var(--h360-navy) !important; }
    .btn-navy { background-color: var(--h360-navy); color: #fff; }
    .btn-teal { background-color: var(--h360-teal); color: #0B192C; font-weight: 600; }
  </style>
</head>
<body>
  <nav class="navbar navbar-expand-lg navbar-dark bg-navy">
    <div class="container">
      <a class="navbar-brand fw-bold" href="index.php"><i class="bi bi-building me-2 text-info"></i>HOSTEL 360</a>
      <div class="ms-auto d-flex gap-2">
        <a href="api/auth.php?action=csrf" class="btn btn-outline-light btn-sm">CSRF Check</a>
        <a href="api/transfers.php" class="btn btn-teal btn-sm">Transfers API</a>
      </div>
    </div>
  </nav>
  <main class="container py-5">
    <div class="card border-0 shadow-sm rounded-4 p-4 p-md-5">
      <h1 class="fw-bold" style="color: var(--h360-navy);">One Network. Ten Hostels. One Connected Experience.</h1>
      <p class="text-secondary mt-2">PHP 8+ / PDO / MySQL (<code>hostel360_db</code>) / Bootstrap 5 backend ready for local XAMPP deployment.</p>
      <div class="row g-3 mt-3">
        <div class="col-md-4"><div class="p-3 bg-light rounded-3"><strong>16 Relational Tables</strong><br><small class="text-muted">Import <code>database/database.sql</code> in phpMyAdmin.</small></div></div>
        <div class="col-md-4"><div class="p-3 bg-light rounded-3"><strong>Permanent Student IDs</strong><br><small class="text-muted">Preserved across transactional inter-hostel transfers.</small></div></div>
        <div class="col-md-4"><div class="p-3 bg-light rounded-3"><strong>CSRF &amp; bcrypt Security</strong><br><small class="text-muted">Run <code>php scripts/seed_passwords.php</code> once.</small></div></div>
      </div>
    </div>
  </main>
</body>
</html>
