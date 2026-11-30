// Server-side authentication/authorization. The frontend only hides links;
// these checks are what actually protect administrator operations.
const pool = require('../config/database');

function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in first.' });
  next();
}

async function requireAdmin(req, res, next) {
  try {
    if (!req.session.user) return res.status(401).json({ error: 'Please log in first.' });
    // Re-check IsAdmin in the database so a demoted/deleted admin loses access immediately.
    const [rows] = await pool.execute('SELECT IsAdmin FROM `User` WHERE UserID = ?', [req.session.user.id]);
    if (rows.length === 0 || !rows[0].IsAdmin) {
      return res.status(403).json({ error: 'Administrator access required.' });
    }
    next();
  } catch (e) { next(e); }
}

// Basic CSRF defence for a session-cookie app: every state-changing API call
// must carry a custom header, which a cross-site HTML form cannot send.
function requireAjaxHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'fetch') {
    return res.status(400).json({ error: 'Missing X-Requested-With header.' });
  }
  next();
}

module.exports = { requireLogin, requireAdmin, requireAjaxHeader };
