(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const STATUS = { draft: "To'lanmagan, yopiq", pending: 'Tekshirish kerak, faol', review: 'Yangi chek yuborgan, yopiq', paid: 'Tasdiqlangan', rejected: "Bekor qilingan, yopiq" };
  let secret = sessionStorage.getItem('admin') || '';
  async function call(path, body) {
    const r = await fetch('/api/admin' + path, { method: body ? 'POST' : 'GET', headers: { 'X-Admin-Secret': encodeURIComponent(secret) }, body: body && JSON.stringify(body) });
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
    $('stat').textContent = `Tekshirish kerak: ${n('pending') + n('review')} · Tasdiqlangan: ${n('paid')} · To'lanmagan: ${n('draft')}`;
    $('list').replaceChildren(...list.map((o) => {
      const row = document.createElement('div');
      const info = document.createElement('div');
      const a = document.createElement('a');
      const s = document.createElement('small');
      row.className = 'row';
      row.style.flexWrap = 'wrap';
      info.style.flexBasis = '220px';
      if (o.status === 'paid' || o.status === 'pending') { // yopiq taklifnomani egasidan boshqa hech kim ochmaydi
        a.href = `/t/${o.slug}`;
        a.target = '_blank';
      }
      a.textContent = o.names;
      const tugagan = o.muddat && o.muddat < Date.now();
      const faol = o.status === 'paid' || o.status === 'pending';
      s.textContent = [STATUS[o.status], faol && o.muddat && (tugagan ? "15 kuni tugagan, yopiq" : `yana ${Math.ceil((o.muddat - Date.now()) / 864e5)} kun ochiq`), o.korgan && `${o.korgan} kishi ochgan`, o.contact, o.date && `sana: ${o.date}`, o.theme].filter(Boolean).join(' · ');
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
      if (o.status !== 'paid') row.append(btn(o.receipt ? 'Pul tushgan' : 'Ochib berish', set('paid')));
      else if (tugagan) row.append(btn('Yana 15 kun ochish', async () => { if (confirm(`${o.names}: yana 15 kunga ochilsinmi?`)) await set('paid')(); }));
      if (['pending', 'review', 'paid'].includes(o.status)) row.append(btn('Bekor qilish', async () => {
        if (confirm(`${o.names}: taklifnoma yopiladi, mehmonlar ocholmaydi. Davom etilsinmi?`)) await set('rejected')();
      }));
      return row;
    }));
    $('login').hidden = true;
    try {
      localStorage.setItem('egasi', '1'); // o'zingizning kirishlaringiz sanalmaydi
    } catch {}
    await Promise.all([kirganlar(), fikrlar()]);
    if ($('setBox').hidden) showSet(await (await call('/settings')).json());
  }
  async function fikrlar() {
    const list = await (await call('/fikrlar')).json();
    $('fikrIzoh').textContent = list.length ? "«Saytga chiqarish» ni bossangiz, fikr bosh sahifada ko'rinadi." : "Hali fikr yo'q. To'lovi tasdiqlangan mijozning tahrirlash sahifasida «Xizmatimiz yoqdimi?» bo'limi chiqadi, yozgani shu yerga tushadi.";
    $('fikrList').replaceChildren(...list.map((x) => {
      const row = document.createElement('div');
      const info = document.createElement('div');
      const s = document.createElement('small');
      row.className = 'row';
      row.style.flexWrap = 'wrap';
      info.style.flexBasis = '220px';
      s.textContent = [x.name, x.tadbir, x.holat === 'ok' && x.status !== 'paid' ? "taklifnoma bekor qilingan, ko'rinmaydi" : { new: 'yangi', ok: 'saytda turibdi', no: 'yashirilgan' }[x.holat]].join(' · ');
      info.append(`${'★'.repeat(x.baho)} ${x.text}`, s);
      row.append(info);
      const set = (holat) => async () => {
        await call(`/${x.slug}/fikr`, { holat, at: x.at });
        await fikrlar();
      };
      if (x.holat !== 'ok') row.append(btn('Saytga chiqarish', set('ok')));
      if (x.holat !== 'no') row.append(btn('Yashirish', set('no')));
      return row;
    }));
    $('fikrBox').hidden = false;
  }
  async function kirganlar() {
    const k = await (await call('/kirganlar')).json();
    const el = (tag, ...kids) => {
      const e = document.createElement(tag);
      e.append(...kids);
      return e;
    };
    $('kirSon').replaceChildren(...[['Hozir saytda', k.hozir], ['Bugun', k.bugun], ['Kecha', k.kecha], ['7 kunda', k.hafta], ['30 kunda', k.oy], ['Jami', k.jami]].map(([t, n]) => el('div', el('b', n), t)));
    $('kirYol').replaceChildren(...[['Saytga kirdi', k.yol.kirdi], ['Namunani ochib ko\'rdi', k.yol.namuna], ['Yaratish sahifasiga o\'tdi', k.yol.yaratish], ['Taklifnoma yaratdi', k.yol.yaratdi], ['To\'lov chekini yubordi', k.yol.chek]].map(([t, n]) => el('li', t, el('b', n))));
    const max = Math.max(1, ...k.kunlar.map((d) => d.n));
    $('kirKun').replaceChildren(...k.kunlar.map((d) => {
      const i = el('i');
      i.style.height = `${(d.n / max) * 90}px`;
      return el('div', el('b', d.n || ''), i, +d.kun.slice(8));
    }));
    $('kirDiz').replaceChildren(...(k.dizayn.length ? k.dizayn.map((d) => el('li', d.nom, el('b', d.n))) : [el('li', "Hali ko'rilmagan")]));
    $('kirIzoh').textContent = `${k.boshi ? `Hisob ${k.boshi.split('-').reverse().join('.')} dan boshlangan. ` : ''}Bir telefon bir marta sanaladi, siznikilar sanalmaydi. Mijozlarning taklifnomalarini ochgan mehmonlar alohida: ${k.mehmon} kishi.`;
    $('kirBox').hidden = false;
  }
  $('kirYangi').onclick = () => kirganlar().catch((e) => alert(e.message));
  const f = $('setForm');
  function showSet(s) {
    for (const k of ['card', 'holder', 'price', 'cardPrice', 'oyinPrice', 'contact']) f.elements[k].value = s[k] || '';
    $('temp').hidden = !s.temporary;
    $('setBox').hidden = false;
  }
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const m = $('setMsg');
    m.textContent = '';
    try {
      const s = await (await call('/settings', Object.fromEntries(new FormData(f)))).json();
      showSet(s);
      m.textContent = `Saqlandi: ${s.card}, ${s.holder}. Raqamni yana bir tekshiring.`;
    } catch (err) {
      m.textContent = err.message;
    }
  });
  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    secret = $('secret').value.trim();
    $('msg').textContent = '';
    try {
      await load();
      sessionStorage.setItem('admin', secret);
    } catch (err) {
      $('msg').textContent = err.message;
    }
  });
  $('showPw').addEventListener('change', () => ($('secret').type = $('showPw').checked ? 'text' : 'password'));
  if (secret) load().catch(() => sessionStorage.removeItem('admin'));
})();
