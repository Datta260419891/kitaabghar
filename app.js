"use strict";
pdfjsLib.GlobalWorkerOptions.workerSrc="lib/pdf.worker.min.js";
var $=function(s){return document.querySelector(s)};
var DPR=Math.min(window.devicePixelRatio||1,2.5);
/* ---------- storage (IndexedDB: meta, blobs) ---------- */
var db;
function idb(){return new Promise(function(ok,no){var r=indexedDB.open("kitaabghar",1);r.onupgradeneeded=function(){var d=r.result;d.createObjectStore("meta",{keyPath:"id"});d.createObjectStore("blobs")};r.onsuccess=function(){db=r.result;ok()};r.onerror=function(){no(r.error)}})}
function tx(st,mode,fn){return new Promise(function(ok,no){var t=db.transaction(st,mode),res=fn(t);t.oncomplete=function(){ok(res&&res.result)};t.onerror=function(){no(t.error)}})}
function allMeta(){return new Promise(function(ok){var o=[];var t=db.transaction("meta");t.objectStore("meta").openCursor().onsuccess=function(e){var c=e.target.result;if(c){o.push(c.value);c.continue()}else ok(o)}})}
function putMeta(m){return tx("meta","readwrite",function(t){t.objectStore("meta").put(m)})}
function getBlob(id){return new Promise(function(ok){var r=db.transaction("blobs").objectStore("blobs").get(id);r.onsuccess=function(){ok(r.result)}})}
function putBlob(id,b){return tx("blobs","readwrite",function(t){t.objectStore("blobs").put(b,id)})}
function delBook(id){return tx(["meta","blobs"],"readwrite",function(t){t.objectStore("meta").delete(id);t.objectStore("blobs").delete(id)})}
var G={theme:"auto",sort:"recent",colls:[]};try{G=Object.assign(G,JSON.parse(localStorage.kg_g||"{}"))}catch(e){}
function saveG(){try{localStorage.kg_g=JSON.stringify(G)}catch(e){}}
function toast(m){var t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove("on")},2000)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function isDark(){return G.theme==="dark"||(G.theme==="auto"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)}
function applyTheme(){var d=isDark();document.body.classList.toggle("dark",d);document.querySelector("meta[name=theme-color]").content=d?"#000000":"#fbfbfd"}
if(window.matchMedia)try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){if(G.theme==="auto")applyTheme()})}catch(e){}
/* ---------- bottom sheet ---------- */
function sheet(html,onclick){$("#sheet").innerHTML=html;$("#sheet").onclick=onclick||null;$("#sheet").classList.add("on");$("#sheetbg").classList.add("on")}
function closeSheet(){$("#sheet").classList.remove("on");$("#sheetbg").classList.remove("on")}
$("#sheetbg").onclick=closeSheet;
/* ---------- library ---------- */
var books=[];
async function loadLib(){books=await allMeta();renderLib()}
var cf="all";
function fmtT(sec){var m=Math.round(sec/60);if(m<60)return m+"m";return Math.floor(m/60)+"h "+(m%60)+"m"}
function collList(){var o=(G.colls||[]).slice();books.forEach(function(b){if(b.coll&&o.indexOf(b.coll)<0)o.push(b.coll)});return o}
function renderHome(){var last=books.slice().sort(function(a,b){return (b.opened||0)-(a.opened||0)})[0];
 $("#cont").innerHTML=last&&last.opened?(function(b){var pr=b.n>1?Math.round((b.page||0)/(b.n-1)*100):0;return '<div class="ccard" data-id="'+b.id+'"><div class="cv" '+(b.cover?'style="background-image:url('+b.cover+')"':"")+'></div><div class="ci"><small>Continue reading</small><h3>'+esc(b.name)+'</h3><p>Page '+((b.page||0)+1)+' of '+(b.n||"?")+' &middot; '+pr+'%</p><div class="pbar"><i style="width:'+pr+'%"></i></div><span class="go">Continue</span></div></div>'})(last):"";
 var tot=books.reduce(function(a,b){return a+(b.time||0)},0),fin=books.filter(function(b){return b.n>1&&Math.max(b.max||0,b.page||0)>=b.n-1}).length;
 $("#stats").innerHTML=books.length?'<div class="st"><b>'+books.length+'</b><span>Books</span></div><div class="st"><b>'+fmtT(tot)+'</b><span>Time reading</span></div><div class="st"><b>'+fin+'</b><span>Finished</span></div>':"";
 var cl=collList();$("#colls").innerHTML=books.length&&cl.length?'<button class="chip'+(cf==="all"?" on":"")+'" data-c="all">All</button>'+cl.map(function(c){return '<button class="chip'+(cf===c?" on":"")+'" data-c="'+esc(c)+'">'+esc(c)+' '+books.filter(function(b){return b.coll===c}).length+'</button>'}).join(""):"";if(cf!=="all"&&cl.indexOf(cf)<0)cf="all"}
function renderLib(){renderHome();var q=$("#q").value.toLowerCase().trim();var l=books.filter(function(b){return (!q||b.name.toLowerCase().indexOf(q)>=0)&&(cf==="all"||b.coll===cf)});
 l.sort(function(a,b){return G.sort==="name"?a.name.localeCompare(b.name):G.sort==="added"?b.added-a.added:(b.opened||b.added)-(a.opened||a.added)});
 $("#empty").style.display=books.length?"none":"block";
 $("#shelf").innerHTML=l.map(function(b){var pr=b.n>1?Math.round((b.page||0)/(b.n-1)*100):0;
  return '<div class="bkc" data-id="'+b.id+'"><div class="cv" '+(b.cover?'style="background-image:url('+b.cover+')"':"")+'>'+(b.cover?"":esc(b.type.toUpperCase()))+'</div><b>'+esc(b.name)+'</b><small>'+(b.n||"?")+' pages'+(pr?" &middot; "+pr+"%":"")+'</small>'+(pr?'<div class="pbar"><i style="width:'+pr+'%"></i></div>':"")+'</div>'}).join("")}
