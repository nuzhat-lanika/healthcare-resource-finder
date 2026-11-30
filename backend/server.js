require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const v = require('./middleware/validate');
const { requireAjaxHeader } = require('./middleware/auth');

if (!process.env.SESSION_SECRET) { console.error('SESSION_SECRET is not set. Copy .env.example to .env.'); process.exit(1); }

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 2 },
}));

app.use('/api', requireAjaxHeader);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/clinics', require('./routes/clinics'));
app.use('/api/services', require('./routes/services'));
app.use('/api/clinic-services', require('./routes/clinicServices'));
app.use('/api/eligibility', require('./routes/eligibility'));
app.use('/api/search', require('./routes/search'));
app.use('/api/saved-clinics', require('./routes/savedClinics'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Central error handler: friendly messages, no SQL or stack traces leaked
app.use((err, req, res, next) => {
  if (err instanceof v.ValidationError) return res.status(400).json({ error: err.message });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That record already exists (duplicate).' });
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'A referenced clinic, service or user does not exist.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed request.' });
  console.error(err);
  res.status(500).json({ error: 'Server error. Please try again.' });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Healthcare Resource Finder running at http://localhost:${port}`));
