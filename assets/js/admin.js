import { escapeHTML, slugify, toast } from "./core/utils.js";
const OWNER="umutmelihakyol", REPO="umutmelihakyol", BRANCH="main";
let token="", username="";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const files={games:"data/games.json",movies:"data/movies.json",series:"data/series.json",anime:"data/anime.json"};
const labels={games:"Oyun",movies:"Film",series:"Dizi",anime:"Anime"};
async function request(path,options={}){
 if(!token) throw Error("Önce GitHub bağlantısı kurmalısın.");
 const response=await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/${path}`,{...options,headers:{Accept:"application/vnd.github+json",Authorization:`Bearer ${token}`,"X-GitHub-Api-Version":"2022-11-28",...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok) throw Error(data.message||`GitHub API ${response.status}`);
 return data;
}
const decode=value=>new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\n/g,"")),(c)=>c.charCodeAt(0)));
function encode(value){const bytes=new TextEncoder().encode(value);let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
async function read(path){
 const file=await request(`contents/${path}?ref=${BRANCH}`);
 return {sha:file.sha,text:decode(file.content)};
}
async function readJSON(path){
 const file=await read(path);let data;
 try{data=JSON.parse(file.text)}catch{throw Error(path+" geçerli JSON değil; üzerine yazma durduruldu.");}
 return {sha:file.sha,data};
}
async function write(path,text,message){
 const current=await request(`contents/${path}?ref=${BRANCH}`);
 const body={message,content:encode(text.trim()+"\n"),branch:BRANCH};
 if(current.sha)body.sha=current.sha;
 return request(`contents/${path}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
}
function status(connected,message){
 const badge=$("[data-connection-state]");badge.textContent=connected?"Bağlı: "+username:"GitHub bağlantısı yok";badge.classList.toggle("is-connected",connected);
 $("[data-disconnect]").disabled=!connected;$("[data-connect]").disabled=connected;$("[data-github-token]").disabled=connected;
 $("[data-connection-message]").textContent=message;
}
async function connect(){
 token=$("[data-github-token]").value.trim();if(!token)return;
 try{
  const response=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json"}});
  if(!response.ok)throw Error("Token doğrulanamadı. Contents read/write iznini kontrol et.");
  const user=await response.json();if(user.login.toLowerCase()!==OWNER.toLowerCase())throw Error("Bu panel depo sahibi hesabını bekliyor.");
  const repo=await request("");if(!repo.permissions?.push)throw Error("Depoda yazma iznin yok.");
  username=user.login;$("[data-github-token]").value="";
  status(true,"Token bellekte tutuluyor. Sayfa kapanınca temizlenecek.");
  await refresh();await loadEditors();
 }catch(e){token="";username="";status(false,e.message);}
}
function disconnect(){token="";username="";$("[data-github-token]").value="";status(false,"Token bellekten temizlendi.");$("[data-admin-rows]").innerHTML="";}
function list(value){return value.split(",").map(x=>x.trim()).filter(Boolean);}
function recordFromForm(form){
 const v=Object.fromEntries(new FormData(form).entries()),type=v.type;
 return {id:v.id||type+"-"+slugify(v.title)+"-"+Date.now().toString(36),type,title:v.title.trim(),originalTitle:v.originalTitle.trim(),releaseDate:v.releaseDate||"",poster:v.poster.trim(),backdrop:v.backdrop.trim(),genres:list(v.genres),platforms:list(v.platforms),trailer:v.trailer.trim(),runtime:v.runtime?Number(v.runtime):null,episodes:v.episodes?Number(v.episodes):null,studio:v.studio.trim(),publisher:v.publisher.trim(),description:v.description.trim(),source:{provider:v.externalProvider||"manual",id:v.externalId.trim()},ratings:{...(v.metacritic?{metacritic:Number(v.metacritic)}:{}),...(v.externalRating?{[v.externalProvider==="tmdb"?"tmdb":v.externalProvider==="anilist"?"anilist":"external"]:Number(v.externalRating)}:{})},manualFields:["title","originalTitle","releaseDate","poster","backdrop","genres","platforms","trailer","runtime","episodes","studio","publisher","description"]};
}
function fillForm(item){
 const f=$("[data-content-form]");
 ["id","type","title","originalTitle","releaseDate","poster","backdrop","trailer","runtime","episodes","studio","publisher","description","externalId","externalProvider"].forEach(k=>{if(f.elements[k])f.elements[k].value=item[k]??(k==="externalId"?item.source?.id||"":"");});
 f.elements.genres.value=(item.genres||[]).join(", ");f.elements.platforms.value=(item.platforms||[]).join(", ");
 f.elements.metacritic.value=item.ratings?.metacritic??"";f.elements.externalRating.value=item.ratings?.tmdb??item.ratings?.anilist??item.ratings?.external??"";
 $("[data-content-save]").textContent="Değişiklikleri kaydet";document.querySelector('[data-tab="content"]').click();f.scrollIntoView({behavior:"smooth"});
}
function resetForm(){const f=$("[data-content-form]");f.reset();f.elements.id.value="";$("[data-content-save]").textContent="İçeriği kaydet";}
async function refresh(){
 if(!token)return;const body=$("[data-admin-rows]");body.innerHTML='<tr><td colspan="4">Kataloglar okunuyor…</td></tr>';
 try{
  const all=[];for(const type of Object.keys(files)){const {data}=await readJSON(files[type]);if(!Array.isArray(data.items))throw Error(files[type]+" içinde items dizisi yok.");data.items.forEach(item=>all.push({...item,_type:type}));}
  $("[data-admin-count]").textContent=all.length+" kayıt";
  body.innerHTML=all.length?all.sort((a,b)=>(a.title||"").localeCompare(b.title||"","tr")).map(item=>`<tr><td><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.id)}</small></td><td>${labels[item._type]}</td><td>${escapeHTML(String(item.releaseDate||"").slice(0,4)||"—")}</td><td><button class="table-action" data-edit="${item._type}:${escapeHTML(item.id)}">Düzenle</button><button class="table-action danger-text" data-delete="${item._type}:${escapeHTML(item.id)}">Sil</button></td></tr>`).join(""):'<tr><td colspan="4">Katalog boş. İlk içeriğini ekle.</td></tr>';
  $$("[data-edit]",body).forEach(button=>button.addEventListener("click",async()=>{const [type,id]=button.dataset.edit.split(":");const {data}=await readJSON(files[type]);const item=data.items.find(x=>x.id===id);if(item)fillForm(item);}));
  $$("[data-delete]",body).forEach(button=>button.addEventListener("click",async()=>{if(!confirm("İçeriği herkese açık katalogdan silmek istiyor musun?"))return;const [type,id]=button.dataset.delete.split(":");const {data}=await readJSON(files[type]);data.items=data.items.filter(x=>x.id!==id);data.updatedAt=new Date().toISOString();await write(files[type],JSON.stringify(data,null,2),"content: remove "+id);toast("Kayıt silindi.");await refresh();}));
 }catch(e){body.innerHTML=`<tr><td colspan="4">${escapeHTML(e.message)}</td></tr>`;}
}
async function saveRecord(event){
 event.preventDefault();const item=recordFromForm(event.currentTarget),type=item.type;
 try{const {data}=await readJSON(files[type]);const i=data.items.findIndex(x=>x.id===item.id);
 if(i>=0)data.items[i]={...data.items[i],...item};else{const duplicate=data.items.find(x=>x.title?.toLocaleLowerCase("tr")===item.title.toLocaleLowerCase("tr"));if(duplicate&&!confirm("Aynı isimde kayıt var. Yine de ekle?"))return;data.items.push(item);}
 data.updatedAt=new Date().toISOString();await write(files[type],JSON.stringify(data,null,2),`content: ${i>=0?"update":"add"} ${item.title}`);toast("Katalog kaydedildi.","success");resetForm();await refresh();
 }catch(e){$("[data-form-message]").textContent=e.message;toast(e.message,"error");}
}
function tabs(){ $$("[data-tab]").forEach(b=>b.addEventListener("click",()=>{$$("[data-tab]").forEach(x=>x.classList.toggle("is-active",x===b));$$("[data-panel]").forEach(x=>x.classList.toggle("is-active",x.dataset.panel===b.dataset.tab));}));}
async function loadEditors(){try{$("[data-json-homepage]").value=(await read("data/homepage.json")).text;$("[data-json-settings]").value=(await read("data/settings.json")).text;await readGeneric();}catch(e){toast(e.message,"error");}}
async function saveEditor(selector,path,message){try{const value=$(selector).value;JSON.parse(value);await write(path,value,message);toast(path+" kaydedildi.","success");}catch(e){toast(e.message,"error");}}
async function readGeneric(){const path=$("[data-file-select]").value;$("[data-file-editor]").value=(await read(path)).text;}
function download(path,value){const url=URL.createObjectURL(new Blob([value],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=path.split("/").pop();a.click();URL.revokeObjectURL(url);}
function anilistRecord(m){
 const title=m.title?.userPreferred||m.title?.english||m.title?.romaji||"Anime";
 return {id:"anime-anilist-"+m.id,type:"anime",title,originalTitle:m.title?.native||"",description:String(m.description||"").replace(/<br\s*\/?\s*>/gi,"\n").replace(/<[^>]+>/g,""),poster:m.coverImage?.extraLarge||m.coverImage?.large||"",backdrop:m.bannerImage||"",releaseDate:m.startDate?.year?`${m.startDate.year}-${String(m.startDate.month||1).padStart(2,"0")}-${String(m.startDate.day||1).padStart(2,"0")}`:"",genres:m.genres||[],platforms:[],studio:m.studios?.nodes?.map(x=>x.name)||[],episodes:m.episodes||null,season:m.season&&m.seasonYear?`${m.season} ${m.seasonYear}`:"",trailer:m.trailer?.site==="youtube"?"https://youtube.com/watch?v="+m.trailer.id:"",source:{provider:"anilist",id:String(m.id)},ratings:{anilist:m.averageScore==null?null:m.averageScore/10},manualFields:[]};
}
async function searchAniList(){
 const q=$("[data-anilist-query]").value.trim(),target=$("[data-anilist-results]");if(!q)return;
 target.textContent="AniList aranıyor…";
 const query='query ($search: String) { Page(page:1,perPage:8) { media(search:$search,type:ANIME,sort:SEARCH_MATCH) { id title { userPreferred english romaji native } description coverImage { extraLarge large } bannerImage startDate { year month day } episodes season seasonYear genres averageScore studios { nodes { name } } trailer { id site } } } }';
 try{const res=await fetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query,variables:{search:q}})});if(!res.ok)throw Error("AniList HTTP "+res.status);const records=(await res.json()).data?.Page?.media||[];
 target.innerHTML=records.length?records.map((m,i)=>`<div class="api-result">${m.coverImage?.large?`<img src="${escapeHTML(m.coverImage.large)}" alt="" loading="lazy">`:'<div class="api-result-placeholder">A</div>'}<div><b>${escapeHTML(m.title?.userPreferred||m.title?.english||m.title?.romaji)}</b><small>${escapeHTML(String(m.startDate?.year||"Yıl yok"))} · ${escapeHTML(String(m.episodes||"?"))} bölüm</small><button class="table-action" type="button" data-anilist-pick="${i}">Forma aktar</button></div></div>`).join(""):'<p class="muted">Sonuç bulunamadı.</p>';
 $$("[data-anilist-pick]",target).forEach(b=>b.addEventListener("click",()=>{const item=anilistRecord(records[Number(b.dataset.anilistPick)]);fillForm({...item,externalProvider:"anilist",externalId:item.source.id});toast("Anime form alanlarına aktarıldı; kontrol edip kaydet.");}));
 }catch(e){target.textContent=e.message;}
}
function tmdbRecord(m,type){
 return {id:(type==="movie"?"movies":"series")+"-tmdb-"+m.id,type:type==="movie"?"movies":"series",title:m.title||m.name||"",originalTitle:m.original_title||m.original_name||"",description:m.overview||"",poster:m.poster_path?"https://image.tmdb.org/t/p/w500"+m.poster_path:"",backdrop:m.backdrop_path?"https://image.tmdb.org/t/p/w1280"+m.backdrop_path:"",releaseDate:m.release_date||m.first_air_date||"",genres:(m.genre_ids||[]).map(id=>"TMDB:"+id),ratings:{tmdb:m.vote_average??null},source:{provider:"tmdb",id:String(m.id)},manualFields:[]};
}
async function searchTmdb(){
 const access=$("[data-tmdb-token]").value.trim(),type=$("[data-tmdb-type]").value,q=$("[data-tmdb-query]").value.trim(),target=$("[data-tmdb-results]");
 if(!access||!q)return toast("TMDB Read Access Token ve arama kelimesi gerekli.","error");target.textContent="TMDB aranıyor…";
 try{const url=new URL("https://api.themoviedb.org/3/search/"+type);url.searchParams.set("query",q);url.searchParams.set("language","tr-TR");
 const res=await fetch(url,{headers:{Authorization:"Bearer "+access,Accept:"application/json"}});if(!res.ok)throw Error("TMDB HTTP "+res.status+" — tokenı kontrol et.");
 const records=(await res.json()).results||[];
 target.innerHTML=records.length?records.slice(0,8).map((m,i)=>`<div class="api-result">${m.poster_path?`<img src="https://image.tmdb.org/t/p/w342${escapeHTML(m.poster_path)}" alt="" loading="lazy">`:'<div class="api-result-placeholder">T</div>'}<div><b>${escapeHTML(m.title||m.name)}</b><small>${escapeHTML(m.release_date||m.first_air_date||"Tarih yok")} · ${escapeHTML(String(m.vote_average??"—"))}</small><button class="table-action" type="button" data-tmdb-pick="${i}">Forma aktar</button></div></div>`).join(""):'<p class="muted">Sonuç bulunamadı.</p>';
 $$("[data-tmdb-pick]",target).forEach(b=>b.addEventListener("click",()=>{const item=tmdbRecord(records[Number(b.dataset.tmdbPick)],type);fillForm({...item,externalProvider:"tmdb",externalId:item.source.id});toast("TMDB kaydı forma aktarıldı; kontrol edip kaydet.");}));
 }catch(e){target.textContent=e.message;}
}
function init(){
 status(false,"Fine-grained token bağlandığında kimlik ve depo yazma izni doğrulanır.");
 $("[data-connect]").addEventListener("click",connect);$("[data-disconnect]").addEventListener("click",disconnect);
 $("[data-content-form]").addEventListener("submit",saveRecord);$("[data-form-reset]").addEventListener("click",resetForm);
 $("[data-refresh-catalog]").addEventListener("click",refresh);tabs();
 $("[data-anilist-search]").addEventListener("click",searchAniList);$("[data-tmdb-search]").addEventListener("click",searchTmdb);
 $("[data-save-homepage]").addEventListener("click",()=>saveEditor("[data-json-homepage]","data/homepage.json","site: update homepage"));
 $("[data-save-settings]").addEventListener("click",()=>saveEditor("[data-json-settings]","data/settings.json","site: update settings"));
 $("[data-load-homepage]").addEventListener("click",async()=>{try{$("[data-json-homepage]").value=(await read("data/homepage.json")).text;toast("Ana sayfa ayarları yüklendi.");}catch(e){toast(e.message,"error");}});
 $("[data-load-settings]").addEventListener("click",async()=>{try{$("[data-json-settings]").value=(await read("data/settings.json")).text;toast("Site ayarları yüklendi.");}catch(e){toast(e.message,"error");}});
 $("[data-read-file]").addEventListener("click",async()=>{try{await readGeneric();toast("Dosya yüklendi.");}catch(e){toast(e.message,"error");}});
 $("[data-file-select]").addEventListener("change",async()=>{try{await readGeneric();}catch(e){toast(e.message,"error");}});
 $("[data-save-file]").addEventListener("click",async()=>{const path=$("[data-file-select]").value,value=$("[data-file-editor]").value;try{JSON.parse(value);await write(path,value,`data: update ${path}`);toast("Dosya kaydedildi.","success");await refresh();}catch(e){toast(e.message,"error");}});
 $("[data-download-file]").addEventListener("click",()=>download($("[data-file-select]").value,$("[data-file-editor]").value));
}
const ADMIN_PASSWORD_SALT = "boeatRJhIflU9YbFasr3HQ==";
const ADMIN_PASSWORD_HASH = "T4VF1M+jJ9ttumtWonSKBs5+ibrKMx14W5Q6ZtVu9tk=";
const ADMIN_PASSWORD_ITERATIONS = 310000;

