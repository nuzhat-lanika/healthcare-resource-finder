const express = require('express');
const pool = require('../config/database');
const v = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

function clinicFields(b) {
  return [
    v.str(b.Name, 'Clinic name', { max: 100, required: true }),
    v.str(b.Address, 'Address', { max: 150, required: true }),
    v.str(b.City, 'City', { max: 50, required: true }),
    v.state(b.State),
    v.zip(b.ZipCode),
    v.str(b.Phone, 'Phone', { max: 20 }),
    v.website(b.Website),
  ];
}

// Public: clinic list (used by dropdowns)
router.get('/', async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT * FROM Clinic ORDER BY Name'); res.json(rows); }
  catch (e) { next(e); }
});

// Public: one clinic with services + eligibility
router.get('/:id', async (req, res, next) => {
  try {
    const id = v.int(req.params.id, 'Clinic ID');
    const [c] = await pool.execute('SELECT * FROM Clinic WHERE ClinicID = ?', [id]);
    if (!c.length) return res.status(404).json({ error: 'Clinic not found.' });
    const [s] = await pool.execute(
      'SELECT s.ServiceID, s.ServiceName FROM ClinicService cs JOIN Service s ON s.ServiceID = cs.ServiceID WHERE cs.ClinicID = ? ORDER BY s.ServiceName', [id]);
    const [e] = await pool.execute('SELECT * FROM Eligibility WHERE ClinicID = ? ORDER BY EligibilityID', [id]);
    res.json({ ...c[0], services: s, eligibility: e });
  } catch (e) { next(e); }
});

// Admin: add clinic + its services in ONE transaction (Clinic + ClinicService)
router.post('/', requireAdmin, async (req, res, next) => {
  const fields = (() => { try { return clinicFields(req.body); } catch (e) { next(e); return null; } })();
  if (!fields) return;
  let ids = req.body.ServiceID === undefined ? [] : [].concat(req.body.ServiceID);
  try { ids = [...new Set(ids.map((x) => v.int(x, 'Service ID')))]; } catch (e) { return next(e); }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute(
      'INSERT INTO Clinic (Name, Address, City, State, ZipCode, Phone, Website) VALUES (?, ?, ?, ?, ?, ?, ?)', fields);
    for (const sid of ids) await conn.execute('INSERT INTO ClinicService (ClinicID, ServiceID) VALUES (?, ?)', [r.insertId, sid]);
    await conn.commit();
    res.status(201).json({ message: `Clinic added (ID ${r.insertId}) with ${ids.length} service(s).`, ClinicID: r.insertId });
  } catch (e) { await conn.rollback(); next(e); } finally { conn.release(); }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = v.int(req.params.id, 'Clinic ID');
    const [r] = await pool.execute(
      'UPDATE Clinic SET Name=?, Address=?, City=?, State=?, ZipCode=?, Phone=?, Website=? WHERE ClinicID=?',
      [...clinicFields(req.body), id]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Clinic not found.' });
    res.json({ message: 'Clinic updated.' });
  } catch (e) { next(e); }
});

// Deleting a clinic cascades to Eligibility, ClinicService and SavedClinic (see create.sql)
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [r] = await pool.execute('DELETE FROM Clinic WHERE ClinicID = ?', [v.int(req.params.id, 'Clinic ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Clinic not found.' });
    res.json({ message: 'Clinic deleted along with its eligibility, service links and saved entries.' });
  } catch (e) { next(e); }
});

module.exports = router;
