/* Arşiv Kontrol Merkezi: türü boş film ve oyunlar için TMDB / RAWG önerisi.
   Onaylanmayan öneri kaydedilmez; dolu türlere dokunulmaz. */
(() => {
  'use strict';
  const host = document.getElementById('tab-health');
  if (!host) return;
  const box = document.createElement('section');
  box.className = 'panel';
  box.innerHTML = '<h2>Eksik türleri doldur</h2><p class="meta">Film türleri TMDB’den, oyun türleri RAWG’den önerilir. “Kontrol et” yazan eşleşmeler işaretsiz gelir.</p><p><button class="btn" type="button">Önerileri getir</button> <button class="btn pri" type="button" hidden>Seçilenleri kaydet</button></p><p class="meta" role="status"></p><div></div>';
  host.appendChild(box);
  const [scanBtn, saveBtn] = box.querySelectorAll('button');
  const status = box.querySelector('[role="status"]');
  const list = box.lastElementChild;
  const empty = item => !Array.isArray(item.genres) || !item.genres.length;
  const norm = v => String(v || '').toLocaleLowerCase('en-US').replace(/[^\p{L}\p{N}]+/gu, '');
  let found = [];

  async function getJson(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  async function movie(item) {
    if (!item.tmdbId) return null;
    const d = await getJson(tmq('/movie/' + encodeURIComponent(item.tmdbId)));
    return { genres: (d.genres || []).map(g => g.name), match: d.title, sure: true };
  }
  async function game(item) {
    const base = 'https://api.rawg.io/api/games';
    const meta = item.externalMetadata;
    let hit, sure = true;
    if (meta?.provider === 'rawg' && meta.id) hit = await getJson(`${base}/${encodeURIComponent(meta.id)}?key=${C.rawgKey}`);
    else {
      const d = await getJson(`${base}?key=${C.rawgKey}&search_precise=true&page_size=1&search=${encodeURIComponent(item.title)}`);
      hit = d.results?.[0];
      if (!hit) return null;
      sure = norm(hit.name) === norm(item.title) && (!item.year || String(hit.released || '').startsWith(String(item.year)));
    }
    return { genres: (hit.genres || []).map(g => TR[g.name] || g.name), match: hit.name, sure };
  }

  scanBtn.onclick = async () => {
    scanBtn.disabled = true; saveBtn.hidden = true; list.textContent = ''; found = [];
    let failed = 0, none = 0;
    try {
      for (const [key, c] of Object.entries(CATS)) {
        const lookup = c.file.endsWith('movies.json') ? movie : c.file.endsWith('games.json') ? game : null;
        if (!lookup) continue;
        const missing = (await ensureLoaded(key)).games.filter(empty);
        for (const [i, item] of missing.entries()) {
          status.textContent = `${c.plural}: ${i + 1}/${missing.length}`;
          try {
            const res = await lookup(item);
            if (res?.genres.length) found.push({ key, id: String(item.id), title: item.title, ...res });
            else none++;
          } catch (_) { failed++; }
        }
      }
      list.innerHTML = found.map((f, i) => `<label style="display:block;padding:6px 0"><input type="checkbox" data-i="${i}"${f.sure ? ' checked' : ''}> <b>${esc(f.title)}</b> → ${esc(f.genres.join(', '))} <small>(${f.sure ? 'eşleşen' : 'Kontrol et'}: ${esc(f.match)})</small></label>`).join('');
      saveBtn.hidden = !found.length;
      status.textContent = `${found.length} öneri, ${none} kayıtta sonuç yok, ${failed} istek başarısız.`;
    } finally { scanBtn.disabled = false; }
  };

  saveBtn.onclick = async () => {
    const chosen = [...list.querySelectorAll('input:checked')].map(el => found[Number(el.dataset.i)]);
    if (!chosen.length) { status.textContent = 'Hiç öneri seçilmedi.'; return; }
    saveBtn.disabled = scanBtn.disabled = true;
    let saved = 0;
    try {
      for (const key of new Set(chosen.map(f => f.key))) {
        // Eski kopyanın üzerine yazmamak için GitHub'daki güncel dosyadan başla.
        const file = await getRepoFile(CATS[key].file);
        if (!file) throw new Error(CATS[key].file + ' okunamadı');
        const d = D[key];
        d.games = JSON.parse(b64ToStr(file.content)); d.sha = file.sha;
        let count = 0;
        for (const f of chosen.filter(x => x.key === key)) {
          const item = d.games.find(x => String(x.id) === f.id);
          if (item && empty(item)) { item.genres = f.genres; count++; }
        }
        if (count && !(await persist(key))) throw new Error(CATS[key].plural + ' kaydedilemedi');
        saved += count;
      }
      list.textContent = ''; saveBtn.hidden = true;
      status.textContent = `${saved} kaydın türü güncellendi.`;
    } catch (e) {
      status.textContent = `Hata: ${e.message}. ${saved} kayıt kaydedildi.`;
    } finally { saveBtn.disabled = scanBtn.disabled = false; }
  };
})();
