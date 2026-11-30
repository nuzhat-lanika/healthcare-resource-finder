(async function () {
  const user = await HRF.me();
  if (!user) { HRF.showMsg('Please log in to see your dashboard.', false); document.getElementById('dash').style.display = 'none'; return; }
  if (user.isAdmin) { location.replace('admin_dashboard.html'); return; }
  try {
    const p = await HRF.api('GET', '/api/users/me');
    const t = document.getElementById('profile');
    [['Name', p.Name], ['Email', p.Email], ['Insurance status', p.InsuranceStatus || 'Not given'],
     ['Annual income', p.IncomeLevel === null ? 'Not given' : '$' + p.IncomeLevel.toLocaleString()]].forEach(([k, v]) => {
      const tr = t.insertRow(); tr.insertCell().textContent = k + ':'; tr.insertCell().textContent = v; });
  } catch (e) { HRF.showMsg(e.message, false); }
})();
