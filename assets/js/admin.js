import { esc as escapeHTML, slug as slugify, toast, download } from "./core/utils.js";

const OWNER = "umutmelihakyol";
const REPO = "umutmelihakyol";
const BRANCH = "main";
const VAULT_KEY = "kayit-defteri-admin-vault-v2";
const PASSWORD_SALT = "boeatRJhIflU9YbFasr3HQ==";
const PASSWORD_HASH = "T4VF1M+jJ9ttumtWonSKBs5+ibrKMx14W5Q6ZtVu9tk=";
const PASSWORD_ITERATIONS = 310000;
const VAULT_ITERATIONS = 420000;
const CATALOGS = {
 games: "data/games.json",
 movies: "data/movies.json",
 series: "data/series.json",
 anime: "data/anime.json"
};
const LABELS = { games:"Oyun", movies:"Film", series:"Dizi", anime:"Anime" };
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
let token = "";
let username = "";
let tmdbToken = "";
let sessionPassword = "";
let catalogs = { games:[], movies:[], series:[], anime:[] };
let settings = {};
let homepage = { sections:[] };
let initialized = false;
let igdbRunUrl = "";

function bytesToBase64(bytes) {
 let binary = "";
 for (let i=0;i<bytes.length;i+=0x8000) binary += String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(binary);
}
function base64ToBytes(value) {
 return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}
