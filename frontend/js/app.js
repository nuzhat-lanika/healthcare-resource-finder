// Shared browser JavaScript: navigation, API helper, dropdown loading,
// generic form submission. The browser NEVER talks to MySQL directly; it only
// calls the Express API under /api.
(function () {
  const HEADERS = { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' };

  async function api(method, url, body) {
    const opts = { method, headers: HEADERS, credentials: 'same-origin' };
    if (body !== undefined && method !== 'GET') opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    let data = {};
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) { const err = new Error(data.error || 'Request failed (' + res.status + ').'); err.status = res.status; throw err; }
    return data;
  }

  function showMsg(text, ok) {
    let box = document.getElementById('msg');
    if (!box) { box = document.createElement('div'); box.id = 'msg'; document.querySelector('main').prepend(box); }
    box.className = 'msg ' + (ok ? 'ok' : 'err');
    box.textContent = text; // textContent => no HTML injection
    box.scrollIntoView({ block: 'nearest' });
  }

  let mePromise = null;
  function me() { if (!mePromise) mePromise = api('GET', '/api/auth/me').then((d) => d.user).catch(() => null); return mePromise; }

  async function renderNav() {
    const user = await me();
    const header = document.createElement('header'); header.className = 'site';
    const brand = document.createElement('a'); brand.href = 'index.html'; brand.className = 'brand'; brand.textContent = 'Healthcare Resource Finder';
    const nav = document.createElement('nav');
    const link = (href, text) => { const a = document.createElement('a'); a.href = href; a.textContent = text; nav.appendChild(a); };
    link('search_clinic.html', '\uD83D\uDD0D Search'); link('about.html', 'About');
    if (user) {
      link('saved_clinics.html', 'My Saved Clinics');
      link(user.isAdmin ? 'admin_dashboard.html' : 'dashboard.html', user.isAdmin ? 'Admin Dashboard' : 'My Dashboard');
      const who = document.createElement('span'); who.style.marginLeft = '14px'; who.textContent = 'Hi, ' + user.name; nav.appendChild(who);
      const out = document.createElement('button'); out.textContent = 'Logout';
      out.onclick = async () => { await api('POST', '/api/auth/logout'); location.href = 'index.html'; };
      nav.appendChild(out);
    } else { link('login.html', 'Login'); link('register.html', 'Register'); }
    header.append(brand, nav);
    document.body.prepend(header);
  }

  const labelFor = { clinics: (r) => r.Name + ' (' + r.City + ')', services: (r) => r.ServiceName };
  const idFor = { clinics: 'ClinicID', services: 'ServiceID' };

  async function loadLists() {
    for (const sel of document.querySelectorAll('select[data-load]')) {
      const kind = sel.dataset.load;
      try {
        const rows = await api('GET', '/api/' + kind);
        for (const r of rows) { const o = document.createElement('option'); o.value = r[idFor[kind]]; o.textContent = labelFor[kind](r); sel.appendChild(o); }
        const wanted = new URLSearchParams(location.search).get(sel.name); if (wanted) sel.value = wanted;
      } catch (e) { showMsg('Could not load ' + kind + ': ' + e.message, false); }
    }
    for (const box of document.querySelectorAll('[data-load-checkboxes]')) {
      try {
        const rows = await api('GET', '/api/' + box.dataset.loadCheckboxes);
        for (const r of rows) {
          const lab = document.createElement('label'); const cb = document.createElement('input');
          cb.type = 'checkbox'; cb.name = box.dataset.name; cb.value = r.ServiceID;
          lab.append(cb, ' ' + r.ServiceName); box.append(lab, document.createElement('br'));
        }
      } catch (e) { showMsg('Could not load services: ' + e.message, false); }
    }
  }

  // Generic form handler. Form attributes:
  //   data-method  HTTP verb   data-api  URL, may contain {FieldName} placeholders
  //   data-confirm confirm text  data-redirect  page to go to after success
  //   data-arrays  comma list of fields that may repeat (checkbox groups)
  function wireForms() {
    for (const form of document.querySelectorAll('form[data-api]')) {
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const arrays = (form.dataset.arrays || '').split(',').filter(Boolean);
        const body = {};
        for (const [k, val] of new FormData(form).entries()) {
          if (arrays.includes(k)) (body[k] = body[k] || []).push(val); else body[k] = val;
        }
        for (const a of arrays) if (!body[a]) body[a] = [];
        const pw = form.querySelector('[name=Password]'), cpw = form.querySelector('[name=ConfirmPassword]');
        if (pw && cpw && pw.value !== cpw.value) return showMsg('Passwords do not match.', false);
        if (form.dataset.confirm && !confirm(form.dataset.confirm)) return;
        const method = form.dataset.method || 'POST';
        const url = form.dataset.api.replace(/\{(\w+)\}/g, (_, f) => encodeURIComponent(body[f] ?? ''));
        try {
          const data = await api(method, url, method === 'DELETE' ? undefined : body);
          showMsg(data.message || 'Done.', true);
          if (form.dataset.redirect) setTimeout(() => { location.href = form.dataset.redirect; }, 1200);
          else if (method === 'POST') form.reset();
        } catch (e) {
          showMsg(e.status === 401 ? 'Please log in (as an administrator) first.' : e.message, false);
        }
      });
    }
  }

  // Pre-fill the User ID on forms for the logged-in user (non-admins can only act on themselves)
  async function prefillUser() {
    const user = await me();
    for (const el of document.querySelectorAll('input[data-fill=userId]')) { if (user && !el.value) el.value = user.id; }
  }

  window.HRF = { api, showMsg, me };
  document.addEventListener('DOMContentLoaded', async () => {
    await renderNav(); wireForms(); await loadLists(); await prefillUser();
  });
})();
