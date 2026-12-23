# XAMPP, MySQL & phpMyAdmin Installation Guide

## Prerequisites
- XAMPP with PHP 8.0+, Apache, and MySQL / MariaDB
- Local browser access to `http://localhost/phpmyadmin`

## Step-by-Step Setup

1. **Copy the PHP Backend**
   - Copy the `php-backend/` directory into your XAMPP `htdocs` folder:
     - Windows: `C:\xampp\htdocs\hostel-360`
     - macOS/Linux: `/opt/lampp/htdocs/hostel-360`

2. **Start Services**
   - Open the XAMPP Control Panel and start **Apache** and **MySQL**.

3. **Import `database.sql`**
   - Open `http://localhost/phpmyadmin`.
   - Click **Import** → choose `php-backend/database/database.sql` → click **Go**.
   - Confirm database `hostel360_db` appears with all **16 tables** (`users`, `hostels`, `wardens`, `rooms`, `students`, `student_hostel_history`, `joining_requests`, `transfer_requests`, `complaints`, `payments`, `payment_receipts`, `reviews`, `notifications`, `announcements`, `activity_logs`, `system_settings`).

4. **Initialize Real bcrypt Password Hashes**
   - From terminal inside `hostel-360`:
     ```bash
     php scripts/seed_passwords.php
     ```

5. **Configure Environment Variables**
   - Set `DB_HOST`, `DB_NAME=hostel360_db`, `DB_USER`, `DB_PASS`, and optional `GEMINI_API_KEY` in Apache `SetEnv` or system environment variables. Never commit secrets to GitHub.

6. **Verify in Browser**
   - Open `http://localhost/hostel-360/index.php`.
   - Test CSRF endpoint: `http://localhost/hostel-360/api/auth.php?action=csrf`.
