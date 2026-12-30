/* YEDEK İNDİRME VE İÇE AKTARMA */
$('#dl').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data().games,null,2)],{type:'application/json'}));
  a.download=cfg().file;a.click();
};
$('#importFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const parsed=JSON.parse(await f.text());
    if(!Array.isArray(parsed))throw new Error('JSON dosyası bir dizi (array) olmalı.');
    if(confirm(`${cfg().plural} kategorisine ${parsed.length} kayıt yüklenecek ve GitHub güncellenecek. Onaylıyor musun?`)){
      const d=data(),old=d.games;d.games=parsed;
      if(await persist())list();else d.games=old;
    }
  }catch(err){say('İçe aktarma hatası: '+err.message,1)}
  e.target.value='';
};

/* =========================================================================
   SEKME 2: DIŞ PLATFORMDAN İÇE AKTARMA (LETTERBOXD / MAL / STEAM)
   ========================================================================= */
const ilog=msg=>{const el=$('#impLog');el.textContent+=`\n[${new Date().toLocaleTimeString('tr-TR')}] ${msg}`;el.scrollTop=el.scrollHeight};
$('#clrLogBtn').onclick=()=>$('#impLog').textContent='Günlük temizlendi.';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const normTitle=s=>String(s||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'').trim();

/* Basit ve Güvenilir CSV Ayrıştırıcı (Tırnak içi virgülleri destekler) */
function parseCSV(text){
  const rows=[];let row=[],cur='',inQ=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i],nx=text[i+1];
    if(inQ){
      if(ch==='"'&&nx==='"'){cur+='"';i++}
      else if(ch==='"')inQ=false;
      else cur+=ch;
    }else{
      if(ch==='"')inQ=true;
      else if(ch===','){row.push(cur.trim());cur=''}
      else if(ch==='\n'||ch==='\r'){
        if(ch==='\r'&&nx==='\n')i++;
        row.push(cur.trim());if(row.some(Boolean))rows.push(row);row=[];cur='';
      }else cur+=ch;
    }
  }
  if(cur||row.length){row.push(cur.trim());if(row.some(Boolean))rows.push(row)}
  if(!rows.length)return[];
  const headers=rows[0].map(h=>h.toLowerCase());
  return rows.slice(1).map(r=>{const o={};headers.forEach((h,idx)=>o[h]=r[idx]??'');return o});
}

