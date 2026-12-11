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
const yukle = async (s) => {
  const r = await fetch(`/data/${K[s].dosya}.json`);
  if (!r.ok) throw new Error(s);
  return (await r.json()).map((k) => ({ ...k, s }));
};
const kart = (k) => {
  const alt = [k.year, k.platform, K[k.s].durum[k.status]].filter(Boolean).map(e).join(', ');
  return `<div class="kart" style="--oran:${K[k.s].oran}">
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
    $('suan-liste').innerHTML = suAn.map((k) => `<a href="/${k.s}/" style="text-decoration:none">${kart(k)}</a>`).join('');
  }
  $('raflar').innerHTML = S.map((s, i) => {
    const en = yeniden(veri[i])[0];
    return `<a class="levha" href="/${s}/">${en?.image ? `<img src="${e(en.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
      <div><h3>${K[s].baslik}</h3><p>${veri[i].length} kayıt, ortalama puan ${ortalama(veri[i])}.</p>${en ? `<p>En son: ${e(en.title)}</p>` : ''}</div></a>`;
  }).join('');
  $('son').innerHTML = yeniden(hepsi).slice(0, 12).map((k) => `<li><a href="/${k.s}/" style="text-decoration:none">${kart(k)}</a></li>`).join('');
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

const sayfa = document.body.dataset.sayfa;
if (sayfa === 'ana') ana(); else if (K[sayfa]) liste(sayfa);
