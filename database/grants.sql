-- Creates the least-privilege MySQL account the Express app uses (not root).
-- Run once as root AFTER create.sql. Change the password and put it in .env.
CREATE USER IF NOT EXISTS 'hrf_app'@'localhost' IDENTIFIED BY 'change_me';
GRANT SELECT, INSERT, UPDATE, DELETE ON healthcare_finder.* TO 'hrf_app'@'localhost';
FLUSH PRIVILEGES;
