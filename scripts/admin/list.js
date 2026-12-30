/* KOD EDİTÖRLERİNDE TAB TUŞU DESTEĞİ */
$$('.code-editor').forEach(ed=>{
  ed.addEventListener('keydown',e=>{
    if(e.key==='Tab'){
      e.preventDefault();
      const start=ed.selectionStart,end=ed.selectionEnd;
      ed.value=ed.value.substring(0,start)+'  '+ed.value.substring(end);
      ed.selectionStart=ed.selectionEnd=start+2;
    }
  });
});

/* GITHUB DOSYA OKUMA / YAZMA GENEL FONKSİYONLARI */
async function getRepoFile(path){
  const r=await fetch(`${apiPath(path)}?ref=${C.branch||'main'}`,{headers:hdr(),cache:'no-store'});
  if(r.status===404)return null;
  if(!r.ok)throw await errOf(r);
  return r.json();
}
async function putRepoFile(path,contentStr,commitMsg,knownSha=null){
  if(!tok()){say('Oturum açık değil, tekrar giriş yap.',1);return null}
  let sha=knownSha;
  for(let n=0;n<2;n++){
    if(!sha){const existing=await getRepoFile(path);sha=existing?existing.sha:null}
    const body={message:commitMsg,content:strToB64(contentStr),branch:C.branch||'main'};
    if(sha)body.sha=sha;
    const r=await fetch(apiPath(path),{method:'PUT',headers:hdr(),body:JSON.stringify(body)});
    if(r.ok)return (await r.json()).content.sha;
    if((r.status===409||r.status===422)&&n===0){sha=null;continue}
    throw await errOf(r);
  }
}

async function load(){applyCat();await ensureLoaded()}
async function ensureLoaded(targetCat=cat,force=false){
  const d=D[targetCat]||(D[targetCat]={games:[],sha:null,loaded:false});
  if(d.loaded&&!force){if(targetCat===cat)list();return d}
  try{
    const j=await getRepoFile(CATS[targetCat].file);
    if(!j){d.games=[];if(targetCat===cat)say(CATS[targetCat].file+' GitHub\'da henüz yok, ilk kayıtta oluşturulacak.')}
    else{
      d.sha=j.sha;
      d.games=JSON.parse(b64ToStr(j.content));
      if(targetCat===cat)say('GitHub bağlantısı hazır: '+C.owner+'/'+C.repo+' ('+d.games.length+' kayıt)');
    }
    d.loaded=true;
  }catch(e){
    if(targetCat===cat)say('GitHub\'a bağlanılamadı: '+e.message+hint(e.status),1);
    d.games=await fetch(new URL(CATS[targetCat].file, SITE_ROOT).href+'?'+Date.now()).then(r=>r.ok?r.json():[]).catch(()=>[]);
  }
  if(targetCat===cat)list();
  return d;
}

$('#syncAllBtn').onclick=async()=>{
  say('GitHub\'dan güncel veriler çekiliyor…');
  await ensureLoaded(cat,true);
};

async function persist(targetCat=cat){
  const d=D[targetCat]||(D[targetCat]={games:[],sha:null,loaded:false});
  const btn=$('#add');if(btn)btn.disabled=true;
  try{
    await createPreSaveBackup(targetCat);
    const newSha=await putRepoFile(CATS[targetCat].file,JSON.stringify(d.games,null,2),CATS[targetCat].name+' listesi güncellendi',d.sha);
    if(newSha){d.sha=newSha;d.loaded=true;say(CATS[targetCat].plural+' kaydedildi! Site 1-2 dakika içinde güncellenir.');return true}
  }catch(e){say('Kaydedilemedi: '+e.message+hint(e.status),1);return false}
  finally{if(btn)btn.disabled=false}
}

