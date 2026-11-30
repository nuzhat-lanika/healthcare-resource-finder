// Shows the chosen clinic's name and submits the save (UserID comes from the session, not the page).
(async function () {
  const id = new URLSearchParams(location.search).get('ClinicID');
  const label = document.getElementById('clinicName'); const input = document.getElementById('ClinicID');
  const user = await HRF.me();
  if (!user) { HRF.showMsg('Please log in to save clinics.', false); document.querySelector('form').style.display = 'none'; return; }
  if (!id) { HRF.showMsg('No clinic selected. Choose one from the search results.', false); return; }
  try { const c = await HRF.api('GET', '/api/clinics/' + encodeURIComponent(id)); label.textContent = c.Name + ' \u2014 ' + c.City; input.value = c.ClinicID; }
  catch (e) { HRF.showMsg(e.message, false); }
})();
