/* SEKME 3: GELİŞMİŞ İSTATİSTİKLER, YEDEKLEME VE GERİ YÜKLEME */
const AUTO_BACKUP_PATH='backups/latest.json';
const LOCAL_BACKUP_KEY='gunlugum_local_backups_v1';
let pendingFileBackup=null,pendingRemoteBackup=null;

function setBackupStatus(message,isBad=false){
  const el=$('#backupStatus');
  if(el){el.textContent=message;el.style.borderColor=isBad?'var(--no)':'var(--line)';el.style.color=isBad?'var(--no)':'var(--ink)'}
}
function backupToggleEnabled(){return $('#autoBackupToggle') ? $('#autoBackupToggle').checked : true}
function makeBackupEnvelope(data,reason='Kullanıcı yedeği'){
  return {format:'gunlugum-backup',version:1,createdAt:new Date().toISOString(),reason,repository:`${C.owner||''}/${C.repo||''}`,branch:C.branch||'main',data};
}
function rememberLocalBackup(snapshot){
  try{
    const old=JSON.parse(localStorage.getItem(LOCAL_BACKUP_KEY)||'[]');
    const entries=Array.isArray(old)?old:[];
    entries.unshift(snapshot);
    localStorage.setItem(LOCAL_BACKUP_KEY,JSON.stringify(entries.slice(0,3)));
  }catch(e){console.warn('Tarayıcı içi yedek kaydedilemedi:',e)}
}
async function readCurrentRemoteSnapshot(reason='Otomatik kayıt öncesi'){
  const data={};
  for(const [key,cfg] of Object.entries(CATS)){
    const remote=await getRepoFile(cfg.file);
    if(remote){
      const parsed=JSON.parse(b64ToStr(remote.content));
      if(!Array.isArray(parsed))throw new Error(cfg.file+' bir JSON kayıt dizisi değil; güvenlik yedeği oluşturulmadı.');
      data[key]=parsed;
    }else{
      const cached=D[key];
      data[key]=cached&&cached.loaded&&Array.isArray(cached.games)?cached.games:[];
    }
  }
  return makeBackupEnvelope(data,reason);
}
async function writeBackupToGithub(snapshot,commitMessage='Günlüğüm otomatik veri yedeği'){
  const sha=await putRepoFile(AUTO_BACKUP_PATH,JSON.stringify(snapshot,null,2),commitMessage);
  if(!sha)throw new Error('GitHub yedek dosyası kaydedilemedi. Token ve depo izinlerini kontrol et.');
  return sha;
}
async function createPreSaveBackup(targetCat=cat){
  // Her yedek, mevcut kayıtlar GitHub'a yazılmadan önce uzak depodan okunur.
  const snapshot=await readCurrentRemoteSnapshot(`${CATS[targetCat]?.name||targetCat} kaydı öncesi otomatik yedek`);
  rememberLocalBackup(snapshot);
  if(backupToggleEnabled()){
    await writeBackupToGithub(snapshot,`Otomatik yedek: ${new Date().toISOString()}`);
    setBackupStatus(`Son otomatik yedek: ${new Date(snapshot.createdAt).toLocaleString('tr-TR')} · backups/latest.json`);
  }else{
    setBackupStatus(`Otomatik GitHub yedeği kapalı. Tarayıcıda yerel güvenlik kopyası tutuldu (${new Date(snapshot.createdAt).toLocaleString('tr-TR')}).`);
  }
  return snapshot;
}
function numberOrNull(value){
  if(value===null||value===undefined||value==='')return null;
  const n=Number(value);return Number.isFinite(n)?n:null;
}
function durationText(key,items){
  const sum=fn=>items.reduce((n,x)=>n+(numberOrNull(fn(x))||0),0);
  if(key==='oyun')return `${sum(x=>x.hours).toLocaleString('tr-TR',{maximumFractionDigits:1})} saat oynama süresi`;
  if(key==='film')return `${(sum(x=>x.minutes)/60).toLocaleString('tr-TR',{maximumFractionDigits:1})} saat film süresi`;
  if(key==='dizi')return `${sum(x=>x.seasons)} sezon · ${sum(x=>x.episodes)} bölüm`;
  return `${sum(x=>x.episodes)} bölüm`;
}
function renderBarList(targetId,entries,emptyText='Yeterli veri yok'){
  const host=$('#'+targetId);if(!host)return;
  if(!entries.length){host.innerHTML=`<p class="meta">${esc(emptyText)}</p>`;return}
  const max=Math.max(1,...entries.map(x=>x.value));
  host.innerHTML=entries.map(x=>`<div class="bar-row"><span class="bar-label" title="${esc(x.label)}">${esc(x.label)}</span><span class="bar-track"><span class="bar-fill" style="display:block;width:${Math.max(0,Math.min(100,x.value/max*100))}%"></span></span><span class="bar-value">${esc(x.display??x.value)}</span></div>`).join('');
}
function collectStats(){
  const byCat={};
  const all=[];
  for(const [key,cfg] of Object.entries(CATS)){
    const raw=(D[key]&&D[key].games)||[];
    const items=raw.filter(x=>x&&typeof x==='object'&&!Array.isArray(x));
    const scores=items.map(x=>numberOrNull(x.score)).filter(x=>x!==null);
    const completed=items.filter(x=>x.status==='bitirdim');
    const favorites=items.filter(x=>x.favorite===true);
    byCat[key]={key,cfg,items,scores,completed,favorites,avg:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null};
    items.forEach(item=>all.push({...item,__category:key,__categoryName:cfg.name}));
  }
  const scores=all.map(x=>numberOrNull(x.score)).filter(x=>x!==null);
  const completed=all.filter(x=>x.status==='bitirdim');
  const favorites=all.filter(x=>x.favorite===true);
  const current=all.filter(x=>x.status==='oynuyorum');
  const totalAvg=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
  const statuses=[
    {key:'bitirdim',label:'Tamamlandı / izlendi'},
    {key:'oynuyorum',label:'Devam ediyor'},
    {key:'biraktim',label:'Yarım bırakıldı'},
    {key:'istek',label:'İstek listesi'}
  ].map(s=>({label:s.label,value:all.filter(x=>x.status===s.key).length})).filter(x=>x.value>0);
  const genreCounts={};
  all.forEach(item=>{
    const gs=Array.isArray(item.genres)?item.genres:(typeof item.genres==='string'?item.genres.split(','):[]);
    gs.map(x=>String(x).trim()).filter(Boolean).forEach(g=>genreCounts[g]=(genreCounts[g]||0)+1);
  });
  const years={};
  completed.forEach(item=>{
    const year=String(item.finished||'').slice(0,4);
    if(/^\d{4}$/.test(year))years[year]=(years[year]||0)+1;
  });
  const topGenres=Object.entries(genreCounts).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label,'tr')).slice(0,8);
  const topYears=Object.entries(years).map(([label,value])=>({label,value})).sort((a,b)=>a.label.localeCompare(b.label)).slice(-8);
  const rated=all.filter(x=>numberOrNull(x.score)!==null).sort((a,b)=>numberOrNull(b.score)-numberOrNull(a.score)||String(a.title||'').localeCompare(String(b.title||''),'tr')).slice(0,8);
  return {byCat,all,scores,completed,favorites,current,totalAvg,statuses,topGenres,topYears,rated};
}
async function renderStats(loadAll=false){
  const refresh=$('#loadAllStatsBtn');
  if(loadAll){
    if(refresh)refresh.disabled=true;
    setBackupStatus('İstatistikler GitHub verilerinden yenileniyor…');
    try{for(const k of Object.keys(CATS))await ensureLoaded(k,true)}
    finally{if(refresh)refresh.disabled=false}
  }
  const s=collectStats();
  const metrics=[
    {value:s.all.length,label:'Toplam kayıt',meta:'Dört kategorinin toplamı'},
    {value:s.completed.length,label:'Tamamlanan',meta:'Bitirildi / izlendi durumundaki'},
    {value:s.totalAvg===null?'—':s.totalAvg.toLocaleString('tr-TR',{maximumFractionDigits:2}),label:'Genel puan ortalaması',meta:`${s.scores.length} puanlı kayıt`},
    {value:s.favorites.length,label:'Favoriler',meta:'Favori olarak işaretlenen'},
    {value:s.current.length,label:'Devam eden',meta:'Şu anda oynanan / izlenen'}
  ];
  $('#summaryStatsGrid').innerHTML=metrics.map(x=>`<div class="stat-card"><b>${esc(x.value)}</b><div>${esc(x.label)}</div><small class="meta">${esc(x.meta)}</small></div>`).join('');
  renderBarList('statusStats',s.statuses);
  renderBarList('genreStats',s.topGenres);
  renderBarList('yearStats',s.topYears,'Tamamlanan kayıtların bitiş tarihi bulunamadı.');
  $('#topRated').innerHTML=s.rated.length?s.rated.map(x=>`<div class="rating-row"><span class="rating-score">★ ${numberOrNull(x.score).toLocaleString('tr-TR',{maximumFractionDigits:1})}</span><span class="rating-title"><b title="${esc(x.title||'İsimsiz kayıt')}">${esc(x.title||'İsimsiz kayıt')}</b><small>${esc(x.__categoryName)}${x.year?' · '+esc(x.year):''}</small></span></div>`).join(''):'<p class="meta">Henüz puanlanmış kayıt yok.</p>';
  $('#statsGrid').innerHTML=Object.entries(s.byCat).map(([key,x])=>`<div class="stat-card"><b>${x.items.length}</b><div>${esc(x.cfg.plural)}</div><small class="meta">★ Favori: ${x.favorites.length} · Ort.: ${x.avg===null?'—':x.avg.toLocaleString('tr-TR',{maximumFractionDigits:2})}</small><small class="meta" style="display:block;margin-top:6px">${esc(durationText(key,x.items))}</small><small class="meta" style="display:block">${x.completed.length} tamamlanan · ${x.scores.length} puanlı</small></div>`).join('');
  if(loadAll)setBackupStatus(`İstatistikler güncellendi · ${new Date().toLocaleString('tr-TR')}`);
}

