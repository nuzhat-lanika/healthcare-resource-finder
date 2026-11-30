<?php
// Demo-only credentials for the isolated sqli_demo database (SELECT-only account).
// These are NOT the credentials of the real application.
$DEMO_HOST = getenv('SQLI_DEMO_HOST') ?: 'localhost';
$DEMO_USER = getenv('SQLI_DEMO_USER') ?: 'sqli_demo';
$DEMO_PASS = getenv('SQLI_DEMO_PASS') ?: 'demo_only_pw';
$DEMO_DB   = 'sqli_demo';
