// Arriving from the admin dashboard (update_clinic.html?ClinicID=3) pre-fills the form with the current values.
(async function () {
  const id = new URLSearchParams(location.search).get('ClinicID');
  if (!id) return;
  try {
    const c = await HRF.api('GET', '/api/clinics/' + encodeURIComponent(id));
    for (const k of ['ClinicID', 'Name', 'Address', 'City', 'State', 'ZipCode', 'Phone', 'Website']) {
      const el = document.getElementById(k); if (el) el.value = c[k] ?? '';
    }
  } catch (e) { HRF.showMsg(e.message, false); }
})();