/* KATEGORİ ETİKETLERİ VE FİLTRELER */
function applyCat(){
  const c=cfg();
  const gameplayWrap=$('#ratingGameplayWrap');if(gameplayWrap)gameplayWrap.hidden=cat!=='oyun';
  const costPanel=$('#gameCostPanel');if(costPanel)costPanel.hidden=cat!=='oyun';
  const profilePanel=$('#installProfilesPanel');if(profilePanel)profilePanel.hidden=cat!=='oyun';
  const trackingPanel=$('#watchProgressPanel');if(trackingPanel)trackingPanel.hidden=!['dizi','anime'].includes(cat);
  const trackingSeasonWrap=$('#trackingSeasonWrap');if(trackingSeasonWrap)trackingSeasonWrap.hidden=cat!=='dizi';
  const trackingWatchedWrap=$('#trackingWatchedWrap');if(trackingWatchedWrap)trackingWatchedWrap.hidden=cat!=='dizi';
  const trackingEpisodeLabel=$('#trackingEpisodeLabel');if(trackingEpisodeLabel)trackingEpisodeLabel.textContent=cat==='anime'?'İzlediğim son bölüm':'Şu an bulunduğum bölüm';
  $('#catpills').innerHTML=Object.entries(CATS).map(([k,v])=>`<button class="pill" data-k="${k}" aria-pressed="${k===cat}">${typeof ICON==='function'?ICON(k):''} ${v.plural}</button>`).join('');
  $('#hs').textContent=c.name+' ara (görsel ve bilgiler otomatik gelir)';
  $('#s').placeholder=c.searchPh;$('#s').previousSibling.textContent=c.name+' adı';
  $('#l-title').textContent=c.name+' adı';
  $('#l-plat').textContent=c.plat.label+' (birden fazlaysa virgülle)';$('#platform').placeholder=c.plat.ph;
  $('#l-year').textContent=c.yearLabel;$('#l-person').textContent=c.person.label;
  $('#l-dur').textContent=c.dur.form;$('#dur').step=c.dur.step;
  $('#dur2wrap').hidden=!c.dur2;if(c.dur2)$('#l-dur2').textContent=c.dur2.form;
  $('#l-date').textContent=c.dateForm;
  $('#repeatDurationLabel').textContent=cat==='oyun'?'Ek oynama süresi (saat)':cat==='film'?'Ek izleme süresi (dakika)':'Ek izlenen bölüm sayısı';
  $('#repeatDuration').step=cat==='oyun'?'0.5':'1';
  $('#repeatKind').innerHTML=cat==='oyun'?'<option value="replay">Tekrar oynadım</option><option value="replay-completion">Yeniden bitirdim</option>':'<option value="rewatch">Yeniden izledim</option><option value="rewatch-completion">Yeniden tamamladım</option>';
  $('#repeatPlatform').placeholder=c.plat.ph;
  $('#status').innerHTML=Object.entries(c.st).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  $('#stFilter').innerHTML='<option value="">Tüm Durumlar</option>'+Object.entries(c.st).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  $('#ft').textContent=editId?c.name+' düzenle':c.name+' bilgileri';
  $('#lh').textContent='Kayıtlı '+c.plural.toLowerCase();
  $('#dl').textContent=c.file+' indir (yedek)';
  fillBulkStatuses();
}

$('#catpills').addEventListener('click',e=>{
  const b=e.target.closest('.pill');if(!b||b.dataset.k===cat)return;
  cat=b.dataset.k;try{localStorage.setItem('admin_cat',cat)}catch{}
  selectedRecordIds.clear();clear();applyCat();$('#res').innerHTML='';$('#msg').textContent='';ensureLoaded();
});

/* GÖRSEL ÖNİZLEME */
const defaultSvg="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='120'%3E%3Crect width='100%25' height='100%25' fill='none'/%3E%3C/svg%3E";
$('#image').addEventListener('input',()=>{
  const u=$('#image').value.trim();
  $('#imgPrev').src=u||defaultSvg;
});

