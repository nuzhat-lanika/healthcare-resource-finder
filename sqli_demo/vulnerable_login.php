<?php
/* vulnerable_login.php  -- PART A: INTENTIONALLY VULNERABLE (lecture slides 9-10, 16-17)
 * Same structure as the slide's getdata.php, but reading POST instead of GET.
 * The user's input is concatenated straight into the SQL string, so
 * DATA AND CODE ARE MIXED. NEVER use this pattern for real application code. */
require 'demo_config.php';

$eid = $_POST['EID'] ?? '';
$pwd = $_POST['Password'] ?? '';

$conn = new mysqli($DEMO_HOST, $DEMO_USER, $DEMO_PASS, $DEMO_DB);

// Constructing SQL statement (vulnerable: $eid and $pwd are pasted into the query)
$sql = "SELECT Name, Salary, SSN
        FROM employee
        WHERE eid= '$eid' and password='$pwd'";

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
?>
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>Part A - Vulnerable Login</title>
<style>body{font-family:Georgia,serif;max-width:900px;margin:20px auto;padding:0 16px}
.banner{background:#fdecea;border:2px solid #b00020;padding:10px} pre{background:#f4f4f4;padding:10px;white-space:pre-wrap}</style></head>
<body>
<div class="banner"><b>PART A &ndash; INTENTIONALLY VULNERABLE.</b> Demo database only (synthetic data).</div>
<h3>Template in the PHP code</h3>
<pre>$sql = "SELECT Name, Salary, SSN
        FROM employee
        WHERE eid= '$eid' and password='$pwd'";</pre>
<h3>Input received</h3>
<pre>EID      = <?= h($eid) ?>

Password = <?= h($pwd) ?></pre>
<h3>SQL statement actually sent to MySQL (after concatenation)</h3>
<pre><?= h($sql) ?></pre>
<h3>Result</h3>
<pre><?php
try {
    $result = $conn->query($sql);
    if ($result) {
        // Print out the result
        $count = 0;
        while ($row = $result->fetch_assoc()) {
            printf("Name: %s -- Salary: %s -- SSN: %s\n", h($row["Name"]), h($row["Salary"]), h($row["SSN"]));
            $count++;
        }
        echo "\n($count row(s) returned)";
        $result->free();
    }
} catch (mysqli_sql_exception $e) {
    echo "SQL error: " . h($e->getMessage());
}
$conn->close();
?></pre>
<p><a href="index.html">&larr; Back</a></p>
</body></html>
