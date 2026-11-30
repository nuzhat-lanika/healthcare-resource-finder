// Admin reports: aggregate queries over several tables (JOIN / GROUP BY / COUNT).
const express = require('express');
const pool = require('../config/database');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const [clinicsPerCity] = await pool.execute(
      'SELECT City, State, COUNT(*) AS Clinics FROM Clinic GROUP BY City, State ORDER BY Clinics DESC, City');
    const [servicesPerClinic] = await pool.execute(
      `SELECT c.ClinicID, c.Name, COUNT(cs.ServiceID) AS ServiceCount,
              COALESCE(GROUP_CONCAT(s.ServiceName ORDER BY s.ServiceName SEPARATOR ', '), '') AS Services
       FROM Clinic c LEFT JOIN ClinicService cs ON cs.ClinicID = c.ClinicID
       LEFT JOIN Service s ON s.ServiceID = cs.ServiceID
       GROUP BY c.ClinicID, c.Name ORDER BY ServiceCount DESC, c.Name`);
    const [servicesOffered] = await pool.execute(
      `SELECT s.ServiceName, COUNT(cs.ClinicID) AS ClinicsOffering
       FROM Service s LEFT JOIN ClinicService cs ON cs.ServiceID = s.ServiceID
       GROUP BY s.ServiceID, s.ServiceName ORDER BY ClinicsOffering DESC, s.ServiceName`);
    const [mostSaved] = await pool.execute(
      `SELECT c.ClinicID, c.Name, COUNT(sc.SavedID) AS TimesSaved
       FROM Clinic c LEFT JOIN SavedClinic sc ON sc.ClinicID = c.ClinicID
       GROUP BY c.ClinicID, c.Name ORDER BY TimesSaved DESC, c.Name`);
    const [usersByInsurance] = await pool.execute(
      `SELECT COALESCE(InsuranceStatus, '(not given)') AS InsuranceStatus, COUNT(*) AS Users
       FROM \`User\` GROUP BY InsuranceStatus ORDER BY Users DESC`);
    const [noEligibility] = await pool.execute(
      `SELECT c.ClinicID, c.Name FROM Clinic c
       WHERE NOT EXISTS (SELECT 1 FROM Eligibility e WHERE e.ClinicID = c.ClinicID) ORDER BY c.ClinicID`);
    res.json({ clinicsPerCity, servicesPerClinic, servicesOffered, mostSaved, usersByInsurance, noEligibility });
  } catch (e) { next(e); }
});

module.exports = router;
