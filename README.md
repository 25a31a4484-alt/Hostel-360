# HOSTEL 360 — Centralized Multi-Hostel Management Platform

**One Network. Ten Hostels. One Connected Experience.**

HOSTEL 360 connects 10 independent hostels under one integrated management network with a **permanent unique Student ID** (`H360-YYYY-XXXX`) preserved across every inter-hostel transfer.

## Two-Part Architecture

Because this live preview container runs Node.js/Vite rather than Apache/PHP/MySQL, this repository cleanly provides both:

1. **Interactive Web Application (`/src/` + `/server.ts`)**
   - Full public website (Home, About, Features, 10 Connected Hostels directory, How It Works, Contact, Login, Student Registration).
   - Complete Union Leader, Warden (scoped to assigned hostel), and Student dashboards.
   - Server-side Gemini AI integration via Express (`/api/ai/*`) using `GEMINI_API_KEY` (zero keys in frontend, PII redacted).
   - Built-in **PHP & SQL Files Explorer** inside the Union Leader dashboard to inspect and download backend source files.
   - Interactive sandbox persistence uses browser `localStorage` for demonstration only.

2. **Production PHP 8+ / PDO / MySQL Backend (`/php-backend/`)**
   - Complete 16-table relational schema: `php-backend/database/database.sql` (`hostel360_db`).
   - Hardened PDO connector (`ATTR_EMULATE_PREPARES = false`), `password_hash()` / `password_verify()`, HttpOnly session cookies, CSRF validation, RBAC guards, and `.htaccess` protections.
   - Atomic MySQL transaction engine (`TransferService.php`) guaranteeing permanent Student ID preservation and non-destructive `student_hostel_history`.
   - Ready for **XAMPP + Apache + MySQL + phpMyAdmin** and continued development in Google Antigravity.

## Demo Preview Credentials (Interactive Sandbox)

| Role | Email | Password |
| --- | --- | --- |
| Union Leader (Super Admin) | `admin@hostel360.demo` | `Admin@360` |
| Warden (Emerald Residency) | `warden.emerald@hostel360.demo` | `Warden@360` |
| Warden (Sapphire Hall) | `warden.sapphire@hostel360.demo` | `Warden@360` |
| Student (`H360-2024-0001`) | `aaliya.student@hostel360.demo` | `Student@360` |

## Documentation

- [Vercel Deployment Guide (Serverless Backend)](docs/DEPLOYMENT_GUIDE.md)
- [XAMPP & phpMyAdmin Setup (PHP 8+ & MySQL)](docs/INSTALLATION_XAMPP.md)
- [Architecture Overview & Security Checklist](docs/ARCHITECTURE.md)
- [Workflow Testing Matrix](docs/TESTING_MATRIX.md)
