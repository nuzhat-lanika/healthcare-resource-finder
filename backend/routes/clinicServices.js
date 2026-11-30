// ClinicService = many-to-many link between Clinic and Service
const express = require('express');
const pool = require('../config/database');
const v = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT cs.ClinicID, c.Name AS ClinicName, cs.ServiceID, s.ServiceName
       FROM ClinicService cs JOIN Clinic c ON c.ClinicID = cs.ClinicID JOIN Service s ON s.ServiceID = cs.ServiceID
       ORDER BY cs.ClinicID, cs.ServiceID`);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    await pool.execute('INSERT INTO ClinicService (ClinicID, ServiceID) VALUES (?, ?)',
      [v.int(req.body.ClinicID, 'Clinic ID'), v.int(req.body.ServiceID, 'Service ID')]);
    res.status(201).json({ message: 'Service linked to clinic.' });
  } catch (e) { next(e); }
});

router.put('/', requireAdmin, async (req, res, next) => {
  try {
    const b = req.body;
    const [r] = await pool.execute(
      'UPDATE ClinicService SET ClinicID = ?, ServiceID = ? WHERE ClinicID = ? AND ServiceID = ?',
      [v.int(b.NewClinicID, 'New Clinic ID'), v.int(b.NewServiceID, 'New Service ID'), v.int(b.ClinicID, 'Current Clinic ID'), v.int(b.ServiceID, 'Current Service ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'That clinic-service link does not exist.' });
    res.json({ message: 'Clinic-service link updated.' });
  } catch (e) { next(e); }
});

router.delete('/:clinicId/:serviceId', requireAdmin, async (req, res, next) => {
  try {
    const [r] = await pool.execute('DELETE FROM ClinicService WHERE ClinicID = ? AND ServiceID = ?',
      [v.int(req.params.clinicId, 'Clinic ID'), v.int(req.params.serviceId, 'Service ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'That clinic-service link does not exist.' });
    res.json({ message: 'Clinic-service link deleted.' });
  } catch (e) { next(e); }
});

module.exports = router;
