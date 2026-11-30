(async function () {
  const out = document.getElementById('saved');
  const user = await HRF.me();
  if (!user) { HRF.showMsg('Please log in to see your saved clinics.', false); return; }
  async function load() {
    out.replaceChildren();
    try {
      const rows = await HRF.api('GET', '/api/saved-clinics');
      if (!rows.length) { out.textContent = 'You have not saved any clinics yet. Use Search to find one.'; return; }
      rows.forEach((c) => {
        const card = document.createElement('div'); card.className = 'card';
        const h = document.createElement('h3'); h.textContent = c.Name;
        const p = document.createElement('p'); p.textContent = c.Address + ', ' + c.City + ', ' + c.State + ' ' + c.ZipCode + (c.Phone ? ' \u2022 ' + c.Phone : '');
        const b = document.createElement('button'); b.className = 'btn danger'; b.textContent = 'Remove';
        b.onclick = async () => {
          if (!confirm('Remove "' + c.Name + '" from your saved clinics?')) return;
          try { const d = await HRF.api('DELETE', '/api/saved-clinics/' + user.id + '/' + c.ClinicID); HRF.showMsg(d.message, true); load(); }
          catch (e) { HRF.showMsg(e.message, false); }
        };
        card.append(h, p, b); out.append(card);
      });
    } catch (e) { HRF.showMsg(e.message, false); }
  }
  load();
})();
