const express = require('express');
const pool = require('../config/database');
const v = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

function fields(b) {
  const min = v.money(b.MinIncome, 'Minimum income');
  const max = v.money(b.MaxIncome, 'Maximum income');
  if (min !== null && max !== null && min > max) throw new v.ValidationError('Minimum income cannot exceed maximum income.');
  return [v.bool(b.InsuranceRequired, 'Insurance required'), min, max, v.str(b.EligibilityNotes, 'Notes')];
}

router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT e.*, c.Name AS ClinicName FROM Eligibility e JOIN Clinic c ON c.ClinicID = e.ClinicID ORDER BY e.ClinicID, e.EligibilityID');
    res.json(rows);
  } catch (e) { next(e); }
});

// EligibilityID is part of a composite key (not AUTO_INCREMENT), so the next
// number per clinic is computed inside a transaction while the Clinic row is locked.
router.post('/', requireAdmin, async (req, res, next) => {
  let clinicId, f;
  try { clinicId = v.int(req.body.ClinicID, 'Clinic'); f = fields(req.body); } catch (e) { return next(e); }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [c] = await conn.execute('SELECT ClinicID FROM Clinic WHERE ClinicID = ? FOR UPDATE', [clinicId]);
    if (!c.length) { await conn.rollback(); return res.status(400).json({ error: 'That clinic does not exist.' }); }
    const [m] = await conn.execute('SELECT COALESCE(MAX(EligibilityID), 0) + 1 AS nextId FROM Eligibility WHERE ClinicID = ?', [clinicId]);
    await conn.execute(
      'INSERT INTO Eligibility (ClinicID, EligibilityID, InsuranceRequired, MinIncome, MaxIncome, EligibilityNotes) VALUES (?, ?, ?, ?, ?, ?)',
      [clinicId, m[0].nextId, ...f]);
    await conn.commit();
    res.status(201).json({ message: `Eligibility rule ${m[0].nextId} added to clinic ${clinicId}.`, EligibilityID: m[0].nextId });
  } catch (e) { await conn.rollback(); next(e); } finally { conn.release(); }
});

router.put('/:clinicId/:eligibilityId', requireAdmin, async (req, res, next) => {
  try {
    const [r] = await pool.execute(
      'UPDATE Eligibility SET InsuranceRequired=?, MinIncome=?, MaxIncome=?, EligibilityNotes=? WHERE ClinicID=? AND EligibilityID=?',
      [...fields(req.body), v.int(req.params.clinicId, 'Clinic ID'), v.int(req.params.eligibilityId, 'Eligibility ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'No such eligibility rule for that clinic (or no change).' });
    res.json({ message: 'Eligibility updated.' });
  } catch (e) { next(e); }
});

router.delete('/:clinicId/:eligibilityId', requireAdmin, async (req, res, next) => {
  try {
    const [r] = await pool.execute('DELETE FROM Eligibility WHERE ClinicID = ? AND EligibilityID = ?',
      [v.int(req.params.clinicId, 'Clinic ID'), v.int(req.params.eligibilityId, 'Eligibility ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'No such eligibility rule for that clinic.' });
    res.json({ message: 'Eligibility rule deleted.' });
  } catch (e) { next(e); }
});

module.exports = router;
