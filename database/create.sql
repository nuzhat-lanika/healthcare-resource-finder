-- phase 3 Task C
-- create.sql
-- *** INITIAL SETUP ONLY ***  This script DROPS the whole healthcare_finder
-- database and recreates it. Do NOT run it during normal application use.
-- parent tables: clinic, service, user
DROP DATABASE IF EXISTS healthcare_finder;
CREATE DATABASE healthcare_finder;
USE healthcare_finder;
-- Clinic:
CREATE TABLE Clinic (
 ClinicID INT NOT NULL AUTO_INCREMENT,
 Name VARCHAR(100) NOT NULL,
 Address VARCHAR(150) NOT NULL,
 City VARCHAR(50) NOT NULL,
 State CHAR(2) NOT NULL,
 ZipCode VARCHAR(10) NOT NULL,
 Phone VARCHAR(20) NULL DEFAULT NULL,
 Website VARCHAR(255) NULL DEFAULT NULL,
 PRIMARY KEY (ClinicID)
);
-- Service:
CREATE TABLE Service (
 ServiceID INT NOT NULL AUTO_INCREMENT,
 ServiceName VARCHAR(100) NOT NULL,
 Description TEXT NULL DEFAULT NULL,
 PRIMARY KEY (ServiceID)
);
-- User:
CREATE TABLE `User` (
 UserID INT NOT NULL AUTO_INCREMENT,
 Name VARCHAR(100) NOT NULL,
 Email VARCHAR(100) NOT NULL,
 Password VARCHAR(255) NOT NULL,
 InsuranceStatus VARCHAR(50) NULL DEFAULT NULL,
 IncomeLevel DECIMAL(10,2) NULL DEFAULT NULL,
 IsAdmin BOOLEAN NOT NULL DEFAULT FALSE,
 PRIMARY KEY (UserID),
 UNIQUE (Email)
);
-- Eligibility:
CREATE TABLE Eligibility (
 ClinicID INT NOT NULL,
 EligibilityID INT NOT NULL,
 InsuranceRequired BOOLEAN NOT NULL,
 MinIncome DECIMAL(10,2) NULL DEFAULT NULL,
 MaxIncome DECIMAL(10,2) NULL DEFAULT NULL,
 EligibilityNotes TEXT NULL DEFAULT NULL,
 PRIMARY KEY (ClinicID, EligibilityID),
 FOREIGN KEY (ClinicID) REFERENCES Clinic(ClinicID)
 ON DELETE CASCADE
);
-- ClinicService:
CREATE TABLE ClinicService (
 ClinicID INT NOT NULL,
 ServiceID INT NOT NULL,
 PRIMARY KEY (ClinicID, ServiceID),
 FOREIGN KEY (ClinicID) REFERENCES Clinic(ClinicID) ON DELETE CASCADE,
 FOREIGN KEY (ServiceID) REFERENCES Service(ServiceID) ON DELETE CASCADE
);
-- SavedClinic:
CREATE TABLE SavedClinic (
 SavedID INT NOT NULL AUTO_INCREMENT,
 UserID INT NOT NULL,
 ClinicID INT NOT NULL,
 PRIMARY KEY (SavedID),
 UNIQUE (UserID, ClinicID),
 FOREIGN KEY (UserID) REFERENCES `User`(UserID) ON DELETE CASCADE,
 FOREIGN KEY (ClinicID) REFERENCES Clinic(ClinicID) ON DELETE CASCADE
);