/* GERİ ALINABİLİR SİLME VE TOPLU İŞLEMLER */
const ADMIN_TRASH_KEY='gunlugum_admin_recently_deleted_v1';
const TRASH_MAX_ITEMS=100,TRASH_MAX_AGE_DAYS=60;
const selectedRecordIds=new Set();
function readAdminTrash(){
  try{
    const parsed=JSON.parse(localStorage.getItem(ADMIN_TRASH_KEY)||'[]');
    if(!Array.isArray(parsed))return [];
    const cutoff=Date.now()-TRASH_MAX_AGE_DAYS*86400000;
    const kept=parsed.filter(x=>x&&x.key&&x.category&&x.record&&Date.parse(x.deletedAt||'')>=cutoff).slice(0,TRASH_MAX_ITEMS);
    if(kept.length!==parsed.length)localStorage.setItem(ADMIN_TRASH_KEY,JSON.stringify(kept));
    return kept;
  }catch{return []}
}
function writeAdminTrash(items){
  try{localStorage.setItem(ADMIN_TRASH_KEY,JSON.stringify(items.slice(0,TRASH_MAX_ITEMS)));return true}
  catch(e){console.warn('Son silinenler listesi kaydedilemedi:',e);return false}
}
function stashAdminTrash(record,category,index){
  const items=readAdminTrash();
  const item={key:`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`,category,index,deletedAt:new Date().toISOString(),record:JSON.parse(JSON.stringify(record))};
  if(!writeAdminTrash([item,...items]))return null;
  return item.key;
}
function removeAdminTrashKeys(keys){return writeAdminTrash(readAdminTrash().filter(x=>!keys.includes(x.key)))}
function renderAdminTrash(){
  const host=$('#trashList');if(!host)return;
  const items=readAdminTrash();
  if(!items.length){host.innerHTML='<div class="empty-trash">Son silinenlerde kayıt yok.</div>';return}
  host.innerHTML=items.map(item=>{
    const c=CATS[item.category]||{plural:item.category||'Kategori'};
    const title=String(item.record.title||'Başlıksız kayıt');
    const date=item.deletedAt?new Date(item.deletedAt).toLocaleString('tr-TR'):'Tarih bilinmiyor';
    return `<div class="trash-item">
      ${item.record.image?`<img src="${esc(item.record.image)}" alt="" loading="lazy">`:''}
      <div class="trash-copy"><strong>${esc(title)}</strong><small>${esc(c.plural||item.category)} · ${esc(date)}</small></div>
      <div class="trash-actions"><button class="btn pri" type="button" data-restore-trash="${esc(item.key)}">Geri yükle</button><button class="btn del" type="button" data-purge-trash="${esc(item.key)}">Tamamen kaldır</button></div>
    </div>`;
  }).join('');
}
function syncBulkControls(){
  const count=$('#selectedCount');if(count)count.textContent=`${selectedRecordIds.size} kayıt seçildi`;
  const action=$('#bulkAction')?.value||'status';
  const status=$('#bulkStatus');if(status)status.hidden=action!=='status';
  const visible=[...document.querySelectorAll('#list [data-select-record]')];
  const checked=visible.filter(x=>x.checked).length;
  const all=$('#selectAllFiltered');if(all){all.checked=visible.length>0&&checked===visible.length;all.indeterminate=checked>0&&checked<visible.length;all.disabled=visible.length===0}
}
function fillBulkStatuses(){
  const target=$('#bulkStatus');if(!target)return;
  target.innerHTML=Object.entries(cfg().st).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
  syncBulkControls();
}

