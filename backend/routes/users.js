const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const v = require('../middleware/validate');
const { requireLogin, requireAdmin } = require('../middleware/auth');
const router = express.Router();

const PUBLIC_COLS = 'UserID, Name, Email, InsuranceStatus, IncomeLevel, IsAdmin'; // never Password

// Any logged-in user: own profile (never includes the password hash)
router.get('/me', requireLogin, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`SELECT ${PUBLIC_COLS} FROM \`User\` WHERE UserID = ?`, [req.session.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

// Admin: list users
router.get('/', requireAdmin, async (req, res, next) => {
  try { const [rows] = await pool.execute(`SELECT ${PUBLIC_COLS} FROM \`User\` ORDER BY UserID`); res.json(rows); }
  catch (e) { next(e); }
});

// Admin: add a user (may set IsAdmin)
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const b = req.body;
    const hash = await bcrypt.hash(v.password(b.Password), 10);
    await pool.execute(
      'INSERT INTO `User` (Name, Email, Password, InsuranceStatus, IncomeLevel, IsAdmin) VALUES (?, ?, ?, ?, ?, ?)',
      [v.str(b.Name, 'Name', { max: 100, required: true }), v.email(b.Email), hash,
       v.insuranceStatus(b.InsuranceStatus), v.money(b.IncomeLevel, 'Annual income'), v.bool(b.IsAdmin ?? 0, 'Administrator')]
    );
    res.status(201).json({ message: 'User added.' });
  } catch (e) { next(e); }
});

// Update: an admin may update anyone (incl. IsAdmin); a normal user only themself.
router.put('/:id', requireLogin, async (req, res, next) => {
  try {
    const id = v.int(req.params.id, 'User ID');
    const me = req.session.user;
    if (!me.isAdmin && me.id !== id) return res.status(403).json({ error: 'You can only update your own account.' });
    const b = req.body;
    const sets = ['Name = ?', 'Email = ?', 'InsuranceStatus = ?', 'IncomeLevel = ?'];
    const params = [v.str(b.Name, 'Name', { max: 100, required: true }), v.email(b.Email),
                    v.insuranceStatus(b.InsuranceStatus), v.money(b.IncomeLevel, 'Annual income')];
    if (b.Password) { sets.push('Password = ?'); params.push(await bcrypt.hash(v.password(b.Password, 'New password'), 10)); }
    if (me.isAdmin && b.IsAdmin !== undefined && b.IsAdmin !== '') {
      const flag = v.bool(b.IsAdmin, 'Administrator');
      if (flag === 0) { // do not allow removing the last admin
        const [a] = await pool.execute('SELECT COUNT(*) AS n FROM `User` WHERE IsAdmin = 1 AND UserID <> ?', [id]);
        if (a[0].n === 0) throw new v.ValidationError('Cannot remove the last administrator.');
      }
      sets.push('IsAdmin = ?'); params.push(flag);
    }
    params.push(id);
    const [r] = await pool.execute(`UPDATE \`User\` SET ${sets.join(', ')} WHERE UserID = ?`, params);
    if (r.affectedRows === 0) return res.status(404).json({ error: 'User not found.' });
    if (me.id === id) req.session.user.name = params[0];
    res.json({ message: 'User updated.' });
  } catch (e) { next(e); }
});

// Admin: delete a user (their SavedClinic rows are removed by ON DELETE CASCADE)
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = v.int(req.params.id, 'User ID');
    const [t] = await pool.execute('SELECT IsAdmin FROM `User` WHERE UserID = ?', [id]);
    if (t.length === 0) return res.status(404).json({ error: 'User not found.' });
    if (t[0].IsAdmin) {
      const [a] = await pool.execute('SELECT COUNT(*) AS n FROM `User` WHERE IsAdmin = 1 AND UserID <> ?', [id]);
      if (a[0].n === 0) throw new v.ValidationError('Cannot delete the last administrator.');
    }
    await pool.execute('DELETE FROM `User` WHERE UserID = ?', [id]);
    res.json({ message: 'User deleted (and their saved clinics).' });
  } catch (e) { next(e); }
});

module.exports = router;
