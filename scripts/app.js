const izle = { bitirdim: 'İzledim', oynuyorum: 'İzliyorum', biraktim: 'Bıraktım', istek: 'Listede' };
const K = {
  oyun:  { baslik: 'Oyunlar',  dosya: 'games',  oran: '16 / 10', durum: { bitirdim: 'Bitirdim', oynuyorum: 'Oynuyorum', biraktim: 'Bıraktım', istek: 'Listede' } },
  film:  { baslik: 'Filmler',  dosya: 'movies', oran: '2 / 3', durum: izle },
  dizi:  { baslik: 'Diziler',  dosya: 'series', oran: '2 / 3', durum: izle },
  anime: { baslik: 'Animeler', dosya: 'anime',  oran: '2 / 3', durum: izle },
};
const S = Object.keys(K);
const $ = (id) => document.getElementById(id);
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const virgul = (n) => String(n).replace('.', ',');
const zaman = (k) => Date.parse(k.updatedAt || k.finished || '') || 0;
const yeniden = (l) => [...l].sort((a, b) => zaman(b) - zaman(a));
const ortalama = (l) => {
  const p = l.map((k) => k.score).filter((s) => typeof s === 'number');
  return p.length ? virgul((p.reduce((a, b) => a + b, 0) / p.length).toFixed(1)) : '–';
};
let yukle = async (s) => {
  const r = await fetch(`/data/${K[s].dosya}.json`);
  if (!r.ok) throw new Error(s);
  return (await r.json()).map((k) => ({ ...k, s }));
};
const kart = (k) => {
  const alt = [k.year, k.platform, K[k.s].durum[k.status]].filter(Boolean).map(e).join(', ');
  return `<div class="kart" data-id="${e(k.id)}" tabindex="0" role="button" style="--oran:${K[k.s].oran}">
    <div class="gorsel">${k.image ? `<img src="${e(k.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</div>
    ${typeof k.score === 'number' ? `<span class="puan${k.favorite ? ' favori' : ''}"${k.favorite ? ' title="Favorim"' : ''}>${virgul(k.score)}</span>` : ''}
    <strong>${e(k.title)}</strong><small>${alt}</small></div>`;
};
const hata = (kutu) => { kutu.innerHTML = '<p class="bos">Veri yüklenemedi. Sayfayı yenile; sorun sürerse data/ klasöründeki JSON dosyalarını kontrol et.</p>'; };

async function ana() {
  let veri;
  try { veri = await Promise.all(S.map(yukle)); } catch { return hata($('raflar')); }
  const hepsi = veri.flat();
  $('defter').innerHTML = S.map((s, i) => `<p><span>${K[s].baslik}</span><b>${veri[i].length}</b></p>`).join('');
  const suAn = yeniden(hepsi.filter((k) => k.status === 'oynuyorum')).slice(0, 12);
  if (suAn.length) {
    $('suan').hidden = false;
    $('suan-liste').innerHTML = suAn.map((k) => kart(k)).join('');
  }
  $('raflar').innerHTML = S.map((s, i) => {
    const en = yeniden(veri[i])[0];
    return `<a class="levha" href="/${s}/">${en?.image ? `<img src="${e(en.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
      <div><h3>${K[s].baslik}</h3><p>${veri[i].length} kayıt, ortalama puan ${ortalama(veri[i])}.</p>${en ? `<p>En son: ${e(en.title)}</p>` : ''}</div></a>`;
  }).join('');
  try {
    const yf = (await (await fetch('/data/yearly-favorites.json')).json()).years.sort((a, b) => b.year - a.year);
    $('favoriler').innerHTML = yf.map((y) => `<div class="yil-blok"><h3 class="alt-baslik" style="margin:0 0 1rem">${y.year}</h3><ul class="izgara">${S.map((s) => DB.get(y.favorites[s])).filter(Boolean).map((k) => `<li>${kart(k)}</li>`).join('')}</ul></div>`).join('');
  } catch { $('favoriler').parentElement.hidden = true; }
  $('son').innerHTML = yeniden(hepsi).slice(0, 12).map((k) => `<li>${kart(k)}</li>`).join('');
}

