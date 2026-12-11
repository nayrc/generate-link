/* Planner UI. All data access goes through `db`, so the screen does not depend on Supabase details.
   Everything typed by people is written with textContent / value, never as HTML. */
(function () {
  'use strict';
  const C = window.PlannerCore;
  const $ = id => document.getElementById(id);
  const PLATFORMS = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };
  const FORMATS = { feed: 'Feed', story: 'Story', reels: 'Reels', video: 'Video', carousel: 'Carousel' };
  const STATUSES = { ide: ['Ide', '#9aa1b2'], draft: ['Draft', '#4c8dff'], review: ['Review', '#ff9a2e'], terjadwal: ['Terjadwal', '#b58cff'], tayang: ['Tayang', '#cdf227'] };

  const now = new Date();
  const today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  let db, view = 'month', cursor = today, items = [], members = [], editing = null, loadNo = 0;

  const node = (tag, className, text) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  };
  const options = (select, entries) => select.replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
  const fmt = (key, opts) => C.toDate(key).toLocaleDateString('id-ID', { timeZone: 'UTC', ...opts });

  function render() {
    const days = C.visibleDays(view, cursor);
    $('period').textContent = view === 'month' ? fmt(cursor, { month: 'long', year: 'numeric' })
      : `${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
    $('viewMonth').classList.toggle('on', view === 'month');
    $('viewWeek').classList.toggle('on', view === 'week');
    const cal = $('calendar');
    cal.classList.toggle('week', view === 'week');
    cal.replaceChildren(...days.slice(0, 7).map(d => node('div', 'dow', fmt(d, { weekday: 'short' }))));
    for (const day of days) {
      const cell = node('div', 'day' + (day === today ? ' today' : '') + (view === 'month' && day.slice(0, 7) !== cursor.slice(0, 7) ? ' out' : ''));
      cell.dataset.date = day;
      cell.append(node('div', 'n', fmt(day, { day: 'numeric', month: 'short' })));
      for (const it of items.filter(i => i.publish_date === day)) {
        const chip = node('button', 'item', `${PLATFORMS[it.platform]} · ${it.title}`);
        chip.style.setProperty('--c', STATUSES[it.status][1]);
        chip.title = `${STATUSES[it.status][0]} · ${FORMATS[it.format]}`;
        chip.onclick = e => { e.stopPropagation(); open(it); };
        cell.append(chip);
      }
      cell.onclick = () => open(null, day);
      cal.append(cell);
    }
  }

  async function load() {
    const days = C.visibleDays(view, cursor), no = ++loadNo;
    $('appMsg').textContent = '';
    render();
    try {
      const rows = await db.list(days[0], days[days.length - 1]);
      if (no !== loadNo) return;                    // a newer request is on its way
      items = rows; render();
    } catch (e) { $('appMsg').textContent = 'Gagal memuat: ' + e.message; }
  }

  function open(item, day) {
    editing = item;
    $('fTitle').value = item ? item.title : '';
    $('fPlatform').value = item ? item.platform : 'instagram';
    $('fFormat').value = item ? item.format : 'reels';
    $('fStatus').value = item ? item.status : 'ide';
    $('fDate').value = item ? item.publish_date : day || today;
    $('fOwner').value = (item && item.owner_email) || '';
    $('fCaption').value = item ? item.caption : '';
    $('fAsset').value = item ? item.asset_url : '';
    $('remove').hidden = !item;
    $('cardMsg').textContent = '';
    $('dialog').showModal();
  }

  async function change(action) {
    const buttons = $('card').querySelectorAll('button');
    buttons.forEach(b => b.disabled = true);
    try { await action(); $('dialog').close(); await load(); }
    catch (e) { $('cardMsg').textContent = 'Gagal: ' + e.message; }
    finally { buttons.forEach(b => b.disabled = false); }
  }

  async function showApp() {
    try {
      members = await db.members();
      if (!members.length) throw new Error('E-mail ini belum terdaftar sebagai anggota tim.');
    } catch (e) {
      await db.signOut();
      return showLogin(e.message);
    }
    options($('fOwner'), [['', '—'], ...members.map(m => [m.email, m.name])]);
    $('login').hidden = true; $('app').hidden = false; $('logout').hidden = false;
    await load();
  }
  function showLogin(message) {
    items = [];
    $('app').hidden = true; $('logout').hidden = true; $('login').hidden = false;
    $('loginMsg').textContent = message || '';
  }

  function bind() {
    options($('fPlatform'), Object.entries(PLATFORMS));
    options($('fFormat'), Object.entries(FORMATS));
    options($('fStatus'), Object.entries(STATUSES).map(([k, v]) => [k, v[0]]));
    $('legend').replaceChildren(...Object.values(STATUSES).map(([label, color]) => {
      const s = node('span'), dot = node('i');
      dot.style.setProperty('--c', color); s.append(dot, label);
      return s;
    }));
    const step = n => { cursor = view === 'month' ? C.addMonths(cursor, n) : C.addDays(cursor, 7 * n); load(); };
    $('prev').onclick = () => step(-1);
    $('next').onclick = () => step(1);
    $('today').onclick = () => { cursor = today; load(); };
    $('viewMonth').onclick = () => { view = 'month'; load(); };
    $('viewWeek').onclick = () => { view = 'week'; load(); };
    $('add').onclick = () => open(null, cursor);
    $('cancel').onclick = () => $('dialog').close();
    $('remove').onclick = () => { if (confirm(`Hapus "${editing.title}"?`)) change(() => db.remove(editing.id)); };
    $('card').onsubmit = e => {
      e.preventDefault();
      const title = $('fTitle').value.trim();
      if (!title) { $('cardMsg').textContent = 'Judul wajib diisi.'; return; }
      change(() => db.save({
        ...(editing ? { id: editing.id } : {}), title,
        platform: $('fPlatform').value, format: $('fFormat').value, status: $('fStatus').value,
        publish_date: $('fDate').value, owner_email: $('fOwner').value || null,
        caption: $('fCaption').value, asset_url: $('fAsset').value.trim()
      }));
    };
    $('login').onsubmit = async e => {
      e.preventDefault();
      $('loginMsg').textContent = '';
      try {
        await db.signIn($('email').value.trim(), $('password').value);
        $('password').value = '';
        await showApp();
      } catch (err) { $('loginMsg').textContent = 'Gagal masuk: ' + err.message; }
    };
    $('logout').onclick = async () => { await db.signOut(); showLogin(); };
  }

  async function start(adapter) {
    db = adapter;
    $('boot').textContent = '';
    if (await db.signedIn()) await showApp(); else showLogin();
  }

  function supabaseAdapter(client) {
    const unwrap = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    return {
      signedIn: async () => !!(await client.auth.getSession()).data.session,
      signIn: async (email, password) => unwrap(await client.auth.signInWithPassword({ email, password })),
      signOut: async () => { await client.auth.signOut(); },
      members: async () => unwrap(await client.from('members').select('email,name').order('name')),
      list: async (from, to) => unwrap(await client.from('content').select('*').gte('publish_date', from).lte('publish_date', to).order('updated_at')),
      save: async row => unwrap(await (row.id ? client.from('content').update(row).eq('id', row.id).select().single() : client.from('content').insert(row).select().single())),
      remove: async id => unwrap(await client.from('content').delete().eq('id', id).select().single())
    };
  }

  bind();
  window.Planner = { start };
  (async () => {
    try {
      const config = await (await fetch('/api/config')).json();
      if (!config.supabaseUrl) throw new Error('Planner belum tersambung ke Supabase (lihat README).');
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      await start(supabaseAdapter(createClient(config.supabaseUrl, config.supabaseAnonKey)));
    } catch (e) { $('boot').textContent = e.message; }
  })();
})();