async function deriveAesKey(password, salt, usages) {
 const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
 return crypto.subtle.deriveKey(
  { name:"PBKDF2", salt, iterations:VAULT_ITERATIONS, hash:"SHA-256" },
  material,
  { name:"AES-GCM", length:256 },
  false,
  usages
 );
}
async function verifyAdminPassword(value) {
 if (!globalThis.isSecureContext || !globalThis.crypto?.subtle) throw Error("Parola doğrulaması için paneli HTTPS üzerinden aç.");
 const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(value), "PBKDF2", false, ["deriveBits"]);
 const salt = base64ToBytes(PASSWORD_SALT);
 const bits = await crypto.subtle.deriveBits({ name:"PBKDF2", salt, iterations:PASSWORD_ITERATIONS, hash:"SHA-256" }, material, 256);
 return bytesToBase64(new Uint8Array(bits)) === PASSWORD_HASH;
}
async function saveEncryptedVault() {
 if (!sessionPassword || !token) return;
 const salt = crypto.getRandomValues(new Uint8Array(16));
 const iv = crypto.getRandomValues(new Uint8Array(12));
 const key = await deriveAesKey(sessionPassword, salt, ["encrypt"]);
 const payload = JSON.stringify({ token, tmdbToken, username, savedAt:new Date().toISOString() });
 const encrypted = await crypto.subtle.encrypt({ name:"AES-GCM", iv }, key, new TextEncoder().encode(payload));
 localStorage.setItem(VAULT_KEY, JSON.stringify({
  version:2,
  algorithm:"PBKDF2-SHA256/AES-GCM",
  iterations:VAULT_ITERATIONS,
  salt:bytesToBase64(salt),
  iv:bytesToBase64(iv),
  data:bytesToBase64(new Uint8Array(encrypted))
 }));
}
async function readEncryptedVault(password) {
 let record;
 try { record = JSON.parse(localStorage.getItem(VAULT_KEY) || "null"); } catch { return null; }
 if (!record || record.version !== 2) return null;
 const key = await deriveAesKey(password, base64ToBytes(record.salt), ["decrypt"]);
 const plain = await crypto.subtle.decrypt(
  { name:"AES-GCM", iv:base64ToBytes(record.iv) },
  key,
  base64ToBytes(record.data)
 );
 return JSON.parse(new TextDecoder().decode(plain));
}
function adminToast(message, kind="info") {
 const region = $("[data-admin-toast]");
 const item = document.createElement("div");
 item.className = "admin-toast";
 item.dataset.kind = kind;
 item.textContent = message;
 region.append(item);
 setTimeout(() => item.remove(), 4500);
}
async function githubRequest(path, options={}, authToken=token) {
 if (!authToken) throw Error("Önce GitHub bağlantısı kurmalısın.");
 const suffix = path ? "/" + path.replace(/^\/+/,"") : "";
 const response = await fetch("https://api.github.com/repos/" + OWNER + "/" + REPO + suffix, {
  ...options,
  headers: {
   Accept:"application/vnd.github+json",
   Authorization:"Bearer " + authToken,
   "X-GitHub-Api-Version":"2022-11-28",
   ...(options.headers || {})
  }
 });
 const text = await response.text();
 let data = null;
 try { data = text ? JSON.parse(text) : null; } catch { data = { message:text }; }
 if (!response.ok) {
  let message = data?.message || ("GitHub API " + response.status);
  if (response.status === 401) message = "GitHub token geçersiz veya süresi dolmuş.";
  if (response.status === 403) message += " Token izinlerini kontrol et: Contents ve IGDB için Actions.";
  throw Error(message);
 }
 return data;
}
async function readGitHubFile(path) {
 const file = await githubRequest("contents/" + path + "?ref=" + BRANCH);
 if (!file?.content) throw Error(path + " dosyası okunamadı.");
 const content = new TextDecoder().decode(base64ToBytes(file.content.replace(/\n/g,"")));
 return { sha:file.sha, text:content, data:JSON.parse(content) };
}
async function writeGitHubFile(path, text, message) {
 const current = await readGitHubFile(path);
 const encoded = bytesToBase64(new TextEncoder().encode(text.trim() + "\n"));
 return githubRequest("contents/" + path, {
  method:"PUT",
  headers:{ "Content-Type":"application/json" },
  body:JSON.stringify({
   message,
   content:encoded,
   sha:current.sha,
   branch:BRANCH
  })
 });
}
async function writeJSON(path, data, message) {
 data.updatedAt = new Date().toISOString();
 return writeGitHubFile(path, JSON.stringify(data,null,2), message);
}
async function validateGitHubToken(candidate) {
 const userResponse = await fetch("https://api.github.com/user", {
  headers:{ Authorization:"Bearer " + candidate, Accept:"application/vnd.github+json" }
 });
 const user = await userResponse.json().catch(()=>({}));
 if (!userResponse.ok) throw Error("GitHub token doğrulanamadı. Token izinlerini ve geçerliliğini kontrol et.");
 if (String(user.login).toLowerCase() !== OWNER.toLowerCase()) throw Error("Bu depo sahibi hesabı için oluşturulan tokenı kullanmalısın.");
 const repoData = await githubRequest("", {}, candidate);
 if (!repoData?.permissions?.push) throw Error("Tokenın bu depoda Contents: Read and write izni yok.");
 return user;
}
function setConnectionState(connected, message="") {
 const state = $("[data-connection-state]");
 const mini = $("[data-mini-status]");
 const user = $("[data-mini-user]");
 const indicator = $("[data-mini-indicator]");
 if (state) {
  state.textContent = connected ? "Bağlı" : "Bağlı değil";
  state.classList.toggle("is-connected", connected);
 }
 if (mini) mini.textContent = connected ? "GitHub bağlı" : "Bağlantı yok";
 if (user) user.textContent = connected ? username : "Token bekleniyor";
 indicator?.classList.toggle("is-connected", connected);
 const msg = $("[data-connection-message]");
 if (msg) msg.textContent = message;
 const notice = $("[data-overview-connection]");
 if (notice) notice.hidden = connected;
 const saveState = $("[data-global-status]");
 if (saveState) saveState.innerHTML = connected ? "<i></i> GitHub bağlı" : "<i></i> Yerel arayüz";
 const footer = $("[data-admin-footer-status]");
 if (footer) footer.textContent = connected ? "GitHub JSON veri kaynağı · " + username : "GitHub bağlantısı bekleniyor";
}
async function connectWithToken(value) {
 const candidate = String(value || "").trim();
 if (!candidate) throw Error("GitHub tokenını gir.");
 const user = await validateGitHubToken(candidate);
 token = candidate;
 username = user.login;
 if (sessionPassword) {
  try {
   await saveEncryptedVault();
   setConnectionState(true, "Token doğrulandı ve bu cihazda yönetici parolanla şifrelenerek saklandı. Bir sonraki girişte yeniden istenmeyecek.");
  } catch (error) {
   setConnectionState(true, "Bağlantı kuruldu ancak bu tarayıcıda şifreli kayıt yapılamadı: " + error.message);
  }
 } else {
  setConnectionState(true, "GitHub bağlantısı kuruldu.");
 }
 $("[data-github-token]").value = "";
 await loadAllData();
}
async function restoreSavedConnection(password) {
 let saved;
 try { saved = await readEncryptedVault(password); }
 catch {
  setConnectionState(false, "Şifreli token kaydı bu parolayla açılamadı. GitHub tokenını yeniden ekle.");
  return false;
 }
 if (!saved?.token) return false;
 try {
  const user = await validateGitHubToken(saved.token);
  token = saved.token;
  username = user.login;
  tmdbToken = saved.tmdbToken || "";
  const tmdbInput = $("[data-tmdb-token]");
  if (tmdbInput) tmdbInput.value = tmdbToken;
  setConnectionState(true, "Bu cihazdaki şifreli token otomatik açıldı. Yeniden token girmene gerek yok.");
  await loadAllData();
  return true;
 } catch (error) {
  token = "";
  username = "";
  setConnectionState(false, "Kayıtlı token artık çalışmıyor: " + error.message + " Yeni token ekle.");
  return false;
 }
}
function clearMemory() {
 token = "";
 username = "";
 tmdbToken = "";
 sessionPassword = "";
 const tokenInput = $("[data-github-token]");
 if (tokenInput) tokenInput.value = "";
 const tmdbInput = $("[data-tmdb-token]");
 if (tmdbInput) tmdbInput.value = "";
 setConnectionState(false,"Oturum kilitlendi. Şifreli token bu cihazda saklanmaya devam ediyor.");
}
function showView(name) {
 $$("[data-view]").forEach(button => button.classList.toggle("is-active", button.dataset.view === name));
 $$("[data-panel]").forEach(panel => panel.classList.toggle("is-active", panel.dataset.panel === name));
 const titles = {
  overview:["GENEL BAKIŞ","Merhaba, <em>yönetici.</em>"],
  catalog:["İÇERİK YÖNETİMİ","Arşiv kayıtları"],
  igdb:["OYUN VERİTABANI","Oyun ekle"],
  "other-apis":["HARİCİ KAYNAKLAR","Diğer kataloglar"],
  homepage:["ANA SAYFA DÜZENİ","Ana sayfa düzeni"],
  settings:["SİTE KİMLİĞİ","Görünüm ve menü"],
  data:["VERİ / YEDEKLEME","Yedekleme ve JSON"],
  connection:["GITHUB BAĞLANTISI","GitHub bağlantısı"]
 };
 const current = titles[name] || titles.overview;
 $("[data-breadcrumb]").textContent = current[0];
 $("[data-view-title]").innerHTML = current[1];
 if (window.innerWidth < 821) $(".admin-sidebar")?.scrollIntoView({behavior:"smooth",block:"nearest"});
}
async function loadAllData() {
 if (!token) return;
 setConnectionState(true,"GitHub katalogları okunuyor…");
 const next = { games:[], movies:[], series:[], anime:[] };
 for (const [type,path] of Object.entries(CATALOGS)) {
  const file = await readGitHubFile(path);
  if (!Array.isArray(file.data.items)) throw Error(path + " içinde items dizisi bulunamadı.");
  next[type] = file.data.items;
 }
 catalogs = next;
 const settingsFile = await readGitHubFile("data/settings.json");
 const homeFile = await readGitHubFile("data/homepage.json");
 settings = settingsFile.data || {};
 homepage = homeFile.data || { sections:[] };
 renderOverview();
 renderRecords();
 renderHomepageEditor();
 populateSettingsForm();
 renderJsonSelectionIfActive();
 const total = Object.values(catalogs).reduce((sum,items)=>sum+items.length,0);
 $("[data-nav-catalog-count]").textContent = String(total);
 setConnectionState(true,"Kataloglar güncel. Token şifreli olarak bu cihazda saklanıyor.");
}
function getAllRecords() {
 return Object.entries(catalogs).flatMap(([type,items])=>items.map(item=>({...item,_type:type})));
}
function yearOf(item) { return String(item.releaseDate || item.firstAirDate || "").slice(0,4) || "—"; }
function renderOverview() {
 const all = getAllRecords();
 $("[data-stat-total]").textContent = all.length;
 for (const type of Object.keys(CATALOGS)) $("[data-stat-"+type+"]").textContent = catalogs[type].length;
 const recent = [...all].sort((a,b)=>String(b.updatedAt||b.createdAt||b.releaseDate||"").localeCompare(String(a.updatedAt||a.createdAt||a.releaseDate||""))).slice(0,6);
 const root = $("[data-recent-records]");
 root.innerHTML = recent.length ? recent.map(item => {
  const thumb = item.poster ? '<img src="' + escapeHTML(item.poster) + '" alt="" loading="lazy">' : escapeHTML((item.title||"?").slice(0,1));
  return '<div class="admin-recent-item"><div class="admin-recent-thumb">' + thumb + '</div><div><strong>' + escapeHTML(item.title||"Başlıksız") + '</strong><small>' + LABELS[item._type] + ' · ' + escapeHTML(yearOf(item)) + '</small></div><a href="../detail.html?type=' + item._type + '&id=' + encodeURIComponent(item.id) + '" target="_blank" rel="noopener">↗</a></div>';
 }).join("") : '<div class="admin-loading">Katalog henüz boş. IGDB ile oyun ekleyebilir veya yeni kayıt oluşturabilirsin.</div>';
}
function renderRecords() {
 const root = $("[data-record-rows]");
 if (!root) return;
 const q = ($("[data-record-search]").value || "").trim().toLocaleLowerCase("tr");
 const type = $("[data-record-type]").value;
 const filtered = getAllRecords().filter(item => {
  const search = [item.title,item.originalTitle,item.description,item.id,...(item.genres||[])].join(" ").toLocaleLowerCase("tr");
  return (!q || search.includes(q)) && (!type || item._type===type);
 }).sort((a,b)=>(a.title||"").localeCompare(b.title||"","tr"));
 $("[data-record-count]").textContent = filtered.length + " / " + getAllRecords().length + " kayıt";
 root.innerHTML = filtered.length ? filtered.map(item => {
  const provider = item.source?.provider || "manual";
  const key = item._type + "|" + item.id;
  return '<tr><td><strong>' + escapeHTML(item.title||"Başlıksız") + '</strong><small>' + escapeHTML(item.id||"") + '</small></td><td><span class="admin-category-tag">' + LABELS[item._type] + '</span></td><td>' + escapeHTML(yearOf(item)) + '</td><td>' + escapeHTML(provider.toUpperCase()) + '</td><td><div class="admin-row-actions"><button type="button" data-record-edit="' + escapeHTML(key) + '">Düzenle</button><button type="button" class="is-danger" data-record-delete="' + escapeHTML(key) + '">Sil</button></div></td></tr>';
 }).join("") : '<tr><td colspan="5">Bu aramayla eşleşen kayıt yok.</td></tr>';
}
function csv(value) { return Array.isArray(value) ? value.join(", ") : (value || ""); }
function list(value) { return String(value||"").split(",").map(x=>x.trim()).filter(Boolean); }
function resetRecordForm() {
 const form = $("[data-record-form]");
 form.reset();
 form.elements.id.value = "";
 form.elements.externalProvider.value = "manual";
 $("[data-editor-title]").textContent = "Yeni içerik";
 $("[data-record-save]").textContent = "Kaydı kaydet";
 $("[data-record-message]").textContent = "Değişiklikler onaylandığında GitHub kataloğuna yazılır.";
}
function fillRecordForm(item) {
 const form = $("[data-record-form]");
 const values = {
  id:item.id, type:item.type, title:item.title, originalTitle:item.originalTitle,
  releaseDate:item.releaseDate, genres:csv(item.genres), platforms:csv(item.platforms),
  poster:item.poster, backdrop:item.backdrop, trailer:item.trailer, runtime:item.runtime,
  episodes:item.episodes, seasonCount:item.seasonCount, developer:csv(item.developer||item.studio),
  publisher:csv(item.publisher), director:item.director, cast:csv(item.cast),
  externalProvider:item.source?.provider||"manual", externalId:item.source?.id||"",
  metacritic:item.ratings?.metacritic, externalRating:item.ratings?.igdb??item.ratings?.tmdb??item.ratings?.anilist??item.ratings?.external,
  description:item.description
 };
 for (const [name,value] of Object.entries(values)) {
  const control = form.elements.namedItem(name);
  if (control) control.value = value ?? "";
 }
 $("[data-editor-title]").textContent = "Kaydı düzenle";
 $("[data-record-save]").textContent = "Değişiklikleri kaydet";
 $("[data-record-message]").textContent = "Düzenlenen kayıt: " + (item.title||"");
 showView("catalog");
 $("[data-record-editor]").scrollIntoView({behavior:"smooth",block:"start"});
}
function recordFromForm() {
 const form = $("[data-record-form]");
 const value = Object.fromEntries(new FormData(form).entries());
 const type = value.type;
 const id = value.id || type + "-" + slugify(value.title) + "-" + Date.now().toString(36);
 const sourceProvider = value.externalProvider || "manual";
 const old = catalogs[type].find(item=>item.id===value.id) || {};
 const ratings = {...(old.ratings||{})};
 if (value.metacritic !== "") ratings.metacritic = Number(value.metacritic);
 else delete ratings.metacritic;
 const ratingKey = sourceProvider==="tmdb" ? "tmdb" : sourceProvider==="anilist" ? "anilist" : sourceProvider==="igdb" ? "igdb" : "external";
 if (value.externalRating !== "") ratings[ratingKey] = Number(value.externalRating);
 return {
  ...old,
  id,type,
  title:value.title.trim(),
  originalTitle:value.originalTitle.trim(),
  releaseDate:value.releaseDate || "",
  poster:value.poster.trim(),
  backdrop:value.backdrop.trim(),
  trailer:value.trailer.trim(),
  genres:list(value.genres),
  platforms:list(value.platforms),
  runtime:value.runtime ? Number(value.runtime) : null,
  episodes:value.episodes ? Number(value.episodes) : null,
  seasonCount:value.seasonCount ? Number(value.seasonCount) : null,
  developer:list(value.developer),
  publisher:list(value.publisher),
  director:value.director.trim(),
  cast:list(value.cast),
  description:value.description.trim(),
  source:{provider:sourceProvider,id:value.externalId.trim()},
  ratings,
  manualFields:["title","originalTitle","releaseDate","poster","backdrop","trailer","genres","platforms","runtime","episodes","seasonCount","developer","publisher","director","cast","description"]
 };
}
async function saveRecord(event) {
 event.preventDefault();
 if (!token) return adminToast("Önce GitHub bağlantısı kurmalısın.","error");
 const item = recordFromForm();
 const type = item.type;
 try {
  const file = await readGitHubFile(CATALOGS[type]);
  const data = file.data;
  if (!Array.isArray(data.items)) throw Error("Katalog dosya formatı geçersiz.");
  const index = data.items.findIndex(entry=>entry.id===item.id);
  if (index >= 0) data.items[index] = {...data.items[index],...item};
  else {
   const duplicate = data.items.find(entry=>(entry.title||"").toLocaleLowerCase("tr")===item.title.toLocaleLowerCase("tr"));
   if (duplicate && !confirm("Aynı isimde bir kayıt var. Yine de eklemek istiyor musun?")) return;
   data.items.push(item);
  }
  await writeGitHubFile(CATALOGS[type],JSON.stringify(data,null,2),"content: "+(index>=0?"update ":"add ")+item.title);
  catalogs[type] = data.items;
  renderRecords();
  renderOverview();
  $("[data-nav-catalog-count]").textContent = String(getAllRecords().length);
  resetRecordForm();
  adminToast("Kayıt GitHub kataloğuna kaydedildi.","success");
 } catch(error) {
  $("[data-record-message]").textContent = error.message;
  adminToast(error.message,"error");
 }
}
async function deleteRecord(key) {
 const [type,id] = key.split("|");
 if (!CATALOGS[type] || !confirm("Bu kayıt herkese açık katalogdan silinsin mi?")) return;
 try {
  const file = await readGitHubFile(CATALOGS[type]);
  file.data.items = file.data.items.filter(item=>item.id!==id);
  await writeGitHubFile(CATALOGS[type],JSON.stringify(file.data,null,2),"content: remove "+id);
  catalogs[type] = file.data.items;
  renderRecords();
  renderOverview();
  $("[data-nav-catalog-count]").textContent = String(getAllRecords().length);
  adminToast("Kayıt silindi.","success");
 } catch(error) { adminToast(error.message,"error"); }
}
function renderHomepageEditor() {
 const root = $("[data-homepage-sections]");
 if (!root) return;
 const sections = homepage.sections || [];
 $("[data-homepage-count]").textContent = sections.length + " bölüm";
 root.innerHTML = sections.map((section,index) => {
  const types = Object.entries(LABELS).map(([value,label])=>'<option value="'+value+'" '+(section.type===value?"selected":"")+'>'+label+'</option>').join("");
  return '<div class="admin-home-row" data-home-row data-index="'+index+'" data-section-id="'+escapeHTML(section.id||"")+'"><span class="admin-home-index">'+String(index+1).padStart(2,"0")+'</span><label class="admin-field"><span>Başlık</span><input data-home-title value="'+escapeHTML(section.title||"")+'"></label><label class="admin-field"><span>Kategori</span><select class="admin-select" data-home-type>'+types+'</select></label><label class="admin-field"><span>Kart sayısı</span><input type="number" min="1" max="24" data-home-limit value="'+Number(section.limit||6)+'"></label><label class="admin-check-field"><input type="checkbox" data-home-visible '+(section.visible!==false?"checked":"")+'> Görünür</label><div class="admin-home-actions"><button type="button" data-home-up title="Yukarı taşı">↑</button><button type="button" data-home-down title="Aşağı taşı">↓</button><button type="button" data-home-remove title="Bölümü sil">×</button></div></div>';
 }).join("") || '<div class="admin-loading">Henüz ana sayfa rafı yok. Yeni bir bölüm ekle.</div>';
}
function collectHomepageDraft() {
 return $$("[data-home-row]").map(row=>({
  id:row.dataset.sectionId || row.querySelector("[data-home-type]").value + "-" + slugify(row.querySelector("[data-home-title]").value),
  type:row.querySelector("[data-home-type]").value,
  title:row.querySelector("[data-home-title]").value.trim(),
  limit:Math.max(1,Math.min(24,Number(row.querySelector("[data-home-limit]").value)||6)),
  visible:row.querySelector("[data-home-visible]").checked
 }));
}
async function saveHomepage() {
 try {
  homepage.sections = collectHomepageDraft();
  await writeJSON("data/homepage.json",homepage,"site: update homepage layout");
  adminToast("Ana sayfa rafları kaydedildi.","success");
 } catch(error) { adminToast(error.message,"error"); }
}
const DEFAULT_HERO = {
 eyebrow:"OYUN · FİLM · DİZİ · ANİME",
 titleLine1:"Hikâyelerin",
 titleLine2:"bir",
 emphasis:"yeri",
 suffix:"olsun.",
 description:"Oynadıklarını, izlediklerini ve bir gün mutlaka dönmek istediklerini tek bir kişisel arşivde topla.",
 buttonLabel:"Arşivi keşfet",
 buttonHref:"explore.html",
 note:"Sana ait. Senin düzeninde."
};
const DEFAULT_NAV = [
 {label:"Ana Sayfa",href:"index.html",visible:true},
 {label:"Oyunlar",href:"games.html",visible:true},
 {label:"Filmler",href:"movies.html",visible:true},
 {label:"Diziler",href:"series.html",visible:true},
 {label:"Animeler",href:"anime.html",visible:true},
 {label:"Keşfet",href:"explore.html",visible:true}
];
function populateSettingsForm() {
 const form = $("[data-settings-form]");
 const hero = {...DEFAULT_HERO,...(settings.homeHero||{})};
 const values = {
  siteName:settings.siteName||"Kayıt Defteri",
  description:settings.description||"",
  accent:settings.accent||"#d4e27a",
  defaultTheme:settings.defaultTheme||"dark",
  footerText:settings.footerText||"Hikâyelerin kaybolmasın.",
  heroEyebrow:hero.eyebrow,
  heroTitleLine1:hero.titleLine1,
  heroTitleLine2:hero.titleLine2,
  heroEmphasis:hero.emphasis,
  heroSuffix:hero.suffix,
  heroDescription:hero.description,
  heroButtonLabel:hero.buttonLabel,
  heroButtonHref:hero.buttonHref,
  heroNote:hero.note
 };
 for (const [name,value] of Object.entries(values)) {
  if (form.elements[name]) form.elements[name].value = value;
 }
 renderNavigationEditor();
}
function renderNavigationEditor() {
 const items = Array.isArray(settings.navigation) ? settings.navigation : DEFAULT_NAV;
 const root = $("[data-navigation-list]");
 root.innerHTML = items.map((item,index)=>'<div class="admin-navigation-row" data-nav-row><label class="admin-field"><span>Menü adı</span><input data-nav-label value="'+escapeHTML(item.label||"")+'"></label><label class="admin-field"><span>Bağlantı</span><input data-nav-href value="'+escapeHTML(item.href||"")+'"></label><label class="admin-check-field"><input type="checkbox" data-nav-visible '+(item.visible!==false?"checked":"")+'> Görünür</label><button type="button" data-nav-remove title="Bağlantıyı sil">×</button></div>').join("");
}
function collectSettings() {
 const form = $("[data-settings-form]");
 const value = Object.fromEntries(new FormData(form).entries());
 const navigation = $$("[data-nav-row]").map(row=>({
  label:row.querySelector("[data-nav-label]").value.trim(),
  href:row.querySelector("[data-nav-href]").value.trim(),
  visible:row.querySelector("[data-nav-visible]").checked
 })).filter(item=>item.label && item.href);
 const hero = {
  eyebrow:value.heroEyebrow,
  titleLine1:value.heroTitleLine1,
  titleLine2:value.heroTitleLine2,
  emphasis:value.heroEmphasis,
  suffix:value.heroSuffix,
  description:value.heroDescription,
  buttonLabel:value.heroButtonLabel,
  buttonHref:value.heroButtonHref,
  note:value.heroNote
 };
 return {...settings,siteName:value.siteName.trim(),description:value.description.trim(),accent:value.accent,defaultTheme:value.defaultTheme,footerText:value.footerText.trim(),homeHero:hero,navigation};
}
async function saveSettings() {
 try {
  settings = collectSettings();
  await writeJSON("data/settings.json",settings,"site: update identity and navigation settings");
  adminToast("Site kimliği ve menü ayarları kaydedildi. Değişiklikleri görmek için siteyi yenile.","success");
 } catch(error) { adminToast(error.message,"error"); }
}
function safeHref(value) {
 const href = String(value||"").trim();
 if (!href || /^(javascript|data|vbscript):/i.test(href) || href.startsWith("//")) return "#";
 return href;
}
function toIsoDate(value) {
 if (!value?.year) return "";
 const month = String(value.month || 1).padStart(2,"0");
 const day = String(value.day || 1).padStart(2,"0");
 return value.year + "-" + month + "-" + day;
}
function trackingUrl(item) {
 return "../detail.html?type=" + encodeURIComponent(item.type) + "&id=" + encodeURIComponent(item.id);
}
async function saveImportedRecord(item) {
 const path = CATALOGS[item.type];
 if (!path) throw Error("Bu içerik kategorisi desteklenmiyor.");
 const file = await readGitHubFile(path);
 const existing = file.data.items.find(entry =>
  entry.id === item.id ||
  (entry.source?.provider === item.source?.provider && String(entry.source?.id) === String(item.source?.id))
 );
 if (existing) return { item:existing, duplicate:true };
 file.data.items.push(item);
 await writeGitHubFile(path,JSON.stringify(file.data,null,2),"api: import " + item.title);
 catalogs[item.type] = file.data.items;
 renderOverview();
 renderRecords();
 $("[data-nav-catalog-count]").textContent = String(getAllRecords().length);
 return { item, duplicate:false };
}
async function importAndLink(item, button, providerLabel, originalLabel="Arşive ekle →") {
 const original = originalLabel;
 button.disabled = true;
 button.textContent = "Kaydediliyor…";
 try {
  const result = await saveImportedRecord(item);
  await loadAllData();
  const link = document.createElement("a");
  link.className = "admin-added-link";
  link.href = trackingUrl(result.item);
  link.textContent = result.duplicate ? "Zaten arşivde · Takibi aç →" : "Arşive eklendi · Tarih ve puan gir →";
  button.replaceWith(link);
  adminToast(result.duplicate ? "Bu kayıt zaten arşivde." : providerLabel + " bilgileri otomatik eklendi.","success");
 } catch(error) {
  button.disabled = false;
  button.textContent = original;
  adminToast(error.message,"error");
 }
}
function anilistRecord(media) {
 const title = media.title?.userPreferred || media.title?.english || media.title?.romaji || "Anime";
 const staffEdges = media.staff?.edges || [];
 const staff = staffEdges.map(edge=>({
  name:edge.node?.name?.full || edge.node?.name?.native || "",
  role:edge.role || ""
 })).filter(person=>person.name);
 const studios = (media.studios?.nodes || []).map(studio=>studio.name).filter(Boolean);
 const characters = (media.characters?.edges || []).map(edge=>({
  name:edge.node?.name?.full || "",
  voiceActors:(edge.voiceActors || []).map(actor=>actor.name?.full).filter(Boolean)
 })).filter(character=>character.name);
 const trailer = media.trailer?.id
  ? media.trailer.site === "youtube" ? "https://www.youtube.com/watch?v="+media.trailer.id
   : media.trailer.site === "dailymotion" ? "https://www.dailymotion.com/video/"+media.trailer.id : ""
  : "";
 return {
  id:"anime-anilist-"+media.id,type:"anime",title,
  originalTitle:media.title?.native || media.title?.romaji || "",
  description:String(media.description||"").replace(/<br\s*\/?\s*>/gi,"\n").replace(/<[^>]+>/g,""),
  poster:media.coverImage?.extraLarge || media.coverImage?.large || "",
  backdrop:media.bannerImage || "",
  releaseDate:toIsoDate(media.startDate),endDate:toIsoDate(media.endDate),
  genres:media.genres || [],
  tags:(media.tags || []).filter(tag=>!tag.isMediaSpoiler).map(tag=>tag.name).filter(Boolean),
  platforms:[],studio:studios,studios,developer:studios,staff,
  director:staff.filter(person=>/director/i.test(person.role)).map(person=>person.name),
  writers:staff.filter(person=>/writer|script|series composition/i.test(person.role)).map(person=>person.name),
  cast:characters,
  episodes:media.episodes || null,runtime:media.duration || null,
  season:media.season && media.seasonYear ? media.season+" "+media.seasonYear : "",
  format:media.format || "",contentStatus:media.status || "",
  countryOfOrigin:media.countryOfOrigin || "",sourceMaterial:media.source || "",
  trailer,sourceUrl:media.siteUrl || "",
  relations:(media.relations?.edges || []).map(edge=>({relation:edge.relationType,title:edge.node?.title?.userPreferred || ""})).filter(edge=>edge.title),
  source:{provider:"anilist",id:String(media.id)},
  ratings:{anilist:media.averageScore==null?null:media.averageScore/10},
  manualFields:[]
 };
}
async function searchAniList() {
 const query = $("[data-anilist-query]").value.trim();
 const target = $("[data-anilist-results]");
 if (!query) return;
 target.textContent = "AniList aranıyor…";
 const gql =
  'query ($search: String) { Page(page:1,perPage:10) { media(search:$search,type:ANIME,sort:SEARCH_MATCH) {'+
  ' id title { userPreferred english romaji native } format status description coverImage { extraLarge large } bannerImage '+
  ' startDate { year month day } endDate { year month day } episodes duration season seasonYear countryOfOrigin source '+
  ' genres averageScore meanScore popularity tags { name rank isMediaSpoiler } '+
  ' studios { nodes { name isAnimationStudio } } '+
  ' staff(perPage:15) { edges { role node { name { full native } siteUrl } } } '+
  ' characters(perPage:20) { edges { node { name { full } } voiceActors(language:JAPANESE) { name { full } } } } '+
  ' relations { edges { relationType node { id title { userPreferred } } } } trailer { id site } siteUrl '+
  ' } } }';
 try {
  const response = await fetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query:gql,variables:{search:query}})});
  if (!response.ok) throw Error("AniList HTTP "+response.status);
  const payload = await response.json();
  if (payload.errors?.length) throw Error(payload.errors[0].message || "AniList sorgusu başarısız.");
  const records = payload.data?.Page?.media || [];
  target.innerHTML = records.length ? records.map((media,index)=>{
   const name = media.title?.userPreferred || media.title?.english || media.title?.romaji || "Anime";
   const image = media.coverImage?.large || media.coverImage?.extraLarge || "";
   const subtitle = [media.startDate?.year,media.format,media.episodes ? media.episodes+" bölüm" : ""].filter(Boolean).join(" · ");
   return '<div class="admin-api-result">'+
    (image?'<img src="'+escapeHTML(image)+'" alt="" loading="lazy">':'<div class="admin-api-result-placeholder">A</div>')+
    '<div><strong>'+escapeHTML(name)+'</strong><small>'+escapeHTML(subtitle||"Anime kaydı")+'</small><small>'+escapeHTML((media.genres||[]).slice(0,4).join(" · "))+'</small></div>'+
    '<button type="button" data-anilist-add="'+index+'">Arşive ekle →</button></div>';
  }).join("") : '<p class="admin-form-note">Sonuç bulunamadı.</p>';
  $$("[data-anilist-add]",target).forEach(button=>button.addEventListener("click",()=>importAndLink(anilistRecord(records[Number(button.dataset.anilistAdd)]),button,"AniList")));
 } catch(error) { target.textContent = error.message; }
}
function tmdbTrailer(detail) {
 const videos = detail.videos?.results || [];
 const best = videos.find(video=>video.site==="YouTube" && video.type==="Trailer" && video.official) ||
  videos.find(video=>video.site==="YouTube" && video.type==="Trailer") ||
  videos.find(video=>video.site==="YouTube");
 return best?.key ? "https://www.youtube.com/watch?v="+best.key : "";
}
function tmdbRecord(detail,type) {
 const movie = type === "movie";
 const credits = detail.credits || detail.aggregate_credits || {};
 const cast = (credits.cast || []).slice(0,15).map(person=>({
  name:person.name,
  character:person.character || (person.roles||[]).map(role=>role.character).filter(Boolean).join(", "),
  profile:person.profile_path ? "https://image.tmdb.org/t/p/w185"+person.profile_path : ""
 })).filter(person=>person.name);
 const crew = credits.crew || [];
 const directors = movie ? crew.filter(person=>person.job==="Director").map(person=>person.name) : (detail.created_by || []).map(person=>person.name);
 const writers = movie ? crew.filter(person=>["Writer","Screenplay","Story"].includes(person.job)).map(person=>person.name) : crew.filter(person=>(person.jobs||[]).some(job=>/writer|screenplay|story/i.test(job.job))).map(person=>person.name);
 const companies = (detail.production_companies || []).map(company=>company.name).filter(Boolean);
 const imageData = detail.images || {};
 const posters = (imageData.posters || []).slice(0,8).map(image=>"https://image.tmdb.org/t/p/w500"+image.file_path);
 const backdrops = (imageData.backdrops || []).slice(0,8).map(image=>"https://image.tmdb.org/t/p/w1280"+image.file_path);
 const logos = (imageData.logos || []).slice(0,5).map(image=>"https://image.tmdb.org/t/p/w500"+image.file_path);
 const networks = (detail.networks || []).map(network=>network.name).filter(Boolean);
 const movieCertification = (detail.release_dates?.results || []).filter(region=>["US","TR"].includes(region.iso_3166_1)).flatMap(region=>region.release_dates || []).map(item=>item.certification).find(Boolean) || "";
 const tvCertification = (detail.content_ratings?.results || []).filter(region=>["US","TR"].includes(region.iso_3166_1)).map(region=>region.rating).find(Boolean) || "";
 const seasons = (detail.seasons || []).filter(season=>Number(season.season_number)>0).map(season=>({number:season.season_number,title:season.name,releaseDate:season.air_date||"",episodes:season.episode_count||0,poster:season.poster_path?"https://image.tmdb.org/t/p/w342"+season.poster_path:""}));
 const externalId = detail.external_ids?.imdb_id || detail.imdb_id || "";
 return {
  id:(movie?"movies":"series")+"-tmdb-"+detail.id,type:movie?"movies":"series",
  title:detail.title || detail.name || "",originalTitle:detail.original_title || detail.original_name || "",
  description:detail.overview || "",tagline:detail.tagline || "",
  poster:detail.poster_path?"https://image.tmdb.org/t/p/w500"+detail.poster_path:"",
  backdrop:detail.backdrop_path?"https://image.tmdb.org/t/p/w1280"+detail.backdrop_path:"",
  posters,backdrops,logos,
  images:{posters,backdrops,logos},
  videos:(detail.videos?.results||[]).map(video=>({name:video.name,site:video.site,key:video.key,type:video.type,official:video.official})),
  releaseDate:detail.release_date || detail.first_air_date || "",endDate:detail.last_air_date || "",
  genres:(detail.genres || []).map(genre=>genre.name).filter(Boolean),
  runtime:detail.runtime || detail.episode_run_time?.[0] || null,
  episodes:detail.number_of_episodes || null,seasonCount:detail.number_of_seasons || seasons.length || null,seasons,
  studio:companies,publisher:networks.length?networks:companies,productionCompanies:companies,networks,
  director:directors,writers:[...new Set(writers)],cast,creators:(detail.created_by||[]).map(person=>person.name).filter(Boolean),
  productionCountries:(detail.production_countries||[]).map(country=>country.name).filter(Boolean),
  spokenLanguages:(detail.spoken_languages||[]).map(language=>language.english_name||language.name).filter(Boolean),
  originalLanguage:detail.original_language || "",certification:movie?movieCertification:tvCertification,
  homepage:detail.homepage || "",officialWebsite:detail.homepage || "",trailer:tmdbTrailer(detail),
  externalIds:{imdb:externalId},source:{provider:"tmdb",id:String(detail.id)},
  ratings:{tmdb:detail.vote_average??null},ratingCount:detail.vote_count||0,
  keywords:(detail.keywords?.keywords||detail.keywords?.results||[]).map(keyword=>keyword.name).filter(Boolean),
  manualFields:[]
 };
}
async function fetchTMDBDetails(id,type) {
 const namespace = type === "movie" ? "movie" : "tv";
 const append = type === "movie" ? "credits,videos,images,release_dates,external_ids,keywords" : "aggregate_credits,videos,images,content_ratings,external_ids,keywords";
 const url = new URL("https://api.themoviedb.org/3/"+namespace+"/"+id);
 url.searchParams.set("language","tr-TR");
 url.searchParams.set("append_to_response",append);
 url.searchParams.set("include_image_language","tr,en,null");
 const response = await fetch(url,{headers:{Authorization:"Bearer "+tmdbToken,Accept:"application/json"}});
 if (!response.ok) throw Error("TMDB detay isteği başarısız: HTTP "+response.status);
 return response.json();
}
async function searchTMDB() {
 const query = $("[data-tmdb-query]").value.trim();
 tmdbToken = $("[data-tmdb-token]").value.trim() || tmdbToken;
 const type = $("[data-tmdb-type]").value;
 const target = $("[data-tmdb-results]");
 if (!tmdbToken || !query) return adminToast("TMDB tokenı ve arama kelimesi gerekli.","error");
 target.textContent = "TMDB aranıyor…";
 try {
  const url = new URL("https://api.themoviedb.org/3/search/"+type);
  url.searchParams.set("query",query);url.searchParams.set("language","tr-TR");url.searchParams.set("include_adult","false");
  const response = await fetch(url,{headers:{Authorization:"Bearer "+tmdbToken,Accept:"application/json"}});
  if (!response.ok) throw Error("TMDB araması başarısız: HTTP "+response.status+" — Read Access Token kontrol edilmeli.");
  const records = (await response.json()).results || [];
  target.innerHTML = records.length ? records.slice(0,10).map((media,index)=>{
   const name=media.title||media.name||"Başlıksız";
   const image=media.poster_path?"https://image.tmdb.org/t/p/w342"+media.poster_path:"";
   const subtitle=[media.release_date||media.first_air_date,media.vote_average?"TMDB "+media.vote_average.toFixed(1):""].filter(Boolean).join(" · ");
   return '<div class="admin-api-result">'+
    (image?'<img src="'+escapeHTML(image)+'" alt="" loading="lazy">':'<div class="admin-api-result-placeholder">T</div>')+
    '<div><strong>'+escapeHTML(name)+'</strong><small>'+escapeHTML(subtitle||"Katalog kaydı")+'</small><small>'+escapeHTML((media.overview||"").slice(0,125))+'</small></div>'+
    '<button type="button" data-tmdb-add="'+index+'">Arşive ekle →</button></div>';
  }).join("") : '<p class="admin-form-note">Sonuç bulunamadı.</p>';
  $$("[data-tmdb-add]",target).forEach(button=>button.addEventListener("click",async()=>{
   const source=records[Number(button.dataset.tmdbAdd)],original=button.textContent;
   button.disabled=true;button.textContent="Detaylar alınıyor…";
   try {
    const detail=await fetchTMDBDetails(source.id,type);
    await importAndLink(tmdbRecord(detail,type),button,"TMDB",original);
   } catch(error) { button.disabled=false;button.textContent=original;adminToast(error.message,"error"); }
  }));
  if (sessionPassword && token) await saveEncryptedVault();
 } catch(error) { target.textContent = error.message; }
}
function renderIGDBStatus(kind,title,description,runUrl="",trackingHref="") {
 const root = $("[data-igdb-status]");
 root.className = "admin-task-status" + (kind ? " is-"+kind : "");
 root.innerHTML = '<span class="admin-task-mark">'+(kind==="success"?"✓":kind==="error"?"!":"✳")+'</span><div><strong>'+escapeHTML(title)+'</strong><p>'+escapeHTML(description)+'</p>'+(trackingHref?'<a class="admin-added-link" href="'+escapeHTML(trackingHref)+'">İzleme/oynama tarihini ve puanını gir →</a>':'')+(runUrl?'<a class="admin-text-button" href="'+escapeHTML(runUrl)+'" target="_blank" rel="noopener">GitHub işlem ayrıntısı ↗</a>':'')+'</div>';
}
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function runIGDBImport(event) {
 event.preventDefault();
 if (!token) return adminToast("Önce GitHub bağlantısı kurmalısın.","error");
 const query = $("[data-igdb-query]").value.trim();
 if (!query) return;
 const button = $("[data-igdb-run]");
 button.disabled = true;
 button.textContent = "İşlem başlatılıyor…";
 const startedAt = Date.now();
 renderIGDBStatus("running","IGDB aktarımı başlatılıyor","Oyun adı güvenli GitHub Actions iş akışına gönderiliyor.");
 try {
  await githubRequest("actions/workflows/import-igdb.yml/dispatches",{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify({ref:BRANCH,inputs:{query}})
  });
  renderIGDBStatus("running","IGDB araması çalışıyor","“"+query+"” aranıyor; oyun bilgileri otomatik hazırlanıyor.");
  let run = null;
  for (let attempt=0;attempt<40;attempt++) {
   await sleep(3000);
   const listData = await githubRequest("actions/workflows/import-igdb.yml/runs?branch="+BRANCH+"&event=workflow_dispatch&per_page=10");
   const runs = listData?.workflow_runs || [];
   run = runs.find(item=>new Date(item.created_at).getTime()>=startedAt-5000) || run;
   if (run && run.status==="completed") break;
  }
  if (!run) throw Error("İş akışı başlatıldı ancak GitHub run kaydı bulunamadı. Actions sayfasından kontrol et.");
  igdbRunUrl = run.html_url || "";
  $("[data-igdb-history]").innerHTML = '<span>'+(run.conclusion==="success"?"✓":"!")+'</span><strong>'+escapeHTML(query)+'</strong><a href="'+escapeHTML(igdbRunUrl)+'" target="_blank" rel="noopener">İşlem #'+run.run_number+' ↗</a>';
  if (run.status!=="completed") {
   renderIGDBStatus("running","İşlem hâlâ sürüyor","Aktarım arka planda devam ediyor. GitHub Actions sayfasından takip edebilirsin.",igdbRunUrl);
   return;
  }
  if (run.conclusion!=="success") {
   renderIGDBStatus("error","IGDB aktarımı başarısız","Oyun bulunamamış olabilir veya Twitch Secrets / Actions izni eksik. Ayrıntıları GitHub Actions kaydında görebilirsin.",igdbRunUrl);
   return;
  }
  await sleep(2500);
  await loadAllData();
  const normal = value=>String(value||"").toLocaleLowerCase("tr").replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/g,"").replace(/ı/g,"i");
  const imported = catalogs.games.find(item=>
   item.source?.provider==="igdb" &&
   (normal(item.source?.query)===normal(query) || normal(item.title)===normal(query))
  );
  if (imported) {
   renderIGDBStatus("success","Oyun arşive eklendi","IGDB; poster, açıklama, türler, platformlar, şirketler, görseller ve kaynak puanlarını otomatik doldurdu.",igdbRunUrl,trackingUrl(imported));
   adminToast("Oyun bilgileri arşive eklendi.","success");
  } else {
   renderIGDBStatus("success","IGDB işlemi tamamlandı","İş akışı başarıyla bitti. Katalog sayfasını yenileyerek yeni oyunu kontrol et.",igdbRunUrl);
   adminToast("IGDB iş akışı tamamlandı.","success");
  }
 } catch(error) {
  renderIGDBStatus("error","Aktarım başlatılamadı",error.message);
  adminToast(error.message,"error");
 } finally {
  button.disabled = false;
  button.innerHTML = 'IGDB\'de ara ve ekle <span>→</span>';
 }
}
async function saveRawJSON() {
 const path = $("[data-json-file]").value;
 const text = $("[data-json-content]").value;
 try {
  const parsed = JSON.parse(text);
  await writeGitHubFile(path,JSON.stringify(parsed,null,2),"data: update "+path);
  adminToast(path+" kaydedildi.","success");
  await loadAllData();
 } catch(error) { adminToast(error.message,"error"); }
}
async function renderJsonSelectionIfActive() {
 const panel = $("[data-panel=\"data\"]");
 if (panel?.classList.contains("is-active") && token) await loadRawJSON();
}
async function loadRawJSON() {
 const path = $("[data-json-file]").value;
 try {
  const file = await readGitHubFile(path);
  $("[data-json-content]").value = JSON.stringify(file.data,null,2);
 } catch(error) { adminToast(error.message,"error"); }
}
async function exportBackup() {
 try {
  const paths = [...Object.values(CATALOGS),"data/genres.json","data/homepage.json","data/settings.json"];
  const files = {};
  for (const path of paths) files[path] = (await readGitHubFile(path)).data;
  download("kayit-defteri-yedek-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify({format:"kayit-defteri-backup",version:1,createdAt:new Date().toISOString(),files},null,2));
  adminToast("Tam site yedeği indirildi.","success");
 } catch(error) { adminToast(error.message,"error"); }
}
async function importBackup(event) {
 const file = event.target.files?.[0];
 if (!file) return;
 try {
  const parsed = JSON.parse(await file.text());
  if (parsed.format!=="kayit-defteri-backup" || !parsed.files) throw Error("Bu dosya geçerli bir Kayıt Defteri yedeği değil.");
  if (!confirm("Yedekte bulunan kataloglar ve ayarlar GitHub'daki dosyaların üzerine yazılacak. Devam edilsin mi?")) return;
  for (const [path,data] of Object.entries(parsed.files)) {
   if (![...Object.values(CATALOGS),"data/genres.json","data/homepage.json","data/settings.json"].includes(path)) continue;
   await writeGitHubFile(path,JSON.stringify(data,null,2),"backup: restore "+path);
  }
  await loadAllData();
  adminToast("Yedek geri yüklendi.","success");
 } catch(error) { adminToast(error.message,"error"); }
 finally { event.target.value = ""; }
}
function initUI() {
 if (initialized) return;
 initialized = true;
 $$("[data-view]").forEach(button=>button.addEventListener("click",()=>showView(button.dataset.view)));
 $$("[data-go-catalog]").forEach(button=>button.addEventListener("click",()=>showView("catalog")));
 $$("[data-go-igdb]").forEach(button=>button.addEventListener("click",()=>showView("igdb")));
 $$("[data-go-homepage]").forEach(button=>button.addEventListener("click",()=>showView("homepage")));
 $$("[data-go-connection]").forEach(button=>button.addEventListener("click",()=>showView("connection")));
 $("[data-refresh-all]").addEventListener("click",()=>loadAllData().then(()=>adminToast("Veriler yenilendi.","success")).catch(error=>adminToast(error.message,"error")));
 $("[data-record-search]").addEventListener("input",renderRecords);
 $("[data-record-type]").addEventListener("change",renderRecords);
 $("[data-record-rows]").addEventListener("click",event=>{
  const edit = event.target.closest("[data-record-edit]");
  const remove = event.target.closest("[data-record-delete]");
  if (edit) {
   const [type,id] = edit.dataset.recordEdit.split("|");
   const item = catalogs[type].find(entry=>entry.id===id);
   if (item) fillRecordForm({...item,type});
  }
  if (remove) deleteRecord(remove.dataset.recordDelete);
 });
 $("[data-record-form]").addEventListener("submit",saveRecord);
 $$("[data-reset-record]").forEach(button=>button.addEventListener("click",resetRecordForm));
 $("[data-new-record]").addEventListener("click",()=>{resetRecordForm();showView("catalog");$("[data-record-editor]").scrollIntoView({behavior:"smooth"});});
 $("[data-igdb-form]").addEventListener("submit",runIGDBImport);
 $("[data-anilist-search]").addEventListener("click",searchAniList);
 $("[data-tmdb-search]").addEventListener("click",searchTMDB);
 $("[data-tmdb-token]").addEventListener("change",async event=>{
  tmdbToken=event.target.value.trim();
  if (sessionPassword && token) {
   try { await saveEncryptedVault(); adminToast("TMDB token bu cihazda şifreli saklandı.","success"); }
   catch(error) { adminToast("TMDB token saklanamadı: "+error.message,"error"); }
  }
 });
 $("[data-tmdb-token]").addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();searchTMDB();}});
 $("[data-save-homepage]").addEventListener("click",saveHomepage);
 $("[data-add-section]").addEventListener("click",()=>{
  homepage.sections = collectHomepageDraft();
  const type = $("[data-new-section-type]").value;
  homepage.sections.push({id:type+"-"+Date.now(),type,title:LABELS[type]+" arşivi",limit:6,visible:true});
  renderHomepageEditor();
 });
 $("[data-homepage-sections]").addEventListener("click",event=>{
  const row = event.target.closest("[data-home-row]");
  if (!row) return;
  homepage.sections = collectHomepageDraft();
  const index = Number(row.dataset.index);
  if (event.target.closest("[data-home-remove]")) homepage.sections.splice(index,1);
  if (event.target.closest("[data-home-up]") && index>0) [homepage.sections[index-1],homepage.sections[index]]=[homepage.sections[index],homepage.sections[index-1]];
  if (event.target.closest("[data-home-down]") && index<homepage.sections.length-1) [homepage.sections[index+1],homepage.sections[index]]=[homepage.sections[index],homepage.sections[index+1]];
  renderHomepageEditor();
 });
 $("[data-add-nav]").addEventListener("click",()=>{
  settings.navigation = collectSettings().navigation;
  settings.navigation.push({label:"Yeni bağlantı",href:"games.html",visible:true});
  renderNavigationEditor();
 });
 $("[data-navigation-list]").addEventListener("click",event=>{
  const row = event.target.closest("[data-nav-row]");
  if (!row || !event.target.closest("[data-nav-remove]")) return;
  row.remove();
 });
 $("[data-save-settings]").addEventListener("click",event=>{event.preventDefault();saveSettings();});
 $("[data-settings-form]").addEventListener("submit",event=>{event.preventDefault();saveSettings();});
 $("[data-record-form]").addEventListener("reset",()=>{});
 $("[data-export-backup]").addEventListener("click",exportBackup);
 $("[data-import-backup]").addEventListener("change",importBackup);
 $("[data-load-json]").addEventListener("click",loadRawJSON);
 $("[data-json-file]").addEventListener("change",loadRawJSON);
 $("[data-save-json]").addEventListener("click",saveRawJSON);
 $("[data-connect]").addEventListener("click",async()=>{
  const button=$("[data-connect]");button.disabled=true;button.textContent="Bağlanıyor…";
  try { await connectWithToken($("[data-github-token]").value); }
  catch(error) { setConnectionState(false,error.message);adminToast(error.message,"error"); }
  finally { button.disabled=false;button.textContent="Bağlan ve şifreli kaydet"; }
 });
 $("[data-forget-token]").addEventListener("click",()=>{
  if (!confirm("Bu cihazda saklanan GitHub ve TMDB token kayıtları kalıcı olarak silinsin mi?")) return;
  localStorage.removeItem(VAULT_KEY);
  clearMemory();
  adminToast("Şifreli token kaydı bu cihazdan silindi.","success");
 });
}
async function unlockAdmin(password) {
 if (!await verifyAdminPassword(password)) return false;
 sessionPassword = password;
 $("[data-admin-login]").hidden = true;
 $("[data-admin-app]").hidden = false;
 $("[data-admin-lock]").hidden = false;
 initUI();
 showView("overview");
 await restoreSavedConnection(password);
 if (!token) showView("connection");
 return true;
}
function setupLogin() {
 $("[data-login-form]").addEventListener("submit",async event=>{
  event.preventDefault();
  const input=$("[data-login-password]");
  const button=$("[data-login-submit]");
  const message=$("[data-login-message]");
  button.disabled=true;
  message.textContent="Parola doğrulanıyor…";
  try {
   const ok=await unlockAdmin(input.value);
   if (!ok) message.textContent="Parola doğru değil. Tekrar dene.";
   else message.textContent="";
  } catch(error) {
   message.textContent=error.message;
  } finally {
   input.value="";
   button.disabled=false;
  }
 });
 $("[data-admin-lock]").addEventListener("click",()=>{
  clearMemory();
  $("[data-admin-app]").hidden=true;
  $("[data-admin-login]").hidden=false;
  $("[data-admin-lock]").hidden=true;
  $("[data-login-message]").textContent="Oturum kilitlendi. Bu cihazdaki şifreli token kaydı korunuyor.";
  $("[data-login-password]").focus();
 });
}
function setupTheme() {
 let theme = "dark";
 try { theme = localStorage.getItem("kayit-defteri-theme") || "dark"; } catch {}
 document.documentElement.dataset.theme = theme;
 $$("[data-theme-toggle]").forEach(button=>button.addEventListener("click",()=>{
  theme=theme==="dark"?"light":"dark";
  document.documentElement.dataset.theme=theme;
  try { localStorage.setItem("kayit-defteri-theme",theme); } catch {}
 }));
}
setupTheme();
setupLogin();