$("#colls").addEventListener("click",function(e){var c=e.target.closest("[data-c]");if(c){cf=c.dataset.c;renderLib()}});
$("#cont").addEventListener("click",function(e){var c=e.target.closest(".ccard");if(c)openBook(c.dataset.id)});
$("#q").oninput=renderLib;$("#sort").value=G.sort;$("#sort").onchange=function(){G.sort=this.value;saveG();renderLib()};
var press;
$("#shelf").addEventListener("click",function(e){var c=e.target.closest(".bkc");if(c)openBook(c.dataset.id)});
$("#shelf").addEventListener("contextmenu",function(e){var c=e.target.closest(".bkc");if(c){e.preventDefault();bookMenu(c.dataset.id)}});
$("#shelf").addEventListener("touchstart",function(e){var c=e.target.closest(".bkc");if(!c)return;clearTimeout(press);press=setTimeout(function(){press=-1;bookMenu(c.dataset.id)},600)},{passive:true});
["touchend","touchmove","touchcancel"].forEach(function(n){$("#shelf").addEventListener(n,function(){clearTimeout(press)},{passive:true})});
$("#shelf").addEventListener("click",function(e){if(press===-1){e.stopImmediatePropagation();press=0}},true);
function bookMenu(id){var b=books.find(function(x){return x.id===id});if(!b)return;
 sheet('<h3>'+esc(b.name)+'</h3><button class="opt" data-a="open"><b>Open</b></button><button class="opt" data-a="ren"><b>Rename</b></button><button class="opt" data-a="col"><b>Collection</b><span class="r">'+esc(b.coll||"None")+'</span></button><button class="opt" data-a="dl"><b>Save a copy to Files</b></button><button class="opt" data-a="shr"><b>Share file</b></button><button class="opt dng" data-a="del"><b>Remove from shelf</b></button>',async function(e){var a=e.target.closest("[data-a]");if(!a)return;a=a.dataset.a;
  if(a==="open"){closeSheet();openBook(id)}
  else if(a==="ren"){sheet('<h3>Rename</h3><input type="text" id="rn" value="'+esc(b.name)+'"><button class="pri" id="rok">Save</button>',async function(e){if(e.target.id==="rok"){b.name=$("#rn").value.trim()||b.name;await putMeta(b);closeSheet();renderLib()}})}
  else if(a==="col"){collSheet(b)}
  else if(a==="shr"){try{var bl2=await getBlob(id),fl=new File([bl2],b.name+(b.type==="pdf"?".pdf":".cbz"),{type:bl2.type||(b.type==="pdf"?"application/pdf":"application/zip")});if(navigator.canShare&&navigator.canShare({files:[fl]})){closeSheet();await navigator.share({files:[fl],title:b.name})}else toast("Sharing files is not supported here. Use Save a copy to Files.")}catch(e){if(e&&e.name!=="AbortError")toast("Could not share")}}
  else if(a==="dl"){var bl=await getBlob(id);var u=URL.createObjectURL(bl);var l=document.createElement("a");l.href=u;l.download=b.name+(b.type==="pdf"?".pdf":".cbz");l.click();setTimeout(function(){URL.revokeObjectURL(u)},4000);closeSheet()}
  else if(a==="del"){if(confirm("Remove '"+b.name+"' from this device?")){await delBook(id);closeSheet();loadLib()}}})}
function collSheet(b){var cl=collList();sheet('<h3>Collection</h3><button class="opt'+(!b.coll?" on":"")+'" data-n=""><b>None</b></button>'+cl.map(function(c){return '<button class="opt'+(b.coll===c?" on":"")+'" data-n="'+esc(c)+'"><b>'+esc(c)+'</b></button>'}).join("")+'<div style="margin-top:10px"><input type="text" id="nc" placeholder="New collection name"><button class="pri" id="ncb">Create and add</button></div>',async function(e){var o=e.target.closest("[data-n]"),name=null;if(o)name=o.dataset.n;else if(e.target.id==="ncb"){name=$("#nc").value.trim().slice(0,30);if(!name)return;if((G.colls||[]).indexOf(name)<0){G.colls=(G.colls||[]).concat(name);saveG()}}if(name===null)return;if(name)b.coll=name;else delete b.coll;await putMeta(b);closeSheet();renderLib();toast(name?"Added to "+name:"Removed from collection")})}
$("#file").onchange=async function(){var fs=Array.prototype.slice.call(this.files);this.value="";if(!fs.length)return;$("#lt").textContent="Adding books...";$("#load").classList.add("on");$("#rd").classList.add("on");$("#lib").classList.remove("on");
 var ok=0;for(var i=0;i<fs.length;i++){try{await addBook(fs[i]);ok++}catch(e){console.warn(e);toast("Could not add "+fs[i].name)}}
 $("#load").classList.remove("on");$("#rd").classList.remove("on");$("#lib").classList.add("on");await loadLib();if(ok)toast(ok+" book"+(ok>1?"s":"")+" added")};
async function addBook(f){var type=/\.pdf$/i.test(f.name)||f.type==="application/pdf"?"pdf":/\.(cbz|zip)$/i.test(f.name)?"cbz":"";if(!type)throw new Error("type");
 var id="b"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);var src=await openSrc(type,f);
 var cv=document.createElement("canvas");await src.draw(0,cv,160,220,1);var cover=cv.toDataURL("image/jpeg",.7);
 var m={id:id,name:f.name.replace(/\.(pdf|cbz|zip)$/i,""),type:type,n:src.n,cover:cover,added:Date.now(),page:0,marks:[],dir:"ltr",size:f.size};
 await putBlob(id,f);await putMeta(m);src.close()}
