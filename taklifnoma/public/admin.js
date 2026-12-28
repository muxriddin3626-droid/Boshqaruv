(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const STATUS = { draft: "To'lanmagan", pending: 'Tekshirish kerak', paid: 'Faol', rejected: 'Rad etilgan' };
  let secret = sessionStorage.getItem('admin') || '';
  async function call(path, body) {
    const r = await fetch('/api/admin' + path, { method: body ? 'POST' : 'GET', headers: { 'X-Admin-Secret': encodeURIComponent(secret) === secret ? secret : '' }, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Xato yuz berdi');
    return r;
  }
  const btn = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = async () => {
      b.disabled = true;
      try {
        await fn(b);
      } catch (e) {
        alert(e.message);
      }
      b.disabled = false;
    };
    return b;
  };
  async function load() {
    const list = await (await call('')).json();
    const n = (s) => list.filter((o) => o.status === s).length;
    $('stat').textContent = `Tekshirish kerak: ${n('pending')} · Faol: ${n('paid')} · To'lanmagan: ${n('draft')}`;
    $('list').replaceChildren(...list.map((o) => {
      const row = document.createElement('div');
      const info = document.createElement('div');
      const a = document.createElement('a');
      const s = document.createElement('small');
      row.className = 'row';
      row.style.flexWrap = 'wrap';
      info.style.flexBasis = '220px';
      a.href = `/t/${o.slug}`;
      a.target = '_blank';
      a.textContent = o.names;
      s.textContent = [STATUS[o.status], o.contact, `to'y: ${o.date}`, o.theme].filter(Boolean).join(' · ');
      info.append(a, s);
      row.append(info);
      if (o.receipt) row.append(btn('Chek', async (b) => {
        const img = new Image();
        img.src = URL.createObjectURL(await (await call(`/${o.slug}/receipt`)).blob());
        img.alt = "To'lov cheki";
        img.style.cssText = 'width:100%;border-radius:8px';
        row.append(img);
        b.remove();
      }));
      const set = (status) => async () => {
        await call(`/${o.slug}/status`, { status });
        await load();
      };
      if (o.status !== 'paid') row.append(btn('Tasdiqlash', set('paid')));
      if (o.status === 'pending' || o.status === 'paid') row.append(btn(o.status === 'paid' ? "O'chirib qo'yish" : 'Rad etish', async () => {
        if (confirm(`${o.names}: taklifnoma faol bo'lmaydi. Davom etilsinmi?`)) await set('rejected')();
      }));
      return row;
    }));
    $('login').hidden = true;
  }
  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    secret = $('secret').value;
    try {
      await load();
      sessionStorage.setItem('admin', secret);
    } catch (err) {
      $('msg').textContent = err.message;
    }
  });
  if (secret) load().catch(() => sessionStorage.removeItem('admin'));
})();