/* 1. LETTERBOXD CSV İÇE AKTARMA */
$('#lbStartBtn').onclick=async()=>{
  const f=$('#lbFile').files[0];
  if(!f)return say('Lütfen önce bir Letterboxd CSV dosyası seçin.',1);
  const defSt=$('#lbStatus').value;
  const enrich=$('#lbEnrich').checked;
  const cCfg=CATS['film'];
  if(!cCfg)return say('Film kategorisi bulunamadı.',1);

  $('#lbStartBtn').disabled=true;
  try{
    ilog('Letterboxd CSV okunuyor ve mevcut film arşivi kontrol ediliyor...');
    const d=await ensureLoaded('film');
    const existing=new Set(d.games.map(g=>normTitle(g.title)));
    const rows=parseCSV(await f.text());
    ilog(`${rows.length} satır bulundu. İşleniyor...`);

    const added=[];
    for(let i=0;i<rows.length;i++){
      const r=rows[i];
      const name=r['name']||r['title'];
      if(!name)continue;
      if(existing.has(normTitle(name))){
        ilog(`Atlandı (Zaten var): ${name}`);
        continue;
      }

      const yr=r['year']?+r['year']:null;
      const rawRating=r['rating']?parseFloat(r['rating']):null;
      const score=rawRating!=null&&!isNaN(rawRating)?Math.round(rawRating*2*10)/10:null;
      const watchedDate=r['watched date']||r['date']||new Date().toISOString().slice(0,10);
      const reviewUrl=r['letterboxd uri']||'';

      let item={
        id:(Date.now()+i).toString(36),
        status:defSt,
        title:name,
        image:'',
        platform:'Sinema / Dijital',
        genres:[],
        score:defSt==='bitirdim'?(score??7):score,
        finished:defSt==='bitirdim'?watchedDate:null,
        recommended:score!=null?(score>=6):true,
        review:reviewUrl,
        note:r['review']||'',
        year:yr,
        favorite:score!=null&&score>=9,
        pros:[],
        cons:[],
        updatedAt:new Date().toISOString()
      };
      item[cCfg.dur.key]=120;
      item[cCfg.person.key]='';

      if(enrich&&C.tmdbKey){
        try{
          const qUrl=tmq('/search/movie',`&query=${encodeURIComponent(name)}${yr?'&year='+yr:''}`);
          const sr=await fetch(qUrl).then(x=>x.json());
          const hit=(sr.results||[])[0];
          if(hit){
            const det=await fetch(tmq(`/movie/${hit.id}`,'&append_to_response=credits')).then(x=>x.json());
            const pic=det.backdrop_path?TI+'/w780'+det.backdrop_path:det.poster_path?TI+'/w500'+det.poster_path:'';
            item.title=det.title||name;
            item.image=pic;
            item.genres=(det.genres||[]).map(g=>g.name);
            if(det.runtime)item[cCfg.dur.key]=det.runtime;
            item[cCfg.person.key]=((det.credits||{}).crew||[]).filter(c=>c.job==='Director').map(c=>c.name).join(', ');
          }
          await sleep(180);
        }catch(e){ilog(`TMDB bilgisi alınamadı (${name}): ${e.message}`)}
      }

      existing.add(normTitle(item.title));
      existing.add(normTitle(name));
      added.push(item);
      ilog(`+ Eklendi [${added.length}]: ${item.title} (${item.year||'-'}) ${item.score?item.score+'/10':''}`);
    }

    if(!added.length){ilog('Eklenecek yeni film bulunamadı.');return say('Tüm filmler zaten listede mevcut.')}
    d.games=[...added,...d.games];
    ilog(`${added.length} yeni film GitHub'a kaydediliyor...`);
    if(await persist('film')){
      ilog(`BAŞARILI! ${added.length} film eklendi.`);
      if(cat==='film')list();
    }
  }catch(err){
    ilog('HATA: '+err.message);
    say('Letterboxd aktarımı başarısız: '+err.message,1);
  }finally{
    $('#lbStartBtn').disabled=false;
  }
};

