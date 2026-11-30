const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const v = require('../middleware/validate');
const router = express.Router();

// A real bcrypt hash of a random string, used so login takes similar time
// whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// Self-registration. IsAdmin is NEVER read from this request (always 0).
router.post('/register', async (req, res, next) => {
  try {
    const b = req.body;
    const name = v.str(b.Name, 'Name', { max: 100, required: true });
    const emailAddr = v.email(b.Email);
    const pw = v.password(b.Password);
    if (b.Password !== b.ConfirmPassword) throw new v.ValidationError('Passwords do not match.');
    const ins = v.insuranceStatus(b.InsuranceStatus);
    const income = v.money(b.IncomeLevel, 'Annual income');
    const hash = await bcrypt.hash(pw, 10);
    await pool.execute(
      'INSERT INTO `User` (Name, Email, Password, InsuranceStatus, IncomeLevel, IsAdmin) VALUES (?, ?, ?, ?, ?, 0)',
      [name, emailAddr, hash, ins, income]
    );
    res.status(201).json({ message: 'Account created. You can now log in.' });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const emailAddr = String(req.body.Email || '').trim().toLowerCase();
    const pw = String(req.body.Password || '');
    const [rows] = await pool.execute(
      'SELECT UserID, Name, Email, Password, IsAdmin FROM `User` WHERE Email = ?', [emailAddr]);
    const user = rows[0];
    const ok = await bcrypt.compare(pw, user ? user.Password : DUMMY_HASH);
    if (!user || !ok) return res.status(401).json({ error: 'Invalid email or password.' });
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = { id: user.UserID, name: user.Name, isAdmin: !!user.IsAdmin };
      res.json({ message: 'Logged in.', user: req.session.user });
    });
  } catch (e) { next(e); }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => { res.clearCookie('connect.sid'); res.json({ message: 'Logged out.' }); });
});

router.get('/me', (req, res) => res.json({ user: req.session.user || null }));

module.exports = router;