async function verifyAdminPassword(value) {
 if (!globalThis.isSecureContext || !globalThis.crypto?.subtle) {
  const secureUrl = new URL(location.href);
  secureUrl.protocol = "https:";
  location.replace(secureUrl.href);
  throw Error("Güvenli HTTPS bağlantısına yönlendiriliyorsun.");
 }
 const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(value), "PBKDF2", false, ["deriveBits"]);
 const salt = Uint8Array.from(atob(ADMIN_PASSWORD_SALT), character => character.charCodeAt(0));
 const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:ADMIN_PASSWORD_ITERATIONS,hash:"SHA-256"},key,256);
 const bytes = new Uint8Array(bits);
 let binary = "";
 bytes.forEach(byte => binary += String.fromCharCode(byte));
 return btoa(binary) === ADMIN_PASSWORD_HASH;
}
function setupPasswordGate() {
 const login = $("[data-admin-login]");
 const form = $("[data-admin-login-form]");
 const workspace = $("[data-admin-workspace]");
 const input = $("[data-admin-password]");
 const submit = $("[data-admin-unlock]");
 const message = $("[data-admin-login-message]");
 const lock = $("[data-admin-lock]");
 let failures = 0;
 let blockedUntil = 0;
 let adminInitialized = false;

 form.addEventListener("submit", async event => {
  event.preventDefault();
  if (Date.now() < blockedUntil) {
   message.textContent = "Çok fazla hatalı deneme. Biraz bekleyip tekrar dene.";
   return;
  }
  submit.disabled = true;
  message.textContent = "Parola doğrulanıyor…";
  try {
   if (!await verifyAdminPassword(input.value)) {
    failures += 1;
    if (failures >= 5) {
     failures = 0;
     blockedUntil = Date.now() + 30000;
     message.textContent = "Çok fazla hatalı deneme. 30 saniye sonra tekrar dene.";
    } else {
     message.textContent = "Parola doğru değil. Tekrar dene.";
    }
    return;
   }
   failures = 0;
   login.hidden = true;
   workspace.hidden = false;
   lock.hidden = false;
   message.textContent = "";
   if (!adminInitialized) { init(); adminInitialized = true; }
  } catch (error) {
   message.textContent = error?.message || "Parola doğrulanamadı. HTTPS üzerinden tekrar dene.";
  } finally {
   input.value = "";
   submit.disabled = false;
  }
 });
 lock.addEventListener("click", () => {
  disconnect();
  workspace.hidden = true;
  login.hidden = false;
  lock.hidden = true;
  form.reset();
  message.textContent = "Panel kilitlendi. Yeniden giriş yapabilirsin.";
  input.focus();
 });
 input.focus({preventScroll:true});
}
setupPasswordGate();
