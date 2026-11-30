-- =====================================================================
-- SQL INJECTION DEMO ONLY - isolated from the real application.
-- Creates a SEPARATE database `sqli_demo` with SYNTHETIC employees, mirroring
-- the lecture's example (table employee: Name, Salary, SSN; login by EID +
-- password). The healthcare_finder database is never touched.
-- Passwords here are plaintext ON PURPOSE so the lecture's login-form
-- example can be reproduced; the real app stores bcrypt hashes.
-- Run once as root:  mysql -u root -p < setup_demo.sql
-- =====================================================================
DROP DATABASE IF EXISTS sqli_demo;
CREATE DATABASE sqli_demo;
USE sqli_demo;

CREATE TABLE employee (
  EID      VARCHAR(10)  NOT NULL,
  Name     VARCHAR(50)  NOT NULL,
  Salary   INT          NOT NULL,
  SSN      VARCHAR(11)  NOT NULL,   -- fake, 9xx-xx-xxxx numbers are never issued
  Password VARCHAR(50)  NOT NULL,
  PRIMARY KEY (EID)
);

INSERT INTO employee (EID, Name, Salary, SSN, Password) VALUES
 ('EID5000', 'Alice',   80000, '900-00-5000', 'paswd123'),
 ('EID5001', 'Bob',     60000, '900-00-5001', 'paswd234'),
 ('EID5002', 'Charlie', 70000, '900-00-5002', 'paswd345'),
 ('EID5003', 'Dana',    65000, '900-00-5003', 'paswd456'),
 ('EID5004', 'Evan',    90000, '900-00-5004', 'paswd567');

-- Least-privilege account for the demo pages: may only SELECT from this one table
-- (so even a successful injection cannot modify or drop anything).
CREATE USER IF NOT EXISTS 'sqli_demo'@'localhost' IDENTIFIED BY 'demo_only_pw';
GRANT SELECT ON sqli_demo.employee TO 'sqli_demo'@'localhost';
FLUSH PRIVILEGES;