/* ---------- page sources ---------- */
async function openSrc(type,blob){
 if(type==="pdf"){var pdf=await pdfjsLib.getDocument({data:await blob.arrayBuffer()}).promise;var cache={};
  var s={n:pdf.numPages,pdf:pdf,close:function(){try{pdf.destroy()}catch(e){}},
   size:async function(i){var p=await pdf.getPage(i+1);var v=p.getViewport({scale:1});return[v.width,v.height]},
   draw:async function(i,cv,bw,bh,q){var p=await pdf.getPage(i+1);var v=p.getViewport({scale:1});var fit=Math.min(bw/v.width,bh/v.height);var sc=fit*DPR*q;var max=3600;if(v.width*sc>max)sc=max/v.width;if(v.height*sc>max)sc=Math.min(sc,max/v.height);
    var vp=p.getViewport({scale:sc});cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);cv.style.width=Math.floor(v.width*fit)+"px";cv.style.height=Math.floor(v.height*fit)+"px";
    await p.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;try{p.cleanup()}catch(e){}}};
  return s}
 var zip=await JSZip.loadAsync(blob);var names=Object.keys(zip.files).filter(function(k){return !zip.files[k].dir&&/\.(jpe?g|png|webp|gif)$/i.test(k)&&k.indexOf("__MACOSX")<0}).sort(function(a,b){return a.localeCompare(b,undefined,{numeric:true})});
 if(!names.length)throw new Error("empty");
 var imgs={};async function img(i){if(imgs[i])return imgs[i];var b=await zip.files[names[i]].async("blob");var u=URL.createObjectURL(b);var im=new Image();im.src=u;await im.decode().catch(function(){return new Promise(function(r){im.onload=r})});imgs[i]=im;var keys=Object.keys(imgs);if(keys.length>8){var k=keys[0];URL.revokeObjectURL(imgs[k].src);delete imgs[k]}return im}
 return{n:names.length,close:function(){},size:async function(i){var im=await img(i);return[im.naturalWidth,im.naturalHeight]},
  draw:async function(i,cv,bw,bh,q){var im=await img(i);var w=im.naturalWidth,h=im.naturalHeight;var fit=Math.min(bw/w,bh/h);var sc=Math.min(fit*DPR*q,1.5>1?3000/Math.max(w,h):1);cv.width=Math.max(1,Math.floor(w*sc));cv.height=Math.max(1,Math.floor(h*sc));cv.style.width=Math.floor(w*fit)+"px";cv.style.height=Math.floor(h*fit)+"px";cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height)}}}
/* ---------- reader ---------- */
var R=null;
var DEF={night:false,dir:"ltr",turn:"flip",facing:true,cover:true,gap:0,bright:0,pbg:"gray"};
function S(){return R.m.set}
async function openBook(id){var m=books.find(function(x){return x.id===id});if(!m)return;$("#lt").textContent="Opening...";$("#load").classList.add("on");$("#lib").classList.remove("on");$("#rd").classList.add("on");
 try{var blob=await getBlob(id);var src=await openSrc(m.type,blob);m.set=Object.assign({},DEF,m.set||{});if(!m.set.v2){m.set.v2=1;if(m.set.turn==="slide")m.set.turn="flip"}m.opened=Date.now();
  R={m:m,src:src,page:Math.min(m.page||0,src.n-1),sheet:null,busy:false,z:{s:1,x:0,y:0},outline:null,vobs:null};
  $("#ttl").textContent=m.name;$("#sl").max=src.n;$("#pt").textContent=src.n;$("#bToc").style.display=m.type==="pdf"?"":"none";$("#bTts").style.display=m.type==="pdf"&&window.speechSynthesis?"":"none";ttsStop();$("#bSr").style.display=m.type==="pdf"?"":"none";
  $("#rd").classList.remove("hide");setBg();$("#dim").style.opacity=S().bright;await layout(true);$("#load").classList.remove("on");putMeta(m);
 }catch(e){console.warn(e);$("#load").classList.remove("on");toast("Could not open this file");closeBook()}}
async function closeBook(){ttsStop();if(R){try{R.src.close()}catch(e){}if(R.m)await putMeta(R.m);R=null}$("#stage").innerHTML="";$("#rd").classList.remove("on");$("#lib").classList.add("on");loadLib()}
$("#back").onclick=closeBook;
function setBg(){$("#stage").classList.toggle("inv",!!S().night);var c={gray:"#2a2a2c",black:"#000",sepia:"#d9c9a3",white:"#e9e9e9"}[S().pbg]||"#2a2a2c";$("#stage").style.setProperty("--rbg",c)}
function box(){var st=$("#stage");return[st.clientWidth,st.clientHeight]}
function spreadOn(){var b=box();return S().dir!=="v"&&S().facing&&b[0]>b[1]*1.1&&R.src.n>1}
function sheets(){var n=R.src.n,o=[];if(spreadOn()){var i=0;if(S().cover){o.push([0]);i=1}for(;i<n;i+=2)o.push(i+1<n?[i,i+1]:[i])}else for(var j=0;j<n;j++)o.push([j]);return o}
function sheetIdx(p,sh){for(var i=0;i<sh.length;i++)if(sh[i].indexOf(p)>=0)return i;return 0}
async function layout(first){var st=$("#stage");st.onscroll=null;clearTimeout(st.t);if(R.flip){try{R.flip.destroy()}catch(e){}R.flip=null}st.innerHTML="";R.sheet=null;
 if(S().dir==="v"){st.classList.add("v");return vertical()}
 st.classList.remove("v");if(S().turn==="flip"&&window.St&&St.PageFlip)return flipBook();R.sh=sheets();R.si=sheetIdx(R.page,R.sh);var el=await buildSheet(R.si);st.appendChild(el);R.sheet=el;R.z={s:1,x:0,y:0};ui();prefetch()}