/* GELİŞMİŞ LİSTELEME, ARAMA VE SIRALAMA */
function list(){
  const c=cfg(),all=data().games||[];
  const q=$('#qFilter').value.trim().toLowerCase();
  const st=$('#stFilter').value;
  const fav=$('#favFilter').value;
  const sort=$('#sortFilter').value;

  let filtered=all.filter(g=>{
    if(st&&(g.status||'bitirdim')!==st)return false;
    if(fav==='1'&&!g.favorite)return false;
    if(q){
      const hay=[g.title,g.platform,(g.genres||[]).join(' '),g[c.person.key],g.note].join(' ').toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  });

  if(sort==='updated')filtered.sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
  else if(sort==='score_desc')filtered.sort((a,b)=>(b.score??-1)-(a.score??-1));
  else if(sort==='score_asc')filtered.sort((a,b)=>(a.score??99)-(b.score??99));
  else if(sort==='date_desc')filtered.sort((a,b)=>String(b.finished||'').localeCompare(String(a.finished||'')));
  else if(sort==='title_asc')filtered.sort((a,b)=>String(a.title||'').localeCompare(String(b.title||''),'tr'));

  $('#listCount').textContent=`${filtered.length} / ${all.length} kayıt gösteriliyor`;

  $('#list').innerHTML=filtered.map(g=>{
    const durVal=g[c.dur.key];
    const selected=selectedRecordIds.has(String(g.id));
    return `<div class="li-adv">
      <div class="record-check-wrap"><input class="record-select" type="checkbox" data-select-record="${esc(g.id)}" aria-label="${esc(g.title)} kaydını seç" ${selected?'checked':''}></div>
      <div class="li-info">
        ${g.image?`<img class="li-thumb" src="${esc(g.image)}" alt="" loading="lazy">`:`<div class="li-thumb"></div>`}
        <div class="li-text">
          <div class="li-title">
            <button class="fav-star ${g.favorite?'active':''}" data-fav="${esc(g.id)}" title="Favori Durumunu Değiştir">★</button>
            <span>${esc(g.title)}</span>
            ${g.year?`<span class="meta">(${esc(g.year)})</span>`:''}
          </div>
          <div class="meta">
            <span class="badge">${esc(c.st[g.status||'bitirdim']||g.status)}</span>
            ${g.score!=null&&g.score!==''?` • <b>${esc(g.score)}/10</b>`:''}
            ${durVal?` • ${esc(durVal)} ${esc(c.dur.unit||'')}`:''}
            ${g.platform?` • ${esc(g.platform)}`:''}${cat==='oyun'?gameCostBadge(g):''}
          </div>
        </div>
      </div>
      <div class="li-actions">
        <button class="btn" data-up="${esc(g.id)}" title="Yukarı Taşı">↑</button>
        <button class="btn" data-dn="${esc(g.id)}" title="Aşağı Taşı">↓</button>
        <button class="btn" data-e="${esc(g.id)}">Düzenle</button>
        <button class="btn del" data-d="${esc(g.id)}">Sil</button>
      </div>
    </div>`;
  }).join('')||'<p class="meta">Eşleşen kayıt bulunamadı.</p>';
  syncBulkControls();
  renderAdminTrash();
}

['qFilter','stFilter','favFilter','sortFilter'].forEach(id=>$('#'+id).addEventListener('input',list));
$('#bulkAction').addEventListener('change',syncBulkControls);
$('#selectAllFiltered').addEventListener('change',e=>{
  document.querySelectorAll('#list [data-select-record]').forEach(input=>{
    const id=String(input.dataset.selectRecord||'');
    if(e.target.checked){selectedRecordIds.add(id);input.checked=true}
    else{selectedRecordIds.delete(id);input.checked=false}
  });
  syncBulkControls();
});
$('#list').addEventListener('change',e=>{
  const input=e.target.closest('[data-select-record]');if(!input)return;
  const id=String(input.dataset.selectRecord||'');
  if(input.checked)selectedRecordIds.add(id);else selectedRecordIds.delete(id);
  syncBulkControls();
});
$('#clearSelection').addEventListener('click',()=>{selectedRecordIds.clear();list()});
$('#emptyTrashBtn').addEventListener('click',()=>{
  if(!readAdminTrash().length)return say('Son silinenler listesi zaten boş.');
  if(!confirm('Son silinenler listesi tamamen temizlensin mi? Bu işlem buradaki geri yükleme imkânını kaldırır.'))return;
  if(writeAdminTrash([])){renderAdminTrash();say('Son silinenler listesi temizlendi.')}else say('Liste temizlenemedi. Tarayıcı depolamasını kontrol et.',1);
});
$('#trashList').addEventListener('click',async e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const restoreKey=btn.dataset.restoreTrash,purgeKey=btn.dataset.purgeTrash;
  const items=readAdminTrash();
  if(purgeKey){
    const item=items.find(x=>x.key===purgeKey);if(!item)return;
    if(!confirm(`“${item.record.title||'Başlıksız kayıt'}” son silinenler listesinden de tamamen kaldırılsın mı?`))return;
    if(writeAdminTrash(items.filter(x=>x.key!==purgeKey))){renderAdminTrash();say('Kayıt son silinenler listesinden kaldırıldı.')}else say('Silinenler listesi güncellenemedi.',1);
    return;
  }
  if(!restoreKey)return;
  const item=items.find(x=>x.key===restoreKey);if(!item)return;
  if(!CATS[item.category])return say('Kayıdın kategorisi tanınmıyor; geri yükleme yapılmadı.',1);
  if(!confirm(`“${item.record.title||'Başlıksız kayıt'}” yeniden ${CATS[item.category].plural.toLocaleLowerCase('tr-TR')} listesine eklensin mi?`))return;
  btn.disabled=true;btn.textContent='Yükleniyor…';
  const d=await ensureLoaded(item.category,true);
  const current=(d.games||[]).find(x=>String(x.id)===String(item.record.id));
  if(current){btn.disabled=false;btn.textContent='Geri yükle';return say('Aynı ID ile bir kayıt zaten mevcut. Silinen kopyayı geri yüklemedim.',1)}
  const old=d.games;
  const next=[...d.games];const index=Math.max(0,Math.min(Number.isInteger(item.index)?item.index:next.length,next.length));
  next.splice(index,0,JSON.parse(JSON.stringify(item.record)));d.games=next;
  if(await persist(item.category)){
    writeAdminTrash(readAdminTrash().filter(x=>x.key!==restoreKey));
    if(item.category===cat)list();else renderAdminTrash();
    say(`“${item.record.title||'Kayıt'}” geri yüklendi.`);
  }else{d.games=old;btn.disabled=false;btn.textContent='Geri yükle'}
});

