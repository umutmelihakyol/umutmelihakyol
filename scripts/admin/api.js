/* API ARAMALARI: RAWG / TMDB / AniList / Jikan */
const TM='https://api.themoviedb.org/3',TI='https://image.tmdb.org/t/p';
const tmq=(p,x='')=>`${TM}${p}?api_key=${C.tmdbKey}&language=tr-TR${x}`;
const textOnly=value=>String(value||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const uniqueValues=values=>[...new Set((values||[]).filter(Boolean).map(x=>String(x).trim()).filter(Boolean))];
const dateYear=value=>String(value||'').slice(0,4);
const tmdbImage=(path,size='w500')=>path?TI+'/'+size+path:'';
const externalLink=(name,url,type='official',note='')=>{
  try{const parsed=new URL(url);if(parsed.protocol!=='https:')return null;return {name,type,url:parsed.href,note}}catch{return null}
};
async function tmdbJson(path,extra=''){
  const response=await fetch(tmq(path,extra));
  if(!response.ok)throw new Error('TMDB isteği başarısız ('+response.status+'). API anahtarını kontrol et.');
  return response.json();
}
async function queryAniList(searchStr){
  const query=`query ($s: String) {
    Page(page:1,perPage:8) {
      media(search:$s,type:ANIME,isAdult:false,sort:SEARCH_MATCH) {
        id idMal
        title { english romaji native userPreferred }
        description(asHtml:false)
        coverImage { extraLarge large }
        bannerImage
        startDate { year month day }
        endDate { year month day }
        episodes duration season seasonYear format status countryOfOrigin source
        genres averageScore meanScore popularity favourites
        tags { name rank isMediaSpoiler }
        studios(isMain:true) { nodes { name siteUrl } }
        staff(perPage:20,sort:RELEVANCE) { edges { role node { name { full native } siteUrl } } }
        characters(perPage:20,sort:ROLE) { edges { role node { name { full } } voiceActors(language:JAPANESE) { name { full } } } }
        trailer { id site }
        externalLinks { site url type }
        siteUrl
      }
    }
  }`;
  const response=await fetch('https://graphql.anilist.co',{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({query,variables:{s:searchStr}})
  });
  if(!response.ok)throw new Error('AniList HTTP '+response.status);
  const result=await response.json();
  if(result.errors?.length)throw new Error(result.errors[0].message||'AniList sorgusu başarısız.');
  return result.data?.Page?.media||[];
}
function anilistPick(media){
  const title=media.title?.userPreferred||media.title?.english||media.title?.romaji||media.title?.native||'Başlıksız anime';
  const studios=uniqueValues(media.studios?.nodes?.map(x=>x.name));
  const staff=(media.staff?.edges||[]).map(edge=>({name:edge.node?.name?.full||edge.node?.name?.native||'',role:edge.role||''})).filter(x=>x.name);
  const characters=(media.characters?.edges||[]).map(edge=>({
    name:edge.node?.name?.full||'',
    role:edge.role||'',
    voiceActors:uniqueValues((edge.voiceActors||[]).map(person=>person.name?.full))
  })).filter(x=>x.name);
  const sourceLinks=(media.externalLinks||[]).map(link=>externalLink(link.site||'Kaynak',link.url,link.type==='STREAMING'?'store':'other')).filter(Boolean);
  const trailer=media.trailer?.id?(media.trailer.site==='youtube'?'https://www.youtube.com/watch?v='+media.trailer.id:media.trailer.site==='dailymotion'?'https://www.dailymotion.com/video/'+media.trailer.id:''):'';
  const links=[externalLink('AniList sayfası',media.siteUrl,'official'),...sourceLinks,externalLink('Fragman',trailer,'trailer')].filter(Boolean);
  const start=media.startDate?.year?`${media.startDate.year}-${String(media.startDate.month||1).padStart(2,'0')}-${String(media.startDate.day||1).padStart(2,'0')}`:'';
  const finish=media.endDate?.year?`${media.endDate.year}-${String(media.endDate.month||1).padStart(2,'0')}-${String(media.endDate.day||1).padStart(2,'0')}`:'';
  const image=media.coverImage?.extraLarge||media.coverImage?.large||media.bannerImage||'';
  return {
    title,image,year:dateYear(start),
    genres:uniqueValues(media.genres).map(g=>AN[g]||g),
    person:studios.join(', '),
    dur:media.episodes||'',
    externalMetadata:{
      provider:'anilist',id:media.id,malId:media.idMal||null,
      originalTitle:media.title?.native||media.title?.romaji||'',
      synopsis:media.description||'',banner:media.bannerImage||'',
      startDate:start,endDate:finish,format:media.format||'',status:media.status||'',
      season:media.season||'',seasonYear:media.seasonYear||null,
      episodes:media.episodes||null,runtime:media.duration||null,
      genres:uniqueValues(media.genres),tags:(media.tags||[]).filter(t=>!t.isMediaSpoiler).map(t=>t.name),
      studio:studios,staff,characters,
      countryOfOrigin:media.countryOfOrigin||'',sourceMaterial:media.source||'',
      ratings:{anilist:media.averageScore==null?null:media.averageScore/10,meanScore:media.meanScore||null,popularity:media.popularity||null,favourites:media.favourites||null},
      trailer,siteUrl:media.siteUrl||'',links
    },
    links
  };
}
function jikanPick(media,detail){
  const x=detail||media;
  const title=x.title_english||x.title||media.title_english||media.title||'Başlıksız anime';
  const images=x.images?.jpg||media.images?.jpg||{};
  const image=images.large_image_url||images.image_url||'';
  const aired=x.aired?.from||media.aired?.from||'';
  const studios=uniqueValues((x.studios||media.studios||[]).map(s=>s.name));
  const staff=(x.staff||[]).map(person=>({name:person.person?.name||person.name||'',role:person.positions?.join(', ')||person.position||''})).filter(p=>p.name);
  const characters=(x.characters||[]).slice(0,30).map(row=>({
    name:row.character?.name||'',
    role:row.role||'',
    voiceActors:uniqueValues((row.voice_actors||[]).map(person=>person.person?.name))
  })).filter(p=>p.name);
  const links=[
    externalLink('MyAnimeList sayfası',x.url||media.url,'official'),
    ...((x.streaming||[]).map(s=>externalLink(s.name||'İzleme bağlantısı',s.url,'store')).filter(Boolean))
  ].filter(Boolean);
  const trailer=x.trailer?.url||'';
  if(trailer)links.push(externalLink('Fragman',trailer,'trailer'));
  return {
    title,image,year:dateYear(aired),genres:uniqueValues((x.genres||media.genres||[]).map(g=>g.name)).map(g=>AN[g]||g),
    person:studios.join(', '),dur:x.episodes??media.episodes??'',
    externalMetadata:{
      provider:'jikan',id:x.mal_id||media.mal_id||null,
      synopsis:x.synopsis||'',background:x.background||'',
      startDate:aired,endDate:x.aired?.to||'',
      format:x.type||'',status:x.status||'',season:x.season||'',seasonYear:x.year||null,
      episodes:x.episodes||null,runtime:x.duration||'',
      genres:(x.genres||media.genres||[]).map(g=>g.name),
      themes:(x.themes||[]).map(g=>g.name),demographics:(x.demographics||[]).map(g=>g.name),
      studio:studios,producers:(x.producers||[]).map(g=>g.name),licensors:(x.licensors||[]).map(g=>g.name),
      staff,characters,
      sourceMaterial:x.source||'',countryOfOrigin:x.source||'',
      ratings:{myanimelist:x.score||null,scoredBy:x.scored_by||null,rank:x.rank||null,popularity:x.popularity||null},
      trailer,siteUrl:x.url||'',links
    },
    links
  };
}
async function jikanRequest(url){
  try{
    const direct=await fetch(url);
    if(direct.ok)return direct.json();
    if(direct.status!==429&&direct.status<500)throw new Error('Jikan HTTP '+direct.status);
  }catch(error){
    if(error instanceof TypeError) {
      const proxy=await fetch('https://api.allorigins.win/raw?url='+encodeURIComponent(url));
      if(proxy.ok)return proxy.json();
    }else if(!String(error.message||'').includes('Jikan HTTP'))throw error;
  }
  throw new Error('Jikan isteği başarısız. Kısa süre sonra tekrar dene.');
}
async function fetchJikanDetail(malId){
  const base=`https://api.jikan.moe/v4/anime/${malId}`;
  const [full,characters,staff]=await Promise.all([
    jikanRequest(base+'/full'),
    jikanRequest(base+'/characters').catch(()=>({data:[]})),
    jikanRequest(base+'/staff').catch(()=>({data:[]}))
  ]);
  return {...(full.data||{}),characters:characters.data||[],staff:staff.data||[]};
}
function tmdbPick(detail,kind,watchData){
  const movie=kind==='movie';
  const credits=detail.credits||detail.aggregate_credits||{};
  const cast=(credits.cast||[]).slice(0,30).map(person=>({
    name:person.name,character:person.character||(person.roles||[]).map(r=>r.character).filter(Boolean).join(', '),
    profile:tmdbImage(person.profile_path,'w185')
  })).filter(person=>person.name);
  const crew=credits.crew||[];
  const directors=movie?crew.filter(p=>p.job==='Director').map(p=>p.name):(detail.created_by||[]).map(p=>p.name);
  const writers=movie?crew.filter(p=>['Writer','Screenplay','Story'].includes(p.job)).map(p=>p.name):
    crew.filter(p=>(p.jobs||[]).some(j=>/writer|screenplay|story/i.test(j.job))).map(p=>p.name);
  const companies=uniqueValues((detail.production_companies||[]).map(p=>p.name));
  const networks=uniqueValues((detail.networks||[]).map(p=>p.name));
  const seasons=(detail.seasons||[]).filter(s=>Number(s.season_number)>0).map(s=>({
    number:s.season_number,name:s.name,airDate:s.air_date||'',episodes:s.episode_count||0,
    poster:tmdbImage(s.poster_path,'w342'),overview:s.overview||''
  }));
  const images=detail.images||{};
  const posters=(images.posters||[]).slice(0,12).map(x=>tmdbImage(x.file_path,'w500'));
  const backdrops=(images.backdrops||[]).slice(0,12).map(x=>tmdbImage(x.file_path,'w1280'));
  const logos=(images.logos||[]).slice(0,6).map(x=>tmdbImage(x.file_path,'w500'));
  const videos=(detail.videos?.results||[]).map(v=>({name:v.name,site:v.site,key:v.key,type:v.type,official:v.official}));
  const bestTrailer=videos.find(v=>v.site==='YouTube'&&v.type==='Trailer'&&v.official)||videos.find(v=>v.site==='YouTube'&&v.type==='Trailer')||videos.find(v=>v.site==='YouTube');
  const trailer=bestTrailer?.key?'https://www.youtube.com/watch?v='+bestTrailer.key:'';
  const region=watchData?.results?.TR||watchData?.results?.US||{};
  const providers=uniqueValues([...(region.flatrate||[]),...(region.free||[]),...(region.ads||[]),...(region.rent||[]),...(region.buy||[])].map(p=>p.provider_name));
  const providerLink=region.link||'';
  const releaseRegions=detail.release_dates?.results||[];
  const certification=movie
    ?releaseRegions.filter(r=>['TR','US'].includes(r.iso_3166_1)).flatMap(r=>r.release_dates||[]).map(r=>r.certification).find(Boolean)||''
    :(detail.content_ratings?.results||[]).filter(r=>['TR','US'].includes(r.iso_3166_1)).map(r=>r.rating).find(Boolean)||'';
  const start=movie?detail.release_date||'':detail.first_air_date||'';
  const image=tmdbImage(detail.poster_path,'w500')||tmdbImage(detail.backdrop_path,'w780');
  const links=[
    externalLink('TMDB sayfası',`https://www.themoviedb.org/${kind}/${detail.id}`,'official'),
    externalLink('Resmî site',detail.homepage,'official'),
    externalLink('Fragman',trailer,'trailer'),
    externalLink('Nerede izlenir?',providerLink,'store')
  ].filter(Boolean);
  return {
    title:detail.title||detail.name||'',image,year:dateYear(start),
    genres:uniqueValues((detail.genres||[]).map(g=>g.name)),
    person:movie?uniqueValues(directors).join(', '):uniqueValues(detail.created_by?.map(p=>p.name)).join(', '),
    dur:movie?(detail.runtime||''):(detail.number_of_seasons||seasons.length||''),
    dur2:movie?'':(detail.number_of_episodes||''),
    platform:providers.join(', '),
    externalMetadata:{
      provider:'tmdb',id:detail.id,kind,
      originalTitle:detail.original_title||detail.original_name||'',
      synopsis:detail.overview||'',tagline:detail.tagline||'',
      poster:image,backdrop:tmdbImage(detail.backdrop_path,'w1280'),
      posters,backdrops,logos,videos,
      releaseDate:start,endDate:detail.last_air_date||'',
      runtime:detail.runtime||detail.episode_run_time?.[0]||null,
      genres:uniqueValues((detail.genres||[]).map(g=>g.name)),
      director:uniqueValues(directors),writers:uniqueValues(writers),cast,
      creators:uniqueValues((detail.created_by||[]).map(p=>p.name)),
      productionCompanies:companies,networks,
      productionCountries:(detail.production_countries||[]).map(x=>x.name),
      spokenLanguages:(detail.spoken_languages||[]).map(x=>x.english_name||x.name),
      originalLanguage:detail.original_language||'',certification,
      seasons,seasonCount:detail.number_of_seasons||seasons.length||0,
      episodes:detail.number_of_episodes||null,
      keywords:(detail.keywords?.keywords||detail.keywords?.results||[]).map(x=>x.name),
      externalIds:detail.external_ids||{},homepage:detail.homepage||'',
      ratings:{tmdb:detail.vote_average??null,voteCount:detail.vote_count??null},
      watchProviders:providers,watchRegion:providerLink?'TR':'',
      trailer,links
    },
    links
  };
}
const SEARCH={
  async oyun(q){
    if(!C.rawgKey)throw new Error('config.js içindeki rawgKey alanı boş.');
    const response=await fetch(`https://api.rawg.io/api/games?key=${C.rawgKey}&search_precise=true&page_size=8&search=${encodeURIComponent(q)}`);
    if(!response.ok)throw new Error('RAWG anahtarını kontrol et ('+response.status+').');
    const results=(await response.json()).results||[];
    return results.map(x=>({
      name:x.name,img:x.background_image,year:dateYear(x.released),
      async pick(){
        const [detail,screenshots,videos]=await Promise.all([
          fetch(`https://api.rawg.io/api/games/${x.id}?key=${C.rawgKey}`).then(r=>{if(!r.ok)throw new Error('RAWG ayrıntı hatası '+r.status);return r.json()}),
          fetch(`https://api.rawg.io/api/games/${x.id}/screenshots?key=${C.rawgKey}`).then(r=>r.ok?r.json():{results:[]}).catch(()=>({results:[]})),
          fetch(`https://api.rawg.io/api/games/${x.id}/movies?key=${C.rawgKey}`).then(r=>r.ok?r.json():{results:[]}).catch(()=>({results:[]}))
        ]);
        const developers=uniqueValues((detail.developers||[]).map(v=>v.name));
        const publishers=uniqueValues((detail.publishers||[]).map(v=>v.name));
        const platforms=uniqueValues((detail.platforms||[]).map(v=>v.platform?.name));
        const storeLinks=(detail.stores||[]).map(v=>externalLink(v.store?.name||'Mağaza',v.url,'store')).filter(Boolean);
        const links=[
          externalLink('RAWG sayfası',detail.slug?`https://rawg.io/games/${detail.slug}`:'','official'),
          externalLink('Resmî site',detail.website,'official'),
          externalLink('Reddit topluluğu',detail.reddit_url,'community')
        ].filter(Boolean).concat(storeLinks);
        const trailer=(videos.results||[]).map(v=>v.data?.max||v.data?.['480']||'').find(Boolean)||'';
        if(trailer)links.push(externalLink('Fragman',trailer,'trailer'));
        const screenshotUrls=(screenshots.results||[]).map(v=>v.image).filter(Boolean);
        const release=detail.released||x.released||'';
        const image=detail.background_image||x.background_image||'';
        return {
          title:detail.name||x.name,image,year:dateYear(release),genres:uniqueValues((detail.genres||[]).map(v=>TR[v.name]||v.name)).join(', '),
          platform:platforms.join(', '),person:developers.join(', '),
          // Oynama saati kişisel veridir; RAWG "playtime" değerini bu alana yazmıyoruz.
          dur:'',
          externalMetadata:{
            provider:'rawg',id:detail.id,slug:detail.slug||'',
            synopsis:detail.description_raw||textOnly(detail.description)||'',
            website:detail.website||'',released:release,updated:detail.updated||'',
            background:image,backgroundAdditional:detail.background_image_additional||'',
            screenshots:screenshotUrls,
            trailers:videos.results||[],
            developers,publishers,platforms,
            genres:(detail.genres||[]).map(v=>v.name),
            tags:(detail.tags||[]).map(v=>typeof v==='string'?v:v.name).filter(Boolean).slice(0,40),
            stores:(detail.stores||[]).map(v=>({name:v.store?.name||'',url:v.url||''})).filter(v=>v.url),
            esrb:detail.esrb_rating?.name||'',
            gameModes:(detail.tags||[]).filter(v=>/singleplayer|multiplayer|co.?op/i.test(v.name||'')).map(v=>v.name),
            ratings:{rawg:detail.rating??null,rawgCount:detail.ratings_count??null,metacritic:detail.metacritic??null},
            achievements:detail.achievements_count??null,redditUrl:detail.reddit_url||'',
            links
          },
          links
        };
      }
    }));
  },
  async tmdb(kind,q){
    if(!C.tmdbKey)throw new Error('config.js içindeki tmdbKey alanı boş.');
    const results=(await tmdbJson('/search/'+kind,'&query='+encodeURIComponent(q)+'&include_adult=false')).results||[];
    return results.slice(0,8).map(x=>({
      name:x.title||x.name,img:tmdbImage(x.backdrop_path,'w780')||tmdbImage(x.poster_path,'w500'),
      year:dateYear(x.release_date||x.first_air_date),
      async pick(){
        const append=kind==='movie'
          ?'credits,videos,images,release_dates,external_ids,keywords'
          :'aggregate_credits,videos,images,content_ratings,external_ids,keywords';
        const [detail,watch]=await Promise.all([
          tmdbJson('/'+kind+'/'+x.id,'&append_to_response='+append+'&include_image_language=tr,en,null'),
          tmdbJson('/'+kind+'/'+x.id+'/watch/providers').catch(()=>({results:{}}))
        ]);
        return tmdbPick(detail,kind,watch);
      }
    }));
  },
  async anime(q){
    try{
      const media=await queryAniList(q);
      if(media.length)return media.map(x=>({
        name:x.title?.userPreferred||x.title?.english||x.title?.romaji||x.title?.native||'Anime',
        img:x.coverImage?.large||x.coverImage?.extraLarge||x.bannerImage||'',
        year:String(x.startDate?.year||''),
        async pick(){return anilistPick(x)}
      }));
    }catch(e){console.warn('AniList unavailable, trying Jikan.',e)}
    const listResponse=await jikanRequest(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=8&sfw=true`);
    const list=listResponse.data||[];
    return list.map(x=>({
      name:x.title_english||x.title,img:x.images?.jpg?.large_image_url||x.images?.jpg?.image_url||'',year:String(x.year||(x.aired?.from||'').slice(0,4)||''),
      async pick(){const detail=await fetchJikanDetail(x.mal_id);return jikanPick(x,detail)}
    }));
  }
};
const search=q=>cat==='oyun'?SEARCH.oyun(q):cat==='film'?SEARCH.tmdb('movie',q):cat==='dizi'?SEARCH.tmdb('tv',q):SEARCH.anime(q);
function applyPick(p){
  const set=(i,v)=>{if(v!==undefined&&$('#'+i))$('#'+i).value=v??''};
  set('title',p.title);set('image',p.image);set('year',p.year);
  set('genres',Array.isArray(p.genres)?p.genres.join(', '):p.genres);
  set('person',p.person);
  set('platform',p.platform||'');
  set('dur',p.dur??'');
  set('dur2',p.dur2??'');
  set('trackingSeason','');set('trackingEpisode','');set('trackingWatched','');
  set('status','bitirdim');set('score','');set('finished','');set('hours','');
  if($('#rec'))$('#rec').value='';
  if($('#fav'))$('#fav').value='0';
  set('apiMetadataJson',JSON.stringify(p.externalMetadata||{},null,2));
  $('#imgPrev').src=p.image||defaultSvg;
  const notice=$('#apiImportNotice');
  if(notice){
    const provider={rawg:'RAWG',tmdb:'TMDB',anilist:'AniList',jikan:'MyAnimeList / Jikan'}[p.externalMetadata?.provider]||'API';
    notice.hidden=false;
    notice.textContent=`${provider} içerik bilgilerini otomatik doldurdu. Sadece ${cfg().dateForm.toLocaleLowerCase('tr-TR')} ve kişisel puanını gir. Oyunlarda oynama süresi kişisel bilgidir ve boş bırakılabilir.`;
  }
}
let results=[];
$('#go').onclick=async()=>{
  const q=$('#s').value.trim();if(!q)return;
  $('#res').textContent='Aranıyor…';
  try{
    results=await search(q);
    $('#res').innerHTML=results.map((x,i)=>`<button data-i="${i}">${x.img?`<img src="${esc(x.img)}" alt="">`:''}<span>${esc(x.name)}<br><small>${esc(x.year)}</small></span><b>Seç →</b></button>`).join('')||'Sonuç yok.';
  }catch(e){$('#res').textContent='Arama başarısız: '+e.message}
};
$('#s').addEventListener('keydown',e=>{if(e.key==='Enter')$('#go').click()});
$('#res').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const result=results[Number(b.dataset.i)];
  if(!result)return;
  b.disabled=true;
  try{applyPick(await result.pick());say('API bilgileri hazır. Sadece tarihini ve kişisel puanını girip kaydet.');$('#ft').scrollIntoView({behavior:'smooth'})}
  catch(err){b.disabled=false;say('Bilgiler alınamadı: '+err.message,1)}
};


