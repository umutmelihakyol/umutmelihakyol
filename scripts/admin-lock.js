/* Yönetim paneli: 30 dakika işlem yapılmazsa token bellekten ve oturumdan silinir.
   Sayfa yenilenmez; kaydedilmemiş formlar tekrar girişten sonra yerinde kalır. */
(() => {
  'use strict';
  const LIMIT = 30 * 60 * 1000;
  const STAMP = 'gh_t_at';
  const app = document.getElementById('app');
  const outButtons = ['out', 'syncAllBtn'].map(id => document.getElementById(id)).filter(Boolean);
  let last = Date.now();
  let locked = false;

  try { last = Number(sessionStorage.getItem(STAMP)) || last; } catch (_) {}

  const save = () => { try { sessionStorage.setItem(STAMP, String(last)); } catch (_) {} };
  const expired = () => Date.now() - last >= LIMIT;

  function lock() {
    T = '';
    try { sessionStorage.removeItem('gh_t'); } catch (_) {}
    locked = true;
    app.hidden = true;
    outButtons.forEach(el => { el.hidden = true; });
    document.getElementById('gate').hidden = false;
    document.getElementById('login').hidden = false;
    document.getElementById('setup').hidden = true;
    document.getElementById('pw').value = '';
    gsay('30 dakika işlem yapılmadığı için oturum kilitlendi. Devam etmek için şifreni gir.', 1);
  }

  const check = () => { if (T && expired()) lock(); };
  const touch = () => { last = Date.now(); save(); };

  // İlk giriş paneli kurar; kilit sonrası giriş yalnızca paneli yeniden gösterir.
  const firstUnlock = unlock;
  unlock = function () {
    touch();
    if (!locked) return firstUnlock();
    locked = false;
    document.getElementById('gate').hidden = true;
    app.hidden = false;
    outButtons.forEach(el => { el.hidden = false; });
  };

  // Süre önce denetlenir; uykudan dönen bilgisayarda ilk tıklama süreyi uzatmasın.
  ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'].forEach(type => {
    document.addEventListener(type, () => { check(); if (T) touch(); }, { capture: true, passive: true });
  });
  document.addEventListener('visibilitychange', check);
  setInterval(check, 15000);

  if (T) { check(); if (T) save(); }
})();