$('#applyBulkAction').addEventListener('click',async()=>{
  const selected=[...selectedRecordIds];
  if(!selected.length)return say('Önce listeden en az bir kayıt seç.',1);
  const action=$('#bulkAction').value;
  const map=new Map((data().games||[]).map((g,i)=>[String(g.id),{g,i}]));
  const records=selected.map(id=>map.get(id)).filter(Boolean);
  if(!records.length){selectedRecordIds.clear();list();return say('Seçili kayıtlar listede bulunamadı; seçim temizlendi.',1)}
  const verb=action==='delete'?'son silinenlere taşı':action==='status'?'durumunu değiştir':action==='favorite-on'?'favorilere ekle':'favorilerden çıkar';
  if(!confirm(`${records.length} kayıt için “${verb}” işlemi uygulansın mı?`))return;
  const d=data(),old=d.games;
  if(action==='delete'){
    const trashKeys=[];
    for(const {g,i} of records){
      const key=stashAdminTrash(g,cat,i);
      if(!key){removeAdminTrashKeys(trashKeys);return say('Silinenler listesine güvenlik kopyası kaydedilemedi. Hiçbir kayıt silinmedi; tarayıcı depolamasını kontrol et.',1)}
      trashKeys.push(key);
    }
    const idsToDelete=new Set(records.map(x=>String(x.g.id)));
    d.games=old.filter(g=>!idsToDelete.has(String(g.id)));
    if(await persist()){
      records.forEach(x=>selectedRecordIds.delete(String(x.g.id)));
      list();say(`${records.length} kayıt son silinenlere taşındı. İstersen aşağıdan geri yükleyebilirsin.`);
    }else{d.games=old;removeAdminTrashKeys(trashKeys)}
    return;
  }
  d.games=old.map(g=>{
    if(!selected.includes(String(g.id)))return g;
    const changed={...g,updatedAt:new Date().toISOString()};
    if(action==='status')changed.status=$('#bulkStatus').value;
    if(action==='favorite-on')changed.favorite=true;
    if(action==='favorite-off')changed.favorite=false;
    return changed;
  });
  if(await persist()){
    selectedRecordIds.clear();list();say(`${records.length} kayda toplu işlem uygulandı.`);
  }else d.games=old;
});

$('#list').onclick=async e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const d=btn.dataset.d,ed=btn.dataset.e,fav=btn.dataset.fav,up=btn.dataset.up,dn=btn.dataset.dn,D0=data();

  if(fav){
    const item=D0.games.find(x=>x.id===fav);
    if(item){item.favorite=!item.favorite;item.updatedAt=new Date().toISOString();if(await persist())list()}
  }
  if(up||dn){
    const id=up||dn,idx=D0.games.findIndex(x=>x.id===id);
    const targetIdx=up?idx-1:idx+1;
    if(idx>=0&&targetIdx>=0&&targetIdx<D0.games.length){
      const copy=[...D0.games];
      [copy[idx],copy[targetIdx]]=[copy[targetIdx],copy[idx]];
      D0.games=copy;
      if(await persist())list();
    }
  }
  if(d&&confirm('Bu kayıt son silinenlere taşınsın mı? Buradan 60 gün içinde geri yükleyebilirsin.')){
    const idx=D0.games.findIndex(g=>String(g.id)===String(d));
    if(idx<0)return;
    const target=D0.games[idx],trashKey=stashAdminTrash(target,cat,idx);
    if(!trashKey)return say('Geri yükleme kopyası kaydedilemedi; kayıt silinmedi. Tarayıcı depolamasını kontrol et.',1);
    const old=D0.games;D0.games=old.filter(g=>String(g.id)!==String(d));
    if(await persist()){selectedRecordIds.delete(String(d));list();say(`“${target.title}” son silinenlere taşındı.`)}
    else{D0.games=old;removeAdminTrashKeys([trashKey])}
  }
  if(ed){
    const g=D0.games.find(x=>x.id===ed),c=cfg();editId=ed;
    const tracking=g.tracking&&typeof g.tracking==='object'?g.tracking:{};
    const m={...g,apiMetadataJson:JSON.stringify(g.externalMetadata||{},null,2),dur:g[c.dur.key],dur2:c.dur2?g[c.dur2.key]:'',person:g[c.person.key],trackingSeason:tracking.currentSeason??'',trackingEpisode:tracking.currentEpisode??tracking.watchedEpisodes??'',trackingWatched:tracking.watchedEpisodes??''};
    ids.forEach(i=>$('#'+i).value=m[i]??'');
    $('#imgPrev').src=g.image||defaultSvg;
    $('#availabilityJson').value=JSON.stringify(Array.isArray(g.links)?g.links:[],null,2);
    $('#installProfilesJson').value=JSON.stringify(Array.isArray(g.installProfiles)?g.installProfiles:[],null,2);
    $('#repeatHistoryJson').value=JSON.stringify(Array.isArray(g.repeatHistory)?g.repeatHistory:[],null,2);
    $('#scoreHistoryReason').value='';
    $('#fav').value=g.favorite?'1':'0';$('#pros').value=(g.pros||[]).join('\n');$('#cons').value=(g.cons||[]).join('\n');$('#genres').value=(g.genres||[]).join(', ');
    const rr=g.ratings&&typeof g.ratings==='object'?g.ratings:{};
    Object.entries({story:'ratingStory',gameplay:'ratingGameplay',visuals:'ratingVisuals',audio:'ratingAudio',characters:'ratingCharacters',originality:'ratingOriginality',pacing:'ratingPacing'}).forEach(([key,id])=>$('#'+id).value=rr[key]??'');
    $('#status').value=g.status||'bitirdim';$('#rec').value=g.recommended===true?'1':g.recommended===false?'0':'';
    if(cat==='oyun'&&!g.purchaseCurrency)$('#purchaseCurrency').value='TRY';
    $('#ft').textContent=c.name+' düzenle: '+g.title;
    $('#ft').scrollIntoView({behavior:'smooth'});
  }
};