var pcache={};
async function buildSheet(si,q){var ps=R.sh[si],b=box(),el=document.createElement("div");el.className="sheet"+(S().dir==="rtl"?" rtl":"");var z=document.createElement("div");z.className="z";z.style.setProperty("--gap",ps.length>1?"0px":"0px");el.appendChild(z);
 var w=(b[0]-8)/ps.length,h=b[1]-8;var cvs=ps.map(function(){var c=document.createElement("canvas");z.appendChild(c);return c});
 await Promise.all(ps.map(function(p,i){return R.src.draw(p,cvs[i],w,h,q||1.4)}));
 if(S().dir==="rtl")z.style.flexDirection="row-reverse";return el}
function prefetch(){}
function ui(){var p=R.page+1;$("#pn").textContent=p;$("#sl").value=p;var on=R.m.marks.some(function(m){return m.p===R.page});$("#bBm").classList.toggle("on",on);$("#bBm").innerHTML=on?"&#9733;":"&#9734;"}
function save(){R.m.page=R.page;R.m.max=Math.max(R.m.max||0,R.page);clearTimeout(save.t);save.t=setTimeout(function(){putMeta(R.m)},400)}
async function goSheet(d){if(R.flip){var rt=S().dir==="rtl",dd=rt?-d:d;if(dd>0){if(R.flip.getCurrentPageIndex()>=R.flip.getPageCount()-(R.spread?2:1)){toast(rt?"First page":"Last page");return}R.flip.setting.disableFlipByClick=false;R.flip.flipNext("bottom");R.flip.setting.disableFlipByClick=true}else{if(R.flip.getCurrentPageIndex()<=0){toast(rt?"Last page":"First page");return}R.flip.setting.disableFlipByClick=false;R.flip.flipPrev("bottom");R.flip.setting.disableFlipByClick=true}return}if(R.busy||R.m.set.dir==="v")return;var ni=R.si+d;if(ni<0||ni>=R.sh.length){toast(d>0?"Last page":"First page");return}
 R.busy=true;var st=$("#stage"),old=R.sheet,nx=await buildSheet(ni),rtl=S().dir==="rtl",fwd=d>0,sgn=(fwd!==rtl)?1:-1;/* sgn=1: new page arrives from right */
 R.z={s:1,x:0,y:0};
 if(S().turn==="curl"){
  var spineLeft=sgn>0;/* forward LTR: spine at left edge, cover page lifts */
  if(fwd){st.insertBefore(nx,old);old.style.transformOrigin=spineLeft?"0 50%":"100% 50%";old.style.zIndex=3;var sh=document.createElement("div");sh.className="shd";old.appendChild(sh);
   old.style.transition="transform .5s ease-in,opacity .12s .4s";sh.style.transition="background .5s";sh.style.background="linear-gradient(90deg,#0000,#0000)";
   requestAnimationFrame(function(){requestAnimationFrame(function(){old.style.transform="rotateY("+(spineLeft?-95:95)+"deg)";old.style.opacity="0.0";sh.style.background=spineLeft?"linear-gradient(90deg,#0008,#0000)":"linear-gradient(270deg,#0008,#0000)"})})}
  else{nx.style.transformOrigin=spineLeft?"0 50%":"100% 50%";nx.style.zIndex=3;nx.style.transform="rotateY("+(spineLeft?-95:95)+"deg)";nx.style.opacity="0";st.appendChild(nx);
   nx.style.transition="transform .5s ease-out,opacity .15s";requestAnimationFrame(function(){requestAnimationFrame(function(){nx.style.transform="none";nx.style.opacity="1"})})}
  await new Promise(function(r){setTimeout(r,540)});
 }else{nx.style.transform="translateX("+(sgn*100)+"%)";st.appendChild(nx);old.style.transition=nx.style.transition="transform .28s ease";
  requestAnimationFrame(function(){requestAnimationFrame(function(){old.style.transform="translateX("+(-sgn*100)+"%)";nx.style.transform="none"})});await new Promise(function(r){setTimeout(r,300)})}
 if(old.parentNode)old.parentNode.removeChild(old);nx.style.transition="";nx.style.zIndex="";R.sheet=nx;R.si=ni;R.page=R.sh[ni][0];if(R.sh[ni].length===1&&R.page===0&&R.sh[0].length===1)R.page=0;R.busy=false;ui();save()}
async function goPage(p){if(!R)return;p=Math.max(0,Math.min(R.src.n-1,p));R.page=p;save();if(R.flip){var ix=pgIdx(p);R.flip.turnToPage(ix);flipRender(ix);ui();return}if(S().dir==="v"){var el=document.querySelector('.vp[data-i="'+p+'"]');if(el)$("#stage").scrollTop=el.offsetTop-4;ui();return}
 R.busy=true;R.si=sheetIdx(p,R.sh);var nx=await buildSheet(R.si);var st=$("#stage");st.innerHTML="";st.appendChild(nx);R.sheet=nx;R.z={s:1,x:0,y:0};R.busy=false;R.page=R.sh[R.si][0]===p||R.sh[R.si].indexOf(p)<0?R.sh[R.si][0]:R.sh[R.si][0];ui();save()}
