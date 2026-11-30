-- load.sql
-- Loads the CSV data files into the tables. Run ONCE after create.sql,
-- from inside the database/ folder:
--   mysql --local-infile=1 -u root -p < load.sql
USE healthcare_finder;
-- disable fk
SET FOREIGN_KEY_CHECKS = 0;
-- load clinic
LOAD DATA LOCAL INFILE 'data/clinic.csv'
INTO TABLE Clinic
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(ClinicID, Name, Address, City, State, ZipCode, Phone, Website);
-- load service
LOAD DATA LOCAL INFILE 'data/service.csv'
INTO TABLE Service
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(ServiceID, ServiceName, Description);
-- load user
LOAD DATA LOCAL INFILE 'data/user.csv'
INTO TABLE `User`
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(UserID, Name, Email, Password, InsuranceStatus, IncomeLevel, IsAdmin);
-- load eligibility
LOAD DATA LOCAL INFILE 'data/eligibility.csv'
INTO TABLE Eligibility
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(ClinicID, EligibilityID, InsuranceRequired, MinIncome, MaxIncome, EligibilityNotes);
-- load clinicService
LOAD DATA LOCAL INFILE 'data/clinicservice.csv'
INTO TABLE ClinicService
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(ClinicID, ServiceID);
-- load saved
LOAD DATA LOCAL INFILE 'data/savedclinic.csv'
INTO TABLE SavedClinic
FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 ROWS
(SavedID, UserID, ClinicID);
-- enable fk
SET FOREIGN_KEY_CHECKS = 1;