function clear(){
  editId=null;ids.forEach(i=>$('#'+i).value='');$('#availabilityJson').value='[]';$('#apiMetadataJson').value='{}';$('#installProfilesJson').value='[]';$('#repeatHistoryJson').value='[]';$('#scoreHistoryReason').value='';if($('#apiImportNotice'))$('#apiImportNotice').hidden=true;
  ['repeatDate','repeatPlatform','repeatDuration','repeatScore','repeatNote'].forEach(id=>{const field=$('#'+id);if(field)field.value=''});
  $('#imgPrev').src=defaultSvg;
  $('#genres').value='';$('#pros').value='';$('#cons').value='';$('#availabilityJson').value='[]';$('#installProfilesJson').value='[]';$('#fav').value='0';$('#rec').value='1';
  ['ratingStory','ratingGameplay','ratingVisuals','ratingAudio','ratingCharacters','ratingOriginality','ratingPacing'].forEach(id=>$('#'+id).value='');
  if($('#purchaseCurrency'))$('#purchaseCurrency').value='TRY';
  if($('#status').options.length)$('#status').value='bitirdim';
  $('#ft').textContent=cfg().name+' bilgileri';
}
$('#clr').onclick=clear;
$('#clrRes').onclick=()=>{$('#res').innerHTML='';$('#s').value=''};