/* vertical continuous */
async function vertical(){var st=$("#stage"),b=box(),sz=await R.src.size(0),w=Math.min(b[0]-8,900),h=w*sz[1]/sz[0];st.innerHTML="";var gap=S().gap||6;st.style.setProperty("--gap",gap+"px");
 var frag=document.createDocumentFragment();for(var i=0;i<R.src.n;i++){var d=document.createElement("div");d.className="vp";d.dataset.i=i;d.style.width=w+"px";d.style.height=h+"px";frag.appendChild(d)}st.appendChild(frag);
 if(R.vobs)R.vobs.disconnect();R.vw=w;
 R.vobs=new IntersectionObserver(function(es){es.forEach(function(e){var d=e.target;if(e.isIntersecting&&!d.dataset.r){d.dataset.r=1;var c=document.createElement("canvas");R.src.draw(+d.dataset.i,c,w,99999,1.3).then(function(){d.style.height=c.style.height;d.style.width=c.style.width;d.appendChild(c)}).catch(function(){d.dataset.r=""})}else if(!e.isIntersecting&&d.dataset.r&&d.firstChild){d.removeChild(d.firstChild);d.dataset.r=""}})},{root:st,rootMargin:"600px 0px"});
 st.querySelectorAll(".vp").forEach(function(d){R.vobs.observe(d)});
 var t=st.querySelector('.vp[data-i="'+R.page+'"]');if(t)st.scrollTop=t.offsetTop-4;ui();
 st.onscroll=function(){clearTimeout(st.t);st.t=setTimeout(function(){var ch=st.querySelectorAll(".vp");var mid=st.scrollTop+st.clientHeight*.3;var lo=0;for(var i=0;i<ch.length;i++){if(ch[i].offsetTop<=mid)lo=i;else break}R.page=lo;ui();save()},120)}}

/* ---------- book flip (StPageFlip, MIT) ---------- */
function fTap(x){var b=box(),f=x/b[0],rt=S().dir==="rtl";if(f<.22)goSheet(rt?1:-1);else if(f>.78)goSheet(rt?-1:1);else $("#rd").classList.toggle("hide")}
function pgIdx(p){var n=R.src.n;return S().dir==="rtl"?R.pad+(n-1-p):p}
function idxPg(i){var n=R.src.n;if(S().dir==="rtl"){var q=n-1-(i-R.pad);return Math.max(0,Math.min(n-1,q))}return Math.max(0,Math.min(n-1,i))}
function flipRender(ix){var pages=R.fp,keep=R.spread?5:4;for(var i=0;i<pages.length;i++){var d=pages[i],near=Math.abs(i-ix)<=keep;if(near&&!d.dataset.r&&d.dataset.pg!==""){d.dataset.r=1;(function(d){var c=document.createElement("canvas");R.src.draw(+d.dataset.pg,c,R.pw,R.ph,1.4).then(function(){c.style.width="100%";c.style.height="100%";c.style.objectFit="contain";d.appendChild(c)}).catch(function(){d.dataset.r=""})})(d)}else if(!near&&d.dataset.r&&d.firstChild){d.removeChild(d.firstChild);d.dataset.r=""}}}
async function flipBook(){var st=$("#stage"),b=box(),n=R.src.n,rtl=S().dir==="rtl";R.spread=spreadOn();R.pad=0;
 var sz=await R.src.size(Math.min(R.page,n-1));var ratio=sz[0]/sz[1];
 var cw=R.spread?b[0]/2:b[0];var ph=Math.min(b[1]-8,(cw-4)/ratio);R.pw=ph*ratio;R.ph=ph;
 var wrap=document.createElement("div");wrap.id="fb";st.appendChild(wrap);
 var pages=[],order=[];for(var i=0;i<n;i++)order.push(i);if(rtl){order.reverse();if(n%2){order.unshift(-1);R.pad=1}}
 pages=order.map(function(p){var d=document.createElement("div");d.className="pgf";d.dataset.pg=p;d.dataset.density="soft";wrap.appendChild(d);return d});R.fp=pages;
 var cover=S().cover&&R.spread;
 var pf=new St.PageFlip(wrap,{width:Math.round(R.pw),height:Math.round(R.ph),size:"stretch",minWidth:R.spread?60:Math.round(b[0]/2)+1,maxWidth:3000,minHeight:60,maxHeight:4000,showCover:cover,usePortrait:true,mobileScrollSupport:false,flippingTime:650,maxShadowOpacity:.55,drawShadow:true,disableFlipByClick:true,swipeDistance:25,startPage:pgIdx(R.page),clickEventForward:false,useMouseEvents:true});
 R.flip=pf;pf.loadFromHTML(pages);if(pgIdx(R.page)>0)pf.turnToPage(pgIdx(R.page));
 pf.on("flip",function(e){var p=idxPg(e.data);R.page=p;ui();save();flipRender(e.data)});
 pf.on("changeState",function(e){R.busy=e.data!=="read"&&e.data!=="fold_corner"&&false});
 flipRender(pgIdx(R.page));ui()}
/* ---------- read aloud (browser speech, PDFs with text) ---------- */
var TT={on:false};
function ttsStop(){TT.on=false;try{speechSynthesis.cancel()}catch(e){}var b=$("#bTts");if(b)b.classList.remove("on")}
async function ttsRun(){if(!TT.on||!R)return;var my=R,p;try{var pg=await R.src.pdf.getPage(R.page+1);var tc=await pg.getTextContent();p=tc.items.map(function(t){return t.str}).join(" ").replace(/\s+/g," ").trim()}catch(e){p=""}
 if(!TT.on||R!==my)return;
 if(!p){if(R.page<R.src.n-1){goPage(R.page+1);setTimeout(ttsRun,600)}else ttsStop();return}
 var chunks=p.match(/[^.!?।]+[.!?।]?\s*/g)||[p],q=[],cur="";chunks.forEach(function(c){if((cur+c).length>260){if(cur)q.push(cur);cur=c}else cur+=c});if(cur)q.push(cur);
 var hi=/[\u0900-\u097F]/.test(p);
 q.forEach(function(t,i){var u=new SpeechSynthesisUtterance(t);if(hi)u.lang="hi-IN";if(i===q.length-1)u.onend=function(){if(!TT.on||R!==my)return;if(R.page<R.src.n-1){goPage(R.page+1);setTimeout(ttsRun,500)}else{ttsStop();toast("Finished")}};u.onerror=function(){};speechSynthesis.speak(u)})}