/* 2. MYANIMELIST (XML VEYA KULLANICI ADI) İÇE AKTARMA */
$('#malStartBtn').onclick=async()=>{
  const f=$('#malFile').files[0];
  const user=$('#malUser').value.trim();
  const enrich=$('#malEnrich').checked;
  const cCfg=CATS['anime'];
  if(!cCfg)return say('Anime kategorisi bulunamadı.',1);
  if(!f&&!user)return say('Lütfen bir MAL XML dosyası seçin veya kullanıcı adı girin.',1);

  $('#malStartBtn').disabled=true;
  try{
    const d=await ensureLoaded('anime');
    const existing=new Set(d.games.map(g=>normTitle(g.title)));
    const added=[];
    const stKeys=Object.keys(cCfg.st);
    const mapMalStatus=s=>{
      const low=String(s||'').toLowerCase();
      if(low.includes('completed')||low==='2')return 'bitirdim';
      if(low.includes('watching')&&!low.includes('plan')||low==='1')return stKeys.find(k=>k.includes('izli')||k.includes('devam'))||stKeys[1]||'bitirdim';
      if(low.includes('dropped')||low==='4')return stKeys.find(k=>k.includes('birak')||k.includes('yarim'))||stKeys[stKeys.length-1]||'bitirdim';
      return stKeys.find(k=>k.includes('istek')||k.includes('plan'))||stKeys[stKeys.length-1]||'bitirdim';
    };

    if(f){
      ilog('MAL XML dosyası ayrıştırılıyor...');
      const xmlDoc=new DOMParser().parseFromString(await f.text(),'text/xml');
      const nodes=Array.from(xmlDoc.querySelectorAll('anime'));
      ilog(`${nodes.length} anime kaydı bulundu.`);

      for(let i=0;i<nodes.length;i++){
        const n=nodes[i];
        const val=tag=>n.querySelector(tag)?.textContent?.trim()||'';
        const title=val('series_title');
        const malId=val('series_animedb_id');
        if(!title||existing.has(normTitle(title))){if(title)ilog(`Atlandı (Zaten var): ${title}`);continue}

        const st=mapMalStatus(val('my_status'));
        const rawScore=parseInt(val('my_score'),10);
        const score=rawScore>0?rawScore:(st==='bitirdim'?7:null);
        const eps=parseInt(val('series_episodes')||val('my_watched_episodes'),10)||null;
        const finDate=val('my_finish_date');
        const validDate=finDate&&finDate!=='0000-00-00'?finDate:new Date().toISOString().slice(0,10);

        let item={
          id:(Date.now()+i).toString(36),
          status:st,
          title,
          image:'',
          platform:'Anime',
          genres:[],
          score,
          finished:st==='bitirdim'?validDate:null,
          recommended:score!=null?score>=6:true,
          review:malId?`https://myanimelist.net/anime/${malId}`:'',
          note:val('my_comments')||'',
          year:null,
          favorite:score!=null&&score>=9,
          pros:[],
          cons:[],
          updatedAt:new Date().toISOString()
        };
        item[cCfg.dur.key]=eps||12;
        if(cCfg.dur2)item[cCfg.dur2.key]=eps||12;
        item[cCfg.person.key]='';

        if(enrich){
          try{
            const aniRes = await queryAniList(title, malId);
            const hit = aniRes[0];
            if(hit){
              item.title = hit.title.english || hit.title.romaji || title;
              item.image = (hit.coverImage && (hit.coverImage.extraLarge || hit.coverImage.large)) || '';
              item.year = (hit.startDate && hit.startDate.year) || null;
              item.genres = (hit.genres || []).map(g => AN[g] || g);
              item[cCfg.person.key] = ((hit.studios || {}).nodes || []).map(s => s.name).join(', ');
              if(hit.episodes) item[cCfg.dur.key] = hit.episodes;
            }
            await sleep(350);
          }catch(e){ilog(`AniList detayı alınamadı (${title})`)}
        }

        existing.add(normTitle(item.title));
        existing.add(normTitle(title));
        added.push(item);
        ilog(`+ Eklendi [${added.length}]: ${item.title}`);
      }
    }else if(user){
      ilog(`${user} kullanıcısının MAL profili çekiliyor...`);
      const jikanUrl=`https://api.jikan.moe/v4/users/${encodeURIComponent(user)}/animelist`;
      let r;
      try{r=await fetch(jikanUrl)}catch{r=await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(jikanUrl)}`)}
      if(!r||!r.ok)throw new Error('MAL kullanıcı listesi alınamadı. Profil gizli olabilir veya Jikan yanıt vermiyor. XML yedek yüklemeyi deneyin.');
      const listData=(await r.json()).data||[];
      for(let i=0;i<listData.length;i++){
        const entry=listData[i],a=entry.anime||{};
        const title=a.title_english||a.title;
        if(!title||existing.has(normTitle(title)))continue;
        const st=mapMalStatus(entry.watching_status);
        const score=entry.score>0?entry.score:(st==='bitirdim'?7:null);
        let item={
          id:(Date.now()+i).toString(36),
          status:st,
          title,
          image:((a.images||{}).jpg||{}).large_image_url||'',
          platform:'Anime',
          genres:(a.genres||[]).map(g=>AN[g.name]||g.name),
          score,
          finished:st==='bitirdim'?new Date().toISOString().slice(0,10):null,
          recommended:score!=null?score>=6:true,
          review:a.url||'',
          note:'',
          year:+(String(a.year||'').slice(0,4))||null,
          favorite:score!=null&&score>=9,
          pros:[],
          cons:[],
          updatedAt:new Date().toISOString()
        };
        item[cCfg.dur.key]=a.episodes||entry.watched_episodes||12;
        item[cCfg.person.key]=(a.studios||[]).map(s=>s.name).join(', ');
        existing.add(normTitle(title));
        added.push(item);
        ilog(`+ Eklendi [${added.length}]: ${title}`);
      }
    }

    if(!added.length){ilog('Eklenecek yeni anime bulunamadı.');return say('Tüm animeler zaten mevcut.')}
    d.games=[...added,...d.games];
    ilog(`${added.length} yeni anime GitHub'a kaydediliyor...`);
    if(await persist('anime')){
      ilog(`BAŞARILI! ${added.length} anime eklendi.`);
      if(cat==='anime')list();
    }
  }catch(err){
    ilog('HATA: '+err.message);
    say('MyAnimeList aktarımı başarısız: '+err.message,1);
  }finally{
    $('#malStartBtn').disabled=false;
  }
};

/* 3. STEAM KÜTÜPHANESİ İÇE AKTARMA */
$('#stStartBtn').onclick=async()=>{
  const apiKey=$('#stKey').value.trim();
  const steamId=$('#stId').value.trim();
  const minHours=parseFloat($('#stMinHours').value)||0;
  const defSt=$('#stStatus').value;
  const rawJson=$('#stRawJson').value.trim();
  const enrich=$('#stEnrich').checked;
  const cCfg=CATS['oyun'];

  if(!rawJson&&(!apiKey||!steamId))return say('Steam API Key + SteamID64 girin veya JSON çıktısını yapıştırın.',1);

  $('#stStartBtn').disabled=true;
  try{
    const d=await ensureLoaded('oyun');
    const existing=new Set(d.games.map(g=>normTitle(g.title)));
    let steamGames=[];

    if(rawJson){
      const parsed=JSON.parse(rawJson);
      steamGames=(parsed.response&&parsed.response.games)||parsed.games||(Array.isArray(parsed)?parsed:[]);
    }else{
      ilog('Steam Web API üzerinden oyun kütüphanesi çekiliyor...');
      const steamUrl=`https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/?key=${encodeURIComponent(apiKey)}&steamid=${encodeURIComponent(steamId)}&include_appinfo=1&include_played_free_games=1&format=json`;
      const proxyUrl=`https://api.allorigins.win/raw?url=${encodeURIComponent(steamUrl)}`;
      const r=await fetch(proxyUrl);
      if(!r.ok)throw new Error('Steam API yanıt vermedi ('+r.status+'). Bağlantıyı tarayıcıda açıp JSON çıktısını kutuya yapıştırmayı deneyin.');
      const j=await r.json();
      steamGames=(j.response&&j.response.games)||[];
    }

    const filtered=steamGames.filter(g=>((g.playtime_forever||0)/60)>=minHours);
    ilog(`Toplam ${steamGames.length} oyundan ${minHours} saat üzeri oynanan ${filtered.length} oyun işleniyor...`);

    const added=[];
    for(let i=0;i<filtered.length;i++){
      const sg=filtered[i];
      const name=sg.name;
      if(!name||existing.has(normTitle(name))){if(name)ilog(`Atlandı (Zaten var): ${name}`);continue}

      const hours=Math.max(1,Math.round((sg.playtime_forever||0)/60));
      let item={
        id:(Date.now()+i).toString(36),
        status:defSt,
        title:name,
        image:sg.appid?`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${sg.appid}/header.jpg`:'',
        platform:'PC (Steam)',
        genres:[],
        score:defSt==='bitirdim'?8:null,
        finished:defSt==='bitirdim'?new Date().toISOString().slice(0,10):null,
        recommended:true,
        review:'',
        note:'',
        year:null,
        favorite:false,
        pros:[],
        cons:[],
        updatedAt:new Date().toISOString()
      };
      item[cCfg.dur.key]=hours;
      item[cCfg.person.key]='';

      if(enrich&&C.rawgKey){
        try{
          const rr=await fetch(`https://api.rawg.io/api/games?key=${C.rawgKey}&search_precise=true&page_size=1&search=${encodeURIComponent(name)}`);
          if(rr.ok){
            const hit=((await rr.json()).results||[])[0];
            if(hit){
              if(hit.background_image)item.image=hit.background_image;
              item.year=+(hit.released||'').slice(0,4)||null;
              item.genres=(hit.genres||[]).map(t=>TR[t.name]||t.name);
            }
          }
          await sleep(200);
        }catch{}
      }

      existing.add(normTitle(name));
      added.push(item);
      ilog(`+ Eklendi [${added.length}]: ${name} (${hours} saat)`);
    }

    if(!added.length){ilog('Eklenecek yeni oyun bulunamadı.');return say('Filtreye uyan tüm oyunlar zaten listede mevcut.')}
    d.games=[...added,...d.games];
    ilog(`${added.length} yeni oyun GitHub'a kaydediliyor...`);
    if(await persist('oyun')){
      ilog(`BAŞARILI! ${added.length} Steam oyunu eklendi.`);
      if(cat==='oyun')list();
    }
  }catch(err){
    ilog('HATA: '+err.message);
    say('Steam aktarımı başarısız: '+err.message,1);
  }finally{
    $('#stStartBtn').disabled=false;
  }
};

