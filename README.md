# Healthcare Resource Finder - Phase 4

Team members:
- Halema Diab
- Zahraa Al-Naami
- Izma Khurram
- Niya Jogi
- Nuzhat Tabassum
- Maryam Ahmed


Node.js + Express backend, MySQL database, static HTML/CSS/JS frontend, plus a separate PHP SQL-injection demo.

```
frontend/   HTML pages, css/, js/
backend/    server.js, config/database.js, middleware/, routes/
database/   create.sql, load.sql, grants.sql, seed_passwords.js, data/*.csv
sqli_demo/  PHP/MySQLi lecture demo (own database `sqli_demo`) - NOT part of the app
docs/       SQL_INJECTION_REPORT.md, REQUIREMENTS_AND_TESTS.md, evidence/
tests/      api_test.js (automated API tests)
```

## Requirements
Node 18+ (tested on 22), MySQL 8 or MariaDB 10.x, PHP 8 with mysqli (only for the SQL-injection demo).

## First-time setup
```bash
npm install
cp .env.example .env            # then edit: DB_PASSWORD, SESSION_SECRET

cd database
mysql --local-infile=1 -u root -p < create.sql   # !! INITIAL SETUP ONLY - DROPS and recreates healthcare_finder
OR Get-Content create.sql | mysql --local-infile=1 -u root -p   #Windows powershell

mysql --local-infile=1 -u root -p < load.sql     # loads data/*.csv (run once, from the database/ folder)
OR Get-Content load.sql | mysql --local-infile=1 -u root -p #Windows powershell

mysql -u root -p < grants.sql                    # least-privilege 'hrf_app' account (edit its password to match .env)
OR Get-Content grants.sql | mysql -u root -p #Windows Powershell

cd ..
npm run seed-passwords          # gives the seeded demo users a real bcrypt password hash
npm start                       # http://localhost:3000
```
If `LOAD DATA LOCAL INFILE` is refused: `SET GLOBAL local_infile=1;` in MySQL.

**Which scripts are safe to re-run?** `create.sql` and `sqli_demo/setup_demo.sql` DROP their databases - setup only.
`load.sql` fails/duplicates if data already exists. Normal use only needs `npm start`. `seed-passwords` is idempotent.

Demo logins (after `seed-passwords`): `user1@example.com` (administrator) and `user2@example.com`...`user10@example.com`
(regular users), all with password `Password123!` (override with `DEMO_PASSWORD`). Change/remove before any real deployment.

## SQL injection demo (Part A vulnerable / Part B prepared)
```bash
mysql -u root -p < sqli_demo/setup_demo.sql
cd sqli_demo && php -S 127.0.0.1:8080       # open http://127.0.0.1:8080/index.html
```
Full explanation and captured output: `docs/SQL_INJECTION_REPORT.md`.

## Tests
`npm start` in one terminal, `npm test` in another (needs the seeded database; creates and deletes its own records).

## Design notes / assumptions (read before the demo)
- **Frontend -> API -> MySQL.** Browser JS only calls `/api/*`; it never touches MySQL. 
  but submit via `fetch` to Express routes instead of `*.php` actions.
- **Search matching rule:** blank fields are ignored; Uninsured/Underinsured only match
  eligibility rules with `InsuranceRequired = 0`; any other status matches both; income must fall between MinIncome and MaxIncome (NULL = unbounded).
- **Reports:** admin-only `reports.html` (clinics per city, services per clinic, clinics per service, most saved, users by insurance, clinics missing eligibility). 
- **Security:** bcrypt password hashes, server-side admin checks (re-read from DB), prepared statements everywhere (`pool.execute`),
  session cookie (httpOnly, sameSite=lax) + required `X-Requested-With` header on writes, output escaped via `textContent`, `.env` git-ignored.
  Not included (out of scope): rate limiting, HTTPS, a persistent session store.


