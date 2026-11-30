// Reads the search criteria from the URL, asks the API (which queries MySQL), shows 10 clinics per page with tags.
(async function () {
  const PAGE = 10;
  const out = document.getElementById('results'); const summary = document.getElementById('summary'); const pager = document.getElementById('pager');
  const params = new URLSearchParams(location.search);
  for (const [k, v] of [...params]) if (v === '') params.delete(k); // ignore blank fields
  const text = (s) => document.createTextNode(s);
  const row = (label, node) => { const tr = document.createElement('tr'); const a = document.createElement('td'); const b = document.createElement('td');
    a.style.fontWeight = 'bold'; a.textContent = label; b.append(node); tr.append(a, b); return tr; };
  const tag = (s, cls) => { const t = document.createElement('span'); t.className = 'tag' + (cls ? ' ' + cls : ''); t.textContent = s; return t; };
  let clinics = [], page = 1, user = null;

  function eligTags(e) {
    const money = (n) => '$' + Number(n).toLocaleString();
    const inc = (e.MinIncome === null && e.MaxIncome === null) ? 'No income limit'
      : (e.MaxIncome === null ? 'Income ' + money(e.MinIncome) + '+' : money(e.MinIncome ?? 0) + ' \u2013 ' + money(e.MaxIncome));
    return [e.InsuranceRequired ? 'Insurance required' : 'No insurance required', inc];
  }
  function render() {
    out.replaceChildren();
    const pages = Math.max(1, Math.ceil(clinics.length / PAGE));
    clinics.slice((page - 1) * PAGE, page * PAGE).forEach((c, i) => {
      const card = document.createElement('div'); card.className = 'card';
      const h = document.createElement('h3'); h.textContent = 'Clinic ' + ((page - 1) * PAGE + i + 1) + ': ' + c.Name; card.append(h);
      const t = document.createElement('table');
      t.append(row('Address:', text(c.Address + ', ' + c.City + ', ' + c.State + ' ' + c.ZipCode)));
      t.append(row('Phone:', text(c.Phone || 'N/A')));
      const web = document.createElement('span');
      if (c.Website && /^https?:\/\//i.test(c.Website)) { const a = document.createElement('a'); a.href = c.Website; a.textContent = 'Visit Website'; a.rel = 'noopener'; web.append(a); } else web.textContent = 'N/A';
      t.append(row('Website:', web));
      const sv = document.createElement('div'); c.services.forEach((s) => sv.append(tag(s))); if (!c.services.length) sv.textContent = 'None listed';
      t.append(row('Services:', sv));
      const el = document.createElement('div');
      if (!c.eligibility.length) el.textContent = 'No eligibility rules on file.';
      c.eligibility.forEach((e) => {
        const p = document.createElement('div'); eligTags(e).forEach((s) => p.append(tag(s, 'elig')));
        if (e.EligibilityNotes) { const n = document.createElement('small'); n.textContent = ' ' + e.EligibilityNotes; p.append(n); }
        el.append(p);
      });
      t.append(row('Eligibility:', el)); card.append(t);
      const a = document.createElement('a'); a.className = 'btn'; a.textContent = 'Save Clinic';
      a.href = user ? 'save_clinic.html?ClinicID=' + c.ClinicID : 'login.html'; card.append(a);
      out.append(card);
    });
    pager.replaceChildren();
    if (pages > 1) {
      const prev = document.createElement('button'); prev.textContent = '\u2190 Previous'; prev.disabled = page === 1;
      const next = document.createElement('button'); next.textContent = 'Next \u2192'; next.disabled = page === pages;
      prev.onclick = () => { page--; render(); window.scrollTo(0, 0); }; next.onclick = () => { page++; render(); window.scrollTo(0, 0); };
      pager.append(prev, text('Page ' + page + ' of ' + pages), next);
    }
  }
  try {
    clinics = await HRF.api('GET', '/api/search?' + params.toString()); user = await HRF.me();
    summary.textContent = clinics.length ? clinics.length + ' clinic(s) match your search.' : 'No clinics match your search. Try fewer or different criteria.';
    render();
  } catch (e) { HRF.showMsg(e.message, false); }
})();
