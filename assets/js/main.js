import{all,list,find,search}from"./core/catalog.js";
import{getStore,getLibrary,getEntry,updateEntry,removeEntry,recent,profile,createCollection,deleteCollection,addCollectionItem,exportData,importData}from"./core/storage.js";
import{card,cards,statusOptions}from"./core/render.js";
import{ $, $$,esc,title,poster,year,LABELS,TYPES,toast,download }from"./core/utils.js";
const page=document.body.dataset.page;
function safeSiteHref(value){
 const href=String(value||"").trim();
 if(!href||/^(javascript|data|vbscript):/i.test(href)||href.startsWith("//"))return "#";
 return href;
}
function shell(){
 let theme="dark",savedTheme="";
 try{savedTheme=localStorage.getItem("kayit-defteri-theme")||"";theme=savedTheme||"dark"}catch{}
 document.documentElement.dataset.theme=theme;
 $("[data-theme-toggle]").forEach(b=>b.addEventListener("click",()=>{theme=theme==="dark"?"light":"dark";document.documentElement.dataset.theme=theme;try{localStorage.setItem("kayit-defteri-theme",theme)}catch{}}));
 const menu=$("[data-menu-toggle]"),nav=$("[data-site-nav]");
 if(menu&&nav)menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(open));nav.classList.toggle("is-open",open);});
 $("[data-year]").forEach(n=>n.textContent=new Date().getFullYear());
 if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
 fetch("data/settings.json").then(r=>r.json()).then(s=>{
  if(s.accent)document.documentElement.style.setProperty("--accent",s.accent);
  if(!savedTheme&&["dark","light"].includes(s.defaultTheme)){theme=s.defaultTheme;document.documentElement.dataset.theme=theme;}
  if(s.siteName){
   $(".brand-name").forEach(n=>{n.textContent=s.siteName;});
   document.title=document.title.replace("Kayıt Defteri",s.siteName);
  }
  if(Array.isArray(s.navigation)&&nav){
   nav.innerHTML=s.navigation.filter(item=>item.visible!==false&&item.label&&item.href).map(item=>{
    const href=safeSiteHref(item.href),external=/^https?:\/\//i.test(href);
    return '<a href="'+esc(href)+'"'+(external?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(item.label)+'</a>';
   }).join("");
  }
  if(s.footerText)$(".site-footer .footer-main p").forEach(n=>n.textContent=s.footerText);
  const hero=s.homeHero||{};
  const eyebrow=$(".hero .eyebrow"),heading=$(".hero h1"),description=$(".hero-lede"),button=$(".hero-actions .button-primary"),note=$(".hero-note");
  if(eyebrow&&hero.eyebrow)eyebrow.innerHTML='<span class="eyebrow-line"></span> '+esc(hero.eyebrow);
  if(heading&&(hero.titleLine1||hero.titleLine2||hero.emphasis)){
   heading.innerHTML=esc(hero.titleLine1||"")+"<br>"+esc(hero.titleLine2||"")+" <em>"+esc(hero.emphasis||"")+"</em> "+esc(hero.suffix||"");
  }
  if(description&&hero.description)description.textContent=hero.description;
  if(button){
   if(hero.buttonLabel)button.firstChild.textContent=hero.buttonLabel+" ";
   if(hero.buttonHref)button.href=safeSiteHref(hero.buttonHref);
  }
  if(note&&hero.note)note.textContent=hero.note;
 }).catch(()=>{});
}
async function home(){
 const data=await all(),root=$("[data-home-sections]"),config=await fetch("data/homepage.json").then(r=>r.json()).catch(()=>({sections:[]}));
 root.innerHTML=(config.sections||[]).filter(s=>s.visible!==false).map(s=>{const a=(data[s.type]||[]).slice(0,Number(s.limit)||6);return `<section class="home-shelf"><div class="section-top"><div><p class="eyebrow">${esc(LABELS[s.type]||"KATALOG")}</p><h2>${esc(s.title||"Koleksiyon")}</h2></div><a class="inline-link" href="${s.type}.html">Tümünü gör ↗</a></div>${a.length?`<div class="media-grid media-grid-home">${a.map(x=>card(x,s.type)).join("")}</div>`:'<div class="shelf-empty"><span>＋</span><div><strong>Bu raf henüz boş.</strong><p>Yönetim panelinden içerik eklediğinde burada görünecek.</p></div></div>'}</section>`;}).join("");
 const cont=$("[data-continue]"),entries=Object.values(getLibrary()).filter(e=>["Oynuyorum","Tekrar oynuyorum","İzliyorum"].includes(e.status)),html=[];
 for(const e of entries.slice(0,6)){const i=await find(e.type,e.itemId);if(i)html.push(card(i,e.type));}
 if(cont)cont.innerHTML=html.length?html.join(""):'<div class="shelf-empty"><span>◷</span><div><strong>Kaldığın yer burada görünecek.</strong><p>Takip durumlarını güncellediğinde devam listen oluşur.</p></div></div>';
}
async function catalogPage(){
 const type=document.body.dataset.catalog,items=await list(type),grid=$("[data-catalog-grid]");
 const genres=[...new Set(items.flatMap(x=>x.genres||[]))].sort((a,b)=>a.localeCompare(b,"tr")),years=[...new Set(items.map(year).filter(Boolean))].sort().reverse();
 $("[data-catalog-genre]").innerHTML='<option value="">Tüm türler</option>'+genres.map(x=>`<option>${esc(x)}</option>`).join("");
 $("[data-catalog-year]").innerHTML='<option value="">Tüm yıllar</option>'+years.map(x=>`<option>${x}</option>`).join("");
 const update=()=>{let a=items.filter(x=>[x.title,x.originalTitle,x.description,...(x.genres||[])].filter(Boolean).join(" ").toLocaleLowerCase("tr").includes($("[data-catalog-search]").value.toLocaleLowerCase("tr")));
 const g=$("[data-catalog-genre]").value,y=$("[data-catalog-year]").value,s=$("[data-catalog-sort]").value;
 if(g)a=a.filter(x=>(x.genres||[]).includes(g));if(y)a=a.filter(x=>year(x)===y);
 a.sort((x,z)=>s==="newest"?String(z.releaseDate||"").localeCompare(String(x.releaseDate||"")):s==="rating"?Number(z.ratings?.tmdb||z.ratings?.anilist||z.userScore||0)-Number(x.ratings?.tmdb||x.ratings?.anilist||x.userScore||0):title(x).localeCompare(title(z),"tr"));
 $("[data-catalog-count]").textContent=a.length+" KAYIT";cards(grid,a,type);};
 ["[data-catalog-search]","[data-catalog-genre]","[data-catalog-year]","[data-catalog-sort]"].forEach(s=>$(s).addEventListener("input",update));
 $("[data-catalog-controls]")?.addEventListener("submit",event=>{event.preventDefault();update();});update();
}
async function searchPage(){
 const q=new URLSearchParams(location.search).get("q")||"";$("[data-search-query]").value=q;
 const run=async()=>{const a=await search($("[data-search-query]").value,$("[data-search-type]").value);$("[data-search-count]").textContent=a.length+" sonuç";$("[data-search-results]").innerHTML=a.length?a.map(x=>card(x,x._type)).join(""):'<div class="empty-box"><h3>Sonuç bulunamadı.</h3><p>Arama kelimesini değiştir veya kategori filtresini kaldır.</p></div>';};
 $("[data-search-query]").addEventListener("input",run);$("[data-search-type]").addEventListener("change",run);
 $("[data-global-search]")?.addEventListener("submit",event=>{event.preventDefault();run();});await run();
}
async function detail(){
 const params=new URLSearchParams(location.search),type=params.get("type"),id=params.get("id"),root=$("[data-detail]");
 if(!TYPES.includes(type)||!id){root.innerHTML='<div class="empty-box"><h3>İçerik bağlantısı geçersiz.</h3><a href="explore.html">Keşfe dön</a></div>';return;}
 let item=await find(type,id);
 if(!item){
  try{
   const response=await fetch("https://raw.githubusercontent.com/umutmelihakyol/umutmelihakyol/main/data/"+type+".json?refresh="+Date.now());
   if(response.ok){const catalog=await response.json();item=(catalog.items||[]).find(record=>record.id===id)||null;}
  }catch{}
 }
 if(!item){root.innerHTML='<div class="empty-box"><h3>İçerik bulunamadı.</h3><a href="explore.html">Keşfe dön</a></div>';return;}
 recent(type,item);
 const entry=getEntry(type,id),img=poster(item);
 document.title=title(item)+" — Kayıt Defteri";
 const asList=value=>{
  if(value==null)return "";
  if(Array.isArray(value))return value.map(v=>typeof v==="string"?v:v?.name?(v.voiceActors?.length?v.name+" (Seslendiren: "+v.voiceActors.join(", ")+")":v.character?v.name+" — "+v.character:v.name):v?.full||"").filter(Boolean).join(" · ");
  return String(value);
 };
 const metadata=[
  ["Geliştirici",item.developer],["Yayıncı",item.publisher],["Yapım stüdyosu",item.studio||item.studios||item.productionCompanies],
  ["Yönetmen",item.director],["Yaratıcılar",item.creators],
  ["Oyuncular",(item.cast||[]).map(person=>typeof person==="string"?person:[person.name,person.character].filter(Boolean).join(" — "))],
  ["Senaryo",item.writers],["Platformlar",item.platforms],["Oyun modları",item.gameModes],
  ["Oyuncu bakış açıları",item.playerPerspectives],["Temalar",item.themes],["Oyun motoru",item.gameEngines],
  ["Ülkeler",item.productionCountries||item.countryOfOrigin],["Orijinal dil",item.originalLanguage],
  ["Yaş sınıflandırması",item.certification],["Sezon sayısı",item.seasonCount],
  ["Bölüm sayısı",item.episodes],["Bölüm süresi",item.runtime?item.runtime+" dakika":""],["Yayın ağı",item.networks]
 ].map(([label,value])=>[label,asList(value)]).filter(([,value])=>value);
 const sourceName={igdb:"IGDB",tmdb:"TMDB",anilist:"AniList"}[item.source?.provider]||"Katalog";
 let trackingDatesTouched=false;
 const automaticStatus=()=>{
  const started=$("[data-start]",root)?.value||"",completed=$("[data-end]",root)?.value||"";
  if(!trackingDatesTouched&&!started&&!completed&&entry.status)return entry.status;
  if(type==="games")return completed?"Tamamladım":started?"Oynuyorum":"Oynamak istiyorum";
  if(type==="movies")return completed?"İzledim":started?"İzliyorum":"İzlemek istiyorum";
  return completed?"Tamamladım":started?"İzliyorum":"İzlemek istiyorum";
 };
 const statusMarkup=status=>type==="games"
  ? status==="Tamamladım"?"Tamamlandı":status==="Oynuyorum"?"Oynanıyor":"Listemde"
  : type==="movies"
   ? status==="İzledim"?"İzlendi":status==="İzliyorum"?"İzleniyor":"Listemde"
   : status==="Tamamladım"?"Tamamlandı":status==="İzliyorum"?"İzleniyor":"Listemde";
 const facts='<div class="detail-facts"><span>'+esc(year(item)||"Yıl belirtilmedi")+'</span>'+
  (item.runtime?'<span>'+esc(String(item.runtime))+' dk</span>':"")+
  (item.platforms?.length?'<span>'+esc(item.platforms.join(" · "))+'</span>':"")+'</div>';
 const chips='<div class="chip-row">'+(item.genres||[]).map(genre=>'<span class="chip">'+esc(genre)+'</span>').join("")+'</div>';
 const ratings='<div class="rating-row">'+Object.entries(item.ratings||{}).filter(([,value])=>value!=null).map(([key,value])=>'<span><b>'+esc(value)+'</b><small>'+esc(key.toUpperCase())+'</small></span>').join("")+'</div>';
 const cover=img?'<img src="'+esc(img)+'" alt="'+esc(title(item))+' posteri">':'<div class="poster-placeholder poster-'+type+'"><span>'+esc(title(item).slice(0,1))+'</span></div>';
 const backdropStyle=item.backdrop?'style="--detail-backdrop:url('+esc(item.backdrop)+')"' : "";
 const metaHtml=metadata.length?'<section class="detail-metadata"><div class="detail-metadata-heading"><p class="eyebrow">KAYNAK BİLGİLERİ</p><span>API VERİSİ</span></div><div class="detail-meta-grid">'+metadata.map(([label,value])=>'<div class="detail-meta-item"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join("")+'</div></section>':"";
 root.innerHTML=
  '<section class="detail-hero" '+backdropStyle+'>'+
   '<div class="detail-cover">'+cover+'</div>'+
   '<div class="detail-info"><p class="eyebrow">'+esc(LABELS[type].toLocaleUpperCase("tr"))+' / ARŞİV KAYDI</p>'+
    '<h1>'+esc(title(item))+'</h1>'+
    (item.originalTitle&&item.originalTitle!==title(item)?'<p class="detail-original">'+esc(item.originalTitle)+'</p>':"")+
    facts+chips+
    '<p class="detail-description">'+esc(item.description||"Bu içerik için kaynak açıklaması bulunamadı.")+'</p>'+
    ratings+
    '<div class="detail-source-line">Bilgiler otomatik alındı · '+esc(sourceName)+(item.officialWebsite?' · <a href="'+esc(item.officialWebsite)+'" target="_blank" rel="noopener noreferrer">Resmî site ↗</a>':"")+(item.sourceUrl?' · <a href="'+esc(item.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Kaynak sayfası ↗</a>':"")+'</div>'+
   '</div></section>'+metaHtml+
  '<section class="tracking-panel tracking-panel-simple">'+
   '<div class="tracking-heading"><div><p class="eyebrow">SANA KALAN TEK KISIM</p><h2>Kişisel takip.</h2><p class="tracking-subtitle">İçerik bilgileri otomatik geldi. Yalnızca tarihlerini ve kendi puanını gir.</p></div>'+
    '<span class="tracking-auto-status" data-auto-status>'+esc(statusMarkup(entry.status||""))+'</span></div>'+
   '<div class="tracking-grid tracking-grid-simple">'+
    '<label class="field"><span>'+(type==="games"?"Oynamaya başlama tarihi":"İzlemeye başlama tarihi")+'</span><input type="date" data-start value="'+esc(entry.startedAt||"")+'"></label>'+
    '<label class="field"><span>Bitirme / tamamlama tarihi</span><input type="date" data-end value="'+esc(entry.completedAt||"")+'"></label>'+
    '<label class="field"><span>Kişisel puanın (0–10)</span><input type="number" min="0" max="10" step=".5" data-rating value="'+(entry.rating??"")+'" placeholder="Örn. 8.5"></label>'+
   '</div>'+
   '<div class="tracking-actions"><button class="button button-primary" data-save>Takibi kaydet</button><button class="button button-quiet" data-remove>Arşivimden kaldır</button></div>'+
   '<p class="tracking-auto-note">Durum, başlangıç ve bitirme tarihine göre otomatik güncellenir. Tarihler boş bırakılırsa kayıt yalnızca katalogda kalır.</p>'+
  '</section>';
 const refreshStatus=()=>{$("[data-auto-status]",root).textContent=statusMarkup(automaticStatus());};
 ["[data-start]","[data-end]"].forEach(selector=>$(selector,root).addEventListener("input",()=>{trackingDatesTouched=true;refreshStatus();}));
 refreshStatus();
 $("[data-save]",root).addEventListener("click",()=>{
  const startedAt=$("[data-start]",root).value,completedAt=$("[data-end]",root).value,ratingValue=$("[data-rating]",root).value;
  if(startedAt&&completedAt&&completedAt<startedAt){toast("Bitirme tarihi başlangıç tarihinden önce olamaz.","error");return;}
  if(ratingValue!==""&&(Number(ratingValue)<0||Number(ratingValue)>10)){toast("Puan 0 ile 10 arasında olmalı.","error");return;}
  updateEntry(type,item,{status:automaticStatus(),rating:ratingValue===""?null:Number(ratingValue),startedAt,completedAt});
  toast("Tarihlerin ve kişisel puanın kaydedildi.","success");
 });
 $("[data-remove]",root).addEventListener("click",()=>{
  if(confirm("Bu içeriğin kişisel takip kaydını kaldırmak istiyor musun?")){
   removeEntry(type,id);toast("Kişisel takip kaydı kaldırıldı.");location.reload();
  }
 });
}
async function profilePage(){
 const s=getStore(),f=$("[data-profile-form]");f.elements.displayName.value=s.profile.displayName||"";f.elements.bio.value=s.profile.bio||"";
 f.addEventListener("submit",ev=>{ev.preventDefault();profile({displayName:f.elements.displayName.value,bio:f.elements.bio.value});toast("Profil kaydedildi.");});
 $("[data-export]").addEventListener("click",()=>download("kayit-defteri-yedek.json",exportData()));
 $("[data-import-file]").addEventListener("change",async ev=>{const file=ev.target.files?.[0];if(!file)return;try{importData(await file.text());toast("Yedek yüklendi.");location.reload();}catch(e){toast(e.message,"error");}});
 const out=[];for(const e of Object.values(s.library)){const item=await find(e.type,e.itemId);if(item)out.push(card(item,e.type));}
 $("[data-profile-library]").innerHTML=out.length?out.join(""):'<div class="empty-box"><h3>Arşivin henüz boş.</h3><p>İçerik detaylarından durum, puan ve not ekleyebilirsin.</p></div>';
}
async function stats(){
 const e=Object.values(getLibrary()),g=t=>e.filter(x=>x.type===t),games=g("games"),movies=g("movies"),series=g("series"),anime=g("anime"),rated=e.filter(x=>x.rating!=null);
 const s={"Tamamlanan oyun":games.filter(x=>x.status==="Tamamladım").length,"İzlenen film":movies.filter(x=>x.status==="İzledim").length,"Tamamlanan dizi":series.filter(x=>x.status==="Tamamladım").length,"Tamamlanan anime":anime.filter(x=>x.status==="Tamamladım").length,"Oynama süresi":games.reduce((n,x)=>n+(x.minutesPlayed||0),0)?(games.reduce((n,x)=>n+(x.minutesPlayed||0),0)/60).toFixed(1)+" saat":"—","İzlenen bölüm":[...series,...anime].reduce((n,x)=>n+(x.episodesWatched||0),0),"Ortalama puan":rated.length?(rated.reduce((n,x)=>n+x.rating,0)/rated.length).toFixed(1):"—"};
 $("[data-stats-grid]").innerHTML=Object.entries(s).map(([k,v])=>`<div class="stat-card"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("");
 const map={};for(const x of e){const item=await find(x.type,x.itemId);(item?.genres||[]).forEach(v=>map[v]=(map[v]||0)+1);}
 const a=Object.entries(map).sort((x,y)=>y[1]-x[1]).slice(0,8),max=a[0]?.[1]||1;$("[data-genre-stats]").innerHTML=a.length?a.map(([n,v])=>`<div class="bar-row"><span>${esc(n)}</span><div><i style="width:${v/max*100}%"></i></div><b>${v}</b></div>`).join(""):'<p class="muted">Tür istatistikleri için arşivine içerik ekle.</p>';
}
async function collections(){
 const root=$("[data-collections]"),form=$("[data-collection-form]");
 async function render(){const a=getStore().collections;root.innerHTML=a.length?a.map(c=>`<article class="collection-card"><div class="collection-card-top"><span>KOLEKSİYON / ${c.items?.length||0}</span><button class="icon-button" data-delete-collection="${esc(c.id)}">×</button></div><h3>${esc(c.name)}</h3><p>${esc(c.description||"Açıklama yok.")}</p><small>${esc((c.items||[]).map(x=>x.itemId).join(" · ")||"İçerik eklenmedi")}</small></article>`).join(""):'<div class="empty-box"><h3>Henüz koleksiyon yok.</h3></div>';}
 form.addEventListener("submit",ev=>{ev.preventDefault();if(createCollection(form.elements.name.value.trim(),form.elements.description.value.trim())){form.reset();toast("Koleksiyon oluşturuldu.");render();}else toast("Bu isimde koleksiyon var.","error");});
 root.addEventListener("click",ev=>{const b=ev.target.closest("[data-delete-collection]");if(b&&confirm("Koleksiyonu silmek istiyor musun?")){deleteCollection(b.dataset.deleteCollection);render();}});await render();
}
async function calendar(){const data=await all(),items=TYPES.flatMap(t=>data[t].map(x=>({...x,_type:t}))).filter(x=>{const d=new Date(x.releaseDate||x.firstAirDate);return!isNaN(d)&&d>=new Date(new Date().toDateString());}).sort((a,b)=>String(a.releaseDate).localeCompare(String(b.releaseDate)));$("[data-calendar-list]").innerHTML=items.length?items.map(x=>`<div class="calendar-line"><time>${new Date(x.releaseDate||x.firstAirDate).toLocaleDateString("tr-TR")}</time><div><b>${esc(title(x))}</b><span>${LABELS[x._type]}</span></div></div>`).join(""):'<div class="empty-box"><h3>Takvim boş.</h3><p>Katalogdaki gelecek çıkış tarihleri burada görünür.</p></div>';}
async function random(){const data=await all(),items=TYPES.flatMap(t=>data[t].map(item=>({type:t,item}))),pick=()=>{if(!items.length){$("[data-random-result]").innerHTML='<div class="empty-box">Önce kataloğa içerik ekle.</div>';return;}const x=items[Math.floor(Math.random()*items.length)];$("[data-random-result]").innerHTML=card(x.item,x.type);};$("[data-random-pick]").addEventListener("click",pick);pick();}
shell();const handlers={home,catalog:catalogPage,search:searchPage,explore:searchPage,detail,profile:profilePage,statistics:stats,collections,calendar,random};if(handlers[page])handlers[page]().catch(e=>{console.error(e);toast("Sayfa yüklenemedi: "+e.message,"error");});
