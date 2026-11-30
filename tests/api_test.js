// End-to-end API tests against a RUNNING server + loaded database.
//   npm start (one terminal)  then  npm test (another)
// Creates its own test records and cleans them up. Prints PASS/FAIL per check.
const BASE = process.env.BASE || 'http://localhost:3000';
class Client {
  constructor() { this.cookie = ''; }
  async call(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', cookie: this.cookie, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const sc = res.headers.getSetCookie?.() || [];
    if (sc.length) this.cookie = sc.map((c) => c.split(';')[0]).join('; ');
    let data = null; try { data = await res.json(); } catch (e) { /* none */ }
    return { status: res.status, data };
  }
}
let pass = 0, fail = 0; const results = [];
function check(name, cond, detail = '') { (cond ? pass++ : fail++); const line = `${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + detail}`; results.push(line); console.log(line); }
const is = (name, r, status, extra = () => true) => check(name, r.status === status && extra(r.data), `status ${r.status} ${JSON.stringify(r.data)}`);

(async () => {
  const anon = new Client(), admin = new Client(), u2 = new Client(), u3 = new Client(), fresh = new Client();
  const stamp = Date.now(); const newEmail = `test${stamp}@example.com`;

  console.log('--- Auth ---');
  is('Register new user', await anon.call('POST', '/api/auth/register', { Name: 'Test User', Email: newEmail, Password: 'GoodPass123', ConfirmPassword: 'GoodPass123', InsuranceStatus: 'Uninsured', IncomeLevel: '30000' }), 201);
  is('Duplicate email rejected (409)', await anon.call('POST', '/api/auth/register', { Name: 'Dup', Email: newEmail, Password: 'GoodPass123', ConfirmPassword: 'GoodPass123' }), 409);
  is('Password mismatch rejected', await anon.call('POST', '/api/auth/register', { Name: 'X', Email: `m${stamp}@example.com`, Password: 'GoodPass123', ConfirmPassword: 'Different1' }), 400);
  is('Short password rejected', await anon.call('POST', '/api/auth/register', { Name: 'X', Email: `s${stamp}@example.com`, Password: 'short', ConfirmPassword: 'short' }), 400);
  is('Invalid email rejected', await anon.call('POST', '/api/auth/register', { Name: 'X', Email: 'not-an-email', Password: 'GoodPass123', ConfirmPassword: 'GoodPass123' }), 400);
  is('Register with IsAdmin=1 does NOT create admin', await anon.call('POST', '/api/auth/register', { Name: 'Sneaky', Email: `sneaky${stamp}@example.com`, Password: 'GoodPass123', ConfirmPassword: 'GoodPass123', IsAdmin: 1 }), 201);
  const sneaky = new Client();
  const sl = await sneaky.call('POST', '/api/auth/login', { Email: `sneaky${stamp}@example.com`, Password: 'GoodPass123' });
  check('Sneaky registrant is not admin', sl.status === 200 && sl.data.user.isAdmin === false, JSON.stringify(sl.data));
  is('Login valid (new user)', await fresh.call('POST', '/api/auth/login', { Email: newEmail, Password: 'GoodPass123' }), 200, (d) => d.user.isAdmin === false);
  is('Login wrong password -> 401', await anon.call('POST', '/api/auth/login', { Email: newEmail, Password: 'WrongPass123' }), 401);
  is('Login unknown email -> 401', await anon.call('POST', '/api/auth/login', { Email: 'nobody@example.com', Password: 'whatever12' }), 401);
  is('Login SQL-injection string in Email -> 401', await anon.call('POST', '/api/auth/login', { Email: "' OR 1=1 #", Password: 'x' }), 401);
  is('/me shows logged-in user', await fresh.call('GET', '/api/auth/me'), 200, (d) => d.user && d.user.name === 'Test User');
  is('Logout', await fresh.call('POST', '/api/auth/logout'), 200);
  is('/me after logout is null', await fresh.call('GET', '/api/auth/me'), 200, (d) => d.user === null);
  is('Missing X-Requested-With header rejected', await anon.call('POST', '/api/auth/login', { Email: 'a', Password: 'b' }, { 'X-Requested-With': '' }), 400);

  is('Admin login (seeded user1)', await admin.call('POST', '/api/auth/login', { Email: 'user1@example.com', Password: 'Password123!' }), 200, (d) => d.user.isAdmin === true);
  await u2.call('POST', '/api/auth/login', { Email: 'user2@example.com', Password: 'Password123!' });
  await u3.call('POST', '/api/auth/login', { Email: 'user3@example.com', Password: 'Password123!' });

  console.log('--- Role enforcement (server side) ---');
  is('Anonymous GET /api/users -> 401', await anon.call('GET', '/api/users'), 401);
  is('Regular user GET /api/users -> 403', await u2.call('GET', '/api/users'), 403);
  is('Regular user POST /api/clinics -> 403', await u2.call('POST', '/api/clinics', { Name: 'x' }), 403);
  is('Regular user DELETE /api/clinics/1 -> 403', await u2.call('DELETE', '/api/clinics/1'), 403);
  is('Regular user POST /api/services -> 403', await u2.call('POST', '/api/services', { ServiceName: 'x' }), 403);
  is('Regular user cannot make themselves admin', await u2.call('PUT', '/api/users/2', { Name: 'Sample User 2', Email: 'user2@example.com', IsAdmin: '1' }), 200);
  is('...and is still not admin', await u2.call('GET', '/api/users'), 403);
  is('Regular user cannot update another user', await u2.call('PUT', '/api/users/3', { Name: 'Hacked', Email: 'user3@example.com' }), 403);

  console.log('--- Services CRUD ---');
  is('Create service', await admin.call('POST', '/api/services', { ServiceName: `Test Service ${stamp}`, Description: 'temp' }), 201);
  const svcList = (await admin.call('GET', '/api/services')).data; const svc = svcList.find((s) => s.ServiceName === `Test Service ${stamp}`);
  check('Service appears in list', !!svc);
  is('Update service', await admin.call('PUT', `/api/services/${svc.ServiceID}`, { ServiceName: `Test Service ${stamp} v2`, Description: 'changed' }), 200);
  check('Update visible', (await admin.call('GET', '/api/services')).data.some((s) => s.ServiceName.endsWith('v2')));
  is('Service name required', await admin.call('POST', '/api/services', { ServiceName: '' }), 400);

  console.log('--- Clinics CRUD + ClinicService ---');
  const cr = await admin.call('POST', '/api/clinics', { Name: `Test Clinic ${stamp}`, Address: '1 Test St', City: 'Plano', State: 'tx', ZipCode: '75099', Phone: '972-555-9999', Website: 'https://test.example.org', ServiceID: [1, svc.ServiceID] });
  is('Create clinic with 2 services (transaction)', cr, 201);
  const cid = cr.data.ClinicID;
  const detail = (await admin.call('GET', `/api/clinics/${cid}`)).data;
  check('Clinic has both services in ClinicService', detail.services.length === 2, JSON.stringify(detail.services));
  check('State stored upper-case', detail.State === 'TX');
  is('Bad ZIP rejected', await admin.call('POST', '/api/clinics', { Name: 'x', Address: 'x', City: 'x', State: 'TX', ZipCode: 'abc' }), 400);
  is('Update clinic', await admin.call('PUT', `/api/clinics/${cid}`, { Name: `Test Clinic ${stamp} v2`, Address: '2 Test St', City: 'Plano', State: 'TX', ZipCode: '75099' }), 200);
  check('Clinic update visible', (await admin.call('GET', `/api/clinics/${cid}`)).data.Name.endsWith('v2'));
  is('Update missing clinic -> 404', await admin.call('PUT', '/api/clinics/999999', { Name: 'x', Address: 'x', City: 'x', State: 'TX', ZipCode: '75001' }), 404);
  is('Link existing pair again -> 409', await admin.call('POST', '/api/clinic-services', { ClinicID: cid, ServiceID: 1 }), 409);
  is('Link to missing service -> 400', await admin.call('POST', '/api/clinic-services', { ClinicID: cid, ServiceID: 999999 }), 400);
  is('Link another service', await admin.call('POST', '/api/clinic-services', { ClinicID: cid, ServiceID: 2 }), 201);
  is('Update link (service 2 -> 3)', await admin.call('PUT', '/api/clinic-services', { ClinicID: cid, ServiceID: 2, NewClinicID: cid, NewServiceID: 3 }), 200);
  is('Delete link', await admin.call('DELETE', `/api/clinic-services/${cid}/3`), 200);
  is('Delete missing link -> 404', await admin.call('DELETE', `/api/clinic-services/${cid}/3`), 404);

  console.log('--- Eligibility CRUD ---');
  const e1 = await admin.call('POST', '/api/eligibility', { ClinicID: cid, InsuranceRequired: '0', MinIncome: '0', MaxIncome: '40000', EligibilityNotes: 'rule A' });
  is('Add eligibility rule #1', e1, 201, (d) => d.EligibilityID === 1);
  is('Add eligibility rule #2 (next id per clinic)', await admin.call('POST', '/api/eligibility', { ClinicID: cid, InsuranceRequired: '1', MinIncome: '', MaxIncome: '' }), 201, (d) => d.EligibilityID === 2);
  is('Min > Max rejected', await admin.call('POST', '/api/eligibility', { ClinicID: cid, InsuranceRequired: '0', MinIncome: '90', MaxIncome: '10' }), 400);
  is('Eligibility for missing clinic -> 400', await admin.call('POST', '/api/eligibility', { ClinicID: 999999, InsuranceRequired: '0' }), 400);
  is('Update eligibility', await admin.call('PUT', `/api/eligibility/${cid}/1`, { InsuranceRequired: '0', MinIncome: '0', MaxIncome: '45000', EligibilityNotes: 'rule A v2' }), 200);
  check('Eligibility update visible', (await admin.call('GET', `/api/clinics/${cid}`)).data.eligibility.find((x) => x.EligibilityID === 1).MaxIncome === 45000);
  is('Blank income stored as NULL', await admin.call('GET', `/api/clinics/${cid}`), 200, (d) => d.eligibility.find((x) => x.EligibilityID === 2).MinIncome === null);
  is('Delete eligibility #2', await admin.call('DELETE', `/api/eligibility/${cid}/2`), 200);
  is('Delete eligibility again -> 404', await admin.call('DELETE', `/api/eligibility/${cid}/2`), 404);

  console.log('--- Search (results come from the database) ---');
  const s = (q) => anon.call('GET', '/api/search?' + new URLSearchParams(q));
  const all = await s({}); check('No criteria returns all clinics', all.status === 200 && all.data.length >= 11, all.data && all.data.length);
  const plano = await s({ City: 'Plano', State: 'TX' }); check('City=Plano returns only Plano', plano.data.length >= 3 && plano.data.every((c) => c.City === 'Plano'));
  const zip = await s({ ZipCode: '75001' }); check('ZIP filter', zip.data.length === 1 && zip.data[0].ClinicID === 1);
  const dent = await s({ ServiceID: 3 }); check('Service filter (Dental Care) matches ClinicService rows', dent.data.length === 3 && dent.data.every((c) => c.services.includes('Dental Care')), JSON.stringify(dent.data.map((c) => c.ClinicID)));
  const full = await s({ City: 'Dallas', State: 'TX', ZipCode: '75001', ServiceID: 1, InsuranceStatus: 'Uninsured', IncomeLevel: '25000' }); check('Complete criteria -> clinic 1', full.data.length === 1 && full.data[0].ClinicID === 1, JSON.stringify(full.data.map((c) => c.ClinicID)));
  const unin = await s({ City: 'Dallas', InsuranceStatus: 'Uninsured', IncomeLevel: '25000' }); check('Uninsured $25k matches Dallas clinics (3)', unin.data.length === 3, unin.data.length);
  const high = await s({ InsuranceStatus: 'Uninsured', IncomeLevel: '60000' }); check('Uninsured $60k matches nothing (needs insurance)', high.data.length === 0, high.data.length);
  const med = await s({ City: 'Dallas', InsuranceStatus: 'Medicaid', IncomeLevel: '60000' }); check('Medicaid $60k matches Dallas (insurance-required rule)', med.data.length === 3, med.data.length);
  check('No matching results -> empty list', (await s({ City: 'Nowhereville' })).data.length === 0);
  check('Result includes services + eligibility', all.data[0].services.length > 0 && all.data[0].eligibility.length > 0);
  check('Search injection string in City returns nothing, no error', (await s({ City: "a' OR 1 = 1 #" })).data.length === 0);
  is('Bad ZIP in search -> 400', await s({ ZipCode: 'zz' }), 400);
  check('New clinic appears in search (DB change reflected)', (await s({ City: 'Plano', ZipCode: '75099' })).data.some((c) => c.ClinicID === cid));

  console.log('--- Saved clinics ---');
  is('Anonymous cannot list saved', await anon.call('GET', '/api/saved-clinics'), 401);
  is('Save clinic (user2)', await u2.call('POST', '/api/saved-clinics', { ClinicID: cid }), 201);
  is('Save same clinic twice -> 409', await u2.call('POST', '/api/saved-clinics', { ClinicID: cid }), 409);
  is('Save nonexistent clinic -> 400', await u2.call('POST', '/api/saved-clinics', { ClinicID: 999999 }), 400);
  is('Body UserID is ignored (still saves for session user)', await u2.call('POST', '/api/saved-clinics', { ClinicID: 1, UserID: 3 }), 201);
  const l2 = (await u2.call('GET', '/api/saved-clinics')).data; const l3 = (await u3.call('GET', '/api/saved-clinics')).data;
  check('user2 sees own saved clinics', l2.some((c) => c.ClinicID === cid) && l2.some((c) => c.ClinicID === 1));
  check("user3 does not see user2's saves", !l3.some((c) => c.ClinicID === cid) && !l3.some((c) => c.ClinicID === 1));
  is("user3 cannot remove user2's saved clinic", await u3.call('DELETE', `/api/saved-clinics/2/${cid}`), 403);
  is('user2 removes own saved clinic', await u2.call('DELETE', '/api/saved-clinics/2/1'), 200);
  is('Remove again -> 404', await u2.call('DELETE', '/api/saved-clinics/2/1'), 404);

  console.log('--- User admin CRUD + cascade ---');
  is('Admin adds user', await admin.call('POST', '/api/users', { Name: 'Added By Admin', Email: `added${stamp}@example.com`, Password: 'GoodPass123', IsAdmin: '0' }), 201);
  const users = (await admin.call('GET', '/api/users')).data; const added = users.find((u) => u.Email === `added${stamp}@example.com`);
  check('User list never exposes password hashes', users.every((u) => !('Password' in u)));
  is('Admin updates user', await admin.call('PUT', `/api/users/${added.UserID}`, { Name: 'Renamed', Email: `added${stamp}@example.com`, InsuranceStatus: 'Medicaid', IncomeLevel: '1000' }), 200);
  is('User updates own profile + password', await u3.call('PUT', '/api/users/3', { Name: 'Sample User 3', Email: 'user3@example.com', InsuranceStatus: 'Insured', IncomeLevel: '28500' }), 200);
  is('Cannot delete last admin', await admin.call('DELETE', '/api/users/1'), 400);
  is('Admin deletes user', await admin.call('DELETE', `/api/users/${added.UserID}`), 200);
  is('Delete clinic cascades', await admin.call('DELETE', `/api/clinics/${cid}`), 200);
  check('Deleted clinic gone from detail', (await admin.call('GET', `/api/clinics/${cid}`)).status === 404);
  check("Cascade removed user2's saved row for that clinic", !(await u2.call('GET', '/api/saved-clinics')).data.some((c) => c.ClinicID === cid));
  is('Delete test service', await admin.call('DELETE', `/api/services/${svc.ServiceID}`), 200);
  // clean up users created by this run
  for (const u of (await admin.call('GET', '/api/users')).data) if (/^(test|sneaky)\d+@example\.com$/.test(u.Email)) await admin.call('DELETE', `/api/users/${u.UserID}`);

  console.log('--- Profile / dashboard ---');
  is('Anonymous /users/me -> 401', await anon.call('GET', '/api/users/me'), 401);
  is('User sees own profile (no password field)', await u2.call('GET', '/api/users/me'), 200, (d) => d.Email === 'user2@example.com' && !('Password' in d));
  is('Admin profile shows IsAdmin', await admin.call('GET', '/api/users/me'), 200, (d) => d.IsAdmin === 1);

  console.log('--- Reports ---');
  is('Anonymous cannot view reports -> 401', await anon.call('GET', '/api/reports'), 401);
  is('Regular user cannot view reports -> 403', await u2.call('GET', '/api/reports'), 403);
  const rep = await admin.call('GET', '/api/reports');
  is('Admin gets all 6 reports', rep, 200, (d) => ['clinicsPerCity','servicesPerClinic','servicesOffered','mostSaved','usersByInsurance','noEligibility'].every((k) => Array.isArray(d[k])));
  check('Report: clinics per city totals to clinic count', rep.data.clinicsPerCity.reduce((a, r) => a + r.Clinics, 0) === (await anon.call('GET', '/api/clinics')).data.length);
  check('Report: every seeded clinic offers 3 services', rep.data.servicesPerClinic.filter((c) => c.ClinicID <= 10).every((c) => c.ServiceCount === 3));

  console.log(`\n${pass} passed, ${fail} failed`);
  require('fs').writeFileSync(__dirname + '/last_run.txt', results.join('\n') + `\n\n${pass} passed, ${fail} failed\n`);
  process.exit(fail ? 1 : 0);
})();