$('#add').onclick=async()=>{
  const c=cfg(),d=data(),stt=$('#status').value,val=i=>$('#'+i).value.trim();
  if(!val('title'))return say('Ad zorunlu.',1);
  let externalMetadata={};
  try{externalMetadata=JSON.parse(val('apiMetadataJson')||'{}')}catch{return say('API kaynak bilgisi okunamadı. Kaydı tekrar API ile seç.',1)}
  if(!externalMetadata||typeof externalMetadata!=='object'||Array.isArray(externalMetadata))return say('API kaynak bilgisi geçersiz.',1);
  const hasApiMetadata=Boolean(externalMetadata.provider&&externalMetadata.id);
  if(stt==='bitirdim'&&(val('score')===''||!val('finished')||(c.dur.req&&val('dur')===''&&!hasApiMetadata)))
    return say(c.dur.req&&!hasApiMetadata?'Bitirdiğin oyunda puan, oynama süresi ve tarih zorunlu.':'Bitirdiğin içerikte puan ve tarih zorunlu.',1);
  const n=i=>val(i)===''?null:+val(i),lines=i=>$('#'+i).value.split('\n').map(x=>x.trim()).filter(Boolean);
  const ratingFieldMap={story:'ratingStory',gameplay:'ratingGameplay',visuals:'ratingVisuals',audio:'ratingAudio',characters:'ratingCharacters',originality:'ratingOriginality',pacing:'ratingPacing'};
  const ratings={};
  for(const [key,id] of Object.entries(ratingFieldMap)){
    if(key==='gameplay'&&cat!=='oyun')continue;
    const raw=val(id);
    if(raw==='')continue;
    const score=Number(raw);
    if(!Number.isFinite(score)||score<0||score>10)return say('Alt puanların her biri 0 ile 10 arasında olmalı.',1);
    ratings[key]=score;
  }
  const parseArrayField=(id,label)=>{
    const raw=val(id);if(!raw)return [];
    let parsed;try{parsed=JSON.parse(raw)}catch{return {error:`${label} geçerli JSON değil.`}}
    if(!Array.isArray(parsed))return {error:`${label} bir JSON dizisi olmalı (ör. []).`};
    return parsed;
  };
  const linksRaw=parseArrayField('availabilityJson','İlgili bağlantı listesi');
  if(linksRaw.error)return say(linksRaw.error,1);
  const links=[];
  const repeatRaw=parseArrayField('repeatHistoryJson','Tekrar oynama / izleme geçmişi');
  if(repeatRaw.error)return say(repeatRaw.error,1);
  const repeatHistory=[];
  for(let i=0;i<repeatRaw.length;i++){
    const item=repeatRaw[i];
    if(!item||typeof item!=='object'||Array.isArray(item))return say(`Tekrar geçmişindeki ${i+1}. kayıt geçersiz.`,1);
    const date=String(item.date||'').trim(),kind=String(item.kind|| (cat==='oyun'?'replay':'rewatch')).trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return say(`Tekrar geçmişindeki ${i+1}. kayıt için geçerli bir tarih gerekli.`,1);
    const duration=(item.duration===null||item.duration===undefined||item.duration==='')?null:Number(item.duration);
    const score=(item.score===null||item.score===undefined||item.score==='')?null:Number(item.score);
    if(duration!==null&&(!Number.isFinite(duration)||duration<0))return say(`Tekrar geçmişindeki ${i+1}. süre/ilerleme değeri geçersiz.`,1);
    if(score!==null&&(!Number.isFinite(score)||score<0||score>10))return say(`Tekrar geçmişindeki ${i+1}. puan 0 ile 10 arasında olmalı.`,1);
    repeatHistory.push({date,kind,duration,platform:String(item.platform||'').trim(),score,note:String(item.note||'').trim()});
  }
  const allowedLinkTypes=new Set(['official','store','trailer','wiki','mods','support','community','other']);
  for(let i=0;i<linksRaw.length;i++){
    const item=linksRaw[i];
    if(!item||typeof item!=='object'||Array.isArray(item))return say(`Bağlantı ${i+1}. öğesi geçersiz.`,1);
    const name=String(item.name||'').trim(),url=String(item.url||'').trim();
    if(!name||!url)return say(`Bağlantı ${i+1}. öğesinde başlık ve URL zorunlu.`,1);
    let parsedUrl;try{parsedUrl=new URL(url)}catch{return say(`Bağlantı ${i+1}. URL geçersiz.`,1)}
    if(parsedUrl.protocol!=='https:')return say(`Bağlantı ${i+1}. adresi HTTPS olmalı.`,1);
    const type=String(item.type||'other').trim();
    if(!allowedLinkTypes.has(type))return say(`Bağlantı ${i+1}. türü geçersiz.`,1);
    links.push({name,type,url:parsedUrl.href,note:String(item.note||'').trim()});
  }
  let installProfiles=[];
  if(cat==='oyun'){
    const profilesRaw=parseArrayField('installProfilesJson','PC kurulum profilleri');
    if(profilesRaw.error)return say(profilesRaw.error,1);
    for(let i=0;i<profilesRaw.length;i++){
      const item=profilesRaw[i];
      if(!item||typeof item!=='object'||Array.isArray(item))return say(`Kurulum profili ${i+1}. öğe bir nesne olmalı.`,1);
      const name=String(item.name||'').trim();
      if(!name)return say(`Kurulum profili ${i+1}. öğede name zorunlu.`,1);
      installProfiles.push({
        name,
        version:String(item.version||'').trim(),
        platform:String(item.platform||'').trim(),
        compatibility:String(item.compatibility||'').trim(),
        launchOptions:String(item.launchOptions||'').trim(),
        graphicsSettings:String(item.graphicsSettings||'').trim(),
        mods:Array.isArray(item.mods)?item.mods.map(x=>String(x).trim()).filter(Boolean).join('\n'):String(item.mods||'').trim(),
        notes:String(item.notes||'').trim()
      });
    }
  }
  if(cat==='oyun'){
    for(const id of ['purchasePrice','listPrice']){
      if(val(id)!==''&&(!Number.isFinite(Number(val(id)))||Number(val(id))<0))return say('Fiyat alanları sıfır veya daha büyük bir sayı olmalı.',1);
    }
  }
  if(['dizi','anime'].includes(cat)){
    for(const id of ['trackingSeason','trackingEpisode','trackingWatched']){
      if(val(id)!==''&&(!Number.isInteger(Number(val(id)))||Number(val(id))<0||(id==='trackingSeason'&&Number(val(id))<1)))return say('İzleme ilerlemesi alanlarına geçerli tam sayılar gir. Sezon numarası en az 1 olmalı.',1);
    }
    if(cat==='dizi'&&val('trackingSeason')!==''&&n('dur')!==null&&Number(val('trackingSeason'))>n('dur'))return say('Bulunduğun sezon, toplam sezon sayısından büyük olamaz.',1);
    if(cat==='dizi'&&val('trackingWatched')!==''&&n('dur2')!==null&&Number(val('trackingWatched'))>n('dur2'))return say('İzlediğin bölüm sayısı toplam bölüm sayısından büyük olamaz.',1);
    if(cat==='anime'&&val('trackingEpisode')!==''&&n('dur')!==null&&Number(val('trackingEpisode'))>n('dur'))return say('İzlediğin bölüm sayısı toplam bölüm sayısından büyük olamaz.',1);
  }
  const existing=editId?d.games.find(x=>String(x.id)===String(editId)):null;
  if(hasApiMetadata&&!editId){const duplicate=d.games.find(x=>x.externalMetadata?.provider===externalMetadata.provider&&String(x.externalMetadata?.id)===String(externalMetadata.id));if(duplicate)return say('Bu içerik arşivinde zaten var: '+duplicate.title+'. Var olan kaydı listeden düzenleyebilirsin.',1)}
  const currentScore=n('score');
  const scoreHistory=Array.isArray(existing?.scoreHistory)?existing.scoreHistory.slice():[];
  const oldScore=existing&&existing.score!==null&&existing.score!==undefined&&existing.score!==''?Number(existing.score):null;
  const scoreChanged=existing?oldScore!==currentScore:currentScore!==null;
  if(scoreChanged){
    scoreHistory.push({date:new Date().toISOString().slice(0,10),previousScore:oldScore,score:currentScore,reason:val('scoreHistoryReason')||(oldScore===null?'İlk değerlendirme':currentScore===null?'Puan kaldırıldı':'Puan güncellendi')});
  }
  const externalLinks=(Array.isArray(externalMetadata.links)?externalMetadata.links:[]).filter(item=>{
    if(!item||typeof item!=='object'||!item.name||!item.url)return false;
    try{return new URL(item.url).protocol==='https:'}catch{return false}
  }).map(item=>({name:String(item.name).slice(0,120),type:allowedLinkTypes.has(item.type)?item.type:'other',url:new URL(item.url).href,note:String(item.note||'').slice(0,240)}));
  const combinedLinks=[...links,...externalLinks].filter((item,index,array)=>array.findIndex(other=>other.url===item.url)===index);
  const g={
    id:editId||Date.now().toString(36),status:stt,title:val('title'),image:val('image'),
    platform:val('platform'),genres:val('genres').split(',').map(x=>x.trim()).filter(Boolean),
    score:currentScore,finished:val('finished')||null,
    recommended:$('#rec').value===''?null:$('#rec').value==='1',
    review:val('review'),note:val('note'),year:n('year'),
    favorite:$('#fav').value==='1',pros:lines('pros'),cons:lines('cons'),
    ...(Object.keys(ratings).length?{ratings}:{}),
    links:combinedLinks, repeatHistory,
    ...(hasApiMetadata?{externalMetadata}:{}),
    ...(scoreHistory.length?{scoreHistory}:{}),
    updatedAt:new Date().toISOString()
  };
  if(cat==='oyun')g.installProfiles=installProfiles;
  g[c.dur.key]=n('dur');if(c.dur2)g[c.dur2.key]=n('dur2');g[c.person.key]=val('person');
  if(['dizi','anime'].includes(cat)){
    const tracking={...(existing?.tracking&&typeof existing.tracking==='object'?existing.tracking:{})};
    if(cat==='dizi'){
      tracking.currentSeason=n('trackingSeason');
      tracking.currentEpisode=n('trackingEpisode');
      tracking.watchedEpisodes=n('trackingWatched');
    }else{
      tracking.currentEpisode=n('trackingEpisode');
      tracking.watchedEpisodes=n('trackingEpisode');
      delete tracking.currentSeason;
    }
    Object.keys(tracking).forEach(key=>{if(tracking[key]===null||tracking[key]==='')delete tracking[key]});
    if(Object.keys(tracking).some(key=>key!=='updatedAt')){tracking.updatedAt=new Date().toISOString();g.tracking=tracking}else delete g.tracking;
  }
  if(cat==='oyun'){
    g.acquisitionType=val('acquisitionType')||null;
    g.purchasePrice=n('purchasePrice');
    g.purchaseCurrency=val('purchaseCurrency')||'TRY';
    g.purchaseStore=val('purchaseStore');
    g.purchaseDate=val('purchaseDate')||null;
    g.listPrice=n('listPrice');
    g.ownershipStatus=val('ownershipStatus')||null;
    g.purchaseNote=val('purchaseNote');
  }
  const old=d.games;d.games=editId?d.games.map(x=>x.id===editId?g:x):[g,...d.games];
  if(await persist()){clear();list()}else d.games=old;
};