$("#bTts").onclick=function(){if(TT.on){ttsStop();toast("Stopped");return}TT.on=true;this.classList.add("on");toast("Reading this page aloud");try{speechSynthesis.cancel()}catch(e){}ttsRun()};
/* gestures */
var G2={t:[],lt:0,ox:0,oy:0};
function tr(){var z=R.z;R.sheet.querySelector(".z").style.transform="translate("+z.x+"px,"+z.y+"px) scale("+z.s+")"}
function clampZ(){var b=box(),z=R.z;var w=b[0]*z.s,h=b[1]*z.s;z.x=Math.max(Math.min(0,b[0]-w),Math.min(0,z.x));z.y=Math.max(Math.min(0,b[1]-h),Math.min(0,z.y));if(z.s<=1){z.x=0;z.y=0}}
var st0=$("#stage"),g={};
st0.addEventListener("touchstart",function(e){if(R&&R.flip){g.x=e.touches[0].clientX;g.y=e.touches[0].clientY;g.t=Date.now();g.moved=0;g.lx=g.x;g.ly=g.y;g.i0=R.flip.getCurrentPageIndex();return}if(!R||S().dir==="v")return;if(e.touches.length===2){g.pinch=dist(e.touches);g.s0=R.z.s;g.cx=(e.touches[0].clientX+e.touches[1].clientX)/2;g.cy=(e.touches[0].clientY+e.touches[1].clientY)/2;g.sw=0}else{g.x=g.px=e.touches[0].clientX;g.y=g.py=e.touches[0].clientY;g.t=Date.now();g.moved=0;g.pinch=0}},{passive:true});
function dist(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
st0.addEventListener("touchmove",function(e){if(R&&R.flip){g.lx=e.touches[0].clientX;g.ly=e.touches[0].clientY;g.moved=Math.max(g.moved||0,Math.hypot(g.lx-g.x,g.ly-g.y));return}if(!R||S().dir==="v"||!R.sheet)return;e.preventDefault();if(e.touches.length===2&&g.pinch){var ns=Math.max(1,Math.min(6,g.s0*dist(e.touches)/g.pinch));var z=R.z,k=ns/z.s;z.x=g.cx-(g.cx-z.x)*k;z.y=g.cy-(g.cy-z.y)*k;z.s=ns;clampZ();tr();g.moved=99}
 else if(e.touches.length===1&&!g.pinch){var x=e.touches[0].clientX,y=e.touches[0].clientY;if(R.z.s>1){R.z.x+=x-g.px;R.z.y+=y-g.py;clampZ();tr()}g.px=x;g.py=y;g.moved=Math.max(g.moved,Math.hypot(x-g.x,y-g.y))}},{passive:false});
st0.addEventListener("touchend",function(e){g.lt2=Date.now();if(R&&R.flip){if(g.moved<10&&Date.now()-g.t<500){fTap(g.x);return}var dx=g.lx-g.x,dy=g.ly-g.y,i0=g.i0;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)setTimeout(function(){if(R&&R.flip&&R.flip.getState()==="read"&&R.flip.getCurrentPageIndex()===i0)goSheet((dx<0)!==(S().dir==="rtl")?1:-1)},900);return}if(!R||S().dir==="v"||e.touches.length)return;if(g.pinch){g.pinch=0;return}
 var dx=g.px-g.x,dy=g.py-g.y,dt=Date.now()-g.t;var rtl=S().dir==="rtl";
 if(g.moved>40&&Math.abs(dx)>Math.abs(dy)*1.5&&R.z.s<=1.02){goSheet((dx<0)!==rtl?1:-1);return}
 if(g.moved<12&&dt<500){var now=Date.now(),b=box();if(now-G2.lt<320){G2.lt=0;dbl(g.x,g.y);return}G2.lt=now;var X=g.x,sx=g;setTimeout(function(){if(G2.lt&&Date.now()-G2.lt>=300){G2.lt=0;tap(X,b)}},330)}},{passive:true});
