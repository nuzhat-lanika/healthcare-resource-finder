const express = require('express');
const pool = require('../config/database');
const v = require('../middleware/validate');
const { requireLogin } = require('../middleware/auth');
const router = express.Router();
router.use(requireLogin);

// A user only ever sees their own saved clinics
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT sc.SavedID, c.* FROM SavedClinic sc JOIN Clinic c ON c.ClinicID = sc.ClinicID
       WHERE sc.UserID = ? ORDER BY sc.SavedID`, [req.session.user.id]);
    res.json(rows);
  } catch (e) { next(e); }
});

// UserID always comes from the session, never from the request body
router.post('/', async (req, res, next) => {
  try {
    await pool.execute('INSERT INTO SavedClinic (UserID, ClinicID) VALUES (?, ?)',
      [req.session.user.id, v.int(req.body.ClinicID, 'Clinic ID')]);
    res.status(201).json({ message: 'Clinic saved to your list.' });
  } catch (e) { next(e); } // duplicate -> 409 via UNIQUE(UserID, ClinicID)
});

// Non-admins may only delete their own entries; admins may delete anyone's.
router.delete('/:userId/:clinicId', async (req, res, next) => {
  try {
    const userId = v.int(req.params.userId, 'User ID');
    if (!req.session.user.isAdmin && userId !== req.session.user.id)
      return res.status(403).json({ error: 'You can only remove your own saved clinics.' });
    const [r] = await pool.execute('DELETE FROM SavedClinic WHERE UserID = ? AND ClinicID = ?',
      [userId, v.int(req.params.clinicId, 'Clinic ID')]);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'No such saved clinic.' });
    res.json({ message: 'Saved clinic removed.' });
  } catch (e) { next(e); }
});

module.exports = router;
