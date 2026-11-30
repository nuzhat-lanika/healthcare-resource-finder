const express = require('express');
const pool = require('../config/database');
const v = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT ServiceID, ServiceName, Description FROM Service ORDER BY ServiceName'); res.json(rows); }
  catch (e) { next(e); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    await pool.execute('INSERT INTO Service (ServiceName, Description) VALUES (?, ?)',
      [v.str(req.body.ServiceName, 'Service name', { max: 100, required: true }), v.str(req.body.Description, 'Description')]);
    res.status(201).json({ message: 'Service added.' });
  } catch (e) { next(e); }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [r] = await pool.execute('UPDATE Service SET ServiceName = ?, Description = ? WHERE ServiceID = ?',
      [v.str(req.body.ServiceName, 'Service name', { max: 100, required: true }), v.str(req.body.Description, 'Description'), v.int(req.params.id, 'Service ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Service not found (or no change).' });
    res.json({ message: 'Service updated.' });
  } catch (e) { next(e); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [r] = await pool.execute('DELETE FROM Service WHERE ServiceID = ?', [v.int(req.params.id, 'Service ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Service not found.' });
    res.json({ message: 'Service deleted (its clinic links were removed too).' });
  } catch (e) { next(e); }
});

module.exports = router;
