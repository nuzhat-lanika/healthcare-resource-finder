# Requirements checklist and test status

**Important:** no rubric/assignment handout was provided. Requirements below come from the three PDFs (Tasks A-C), the lecture slides and the project prompt.
Status legend: DONE-TESTED = I ran it in this build environment (MariaDB 10.11, Node 22, PHP 8.3). DONE-UNTESTED = implemented, not run in a browser. YOU = you must do it.

| # | Requirement | Where | Status |
|---|---|---|---|
| A | Normalization write-up (6 relations, FDs, 1NF-3NF) | Task A PDF | Content from your PDF; **see issues below - not edited by me** |
| C1 | create.sql with PKs/FKs/ON DELETE CASCADE/UNIQUE | database/create.sql | DONE-TESTED (runs cleanly) |
| C2 | load.sql + CSVs | database/load.sql, data/ | DONE-TESTED (10/10/10/20/30/10 rows loaded) - data reconstructed, see README |
| B1 | 7 insert forms | frontend/register, insert_user, insert_clinic, insert_service, insert_eligibility, insert_clinic_service, save_clinic | Backend DONE-TESTED; page rendering DONE-UNTESTED |
| B2 | 5 update forms | update_clinic/clinicservice/eligibility/service/user | Backend DONE-TESTED; pages UNTESTED in browser |
| B3 | 6 delete forms | delete_clinic/clinicservice/eligibility/savedclinic/service/user | Backend DONE-TESTED; pages UNTESTED in browser |
| R | Admin reports (6 aggregate queries) | routes/reports.js, reports.html | Backend DONE-TESTED; page UNTESTED in browser |
| B4 | search_clinic.html + search_results.html (DB driven) | frontend + routes/search.js | Backend DONE-TESTED; pages UNTESTED in browser |
| X | Login/logout/registration, hashing, roles | routes/auth.js, middleware/auth.js | DONE-TESTED |
| X | Saved clinics (save, list, remove, duplicates, isolation) | routes/savedClinics.js, saved_clinics.html | Backend DONE-TESTED |
| X | Admin dashboard (lists + links) | admin_dashboard.html | Endpoints DONE-TESTED; page UNTESTED in browser |
| S1 | Vulnerable login demo, lecture Examples 1 and 2 | sqli_demo/vulnerable_login.php | DONE-TESTED (curl) |
| S2 | Prepared-statement version, same inputs | sqli_demo/prepared_login.php | DONE-TESTED (curl) |
| S3 | Comparison write-up | docs/SQL_INJECTION_REPORT.md | DONE |
| D | Screenshots, DB screenshots, final demo | - | **YOU** (list below) |

## Automated API results (`npm test`): 92 passed, 0 failed
Full per-check output: `docs/evidence/api_test_output.txt`. Covered: registration (valid, duplicate, mismatch, short password, invalid email, IsAdmin escalation attempt),
login (valid, wrong password, unknown email, injection string), logout, role enforcement (anonymous / regular user / admin) for users, clinics and services,
service CRUD, clinic CRUD with transactional ClinicService insert, link create/duplicate/update/delete, eligibility CRUD (auto-numbering, min>max, NULL income),
search (all, city, ZIP, service, complete criteria, partial, uninsured vs insured income rules, no results, injection string, bad ZIP, new clinic appears),
saved clinics (save, duplicate, nonexistent, body-UserID ignored, per-user isolation, cross-user delete blocked, remove), user admin CRUD, last-admin protection,
cascade deletes, password hashes never returned.

SQL-injection demo results are in `docs/SQL_INJECTION_REPORT.md` / `docs/evidence/sqli_run_output.txt`.
Permission checks run: the `sqli_demo` account is denied SELECT on healthcare_finder, UPDATE, and DROP; the `hrf_app` account is denied DROP.

## NOT tested (be honest in your demo)
- Any page in a real browser (layout, JS form submission, dropdown population, redirects, confirm dialogs). The Express server serves all 25 pages (HTTP 200) and every href/src/redirect resolves, but I did not click through them.
- The `LOAD DATA LOCAL INFILE` path on your machine (local_infile settings vary).

## What you need to run and capture
1. Fresh setup per README. Screenshot: `SHOW TABLES;` and `DESCRIBE` for each table; `SELECT COUNT(*)` per table.
2. In a browser: register -> login -> search (full criteria, partial, no match) -> save clinic -> save again (error message) -> My Saved Clinics -> remove.
3. Log in as `user1@example.com`: admin dashboard; add/update/delete a clinic, service, eligibility rule, link, user. After each, show the matching `SELECT` in MySQL.
4. Log in as a regular user, open an admin page / try an admin action: screenshot the "Administrator access required" / 403 message.
5. SQL injection: both forms, both payloads each, screenshot the shown SQL and result rows (Part A: 1 row and 5 rows; Part B: 0 rows).

## Issues in the Task A document (found while reviewing; not edited)
- SavedClinic key is stated as (UserID, ClinicID, SavedID) in 1NF/2NF but "SavedID determines UserID and ClinicID" in 3NF; create.sql uses SavedID as PK with UNIQUE(UserID, ClinicID). Say there are two candidate keys.
- The 2NF section is only a diagram with no text; Email is a UNIQUE candidate key in the SQL but not mentioned; diagram says "Street Address" but the column is `Address`.

## Update: Phase 1 alignment and rubric notes
- Previous phase scored 30/30 with no comments, so no corrections are carried over for "Technical Improvements". (The Task A observations above are optional polish only.)
- Dashboards (Phase 1): regular users get `dashboard.html` (name, email, insurance status, income, links); admins get `admin_dashboard.html` = own profile + clinic management (Add button, search form, Update / Remove buttons per clinic) + other admin tools and tables. Login lands on the dashboard; admins are redirected to the admin one.
- Search results (Phase 1): 10 clinics per page with Previous/Next, service tags and eligibility tags.
- About page (Phase 1): data sources, data collection, privacy, admin contact. The contact email is the seeded sample admin address - change it.
- Evidence that CRUD changes MySQL: `docs/evidence/crud_changes_database.txt` (API call, then a direct SELECT in MySQL after create / update / delete; 0 orphan rows after delete).
- Phase 1 features NOT built (schema from Task A has no place for them): saving clinics into named categories (e.g. "dental care"), and ranking results by "eligibility fit" (results are filtered and ordered by city/name instead).