async function liste(s) {
  let l;
  try { l = await yukle(s); } catch { return hata($('liste')); }
  l = yeniden(l).map((k, i) => ({ ...k, i, ad: String(k.title).toLocaleLowerCase('tr') }));
  $('ozet').textContent = `${l.length} kayıt, ortalama puan ${ortalama(l)}.`;
  const durumlar = [...new Set(l.map((k) => k.status))];
  $('durum').innerHTML = '<option value="">Hepsi</option>' + durumlar.map((d) => `<option value="${e(d)}">${e(K[s].durum[d] ?? d)}</option>`).join('');
  const ul = $('liste');
  if (s === 'oyun') ul.classList.add('yatay');
  const ciz = () => {
    const q = $('q').value.trim().toLocaleLowerCase('tr'), d = $('durum').value, o = $('sira').value;
    const f = l.filter((k) => (!q || k.ad.includes(q)) && (!d || k.status === d));
    f.sort((a, b) => o === 'puan' ? (b.score ?? -1) - (a.score ?? -1) : o === 'ad' ? a.ad.localeCompare(b.ad, 'tr') : a.i - b.i);
    ul.innerHTML = f.map((k) => `<li>${kart(k)}</li>`).join('');
    $('bos').hidden = f.length > 0;
  };
  ['q', 'durum', 'sira'].forEach((id) => $(id).addEventListener('input', ciz));
  ciz();
}


