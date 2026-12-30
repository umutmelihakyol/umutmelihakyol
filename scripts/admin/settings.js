/* SEKME 4: SİTE & KATEGORİ AYARLARI */
async function initSettingsForm(){
  ['owner','repo','branch','rawgKey','tmdbKey','vault'].forEach(k=>{
    if($('#cfg_'+k))$('#cfg_'+k).value=C[k]||'';
  });
  try{
    const f=await getRepoFile('scripts/categories.js');
    if(f)$('#catEditor').value=b64ToStr(f.content);
  }catch{}
}
$('#saveConfigBtn').onclick=async()=>{
  const newCfg={
    ...C,
    owner:$('#cfg_owner').value.trim(),
    repo:$('#cfg_repo').value.trim(),
    branch:$('#cfg_branch').value.trim()||'main',
    rawgKey:$('#cfg_rawgKey').value.trim(),
    tmdbKey:$('#cfg_tmdbKey').value.trim(),
    vault:$('#cfg_vault').value.trim()
  };
  const code=`window.CONFIG = ${JSON.stringify(newCfg,null,2)};\n`;
  try{
    await putRepoFile('scripts/config.js',code,'scripts/config.js admin panelinden güncellendi');
    Object.assign(C,newCfg);
    say('config.js başarıyla GitHub\'a kaydedildi!');
  }catch(e){say('scripts/config.js kaydedilemedi: '+e.message,1)}
};
$('#saveCatsBtn').onclick=async()=>{
  const code=$('#catEditor').value;
  try{
    await putRepoFile('scripts/categories.js',code,'scripts/categories.js admin panelinden güncellendi');
    say('scripts/categories.js başarıyla GitHub\'a kaydedildi! Değişikliklerin yansıması için sayfayı yenileyebilirsin.');
  }catch(e){say('scripts/categories.js kaydedilemedi: '+e.message,1)}
};

/* SEKME 5: HAM DOSYA EDİTÖRÜ */
let currentRawSha=null,currentRawPath='';
$('#loadFileBtn').onclick=async()=>{
  const path=$('#customFilePath').value.trim()||$('#repoFileSelect').value;
  if(!path)return;
  say(path+' yükleniyor…');
  try{
    const f=await getRepoFile(path);
    if(!f){$('#rawFileContent').value='';currentRawSha=null;currentRawPath=path;return say(path+' GitHub deposunda bulunamadı. Kaydettiğinde bu yolda yeni dosya oluşturulacak.',1)}
    currentRawSha=f.sha;currentRawPath=path;
    $('#rawFileContent').value=b64ToStr(f.content);
    say(path+' yüklendi.');
  }catch(e){say('Dosya okunamadı: '+e.message,1)}
};
$('#repoFileSelect').onchange=()=>{$('#customFilePath').value='';$('#loadFileBtn').click()};
$('#saveRawFileBtn').onclick=async()=>{
  const path=$('#customFilePath').value.trim()||$('#repoFileSelect').value;
  if(!path)return say('Dosya adı seçilmedi.',1);
  const msg=$('#commitMsgInput').value.trim()||`${path} admin panelinden güncellendi`;
  try{
    currentRawSha=await putRepoFile(path,$('#rawFileContent').value,msg,currentRawPath===path?currentRawSha:null);
    currentRawPath=path;
    say(path+' başarıyla GitHub\'a commit edildi!');
  }catch(e){say('Dosya kaydedilemedi: '+e.message,1)}
};

/* Tüm dosyalar tanımlandıktan sonra açık oturumu geri yükle. */
if(vaultReady&&location.hash!=='#kurulum'&&T)unlock();
