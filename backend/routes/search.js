const express = require('express');
const pool = require('../config/database');
const v = require('../middleware/validate');
const router = express.Router();

// Matching rules (our documented assumption; the assignment does not define them):
//  - City / State / ZIP / Service: exact match when provided (blank = no filter).
//  - Insurance: Uninsured or Underinsured -> only eligibility rules with InsuranceRequired = 0.
//               any other status          -> rules with InsuranceRequired 0 or 1.
//  - Income: a rule matches if MinIncome <= income <= MaxIncome (NULL bound = unbounded).
//  - Insurance and income are tested against the SAME eligibility row.
router.get('/', async (req, res, next) => {
  try {
    const q = req.query;
    const where = []; const params = [];
    const city = v.str(q.City, 'City', { max: 50 });
    const stateCode = v.str(q.State, 'State');
    const zipCode = v.zip(q.ZipCode, { required: false });
    const serviceId = v.int(q.ServiceID, 'Service', { required: false });
    const ins = v.insuranceStatus(q.InsuranceStatus);
    const income = v.money(q.IncomeLevel, 'Annual income');

    if (city) { where.push('c.City = ?'); params.push(city); }
    if (stateCode) { where.push('c.State = ?'); params.push(v.state(stateCode)); }
    if (zipCode) { where.push('c.ZipCode LIKE ?'); params.push(zipCode.slice(0, 5) + '%'); }
    if (serviceId) {
      where.push('EXISTS (SELECT 1 FROM ClinicService cs WHERE cs.ClinicID = c.ClinicID AND cs.ServiceID = ?)');
      params.push(serviceId);
    }
    if (ins !== null || income !== null) {
      const conds = [];
      if (ins !== null && ['Uninsured', 'Underinsured'].includes(ins)) conds.push('e.InsuranceRequired = 0');
      if (income !== null) { conds.push('(e.MinIncome IS NULL OR e.MinIncome <= ?)', '(e.MaxIncome IS NULL OR e.MaxIncome >= ?)'); params.push(income, income); }
      where.push(`EXISTS (SELECT 1 FROM Eligibility e WHERE e.ClinicID = c.ClinicID${conds.length ? ' AND ' + conds.join(' AND ') : ''})`);
    }

    const sql = `SELECT c.* FROM Clinic c ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.City, c.Name`;
    const [clinics] = await pool.execute(sql, params);
    if (!clinics.length) return res.json([]);

    // Fetch services + eligibility for matched clinics (ids come from the DB, still bound as parameters)
    const marks = clinics.map(() => '?').join(',');
    const ids = clinics.map((c) => c.ClinicID);
    const [svc] = await pool.execute(
      `SELECT cs.ClinicID, s.ServiceName FROM ClinicService cs JOIN Service s ON s.ServiceID = cs.ServiceID WHERE cs.ClinicID IN (${marks}) ORDER BY s.ServiceName`, ids);
    const [elig] = await pool.execute(`SELECT * FROM Eligibility WHERE ClinicID IN (${marks}) ORDER BY ClinicID, EligibilityID`, ids);
    res.json(clinics.map((c) => ({
      ...c,
      services: svc.filter((s) => s.ClinicID === c.ClinicID).map((s) => s.ServiceName),
      eligibility: elig.filter((e) => e.ClinicID === c.ClinicID),
    })));
  } catch (e) { next(e); }
});

module.exports = router;