$('#loadAllStatsBtn').onclick=()=>renderStats(true);

/* ARŞİV KONTROL MERKEZİ — kayıtları değiştirmeden kalite kontrolü yapar */
let archiveHealthIssues=[];
const healthSeverityLabel={error:'Hata',warning:'Uyarı',info:'Bilgi'};
function healthAdd(issues,level,category,item,code,message){
  issues.push({level,category,id:String(item?.id??''),title:String(item?.title??''),code,message});
}
function healthUrlValid(value){
  if(!value)return true;
  try{const u=new URL(String(value));return u.protocol==='https:'||u.protocol==='http:'}catch{return false}
}
function healthNormalizeTitle(value){return String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('tr-TR')}
function runHealthAnalysis(){
  const issues=[];let total=0;
  for(const key of Object.keys(CATS)){
    const d=D[key],c=CATS[key];
    if(!d||!d.loaded){
      healthAdd(issues,'error',key,{id:'',title:''},'load','Kategori GitHub’dan doğrulanarak yüklenemedi. Bağlantıyı ve depo erişimini kontrol et.');
      continue;
    }
    const items=Array.isArray(d.games)?d.games:[];total+=items.length;
    const idsSeen=new Map(),titlesSeen=new Map();
    for(const item of items){
      if(!item||typeof item!=='object'||Array.isArray(item)){
        healthAdd(issues,'error',key,{id:'',title:''},'record','Kayıt beklenen nesne biçiminde değil.');continue;
      }
      const title=String(item.title??'').trim(),id=String(item.id??'').trim();
      if(!title)healthAdd(issues,'error',key,item,'title-missing','Başlık boş. Kaydın adı olmadan arşivde bulunması zorlaşır.');
      if(!id)healthAdd(issues,'error',key,item,'id-missing','Kayıt ID alanı boş.');
      else if(idsSeen.has(id))healthAdd(issues,'error',key,item,'id-duplicate',`ID başka bir kayıtta daha kullanılıyor: ${idsSeen.get(id)}.`);
      else idsSeen.set(id,title||'(başlıksız)');
      const nt=healthNormalizeTitle(title);
      if(nt){if(titlesSeen.has(nt))healthAdd(issues,'warning',key,item,'title-duplicate',`Aynı başlık bu kategoride birden fazla kayıtlı: ${titlesSeen.get(nt)}.`);else titlesSeen.set(nt,title)}
      if(item.score!==null&&item.score!==undefined&&item.score!==''){
        const score=Number(item.score);
        if(!Number.isFinite(score)||score<0||score>10)healthAdd(issues,'error',key,item,'score-invalid','Puan 0–10 aralığında geçerli bir sayı olmalı.');
      }
      const validStatuses=Object.keys(c.st||{});
      if(item.status&&!validStatuses.includes(item.status))healthAdd(issues,'error',key,item,'status-invalid',`Bilinmeyen durum değeri: ${String(item.status)}.`);
      if(!item.image)healthAdd(issues,'warning',key,item,'image-missing','Kapak görseli adresi boş.');
      else if(!healthUrlValid(item.image))healthAdd(issues,'warning',key,item,'image-invalid','Kapak görseli HTTP/HTTPS biçiminde geçerli bir URL değil.');
      if(item.year!==null&&item.year!==undefined&&item.year!==''){
        const year=Number(item.year),current=new Date().getFullYear();
        if(!Number.isInteger(year)||year<1880||year>current+10)healthAdd(issues,'warning',key,item,'year-invalid','Çıkış yılı beklenmeyen bir değer içeriyor.');
      }else healthAdd(issues,'info',key,item,'year-missing','Çıkış yılı girilmemiş.');
      if(item.review&&!healthUrlValid(item.review))healthAdd(issues,'warning',key,item,'review-invalid','İnceleme bağlantısı geçerli bir HTTP/HTTPS URL değil.');
      if(item.genres!==undefined&&!Array.isArray(item.genres))healthAdd(issues,'error',key,item,'genres-invalid','Türler alanı bir liste olmalı.');
      if(item.genres===undefined||Array.isArray(item.genres)&&item.genres.length===0)healthAdd(issues,'info',key,item,'genres-missing','Tür bilgisi girilmemiş.');
      const done=item.status==='bitirdim';
      if(done){
        if(item.score===null||item.score===undefined||item.score==='')healthAdd(issues,'warning',key,item,'score-missing','Tamamlanmış kaydın kişisel puanı girilmemiş.');
        if(!item.finished)healthAdd(issues,'warning',key,item,'date-missing','Tamamlanmış kaydın bitirme/izleme tarihi girilmemiş.');
        else if(Number.isNaN(Date.parse(item.finished)))healthAdd(issues,'error',key,item,'date-invalid','Bitiş/izleme tarihi geçerli bir tarih değil.');
        const durationKey=(c.dur||{}).key;
        if(durationKey&&c.dur&&c.dur.req&&!item.externalMetadata?.provider&&(item[durationKey]===null||item[durationKey]===undefined||item[durationKey]===''))healthAdd(issues,'warning',key,item,'duration-missing','Tamamlanmış kayıtta süre bilgisi girilmemiş.');
      }
      if(item.updatedAt&&Number.isNaN(Date.parse(item.updatedAt)))healthAdd(issues,'warning',key,item,'updated-invalid','Son güncelleme tarihi geçerli biçimde değil.');
    }
  }
  return {issues,total};
}
function renderHealthResults(){
  const category=$('#healthCategoryFilter').value,severity=$('#healthSeverityFilter').value;
  const filtered=archiveHealthIssues.filter(x=>(!category||x.category===category)&&(!severity||x.level===severity));
  const count={error:0,warning:0,info:0};archiveHealthIssues.forEach(x=>count[x.level]++);
  const allRecords=Object.keys(CATS).reduce((n,k)=>n+(D[k]?.loaded&&Array.isArray(D[k].games)?D[k].games.length:0),0);
  $('#healthSummary').innerHTML=[
    {value:allRecords,label:'İncelenen kayıt'},
    {value:count.error,label:'Hata'},
    {value:count.warning,label:'Uyarı'},
    {value:count.info,label:'Bilgi'}
  ].map(x=>`<div class="stat-card"><b>${esc(x.value)}</b><div>${esc(x.label)}</div></div>`).join('');
  if(!archiveHealthIssues.length){$('#healthResults').innerHTML='<p class="meta">Sorun bulunmadı. Arşiv temel kontrollerden geçti.</p>';return}
  if(!filtered.length){$('#healthResults').innerHTML='<p class="meta">Bu filtrelerle eşleşen sorun yok.</p>';return}
  $('#healthResults').innerHTML=`<p class="meta">${filtered.length} sonuç gösteriliyor · Toplam ${archiveHealthIssues.length} bulgu</p>`+filtered.map((x,i)=>`<div class="li-adv">
    <div class="li-info"><div class="li-text">
      <div class="li-title"><span class="badge">${esc(healthSeverityLabel[x.level])}</span><span>${esc(x.title||'(Başlıksız kayıt)')}</span><span class="meta">${esc(CATS[x.category]?.plural||x.category)}</span></div>
      <div class="meta">${esc(x.message)}</div>
    </div></div>
    ${x.id?`<div class="li-actions"><button class="btn" type="button" data-health-open="${i}" title="Kaydı içerik yönetiminde bul">Kaydı Bul</button></div>`:''}
  </div>`).join('');
}
async function runArchiveHealthCheck(){
  const btn=$('#runArchiveCheckBtn');btn.disabled=true;$('#healthStatus').textContent='Kategoriler GitHub’dan yükleniyor ve inceleniyor…';
  try{
    for(const key of Object.keys(CATS))await ensureLoaded(key,true);
    const result=runHealthAnalysis();archiveHealthIssues=result.issues;renderHealthResults();
    const errors=archiveHealthIssues.filter(x=>x.level==='error').length,warnings=archiveHealthIssues.filter(x=>x.level==='warning').length;
    const incomplete=Object.keys(CATS).filter(k=>!D[k]?.loaded);
    $('#healthStatus').textContent=`Tarama tamamlandı: ${result.total} kayıt incelendi, ${errors} hata ve ${warnings} uyarı bulundu.`+(incomplete.length?` Doğrulanamayan kategoriler: ${incomplete.map(k=>CATS[k].plural).join(', ')}.`:'');
  }catch(e){$('#healthStatus').textContent='Tarama başarısız: '+e.message}
  finally{btn.disabled=false}
}
$('#runArchiveCheckBtn').addEventListener('click',runArchiveHealthCheck);
$('#healthCategoryFilter').addEventListener('change',renderHealthResults);
$('#healthSeverityFilter').addEventListener('change',renderHealthResults);
$('#healthResults').addEventListener('click',async e=>{
  const btn=e.target.closest('[data-health-open]');if(!btn)return;
  const visible=archiveHealthIssues.filter(x=>(!$('#healthCategoryFilter').value||x.category===$('#healthCategoryFilter').value)&&(!$('#healthSeverityFilter').value||x.level===$('#healthSeverityFilter').value));
  const issue=visible[Number(btn.dataset.healthOpen)];if(!issue)return;
  cat=issue.category;try{localStorage.setItem('admin_cat',cat)}catch{}
  $$('.tab-btn').forEach(b=>{const active=b.dataset.tab==='content';b.setAttribute('aria-selected',String(active))});$$('.tab-pane').forEach(p=>p.hidden=p.id!=='tab-content');
  clear();applyCat();await ensureLoaded(cat,true);$('#qFilter').value=issue.title||'';list();$('#list').scrollIntoView({behavior:'smooth',block:'start'});
});

