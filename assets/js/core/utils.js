export const TYPES=["games","movies","series","anime"],LABELS={games:"Oyun",movies:"Film",series:"Dizi",anime:"Anime"};
export const STATUS={games:["Oynamak istiyorum","Oynuyorum","Tamamladım","Yarıda bıraktım","Ara verdim","Tekrar oynuyorum"],movies:["İzlemek istiyorum","İzledim","Tekrar izleyeceğim","İzlemeyi bıraktım"],series:["İzlemek istiyorum","İzliyorum","Tamamladım","Ara verdim","Bıraktım"],anime:["İzlemek istiyorum","İzliyorum","Tamamladım","Ara verdim","Bıraktım"]};
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export const title=i=>i.title||i.name||"Başlıksız";
export const poster=i=>i.poster||i.posterUrl||i.cover||"";
export const year=i=>String(i.releaseDate||i.firstAirDate||i.year||"").slice(0,4);
export function slug(v){return String(v).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ı/g,"i").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
export function toast(message,kind="info"){let r=$("[data-toast-region]");if(!r){r=document.createElement("div");r.className="toast-region";r.dataset.toastRegion="";r.setAttribute("aria-live","polite");document.body.append(r);}const n=document.createElement("div");n.className="toast";n.dataset.kind=kind;n.textContent=message;r.append(n);requestAnimationFrame(()=>n.classList.add("is-visible"));setTimeout(()=>{n.classList.remove("is-visible");setTimeout(()=>n.remove(),200);},3400);}
export function download(name,text,mime="application/json"){const u=URL.createObjectURL(new Blob([text],{type:mime}));const a=document.createElement("a");a.href=u;a.download=name;a.click();URL.revokeObjectURL(u);}