/* ---- Ortak: kayıt deposu ve ayrıntı penceresi ---- */
const DB = new Map();
const _yukle = yukle;
yukle = async (s) => { const l = await _yukle(s); l.forEach((k) => DB.set(k.id, k)); return l; };
const kisiAdi = (k) => k.developer || k.director || k.studio || '';
const yazar = (k) => kisiAdi(k).split(/,\s*/).filter(Boolean);
const dlg = document.createElement('dialog');
document.body.appendChild(dlg);
dlg.addEventListener('click', (ev) => { if (ev.target === dlg || ev.target.closest('.kapat')) dlg.close(); });
function ac(id) {
  const k = DB.get(id); if (!k) return;
  const sure = k.hours ? `${k.hours} saat` : k.minutes ? `${k.minutes} dk` : k.episodes ? `${k.episodes} bölüm` : '';
  const satir = [['Durum', K[k.s].durum[k.status]], ['Yıl', k.year], ['Platform', k.platform], ['Tür', (k.genres || []).join(', ')],
    ['Puan', typeof k.score === 'number' ? virgul(k.score) + ' / 10' : ''], ['Bitiş', k.finished], ['Süre', sure], ['Yapım', kisiAdi(k)]].filter((r) => r[1]);
  const liste = (b, a) => a?.length ? `<h3>${b}</h3><ul>${a.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '';
  const inc = k.review ? (/^https?:/.test(k.review) ? `<p><a href="${e(k.review)}" target="_blank" rel="noopener">İncelemeyi oku</a></p>` : `<p>${e(k.review)}</p>`) : '';
  dlg.innerHTML = `<div class="det">${k.image ? `<img src="${e(k.image)}" alt="" referrerpolicy="no-referrer">` : '<div></div>'}
    <div><button class="kapat" type="button">Kapat</button><h2>${e(k.title)}</h2>
    <dl>${satir.map((r) => `<dt>${r[0]}</dt><dd>${e(r[1])}</dd>`).join('')}</dl>
    ${k.note ? `<p>${e(k.note)}</p>` : ''}${liste('Artılar', k.pros)}${liste('Eksiler', k.cons)}${inc}</div></div>`;
  dlg.showModal();
}
document.addEventListener('click', (ev) => { const c = ev.target.closest('.kart[data-id]'); if (c) { ev.preventDefault(); ac(c.dataset.id); } });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const c = ev.target.closest?.('.kart[data-id]'); if (c) ac(c.dataset.id); } });

/* ---- Ara ---- */
async function ara() {
  let hepsi;
  try { hepsi = (await Promise.all(S.map(yukle))).flat(); } catch { return hata($('sonuc')); }
  hepsi = yeniden(hepsi);
  const ciz = () => {
    const q = $('q').value.trim().toLocaleLowerCase('tr'), c = $('kat').value, d = $('durum').value;
    const f = hepsi.filter((k) => (!c || k.s === c) && (!d || k.status === d) &&
      (!q || [k.title, kisiAdi(k), k.platform, (k.genres || []).join(' '), k.note].join(' ').toLocaleLowerCase('tr').includes(q)));
    $('ozet').textContent = `${f.length} sonuç.`;
    $('sonuc').innerHTML = f.slice(0, 150).map((k) => `<li>${kart(k)}</li>`).join('');
    $('bos').hidden = f.length > 0;
  };
  ['q', 'kat', 'durum'].forEach((id) => $(id).addEventListener('input', ciz));
  ciz();
}

/* ---- İstatistik ---- */
const cubuklar = (pairs, topla) => { const m = Math.max(1, ...pairs.map((p) => p[1])); return pairs.map(([a, n]) => `<div class="cubuk"><span>${e(a)}</span><i style="width:${(n / m) * 100}%"></i><b>${n}</b></div>`).join('') || '<p>Veri yok.</p>'; };
const say = (arr) => { const m = {}; arr.forEach((x) => { if (x !== '' && x != null) m[x] = (m[x] || 0) + 1; }); return Object.entries(m); };
async function istatistik() {
  let v;
  try { v = await Promise.all(S.map(yukle)); } catch { return hata($('ist')); }
  const hepsi = v.flat();
  const saat = v[0].reduce((t, k) => t + (k.hours || 0), 0), dk = v[1].reduce((t, k) => t + (k.minutes || 0), 0);
  const puanlar = hepsi.filter((k) => typeof k.score === 'number');
  const kutu = (b, icerik) => `<section class="kutu"><h3>${b}</h3>${icerik}</section>`;
  $('ist').innerHTML = `<div class="ikili">
    ${kutu('Toplam', `<p class="buyuk">${hepsi.length}</p><p>kayıt, ${puanlar.length} tanesi puanlı. Genel ortalama ${ortalama(hepsi)}.</p><p>${saat} saat oyun, ${Math.round(dk / 60)} saat film.</p>`)}
    ${kutu('Kategoriler', cubuklar(S.map((s, i) => [K[s].baslik, v[i].length])))}
    ${kutu('Durumlar', cubuklar(say(hepsi.map((k) => ({ bitirdim: 'Tamamlanan', oynuyorum: 'Devam eden', biraktim: 'Yarım bırakılan', istek: 'Listede' }[k.status] || k.status)))))}
    ${kutu('Puan dağılımı', cubuklar(Array.from({ length: 10 }, (_, i) => [String(10 - i), puanlar.filter((k) => Math.floor(Math.min(k.score, 9.99)) === 9 - i).length])))}
    ${kutu('Türler', cubuklar(say(hepsi.flatMap((k) => k.genres || [])).sort((a, b) => b[1] - a[1]).slice(0, 10)))}
    ${kutu('Yıllara göre tamamlanan', cubuklar(say(hepsi.filter((k) => k.finished).map((k) => k.finished.slice(0, 4))).sort((a, b) => b[0] - a[0])))}
    ${kutu('Ortalama puanlar', S.map((s, i) => `<div class="cubuk"><span>${K[s].baslik}</span><i style="width:${(parseFloat(String(ortalama(v[i])).replace(',', '.')) || 0) * 10}%"></i><b>${ortalama(v[i])}</b></div>`).join(''))}
  </div>`;
}

/* ---- Kişiler ve stüdyolar ---- */
async function kisiler() {
  let hepsi;
  try { hepsi = (await Promise.all(S.map(yukle))).flat(); } catch { return hata($('kisi-liste')); }
  const m = {};
  hepsi.forEach((k) => yazar(k).forEach((a) => (m[a] ||= []).push(k)));
  const liste = Object.entries(m).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'tr'));
  const ciz = () => {
    const q = $('q').value.trim().toLocaleLowerCase('tr');
    const f = liste.filter(([a]) => !q || a.toLocaleLowerCase('tr').includes(q)).slice(0, 80);
    $('kisi-liste').innerHTML = f.map(([a, l]) => `<li class="satir"><h3>${e(a)}</h3><p>${l.length} kayıt:</p><ul class="izgara">${yeniden(l).slice(0, 8).map((k) => `<li>${kart(k)}</li>`).join('')}</ul></li>`).join('');
    $('bos').hidden = f.length > 0;
  };
  $('q').addEventListener('input', ciz); ciz();
}

/* ---- Technopat ---- */
async function technopat() {
  let d;
  try { d = await (await fetch('/data/technopat.json')).json(); } catch { return hata($('inc')); }
  const blok = (b, l) => `<h2 class="alt-baslik">${b}</h2><ul class="satirlar">${(l || []).map((x) => `<li><a class="satir baglanti" href="${e(x.url)}" target="_blank" rel="noopener">${x.tag ? `<span class="etiket">${e(x.tag)}</span>` : ''}<h3>${e(x.title)}</h3><p>${e(x.description)}</p></a></li>`).join('')}</ul>`;
  $('inc').innerHTML = blok('İncelemeler', d.reviews) + blok('Rehberler', d.guides);
}

const sayfa = document.body.dataset.sayfa;
({ ana, ara, istatistik, kisiler, technopat }[sayfa] || (() => K[sayfa] && liste(sayfa)))();
