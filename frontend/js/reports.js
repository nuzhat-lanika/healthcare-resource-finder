(async function () {
  const user = await HRF.me();
  if (!user || !user.isAdmin) { HRF.showMsg('Administrator access required. Please log in with an admin account.', false); document.getElementById('reports').style.display = 'none'; return; }
  function table(id, cols, rows) {
    const el = document.getElementById(id); el.replaceChildren();
    if (!rows.length) { el.textContent = 'No rows.'; return; }
    const t = document.createElement('table'); t.className = 'data';
    const hr = t.insertRow(); cols.forEach((c) => { const th = document.createElement('th'); th.textContent = c; hr.append(th); });
    rows.forEach((r) => { const tr = t.insertRow(); cols.forEach((c) => { tr.insertCell().textContent = r[c] ?? ''; }); });
    el.append(t);
  }
  try {
    const d = await HRF.api('GET', '/api/reports');
    table('clinicsPerCity', ['City', 'State', 'Clinics'], d.clinicsPerCity);
    table('servicesPerClinic', ['ClinicID', 'Name', 'ServiceCount', 'Services'], d.servicesPerClinic);
    table('servicesOffered', ['ServiceName', 'ClinicsOffering'], d.servicesOffered);
    table('mostSaved', ['ClinicID', 'Name', 'TimesSaved'], d.mostSaved);
    table('usersByInsurance', ['InsuranceStatus', 'Users'], d.usersByInsurance);
    table('noEligibility', ['ClinicID', 'Name'], d.noEligibility);
  } catch (e) { HRF.showMsg(e.message, false); }
})();
