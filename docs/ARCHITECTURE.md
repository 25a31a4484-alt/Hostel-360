# HOSTEL 360 Architecture & Deployment Guide

## Core Architectural Invariants
1. **Immutable Student Identity**: Every student receives one `permanent_student_id` (`H360-YYYY-XXXX`) on first joining approval. It is `UNIQUE` and never regenerated on transfer.
2. **Non-Destructive Transfer History**: `student_hostel_history` rows are never deleted. Transfers execute inside a database transaction (`FOR UPDATE` row locks): close old active row → insert new active row → decrement old room/hostel → increment new room/hostel → update student allocation → write notifications and audit log.
3. **Strict Role Scoping**:
   - `union_leader`: Network-wide access across all 10 hostels.
   - `warden`: Scoped strictly to their assigned `hostel_id` plus incoming transfer requests targeting their hostel.
   - `student`: Access solely to their own profile, digital QR card, transfers, complaints, payments, reviews, and stay history.
4. **AI Safety Boundary**: Gemini API keys stay exclusively server-side. Emails, phone numbers, and Student IDs are redacted before outbound AI calls. Critical approvals remain under human authority.

## Production Hosting & Security Checklist
- Note: **GitHub Pages cannot execute PHP or MySQL**. Deploy `php-backend/` to PHP 8+ / MySQL compatible hosting (Apache/Nginx + PHP-FPM + Managed MySQL/MariaDB).
- Force **HTTPS** and set `SESSION_SECURE=true` so session cookies transmit strictly over TLS.
- Disable `display_errors` in production `php.ini` (`log_errors = On`).
- Replace all demo accounts and passwords before onboarding real residents.
- Restrict `uploads/` via MIME check + size limit + disabling PHP script execution in `uploads/`.
- Schedule daily automated backups of `hostel360_db`.
- Set `GEMINI_API_KEY` only in server environment variables; confirm `.env` is listed in `.gitignore`.
