# SQL Injection Demonstration and Prevention

Follows the lecture "SQL Injections" (slides 9-10 web app + query, 12-13 True WHERE clause and comments,
16-17 Examples 1 and 2, 30-32 prepared statements). Everything runs against an **isolated demo database**
(`sqli_demo`, synthetic employees) - never against `healthcare_finder`.

| | Part A (vulnerable) | Part B (protected) |
|---|---|---|
| File | `sqli_demo/vulnerable_login.php` | `sqli_demo/prepared_login.php` |
| Form | `sqli_demo/index.html` (EID + Password, POST) | same form fields |
| Technique | `$conn->query($sql)` on a concatenated string | `prepare()` / `bind_param("ss")` / `execute()` / `bind_result()` / `fetch()` |

Note: the slides send the form with GET; per the assignment prompt this demo uses POST. The SQL logic is identical.

## Setup
1. `mysql -u root -p < sqli_demo/setup_demo.sql` (creates `sqli_demo`, table `employee`, and a SELECT-only account `sqli_demo`).
2. `cd sqli_demo && php -S 127.0.0.1:8080` then open http://127.0.0.1:8080/index.html (localhost only).

Demo data (synthetic, plaintext passwords on purpose): EID5000 Alice, EID5001 Bob, EID5002 Charlie (`paswd345`), EID5003 Dana, EID5004 Evan.
Type the payloads with a plain straight apostrophe `'` (PowerPoint shows curly quotes).

## Part A - the vulnerable query (mixing data and code)
```php
$sql = "SELECT Name, Salary, SSN
        FROM employee
        WHERE eid= '$eid' and password='$pwd'";
$result = $conn->query($sql);
```
The user's text is pasted into the SQL string, so characters like `'` and `#` are interpreted as **code**, not data.

### Example 1 - bypass password verification (EID `EID5002'#`, Password `xyz`)
Resulting SQL (captured from the running demo):
```sql
SELECT Name, Salary, SSN
FROM employee
WHERE eid= 'EID5002'#' and password='xyz'
```
The `'` closes the string literal. In MySQL, `#` starts a **SQL comment** that runs to the end of the line, so
`' and password='xyz'` is ignored and the password is never checked. Result: **1 row** - `Charlie -- Salary: 70000 -- SSN: 900-00-5002`
even though the attacker does not know Charlie's password.

### Example 2 - retrieve all records (EID `a' OR 1 = 1 #`, Password `xyz`)
```sql
SELECT Name, Salary, SSN
FROM employee
WHERE eid= 'a' OR 1 = 1 #' and password='xyz'
```
`OR 1 = 1` makes the WHERE clause a **True WHERE clause** (true for every row), and `#` comments out the rest.
Result: **all 5 rows** returned (Alice, Bob, Charlie, Dana, Evan) without knowing any EID.

## Part B - prepared statement (separating data and code)
```php
$sql = "SELECT Name, Salary, SSN
        FROM employee
        WHERE eid= ? and password=?";          // 1 template with ? placeholders
if ($stmt = $conn->prepare($sql)) {            // 2 send code: database parses, compiles, optimizes the template
    $stmt->bind_param("ss", $eid, $pwd);       // 3 send data: bind parameters (both strings)
    $stmt->execute();                          // 4 start execution
    $stmt->bind_result($name, $salary, $ssn);  // 5
    while ($stmt->fetch()) { printf(...); }    // 6 retrieve results
}
```
| Test (same inputs as Part A) | Part A result | Part B result |
|---|---|---|
| Normal: `EID5002` / `paswd345` | 1 row (Charlie) | 1 row (Charlie) |
| Example 1: `EID5002'#` / `xyz` | **1 row (Charlie) - breach** | **0 rows** |
| Example 2: `a' OR 1 = 1 #` / `xyz` | **5 rows - breach** | **0 rows** |
| Wrong password: `EID5002` / `xyz` | 0 rows | 0 rows |

Raw captured output: `docs/evidence/sqli_run_output.txt`.

### Why the payloads no longer work
The SQL template is sent to the database **first**, with `?` placeholders, and is parsed and compiled before any user input exists.
The input is **bound** later through a separate channel as a string **parameter**. The server therefore never looks for code in
the data channel: `EID5002'#` is just a 8-character string that is compared with the `eid` column, and no employee has that EID, so
0 rows match. `a' OR 1 = 1 #` is likewise only a (non-matching) string; the `'`, `OR` and `#` cannot change the query's structure,
and the `#` is not a comment because it is inside a data value, not in the SQL text.

## Extra safeguards used in the demo (beyond the lecture technique)
- Separate database and a MySQL account with `SELECT` only on `sqli_demo.employee` (verified: it cannot read `healthcare_finder`, UPDATE, or DROP).
- Output is HTML-escaped; the pages only listen on localhost.

## Not demonstrated (out of the stated scope)
Slides 18-22 (UPDATE-based injection, multiple statements) and 24-26 (UNION) are not reproduced; the demo account is SELECT-only on purpose.
Slide 21-22 note that `mysqli::query()` refuses stacked statements, which is why `; DROP ...` would not work here either.

## The real application
`healthcare_finder` never concatenates input into SQL: every query in `backend/routes/*.js` uses mysql2 `pool.execute(sql, [params])`
(prepared statements with `?`). Passwords are bcrypt-hashed. This is separate from the intentionally vulnerable demo.
