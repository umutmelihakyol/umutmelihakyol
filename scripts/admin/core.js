const C=window.CONFIG||{},$=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),CATS=window.CATS||{};
// Vault yalnızca geçerli şifreli anahtar mevcutsa kurulmuş kabul edilir.
const configuredVault=String(C.vault||'').trim().replace(/^['"]|['"]$/g,'');
const vaultReady=configuredVault.split('.').length===3&&configuredVault.length>=60;
const setupButton=$('#goSetupBtn');
if(setupButton) setupButton.hidden=vaultReady;
const esc=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
const acquisitionLabels={purchase:'Satın alındı',free:'Ücretsiz',subscription:'Abonelik',gift:'Hediye',bundle:'Paket / Bundle',key:'Kod / Anahtar',other:'Diğer'};
const formatCost=(value,currency='TRY')=>{const code=/^(TRY|USD|EUR|GBP|JPY|CAD|AUD)$/.test(String(currency||''))?String(currency):'TRY';try{return new Intl.NumberFormat('tr-TR',{style:'currency',currency:code,maximumFractionDigits:2}).format(Number(value))}catch{return `${Number(value).toLocaleString('tr-TR')} ${code}`}};
const gameCostBadge=g=>{if(g.purchasePrice!==null&&g.purchasePrice!==undefined&&g.purchasePrice!==''&&Number.isFinite(Number(g.purchasePrice)))return ` • <b>${esc(formatCost(g.purchasePrice,g.purchaseCurrency||'TRY'))}</b>`;if(g.acquisitionType)return ` • ${esc(acquisitionLabels[g.acquisitionType]||g.acquisitionType)}`;return ''};
let cat='oyun';try{cat=localStorage.getItem('admin_cat')||'oyun'}catch{}if(!CATS[cat])cat='oyun';
const D={},cfg=()=>CATS[cat],data=()=>D[cat]||(D[cat]={games:[],sha:null,loaded:false});
const ids=['title','platform','score','finished','review','image','note','year','dur','dur2','person','trackingSeason','trackingEpisode','trackingWatched','acquisitionType','purchasePrice','purchaseCurrency','purchaseStore','purchaseDate','listPrice','ownershipStatus','purchaseNote','availabilityJson','apiMetadataJson','installProfilesJson','repeatHistoryJson'];
let editId=null;
let T='';try{T=sessionStorage.getItem('gh_t')||''}catch{}const tok=()=>T;
const apiPath=path=>`https://api.github.com/repos/${C.owner}/${C.repo}/contents/${path}`;
const api=c=>apiPath(CATS[c].file);
const hdr=()=>({Authorization:'Bearer '+tok(),Accept:'application/vnd.github+json'});

const say=(t,bad)=>{const m=$('#msg');m.textContent=t;m.style.color=bad?'var(--no)':'var(--yes)';m.scrollIntoView({block:'nearest',behavior:'smooth'})};
const errOf=async r=>{let m='';try{m=(await r.json()).message||''}catch{}const e=new Error(r.status+(m?' ('+m+')':''));e.status=r.status;return e};
const hint=st=>st===401?' Token geçersiz ya da süresi dolmuş. Yeni token üretip vault\'u yenile.':st===403||st===404?' Token bu depoya "Contents: Read and write" izni vermiyor olabilir ya da config.js ayarları yanlış.':'';

/* UTF-8 Güvenli Base64 Kodlama / Çözme */
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>btoa(Array.from(u,x=>String.fromCharCode(x)).join(''));
const unb=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const strToB64=str=>b64(enc.encode(str));
const b64ToStr=b=>dec.decode(unb(b));

const TR={Action:'Aksiyon',Adventure:'Macera',RPG:'RPG',Strategy:'Strateji',Shooter:'Nişancı',Puzzle:'Bulmaca',Platformer:'Platform',Racing:'Yarış',Sports:'Spor',Simulation:'Simülasyon',Indie:'Bağımsız',Fighting:'Dövüş',Casual:'Rahat',Arcade:'Arcade','Massively Multiplayer':'MMO',Family:'Aile','Board Games':'Masa oyunu',Card:'Kart',Educational:'Eğitici'};
const AN={Action:'Aksiyon',Adventure:'Macera',Comedy:'Komedi',Drama:'Dram',Fantasy:'Fantastik',Horror:'Korku',Mystery:'Gizem',Romance:'Romantik','Sci-Fi':'Bilim Kurgu','Slice of Life':'Günlük Yaşam',Sports:'Spor',Supernatural:'Doğaüstü',Suspense:'Gerilim',Ecchi:'Ecchi',Mecha:'Mecha',Music:'Müzik',Psychological:'Psikolojik',Thriller:'Gerilim','Mahou Shoujo':'Büyülü Kız','Avant Garde':'Avangart','Boys Love':'Boys Love','Girls Love':'Girls Love',Gourmet:'Gurme'};

async function key(pw,salt){const m=await crypto.subtle.importKey('raw',enc.encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(tk,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pw,salt),enc.encode(tk)));return [b64(salt),b64(iv),b64(ct)].join('.')}
async function unseal(v,pw){const [s,i,c]=v.split('.').map(unb);return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:i},await key(pw,s),c))}
const gsay=(t,bad)=>{const m=$('#gmsg');m.textContent=t;m.style.color=bad?'var(--no)':'var(--yes)'};

