/* TECHNOPAT İÇERİK YÖNETİMİ — data/technopat.json */
const TECH_DATA_PATH='data/technopat.json';
const TECH_COLLECTIONS=['reviews','guides'];
const TECH_CATEGORIES=['Oyun','Anime','Film','Dizi','Teknoloji','Genel'];
let techAdminData={reviews:[],guides:[]};
let techAdminSha=null,techAdminLoaded=false,techAdminDirty=false,techAdminEditing=null;
const techCollectionName=key=>key==='guides'?'Rehberler':'İncelemeler';
function techStatus(message,state='info'){
  const el=$('#techAdminStatus');if(!el)return;
  el.textContent=message;el.dataset.state=state;
}
function normalizeTechnopatData(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Technopat JSON dosyasının en üst düzeyi bir nesne olmalı.');
  const clean={reviews:[],guides:[]};
  for(const key of TECH_COLLECTIONS){
    const list=raw[key]===undefined?[]:raw[key];
    if(!Array.isArray(list))throw new Error(`${key} alanı bir dizi olmalı.`);
    clean[key]=list.map((item,index)=>{
      if(!item||typeof item!=='object'||Array.isArray(item))throw new Error(`${techCollectionName(key)} listesindeki ${index+1}. kayıt geçersiz.`);
      return {
        title:String(item.title??'').trim(),
        category:String(item.category??'Genel').trim()||'Genel',
        description:String(item.description??'').trim(),
        url:String(item.url??'').trim(),
        tag:String(item.tag??'').trim()
      };
    });
  }
  return clean;
}
function validateTechnopatItem(item){
  if(!item.title)return 'Başlık alanı zorunludur.';
  if(item.title.length>180)return 'Başlık 180 karakterden kısa olmalı.';
  if(!TECH_CATEGORIES.includes(item.category))return 'Geçerli bir kategori seç.';
  if(item.description.length>600)return 'Açıklama 600 karakterden kısa olmalı.';
  if(!item.url)return 'Technopat bağlantısı zorunludur.';
  let url;try{url=new URL(item.url)}catch{return 'Bağlantı geçerli bir URL değil.'}
  if(url.protocol!=='https:'||!(url.hostname==='technopat.net'||url.hostname.endsWith('.technopat.net')))return 'Bağlantı HTTPS kullanmalı ve technopat.net alan adına ait olmalı.';
  if(item.tag.length>60)return 'Kart etiketi 60 karakterden kısa olmalı.';
  return '';
}
function updateTechSummary(){
  const counts=TECH_COLLECTIONS.map(key=>({label:techCollectionName(key),value:techAdminData[key].length}));
  $('#techAdminSummary').innerHTML=counts.map(item=>`<div class="stat-card"><b>${item.value}</b><div>${esc(item.label)}</div><small class="meta">Kart</small></div>`).join('')+
    `<div class="stat-card"><b>${techAdminDirty?'Düzenlendi':'Temiz'}</b><div>Durum</div><small class="meta">${techAdminDirty?'Kaydedilmemiş değişiklik var':'Taslak GitHub ile eşleşiyor'}</small></div>`;
}
function renderTechnopatAdminList(){
  const group=$('#techListType').value,items=techAdminData[group]||[];
  if(!items.length){$('#techAdminList').innerHTML=`<p class="meta">${esc(techCollectionName(group))} bölümünde henüz kart yok. Aşağıdaki formdan yeni kart ekleyebilirsin.</p>`;updateTechSummary();return}
  $('#techAdminList').innerHTML=items.map((item,index)=>`<article class="tech-admin-item">
    <div class="tech-admin-item-main"><strong>${esc(item.title||'(Başlıksız kart)')}</strong>
      <span class="badge">${esc(item.category||'Genel')}</span>${item.tag?` <span class="badge">${esc(item.tag)}</span>`:''}
      <p>${esc(item.description||'Açıklama girilmemiş.')}</p>
      <a href="${esc(item.url||'#')}" target="_blank" rel="noopener noreferrer">${esc(item.url||'Bağlantı eklenmemiş')}</a>
    </div>
    <div class="tech-admin-actions"><button class="btn" type="button" data-tech-edit="${index}" data-tech-group="${group}">Düzenle</button><button class="btn" type="button" data-tech-delete="${index}" data-tech-group="${group}">Sil</button></div>
  </article>`).join('');
  updateTechSummary();
}
function markTechnopatDirty(message="Taslak değiştirildi. Değişikliklerin GitHub'a aktarılması gerekiyor."){
  techAdminDirty=true;updateTechSummary();techStatus(message,'dirty');
}
async function loadTechnopatAdmin(force=false){
  if(techAdminLoaded&&!force){renderTechnopatAdminList();return}
  if(force&&techAdminDirty&&!confirm('GitHub’dan yeniden yüklemek kaydedilmemiş Technopat değişikliklerini silecek. Devam edilsin mi?'))return;
  const loadButton=$('#loadTechAdminBtn');if(loadButton)loadButton.disabled=true;
  techStatus('data/technopat.json GitHub deposundan yükleniyor…');
  try{
    const file=await getRepoFile(TECH_DATA_PATH);
    if(file){techAdminSha=file.sha;techAdminData=normalizeTechnopatData(JSON.parse(b64ToStr(file.content)));}
    else{techAdminSha=null;techAdminData={reviews:[],guides:[]};}
    techAdminLoaded=true;techAdminDirty=false;techAdminEditing=null;
    clearTechnopatForm();renderTechnopatAdminList();
    techStatus(file?'Technopat kartları GitHub deposundan yüklendi.':'data/technopat.json henüz yok; ilk kayıtta dosya oluşturulacak.','success');
  }catch(e){techStatus('Technopat kartları yüklenemedi: '+e.message+hint(e.status),'error');}
  finally{if(loadButton)loadButton.disabled=false}
}
function clearTechnopatForm(){
  techAdminEditing=null;
  $('#techAdminFormTitle').textContent='Yeni Technopat kartı';
  $('#techFormType').value=$('#techListType').value||'reviews';
  $('#techFormCategory').value='Oyun';$('#techFormTitle').value='';$('#techFormDescription').value='';$('#techFormUrl').value='';$('#techFormTag').value='';
  $('#applyTechFormBtn').textContent='Kartı Ekle';
}
$('#loadTechAdminBtn').addEventListener('click',()=>loadTechnopatAdmin(true));
$('#techListType').addEventListener('change',()=>{renderTechnopatAdminList();if(!techAdminEditing)$('#techFormType').value=$('#techListType').value});
$('#clearTechFormBtn').addEventListener('click',clearTechnopatForm);
$('#applyTechFormBtn').addEventListener('click',()=>{
  if(!techAdminLoaded)return techStatus('Önce GitHub’dan Getir düğmesiyle mevcut verileri yükle.','error');
  const target=$('#techFormType').value;
  const item={title:$('#techFormTitle').value.trim(),category:$('#techFormCategory').value,description:$('#techFormDescription').value.trim(),url:$('#techFormUrl').value.trim(),tag:$('#techFormTag').value.trim()};
  const error=validateTechnopatItem(item);if(error)return techStatus(error,'error');
  if(techAdminEditing){
    const prev=techAdminEditing;
    if(prev.type===target){techAdminData[target][prev.index]=item;}
    else{techAdminData[prev.type].splice(prev.index,1);techAdminData[target].push(item);$('#techListType').value=target;}
    techStatus('Kart güncellendi. GitHub’a göndermek için “Değişiklikleri GitHub’a Kaydet” düğmesine bas.','dirty');
  }else{
    techAdminData[target].push(item);$('#techListType').value=target;
    techStatus('Kart taslağa eklendi. GitHub’a göndermek için “Değişiklikleri GitHub’a Kaydet” düğmesine bas.','dirty');
  }
  markTechnopatDirty();renderTechnopatAdminList();clearTechnopatForm();
});
$('#techAdminList').addEventListener('click',event=>{
  const edit=event.target.closest('[data-tech-edit]'),del=event.target.closest('[data-tech-delete]');
  if(edit){
    const group=edit.dataset.techGroup,index=Number(edit.dataset.techEdit),item=techAdminData[group]?.[index];if(!item)return;
    techAdminEditing={type:group,index};$('#techFormType').value=group;$('#techFormCategory').value=TECH_CATEGORIES.includes(item.category)?item.category:'Genel';
    $('#techFormTitle').value=item.title;$('#techFormDescription').value=item.description;$('#techFormUrl').value=item.url;$('#techFormTag').value=item.tag;
    $('#techAdminFormTitle').textContent='Technopat kartını düzenle';$('#applyTechFormBtn').textContent='Değişiklikleri Uygula';
    $('#techAdminEditorPanel').scrollIntoView({behavior:'smooth',block:'start'});$('#techFormTitle').focus();
    return;
  }
  if(del){
    const group=del.dataset.techGroup,index=Number(del.dataset.techDelete),item=techAdminData[group]?.[index];if(!item)return;
    if(!confirm(`“${item.title}” kartı taslaktan silinsin mi? GitHub'a göndermek için ayrıca kaydetmelisin.`))return;
    techAdminData[group].splice(index,1);
    if(techAdminEditing?.type===group){if(techAdminEditing.index===index)clearTechnopatForm();else if(techAdminEditing.index>index)techAdminEditing.index--}
    markTechnopatDirty('Kart taslaktan silindi. Değişiklik henüz GitHub’a kaydedilmedi.');renderTechnopatAdminList();
  }
});
$('#saveTechAdminBtn').addEventListener('click',async()=>{
  if(!tok())return techStatus('Kaydetmek için yönetim paneline tekrar giriş yap.','error');
  if(!techAdminLoaded)return techStatus('Önce GitHub’dan Getir düğmesiyle mevcut verileri yükle.','error');
  if(!techAdminDirty)return techStatus('Kaydedilecek yeni değişiklik yok.','success');
  const invalid=[];
  for(const group of TECH_COLLECTIONS){
    techAdminData[group].forEach((item,index)=>{const err=validateTechnopatItem(item);if(err)invalid.push(`${techCollectionName(group)} ${index+1}. kart (“${item.title||'başlıksız'}”): ${err}`)});
  }
  if(invalid.length)return techStatus('Kaydetmeden önce şu hataları düzelt: '+invalid.slice(0,4).join(' ')+(invalid.length>4?` (+${invalid.length-4} hata daha)`:''),'error');
  const btn=$('#saveTechAdminBtn');btn.disabled=true;techStatus('Technopat kartları GitHub’a kaydediliyor…');
  try{
    const sha=await putRepoFile(TECH_DATA_PATH,JSON.stringify(techAdminData,null,2),'Technopat içerikleri yönetim panelinden güncellendi',techAdminSha);
    if(!sha)throw new Error('GitHub yeni bir dosya SHA değeri döndürmedi.');
    techAdminSha=sha;techAdminDirty=false;updateTechSummary();techStatus('Technopat kartları GitHub’a kaydedildi. Yayına yansıması birkaç dakika sürebilir.','success');
  }catch(e){techStatus('Technopat kartları kaydedilemedi: '+e.message+hint(e.status),'error')}
  finally{btn.disabled=false}
});