function dbl(x,y){var z=R.z;if(z.s>1){z.s=1;z.x=0;z.y=0}else{z.s=2.6;z.x=x-(x*2.6);z.y=y-(y*2.6);clampZ()}R.sheet.querySelector(".z").style.transition="transform .2s";tr();setTimeout(function(){R.sheet&&R.sheet.querySelector(".z")&&(R.sheet.querySelector(".z").style.transition="")},240)}
function tap(x,b){var rtl=S().dir==="rtl";if(R.z.s>1.02){$("#rd").classList.toggle("hide");return}var f=x/b[0];if(f<.3)goSheet(rtl?1:-1);else if(f>.7)goSheet(rtl?-1:1);else $("#rd").classList.toggle("hide")}
st0.addEventListener("click",function(e){if(Date.now()-(g.lt2||0)<800&&false)return;if(R&&S().dir==="v")$("#rd").classList.toggle("hide")});
/* mouse/keyboard for desktop */
var md;st0.addEventListener("mousedown",function(e){if(Date.now()-(g.lt2||0)<800)return;md={x:e.clientX,t:Date.now()}});st0.addEventListener("mouseup",function(e){if(R&&R.flip){if(md&&Math.abs(e.clientX-md.x)<6)fTap(e.clientX);md=null;return}if(!md||!R||S().dir==="v")return;var dx=e.clientX-md.x,rtl=S().dir==="rtl";if(Math.abs(dx)>50)goSheet((dx<0)!==rtl?1:-1);else if(Math.abs(dx)<6)tap(e.clientX,box());md=null});
document.addEventListener("keydown",function(e){if(!R||!$("#rd").classList.contains("on"))return;var rtl=S().dir==="rtl";if(e.key==="ArrowRight")goSheet(rtl?-1:1);else if(e.key==="ArrowLeft")goSheet(rtl?1:-1);else if(e.key==="Escape")closeBook()});
$("#sl").oninput=function(){$("#pn").textContent=this.value};$("#sl").onchange=function(){goPage(+this.value-1)};
window.addEventListener("resize",function(){if(R){clearTimeout(resize.t);resize.t=setTimeout(function(){layout()},250)}});
function resize(){}
/* bookmarks, contents, search, settings */
$("#bBm").onclick=function(){var i=R.m.marks.findIndex(function(m){return m.p===R.page});if(i>=0){R.m.marks.splice(i,1);toast("Bookmark removed");ui();save();return}
 sheet('<h3>Bookmark page '+(R.page+1)+'</h3><input type="text" id="bmn" placeholder="Note (optional)"><button class="pri" id="bok">Save bookmark</button>',function(e){if(e.target.id==="bok"){R.m.marks.push({p:R.page,note:$("#bmn").value.trim(),t:Date.now()});R.m.marks.sort(function(a,b){return a.p-b.p});closeSheet();ui();save();toast("Bookmarked")}})};
function listSheet(title,rows,extra){sheet('<h3>'+title+'</h3>'+(extra||"")+(rows.length?rows.map(function(r){return '<button class="opt" data-p="'+r.p+'" style="padding-left:'+(4+(r.l||0)*14)+'px"><span><b>'+esc(r.t)+'</b>'+(r.s?'<small>'+esc(r.s)+'</small>':"")+'</span><span class="r">'+(r.p+1)+(r.x?' <span class="dng" data-x="'+r.p+'">&#10005;</span>':"")+'</span></button>'}).join(""):'<div class="opt" style="color:var(--tx2)">Nothing here yet.</div>'),function(e){var x=e.target.closest("[data-x]");if(x){R.m.marks=R.m.marks.filter(function(m){return m.p!==+x.dataset.x});ui();save();$("#bMk").click();return}var o=e.target.closest("[data-p]");if(o){closeSheet();goPage(+o.dataset.p)}})}
$("#bToc").onclick=async function(){var ex='<div style="display:flex;gap:6px;margin-bottom:6px"><button class="seg"><button id="tTab1" class="on">Contents</button><button id="tTab2">Bookmarks</button></button></div>';
 if(R.outline===null){try{var o=await R.src.pdf.getOutline();var rows=[];async function walk(a,l){for(var i=0;i<(a||[]).length;i++){var it=a[i],p=null;try{var d=it.dest;if(typeof d==="string")d=await R.src.pdf.getDestination(d);if(d&&d[0]!=null)p=typeof d[0]==="object"?await R.src.pdf.getPageIndex(d[0]):d[0]}catch(e){}if(p!=null)rows.push({t:it.title||"Untitled",p:p,l:l});await walk(it.items,l+1)}}await walk(o,0);R.outline=rows}catch(e){R.outline=[]}}
 var rows=R.outline;sheet('<h3>Contents</h3><div class="seg" style="margin-bottom:6px"><button class="on" id="tt1">Contents</button><button id="tt2">Bookmarks</button></div><div id="tl"></div>',function(e){if(e.target.id==="tt1"||e.target.id==="tt2"){$("#tt1").classList.toggle("on",e.target.id==="tt1");$("#tt2").classList.toggle("on",e.target.id==="tt2");fill(e.target.id==="tt1")}var x=e.target.closest("[data-x]");if(x){R.m.marks=R.m.marks.filter(function(m){return m.p!==+x.dataset.x});ui();save();fill(false);return}var o=e.target.closest("[data-p]");if(o){closeSheet();goPage(+o.dataset.p)}});
 function fill(c){var l=c?rows:R.m.marks.map(function(m){return{t:"Page "+(m.p+1),s:m.note,p:m.p,x:1}});$("#tl").innerHTML=l.length?l.map(function(r){return '<button class="opt" data-p="'+r.p+'" style="padding-left:'+(4+(r.l||0)*14)+'px"><span><b>'+esc(r.t)+'</b>'+(r.s?'<small>'+esc(r.s)+'</small>':"")+'</span><span class="r">'+(r.p+1)+(r.x?' <span class="dng" data-x="'+r.p+'">&#10005;</span>':"")+'</span></button>'}).join(""):'<div class="opt" style="color:var(--tx2)">'+(c?"This book has no contents list. Use Bookmarks or the page slider.":"No bookmarks yet. Tap the star on a page.")+'</div>'}
 fill(rows.length>0);if(!rows.length){$("#tt1").classList.remove("on");$("#tt2").classList.add("on")}};