function unlock(){
  if(!C.owner||!C.repo){gsay('scripts/config.js yüklenemedi veya depo ayarları eksik. Sayfayı yenile ve dosya yolunu kontrol et.',1);return}
  if(!Object.keys(CATS).length){gsay('scripts/categories.js yüklenemedi. Sayfayı Ctrl+F5 ile yenile; dosyanın kökteki scripts klasöründe olduğundan emin ol.',1);return}
  $('#gate').hidden=true;$('#app').hidden=false;$('#out').hidden=false;$('#syncAllBtn').hidden=false;
  initSettingsForm();
  load();
}

$('#goSetupBtn').onclick=()=>{$('#login').hidden=true;$('#setup').hidden=false};
$('#backLoginBtn').onclick=()=>{$('#setup').hidden=true;$('#login').hidden=false};

$('#in').onclick=async()=>{
  if(!window.isSecureContext||!window.crypto||!window.crypto.subtle){gsay('Yönetim paneli güvenli bağlantı (HTTPS) gerektirir. https://umutmelihakyol.com/admin/ adresini aç. GitHub Pages ayarlarında Enforce HTTPS etkin olmalı.',1);return}
  const v=(C.vault||'').trim().replace(/^["']|["']$/g,'');
  if(v.split('.').length!==3||v.length<60)return gsay('config.js içindeki vault alanında şifreli anahtar yok. Kurulum ekranından yeni vault üret.',1);
  try{T=await unseal(v,$('#pw').value)}
  catch(e){return gsay(e.name==='OperationError'?'Şifre yanlış ya da vault başka şifreyle üretilmiş.':'config.js içindeki vault metni bozuk.',1)}
  if(!/^[\w-]+$/.test(T)){T='';return gsay('Vault içindeki token geçersiz karakter içeriyor.',1)}
  try{sessionStorage.setItem('gh_t',T)}catch{}
  unlock();
};
$('#pw').addEventListener('keydown',e=>{if(e.key==='Enter')$('#in').click()});
$('#out').onclick=()=>{try{sessionStorage.removeItem('gh_t')}catch{}location.reload()};
$('#mk').onclick=async()=>{
  if(!window.isSecureContext||!window.crypto||!window.crypto.subtle){gsay('Şifreli anahtar oluşturmak için HTTPS bağlantısı gerekir. https://umutmelihakyol.com/admin/ adresini aç.',1);return}
  const t=$('#tok').value.trim(),p=$('#pw1').value;
  if(!t)return gsay('Token boş.',1);
  if(!/^[\w-]{20,}$/.test(t))return gsay('Geçersiz GitHub token formatı.',1);
  if(p.length<12)return gsay('Şifre en az 12 karakter olmalı.',1);
  if(p!==$('#pw2').value)return gsay('Şifreler aynı değil.',1);
  const v=await seal(t,p);
  try{await unseal(v,p)}catch{return gsay('Doğrulama başarısız, tekrar dene.',1)}
  $('#vout').value=v;gsay('Hazır ve doğrulandı. Bu metni config.js içindeki vault alanına yapıştır.');
};

if(!window.CONFIG)gsay('scripts/config.js yüklenemedi. Dosya yolunu kontrol et ve Ctrl+F5 ile yeniden yükle.',1);
else if(!C.owner||!C.repo)gsay('config.js içindeki owner/repo alanları boş.',1);
if(!window.CATS||!Object.keys(CATS).length)gsay('scripts/categories.js yüklenemedi. Dosya yolunu kontrol et ve Ctrl+F5 ile yeniden yükle.',1);
if(!vaultReady||location.hash==='#kurulum'){$('#login').hidden=true;$('#setup').hidden=false}
// Oturum açıksa panel settings.js sonunda açılır. // betiğin kalanı tanımlandıktan sonra çalışsın

/* SEKME GEÇİŞLERİ */
$$('.tab-btn').forEach(btn=>{
  btn.onclick=()=>{
    $$('.tab-btn').forEach(b=>b.setAttribute('aria-selected','false'));
    btn.setAttribute('aria-selected','true');
    const target=btn.dataset.tab;
    $$('.tab-pane').forEach(p=>p.hidden=(p.id!=='tab-'+target));
    if(target==='stats')renderStats(true);
    if(target==='technopat')loadTechnopatAdmin(false);
    if(target==='tech-media-reviews'&&window.loadTechnopatMediaReviewsAdmin)window.loadTechnopatMediaReviewsAdmin(false);
  };
});