function downloadJson(payload,filename){
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('#dlAllBtn').onclick=async()=>{
  $('#dlAllBtn').disabled=true;
  try{
    await renderStats(true);
    const data={};Object.keys(CATS).forEach(k=>data[k]=(D[k]&&D[k].games)||[]);
    const snapshot=makeBackupEnvelope(data,'Kullanıcı tarafından indirilen yedek');
    downloadJson(snapshot,`gunlugum-yedek-${new Date().toISOString().slice(0,10)}.json`);
    setBackupStatus(`Yedek dosyası indirildi · ${new Date().toLocaleString('tr-TR')}`);
  }catch(e){say('Yedek indirilemedi: '+e.message,1)}
  finally{$('#dlAllBtn').disabled=false}
};
function normalizeBackup(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Dosyanın en üst düzeyi JSON nesnesi olmalı.');
  const payload=raw.data&&typeof raw.data==='object'&&!Array.isArray(raw.data)?raw.data:raw;
  const data={};
  for(const key of Object.keys(CATS)){
    if(!Object.prototype.hasOwnProperty.call(payload,key))continue;
    if(!Array.isArray(payload[key]))throw new Error(`${key} alanı bir kayıt dizisi değil.`);
    if(payload[key].some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw new Error(`${key} içinde geçersiz bir kayıt var.`);
    data[key]=payload[key];
  }
  const keys=Object.keys(data);
  if(!keys.length)throw new Error('Yedekte tanınan kategori bulunamadı. Beklenen alanlar: oyun, film, dizi, anime.');
  return {data,createdAt:raw.createdAt||null,repository:raw.repository||null,reason:raw.reason||'JSON yedeği',format:raw.format||'legacy'};
}
function previewBackup(backup,source){
  const groups=Object.entries(backup.data).map(([k,items])=>`${CATS[k].plural}: ${items.length} kayıt`);
  const missing=Object.keys(CATS).filter(k=>!Object.prototype.hasOwnProperty.call(backup.data,k));
  const date=backup.createdAt?` · Oluşturulma: ${new Date(backup.createdAt).toLocaleString('tr-TR')}`:'';
  const note=missing.length?` · Dosyada yok: ${missing.map(k=>CATS[k].plural).join(', ')} (değiştirilmeyecek)`:'';
  $('#backupPreview').textContent=`${source}: ${groups.join(' · ')}${date}${note}`;
}
$('#autoBackupToggle').checked=(()=>{try{return localStorage.getItem('gunlugum_auto_backup')!=='false'}catch{return true}})();
$('#autoBackupToggle').addEventListener('change',()=>{
  try{localStorage.setItem('gunlugum_auto_backup',$('#autoBackupToggle').checked?'true':'false')}catch{}
  setBackupStatus($('#autoBackupToggle').checked?'Otomatik GitHub yedeklemesi etkin. Sonraki kayıt işleminden önce backups/latest.json güncellenecek.':'Otomatik GitHub yedeklemesi kapalı. Ön-kayıt kopyaları yalnızca bu tarayıcıda tutulacak.');
});
$('#backupFileInput').addEventListener('change',async e=>{
  pendingFileBackup=null;$('#restoreFileBtn').disabled=true;
  const file=e.target.files&&e.target.files[0];if(!file){$('#backupPreview').textContent='Henüz bir yedek seçilmedi.';return}
  if(file.size>20*1024*1024){$('#backupPreview').textContent='Dosya 20 MB sınırını aşıyor.';return}
  try{
    const raw=JSON.parse(await file.text());pendingFileBackup=normalizeBackup(raw);
    previewBackup(pendingFileBackup,`Seçilen dosya (${file.name})`);$('#restoreFileBtn').disabled=false;
  }catch(err){$('#backupPreview').textContent='Yedek okunamadı: '+err.message}
});
$('#downloadLocalBackupBtn').onclick=()=>{
  try{
    const backups=JSON.parse(localStorage.getItem(LOCAL_BACKUP_KEY)||'[]');
    if(!Array.isArray(backups)||!backups.length)throw new Error('Bu tarayıcıda henüz yerel yedek yok.');
    const latest=backups[0];
    downloadJson(latest,`gunlugum-yerel-yedek-${new Date(latest.createdAt||Date.now()).toISOString().slice(0,10)}.json`);
    setBackupStatus('Tarayıcıdaki en yeni yerel yedek indirildi.');
  }catch(e){setBackupStatus(e.message,true)}
};
$('#loadRemoteBackupBtn').onclick=async()=>{
  $('#loadRemoteBackupBtn').disabled=true;pendingRemoteBackup=null;$('#restoreRemoteBackupBtn').disabled=true;
  setBackupStatus('GitHub yedeği aranıyor…');
  try{
    const remote=await getRepoFile(AUTO_BACKUP_PATH);
    if(!remote)throw new Error('backups/latest.json henüz oluşturulmamış. Önce en az bir kayıt işlemiyle otomatik yedek al.');
    pendingRemoteBackup=normalizeBackup(JSON.parse(b64ToStr(remote.content)));
    previewBackup(pendingRemoteBackup,'GitHub son otomatik yedeği');$('#restoreRemoteBackupBtn').disabled=false;
    setBackupStatus('GitHub yedeği yüklendi. Geri yüklemeden önce mevcut arşiv de yedeklenecek.');
  }catch(e){setBackupStatus('Yedek alınamadı: '+e.message,true)}
  finally{$('#loadRemoteBackupBtn').disabled=false}
};
async function restoreBackup(backup,source){
  if(!backup||!Object.keys(backup.data).length)return;
  const keys=Object.keys(backup.data),summary=keys.map(k=>`${CATS[k].plural}: ${backup.data[k].length}`).join(', ');
  const warning=`${source} geri yüklenecek.\n\n${summary}\n\nBu kategorilerdeki mevcut kayıtlar yedekteki kayıtlarla değiştirilecek. İşlemden önce mevcut arşiv yedeklenecek. Devam edilsin mi?`;
  if(!confirm(warning))return;
  if(!tok())return say('Geri yüklemek için yönetim paneline giriş yapmalısın.',1);
  $('#restoreFileBtn').disabled=true;$('#restoreRemoteBackupBtn').disabled=true;
  try{
    setBackupStatus('Geri yükleme öncesi güvenlik yedeği oluşturuluyor…');
    const before=await readCurrentRemoteSnapshot('Geri yükleme öncesi güvenlik yedeği');
    rememberLocalBackup(before);
    await writeBackupToGithub(before,'Geri yükleme öncesi otomatik güvenlik yedeği');
    for(const key of keys){
      const filePath=CATS[key].file;
      const sha=await putRepoFile(filePath,JSON.stringify(backup.data[key],null,2),`${CATS[key].plural} yedekten geri yüklendi`);
      if(!sha)throw new Error(`${filePath} kaydedilemedi; işlem kısmen tamamlanmış olabilir.`);
      D[key]={games:backup.data[key],sha,loaded:true};
      if(key===cat)list();
    }
    await renderStats(false);
    setBackupStatus(`Geri yükleme tamamlandı · ${keys.map(k=>CATS[k].plural).join(', ')} · ${new Date().toLocaleString('tr-TR')}`);
    say('Yedek başarıyla GitHub deposuna geri yüklendi. Sitenin yayınlanması birkaç dakika sürebilir.');
  }catch(e){setBackupStatus('Geri yükleme sırasında hata: '+e.message,true);say('Geri yükleme tamamlanamadı: '+e.message,1)}
  finally{$('#restoreFileBtn').disabled=!pendingFileBackup;$('#restoreRemoteBackupBtn').disabled=!pendingRemoteBackup}
}
$('#restoreFileBtn').onclick=()=>restoreBackup(pendingFileBackup,'Seçilen JSON yedeği');
$('#restoreRemoteBackupBtn').onclick=()=>restoreBackup(pendingRemoteBackup,'GitHub son otomatik yedeği');

