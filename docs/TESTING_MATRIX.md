# Workflow Testing Matrix (All 17 End-to-End Cases)

| # | Workflow | How to Verify | Expected Result |
| --- | --- | --- | --- |
| 1 | Student registration | Open `Student Registration`, apply for Emerald Residency | Pending joining request logged & Emerald warden notified |
| 2 | Joining approval | Login as Emerald Warden → Student Joining → pick room → Approve | Status changes to Approved |
| 3 | Unique Student ID generation | Check approved student row | Unique `H360-YYYY-XXXX` generated once; duplicate email blocked |
| 4 | Student login | Login as `aaliya.student@hostel360.demo` | Redirects to Student Dashboard |
| 5 | Warden login | Login as `warden.emerald@hostel360.demo` | Scoped to Emerald Residency only |
| 6 | Admin login | Login as `admin@hostel360.demo` | Full 10-hostel Union Leader Dashboard |
| 7 | Complaint submission | Student → Complaints → try AI Categorize → Submit | Ticket created & warden notified |
| 8 | Complaint resolution | Warden → Complaints → add remarks → Mark Resolved | Student receives update notification |
| 9 | Hostel transfer request | Student → Transfer Hostel → pick destination → Submit | Duplicate active request blocked |
| 10 | Destination warden approval | Target Warden → Transfers → select room → Approve | Atomic update completes |
| 11 | Student hostel update | Student Dashboard / Profile | Shows new hostel & room immediately |
| 12 | Student ID preservation | Compare before/after transfer | Same `H360-YYYY-XXXX` retained |
| 13 | Hostel history preservation | Student → Hostel History | Old stay marked Transferred with leaving date; new stay Active |
| 14 | Room capacity validation | Warden → Rooms → try `-1 Bed` below occupancy | Safeguard blocks change |
| 15 | Payment record creation | Warden → Payments → Issue Invoice & Mark Paid | Receipt number issued & student notified |
| 16 | Notifications | Check header bell badge across roles | Unread count updates & Mark Read clears badge |
| 17 | Unauthorized access prevention | Try admin/warden API endpoints without role in PHP | HTTP 403 returned by `Security::requireRole` |