var searching=0;
$("#bSr").onclick=function(){sheet('<h3>Search in book</h3><input type="text" id="sq" placeholder="Type a word and press Go" autocomplete="off"><button class="pri" id="sgo">Go</button><div id="sres"></div>',function(e){if(e.target.id==="sgo")doSearch();var o=e.target.closest("[data-p]");if(o){searching++;closeSheet();goPage(+o.dataset.p)}});$("#sq").onkeydown=function(e){if(e.key==="Enter")doSearch()};setTimeout(function(){$("#sq").focus()},300)};
async function doSearch(){var q=$("#sq").value.trim().toLowerCase();if(!q)return;var my=++searching,out=[],n=R.src.n,res=$("#sres");res.innerHTML="";
 for(var i=0;i<n&&out.length<200;i++){if(my!==searching||!$("#sres"))return;if(i%10===0)$("#sgo").textContent="Searching "+Math.round(i/n*100)+"%";var p=await R.src.pdf.getPage(i+1),tc=await p.getTextContent();var s=tc.items.map(function(t){return t.str}).join(" ");var k=s.toLowerCase().indexOf(q);if(k>=0){var sn=s.slice(Math.max(0,k-40),k+q.length+60).replace(/\s+/g," ");out.push({p:i,sn:sn});if($("#sres"))res.insertAdjacentHTML("beforeend",'<button class="opt" data-p="'+i+'"><span><small>'+esc(sn)+'</small></span><span class="r">p.'+(i+1)+'</span></button>')}try{p.cleanup()}catch(e){}}
 if($("#sgo"))$("#sgo").textContent="Go";if($("#sres")&&!out.length)res.innerHTML='<div class="opt" style="color:var(--tx2)">No match. Scanned PDFs with no text layer cannot be searched.</div>'}
$("#bSet").onclick=function(){var s=S();function sg(k,opts){return '<div class="seg">'+opts.map(function(o){return '<button data-k="'+k+'" data-v="'+o[0]+'" class="'+(String(s[k])===String(o[0])?"on":"")+'">'+o[1]+'</button>'}).join("")+'</div>'}
 sheet('<h3>Reading settings</h3><div class="opt"><span><b>Direction</b></span>'+sg("dir",[["ltr","Left to right"],["rtl","Right to left"],["v","Vertical"]])+'</div><div class="opt"><span><b>Page turn</b></span>'+sg("turn",[["flip","Book flip"],["curl","Curl"],["slide","Slide"]])+'</div><div class="opt"><span><b>Two pages (landscape)</b></span>'+sg("facing",[["true","On"],["false","Off"]])+'</div><div class="opt"><span><b>Cover alone</b></span>'+sg("cover",[["true","On"],["false","Off"]])+'</div><div class="opt"><span><b>Background</b></span>'+sg("pbg",[["gray","Gray"],["black","Black"],["sepia","Sepia"],["white","White"]])+'</div><div class="opt"><span><b>Night pages</b></span>'+sg("night",[["false","Off"],["true","On"]])+'</div><div class="opt"><span><b>Brightness</b></span><input type="range" id="br" min="0" max="70" value="'+Math.round(s.bright*100)+'"><span class="r">dim</span></div><button class="opt" data-k="go"><span><b>Go to page...</b></span></button>',function(e){var b=e.target.closest("[data-k]");if(!b)return;if(b.dataset.k==="go"){sheet('<h3>Go to page</h3><input type="text" inputmode="numeric" id="gp" placeholder="1 - '+R.src.n+'"><button class="pri" id="gok">Go</button>',function(e){if(e.target.id==="gok"){var v=parseInt($("#gp").value);if(v){closeSheet();goPage(v-1)}}});return}
  var v=b.dataset.v;s[b.dataset.k]=v==="true"?true:v==="false"?false:v;putMeta(R.m);closeSheet();setBg();layout()});
 $("#br").oninput=function(){s.bright=this.value/100;$("#dim").style.opacity=s.bright;putMeta(R.m)}};
/* library settings */
$("#libset").onclick=function(){var cl=collList();sheet('<h3>KitaabGhar</h3><div class="opt"><span><b>Appearance</b></span><div class="seg"><button data-t="auto" class="'+(G.theme==="auto"?"on":"")+'">Auto</button><button data-t="light" class="'+(G.theme==="light"?"on":"")+'">Light</button><button data-t="dark" class="'+(G.theme==="dark"?"on":"")+'">Dark</button></div></div>'+(cl.length?'<div class="opt" style="display:block"><b>Collections</b>'+cl.map(function(c){return '<div class="opt" style="border:0;padding:6px 0"><span>'+esc(c)+'</span><button class="dng" data-dc="'+esc(c)+'">Delete</button></div>'}).join("")+'<small style="color:var(--tx2)">Deleting a collection keeps its books.</small></div>':"")+'<button class="opt" data-sh="1"><b>Share KitaabGhar</b></button><div class="opt" style="display:block;color:var(--tx2);font-size:13px">Your books are saved only inside this browser on this device and are never uploaded. Clearing Safari website data removes them, so keep your originals. Tip: Safari, Share, Add to Home Screen.<br><br>Reader built with PDF.js (Apache-2.0), JSZip (MIT) and StPageFlip (MIT).</div>',async function(e){var t=e.target.closest("[data-t]");if(t){G.theme=t.dataset.t;saveG();applyTheme();closeSheet();return}var d=e.target.closest("[data-dc]");if(d){var n=d.dataset.dc;if(!confirm("Delete collection '"+n+"'? Books stay on your shelf."))return;G.colls=(G.colls||[]).filter(function(c){return c!==n});saveG();for(var k=0;k<books.length;k++)if(books[k].coll===n){delete books[k].coll;await putMeta(books[k])}closeSheet();renderLib();return}if(e.target.closest("[data-sh]")){var u=location.origin+"/";try{if(navigator.share){await navigator.share({title:"KitaabGhar",text:"Free PDF and comic reader with a real page turn",url:u})}else{await navigator.clipboard.writeText(u);toast("Link copied")}}catch(x){}}})};
$("#exit").onclick=function(){if(history.length>1)history.back();else location.href="https://crackexam.co.in"};
var tk=0;setInterval(function(){if(R&&R.m&&$("#rd").classList.contains("on")&&!document.hidden){R.m.time=(R.m.time||0)+10;if(++tk%6===0)putMeta(R.m)}},10000);
applyTheme();
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
idb().then(loadLib).catch(function(){toast("Storage not available in private mode")});
