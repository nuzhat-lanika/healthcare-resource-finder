// Admin overview. Data comes from the API; the SERVER rejects non-admins regardless of this page.
(async function () {
  const user = await HRF.me();
  if (!user || !user.isAdmin) { HRF.showMsg('Administrator access required. Please log in with an admin account.', false); document.getElementById('dash').style.display = 'none'; return; }

  function table(el, cols, rows) {
    el.replaceChildren();
    const t = document.createElement('table'); t.className = 'data';
    const hr = t.insertRow(); cols.forEach((c) => { const th = document.createElement('th'); th.textContent = c; hr.append(th); });
    rows.forEach((r) => { const tr = t.insertRow(); cols.forEach((c) => { tr.insertCell().textContent = r[c] === null || r[c] === undefined ? '' : r[c]; }); });
    el.append(t);
  }

  // --- profile ---
  try {
    const p = await HRF.api('GET', '/api/users/me'); const t = document.getElementById('profile');
    [['Name', p.Name], ['Email', p.Email], ['Insurance status', p.InsuranceStatus || 'Not given'],
     ['Annual income', p.IncomeLevel === null ? 'Not given' : '$' + p.IncomeLevel.toLocaleString()], ['Role', 'Administrator']].forEach(([k, v]) => {
      const tr = t.insertRow(); tr.insertCell().textContent = k + ':'; tr.insertCell().textContent = v; });
  } catch (e) { HRF.showMsg(e.message, false); }

  // --- clinic management: search form + Update / Remove buttons ---
  const box = document.getElementById('clinics'); let all = [];
  function renderClinics(q) {
    const term = (q || '').trim().toLowerCase();
    const rows = all.filter((c) => !term || [c.Name, c.City, c.ZipCode].some((x) => String(x).toLowerCase().includes(term)));
    box.replaceChildren();
    if (!rows.length) { box.textContent = 'No clinics match.'; return; }
    const t = document.createElement('table'); t.className = 'data';
    const hr = t.insertRow(); ['ID', 'Name', 'Address', 'City', 'ZIP', 'Actions'].forEach((c) => { const th = document.createElement('th'); th.textContent = c; hr.append(th); });
    rows.forEach((c) => {
      const tr = t.insertRow();
      [c.ClinicID, c.Name, c.Address, c.City, c.ZipCode].forEach((v) => { tr.insertCell().textContent = v; });
      const act = tr.insertCell();
      const up = document.createElement('a'); up.className = 'btn small'; up.textContent = 'Update'; up.href = 'update_clinic.html?ClinicID=' + c.ClinicID;
      const del = document.createElement('button'); del.className = 'btn small danger'; del.textContent = 'Remove';
      del.onclick = async () => {
        if (!confirm('Remove "' + c.Name + '"? Its eligibility rules, service links and saved entries are removed too. This cannot be undone.')) return;
        try { const d = await HRF.api('DELETE', '/api/clinics/' + c.ClinicID); HRF.showMsg(d.message, true); await loadClinics(); }
        catch (e) { HRF.showMsg(e.message, false); }
      };
      act.append(up, del);
    });
    box.append(t);
  }
  async function loadClinics() { all = await HRF.api('GET', '/api/clinics'); renderClinics(document.getElementById('q').value); }
  document.getElementById('clinicFilter').addEventListener('submit', (e) => { e.preventDefault(); renderClinics(document.getElementById('q').value); });
  document.getElementById('showAll').onclick = () => { document.getElementById('q').value = ''; renderClinics(''); };

  try {
    await loadClinics();
    table(document.getElementById('services'), ['ServiceID', 'ServiceName', 'Description'], await HRF.api('GET', '/api/services'));
    table(document.getElementById('eligibility'), ['ClinicID', 'EligibilityID', 'ClinicName', 'InsuranceRequired', 'MinIncome', 'MaxIncome'], await HRF.api('GET', '/api/eligibility'));
    table(document.getElementById('links'), ['ClinicID', 'ClinicName', 'ServiceID', 'ServiceName'], await HRF.api('GET', '/api/clinic-services'));
    table(document.getElementById('users'), ['UserID', 'Name', 'Email', 'InsuranceStatus', 'IncomeLevel', 'IsAdmin'], await HRF.api('GET', '/api/users'));
  } catch (e) { HRF.showMsg(e.message, false); }
})();
