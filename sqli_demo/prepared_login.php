<?php
/* prepared_login.php  -- PART B: PROTECTED with a PREPARED STATEMENT (lecture slides 30-32)
 * Same form fields, same table, same query as Part A -- but CODE and DATA are
 * sent separately, so the input can never change the meaning of the query. */
require 'demo_config.php';

$eid = $_POST['EID'] ?? '';
$pwd = $_POST['Password'] ?? '';

$conn = new mysqli($DEMO_HOST, $DEMO_USER, $DEMO_PASS, $DEMO_DB);

// (1) SQL statement TEMPLATE: ? placeholders mark where DATA goes (bind variables)
$sql = "SELECT Name, Salary, SSN
        FROM employee
        WHERE eid= ? and password=?";

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
?>
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>Part B - Prepared Statement Login</title>
<style>body{font-family:Georgia,serif;max-width:900px;margin:20px auto;padding:0 16px}
.banner{background:#e6f4ea;border:2px solid #1b6e2d;padding:10px} pre{background:#f4f4f4;padding:10px;white-space:pre-wrap}</style></head>
<body>
<div class="banner"><b>PART B &ndash; PREPARED STATEMENT.</b> Demo database only (synthetic data).</div>
<h3>(1) SQL template with ? placeholders</h3>
<pre>$sql = "SELECT Name, Salary, SSN
        FROM employee
        WHERE eid= ? and password=?";</pre>
<h3>Input received (this is only DATA)</h3>
<pre>EID      = <?= h($eid) ?>

Password = <?= h($pwd) ?></pre>
<h3>Steps and result</h3>
<pre><?php
if ($stmt = $conn->prepare($sql)) {          // (2) send CODE: database parses, compiles, optimizes the template
    echo "(2) prepare(): template sent to database (not executed yet)\n";
    $stmt->bind_param("ss", $eid, $pwd);     // (3) send DATA: bind both values as strings ("ss")
    echo "(3) bind_param(\"ss\", \$eid, \$pwd): input bound as data\n";
    $stmt->execute();                        // (4) start execution
    echo "(4) execute()\n\n";

    $stmt->bind_result($name, $salary, $ssn);   // (5) bind output columns
    $count = 0;
    while ($stmt->fetch()) {                    // (6) fetch rows
        printf("Name: %s -- Salary: %s -- SSN: %s\n", h($name), h($salary), h($ssn));
        $count++;
    }
    echo "\n($count row(s) returned)";
    $stmt->close();
}
$conn->close();
?></pre>
<p><a href="index.html">&larr; Back</a></p>
</body></html>
