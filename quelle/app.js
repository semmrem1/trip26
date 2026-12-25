const $=s=>document.querySelector(s), txt=id=>document.getElementById(id).textContent;
const blob=t=>URL.createObjectURL(new Blob([t],{type:'text/javascript'}));
const ml=await import(blob(txt('lib')));
ml.setWorkerUrl(blob(txt('worker')));
const {S,touren,grenzen}=JSON.parse(txt('daten'));
const TAG=864e5, t0=Date.parse(S[0].d), N=S.length;
S.forEach((s,i)=>{s.i=i;s.t=(Date.parse(s.d)-t0)/TAG});
const ENDE=S[N-1].t+1, ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches;
const df=(t,o)=>new Intl.DateTimeFormat('de-CH',{timeZone:'UTC',...o}).format(t0+Math.floor(t)*TAG);
const zahl=n=>Math.round(n).toLocaleString('de-CH');
const MODUS={flug:'mit dem Flugzeug',van:'mit dem Camper',bus:'mit dem Bus',auto:'auf der Strasse',schiff:'mit dem Schiff',bahn:'mit der Bahn',fuss:'zu Fuss'};

/* Etappen: Grosskreis, oder die aufgezeichnete Spur (s.spur) falls vorhanden */
const R=Math.PI/180;
function kreis(a,b,n){
  const v=p=>[Math.cos(p.lat*R)*Math.cos(p.lng*R),Math.cos(p.lat*R)*Math.sin(p.lng*R),Math.sin(p.lat*R)];
  const A=v(a),B=v(b),w=Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])),out=[];
  for(let k=0;k<=n;k++){const f=k/n,s1=w<1e-7?1-f:Math.sin((1-f)*w)/Math.sin(w),s2=w<1e-7?f:Math.sin(f*w)/Math.sin(w);
    const q=A.map((x,j)=>x*s1+B[j]*s2);out.push([Math.atan2(q[1],q[0])/R,Math.atan2(q[2],Math.hypot(q[0],q[1]))/R])}
  return out}
const dist=(a,b)=>{const h=Math.sin((b[1]-a[1])*R/2)**2+Math.cos(a[1]*R)*Math.cos(b[1]*R)*Math.sin((b[0]-a[0])*R/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const L=S.slice(1).map((b,i)=>{const a=S[i],flug=b.m==='flug';
  const h=[a,...(b.via||[]).map(([lng,lat])=>({lng,lat})),b];
  const p=b.spur||h.slice(1).flatMap((q,j)=>kreis(h[j],q,flug?80:16).slice(j?1:0));
  for(let k=1;k<p.length;k++){while(p[k][0]-p[k-1][0]>180)p[k][0]-=360;while(p[k][0]-p[k-1][0]<-180)p[k][0]+=360}
  const c=[0];for(let k=1;k<p.length;k++)c.push(c[k-1]+dist(p[k-1],p[k]));
  return{p,c,km:c.at(-1),flug,luft:dist(p[0],p.at(-1))}});
function auf(l,f){const z=f*l.km;let k=1;while(k<l.c.length-1&&l.c[k]<z)k++;
  const g=l.c[k]-l.c[k-1],u=g?(z-l.c[k-1])/g:0,a=l.p[k-1],b=l.p[k];
  return{k,pt:[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}}

/* Zeit: jede Station dauert bis kurz vor die naechste Ankunft, danach wird gereist */
const ab=i=>i>=N-1?ENDE:S[i+1].t-Math.min(.6,(S[i+1].t-S[i].t)*.4);
function lage(t){let i=N-1;while(i&&S[i].t>t)i--;const a=ab(i);
  return i<N-1&&t>a?{i,f:(t-a)/(S[i+1].t-a)}:{i,f:0}}
const zStation=i=>innerWidth<640?6.1:6.9;
const weich=f=>f*f*(3-2*f);
/* Weltkugel: immer ganz im Bild und gleich gross. "Nah" folgt der Strecke im Gelände. */
let nah=false;
const karteEl=$('#karte');
function kugel([lng,lat]){lat*=.75;const d=Math.min(karteEl.clientWidth*.92,karteEl.clientHeight*.88)*1.2;return{center:[lng,lat],zoom:Math.log2(d*Math.PI*Math.cos(lat*R)/512)}}
function kamera(p){const s=S[p.i];
  if(!nah)return kugel(p.f?auf(L[p.i],weich(p.f)).pt:[s.lng,s.lat]);
  if(!p.f)return{center:[s.lng,s.lat],zoom:zStation(p.i)};
  const l=L[p.i],e=weich(p.f),z=zStation(p.i);
  const zf=Math.max(1.5,Math.min(z,Math.log2(Math.min(innerWidth,innerHeight*1.2)*30/Math.max(l.luft,1))));
  return{center:auf(l,e).pt,zoom:z+(zf-z)*Math.min(1,Math.sin(Math.PI*p.f)*1.25)}}

/* Karte */
const linie=c=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}});
const fc=features=>({type:'FeatureCollection',features});
let map;
try{map=new ml.Map({container:'karte',attributionControl:false,minZoom:0,maxZoom:12,...kugel([S[0].lng,S[0].lat]),
 style:{version:8,projection:{type:'globe'},
  sky:{'atmosphere-blend':['interpolate',['linear'],['zoom'],0,.7,5,.4,7,0]},
  sources:{
   dem:{type:'raster-dem',encoding:'terrarium',tileSize:256,maxzoom:13,tiles:['https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png'],attribution:'Relief: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>, Grenzen: Natural Earth'},
   grenzen:{type:'geojson',data:grenzen},
   route:{type:'geojson',data:fc(L.map((l,i)=>({...linie(l.p),properties:{i,flug:l.flug}})))},
   touren:{type:'geojson',data:fc(Object.entries(touren).flatMap(([i,t])=>t.map(c=>({...linie(c),properties:{i:+i}}))))},
   jetzt:{type:'geojson',data:fc([])},
   orte:{type:'geojson',data:fc(S.map(s=>({type:'Feature',properties:{i:s.i,n:S.some(v=>v.i<s.i&&v.n===s.n&&dist([v.lng,v.lat],[s.lng,s.lat])<60)?'':s.n},geometry:{type:'Point',coordinates:[s.lng,s.lat]}})))}},
  layers:[
   {id:'grund',type:'background',paint:{'background-color':'#2f7f98'}},
   {id:'farbe',type:'color-relief',source:'dem',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],-7000,'#0f4560',-4000,'#1d617c',-2000,'#2f7f98',-200,'#62aebb',-1,'#97d0d2',0,'#c9d6b4',150,'#d9dfbd',700,'#e6dfbb',1600,'#dcc79d',2800,'#cdb394',4000,'#dcd2c8',5200,'#ffffff']}},
   {id:'schatten',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.38,'hillshade-shadow-color':'#33424a','hillshade-highlight-color':'#fffbe8','hillshade-accent-color':'#5b6a63'}},
   {id:'grenzen',type:'line',source:'grenzen',paint:{'line-color':'#10222c','line-opacity':.35,'line-width':1}},
   {id:'touren',type:'line',source:'touren',minzoom:4,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d3202a','line-width':2,'line-opacity':.8}},
   {id:'offen',type:'line',source:'route',layout:{'line-cap':'round'},paint:{'line-color':'#fff','line-opacity':.65,'line-width':1.5,'line-dasharray':[1,3]}},
   {id:'rand',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#10222c','line-width':['case',['get','flug'],4,6]}},
   {id:'weg',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f9c900','line-width':['case',['get','flug'],2,3.5]}},
   {id:'jrand',type:'line',source:'jetzt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#10222c','line-width':6}},
   {id:'jweg',type:'line',source:'jetzt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f9c900','line-width':3.5}},
   {id:'orte',type:'circle',source:'orte',paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,3,6,6.5],'circle-color':'#fff','circle-stroke-color':'#10222c','circle-stroke-width':2}},
   {id:'namen',type:'symbol',source:'orte',minzoom:3.2,layout:{'text-field':['get','n'],'text-font':['Overpass Variable'],'text-size':14,'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':.9,'text-justify':'auto'},paint:{'text-color':'#10222c','text-halo-color':'#fff','text-halo-width':1.8}}
  ]}})}catch(e){$('#fehler').style.display='grid';throw e}
const rand=()=>map.setPadding({bottom:innerWidth<640?110:0});rand();
map.addControl(new ml.AttributionControl({compact:innerWidth<640}),'bottom-right');
const punkt=document.createElement('div');punkt.id='ort';
const marker=new ml.Marker({element:punkt,opacityWhenCovered:'0'}).setLngLat([S[0].lng,S[0].lat]).addTo(map);

/* Zustand und Anzeige */
let tag=0,laeuft=false,tempo=1,letzte=-1,bereit=false;
function zeige(){
  const p=lage(tag),s=S[p.i];
  const teil=p.f?auf(L[p.i],weich(p.f)):null;
  marker.setLngLat(teil?teil.pt:[s.lng,s.lat]);
  if(bereit)map.getSource('jetzt').setData(teil?linie([...L[p.i].p.slice(0,teil.k),teil.pt]):fc([]));
  const h=p.f?s.h+(S[p.i+1].h-s.h)*p.f:s.h;
  const x=tag/ENDE*100;$('#zeiger').style.left=x+'%';$('#zeiger').classList.toggle('rechts',x>80);
  $('#hoehe').textContent=zahl(h)+' m ü. M.';
  $('#datum').textContent=df(tag,{day:'numeric',month:innerWidth<640?'short':'long',year:'numeric'});
  $('#profil').setAttribute('aria-valuenow',Math.floor(tag));$('#profil').setAttribute('aria-valuetext',$('#datum').textContent+', '+s.n);
  if(p.i!==letzte){letzte=p.i;const w=S[p.i+1];
    $('#name').textContent=s.n;
    const naechte=w?w.t-s.t:0;
    $('#info').textContent=w?`${s.l}, ${df(s.t,{day:'numeric',month:'long'})}`+(p.i?` (${naechte}\u00a0${naechte===1?'Nacht':'Nächte'})`:', Abreise'):`Zurück in der ${s.l}, ${df(s.t,{day:'numeric',month:'long'})}`;
    if(s.notiz)$('#info').textContent+='. '+s.notiz;
    $('#weiter').hidden=!w;$('#weiter').style.display=w?'':'none';
    if(w){$('#wname').textContent=`${w.n} ${MODUS[w.m]||''}`;$('#wkm').textContent=zahl(L[p.i].km)+' km'}
    fotos(s);
    document.querySelectorAll('#liste .s').forEach((b,i)=>i===p.i?(b.setAttribute('aria-current','true'),$('#liste').classList.contains('offen')&&b.scrollIntoView({block:'nearest'})):b.removeAttribute('aria-current'));
    if(bereit)filter(p.i)}
}
function filter(i){for(const l of['rand','weg'])map.setFilter(l,['<',['get','i'],i]);map.setFilter('touren',['<=',['get','i'],i]);map.setFilter('offen',['>=',['get','i'],i])}
function setze(t,cam){tag=Math.max(0,Math.min(ENDE-.01,t));zeige();if(cam)map.jumpTo(kamera(lage(tag)))}
function schwenk(ms){const k=kamera(lage(tag));ruhig?map.jumpTo(k):map[nah?'flyTo':'easeTo']({...k,duration:ms,essential:true})}
function gehe(i){i=Math.max(0,Math.min(N-1,i));stopp();setze(S[i].t);schwenk(1600)}

/* Abspielen: Aufenthalt und Etappe haben eine feste Filmdauer, unabhaengig von den Tagen */
let vor=0;
function takt(n){if(!laeuft)return;const dt=Math.min(.06,(n-vor)/1000)*tempo;vor=n;
  const p=lage(tag);
  if(p.i===N-1){setze(ENDE);stopp();return}
  const a=ab(p.i);
  if(tag<a){const d=S[p.i].fotos?.length?3.2:nah?1.1:.6;setze(Math.min(a+1e-6,tag+(a-S[p.i].t)/d*dt),true)}
  else{const km=L[p.i].luft,d=Math.min(6,(nah?1.3:.5)+Math.sqrt(km)/22);setze(tag+(S[p.i+1].t-a)/d*dt,true)}
  requestAnimationFrame(takt)}
function knopf(){$('#playicon').setAttribute('d',laeuft?'M1 1h4v14H1zM9 1h4v14H9z':'M1 0l13 8L1 16z');$('#play b').textContent=laeuft?'Pause':'Abspielen';$('#play').setAttribute('aria-label',laeuft?'Pause':'Abspielen')}
function stopp(){laeuft=false;knopf()}
function start(){if(tag>=ENDE-.02)tag=0;laeuft=true;knopf();liste(false);
  const los=()=>{if(laeuft){vor=performance.now();requestAnimationFrame(takt)}};
  const k=kamera(lage(tag)),c=map.getCenter();
  if(ruhig||(Math.abs(map.getZoom()-k.zoom)<.05&&dist([c.lng,c.lat],k.center)<(nah?20:150)))los();
  else{schwenk(1200);map.once('moveend',los)}}
$('#play').onclick=()=>laeuft?stopp():start();
$('#prev').onclick=()=>gehe(lage(tag).i-1);
$('#next').onclick=$('#weiter').onclick=()=>gehe(lage(tag).i+1);
$('#tempo').onclick=()=>{tempo=tempo===1?2:tempo===2?4:1;$('#tempowert').textContent=tempo+'×'};
$('#welt').onclick=()=>{stopp();nah=!nah;$('#welt').textContent=nah?'Weltkugel':'Nah';schwenk(1500)};

/* Hand an der Karte haelt den Film an */
for(const e of['mousedown','touchstart','wheel'])map.on(e,()=>{if(laeuft)stopp()});
map.on('click','orte',e=>{const c=map.project(e.lngLat);const f=e.features.map(f=>f.properties.i);const j=lage(tag).i;gehe(f.sort((a,b)=>Math.abs(a-j)-Math.abs(b-j))[0])});
map.on('mouseenter','orte',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','orte',()=>map.getCanvas().style.cursor='');
map.on('load',()=>{bereit=true;filter(lage(tag).i);zeige()});

/* Hoehenprofil als Zeitachse */
const pr=$('#profil'),svg=pr.querySelector('svg');
pr.setAttribute('aria-valuemin',0);pr.setAttribute('aria-valuemax',ENDE-1);
function profil(){const W=pr.clientWidth,H=pr.clientHeight,b=H-20,max=Math.max(...S.map(s=>s.h));
  const y=h=>b-4-Math.sqrt(Math.max(0,h)/max)*(b-26),x=t=>t/ENDE*W;
  let d=`M0 ${b}`;S.forEach((s,i)=>{d+=`L${x(s.t)} ${y(s.h)}L${x(ab(i))} ${y(s.h)}`});d+=`L${W} ${b}Z`;
  let m='',q=new Date(t0);q=Date.UTC(q.getUTCFullYear(),q.getUTCMonth()+1,1);
  for(;q<t0+ENDE*TAG;){const t=(q-t0)/TAG,D=new Date(q);m+=`<line x1="${x(t)}" x2="${x(t)}" y1="${b}" y2="${H}" stroke="#10222c" stroke-width="1"/>`;
    if(W-x(t)>40)m+=`<text class="monat" x="${x(t)+5}" y="${H-5}">${new Intl.DateTimeFormat('de-CH',{month:W<640?'short':'long',timeZone:'UTC'}).format(D)}</text>`;q=Date.UTC(D.getUTCFullYear(),D.getUTCMonth()+1,1)}
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=`<path d="${d}" fill="#c9d6b4"/><path d="${d}" fill="none" stroke="#10222c" stroke-width="1.5" stroke-linejoin="round"/><rect y="${b}" width="${W}" height="${H-b}" fill="#fff"/><line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#10222c"/>${m}`}
const zieh=e=>{const r=pr.getBoundingClientRect();setze((e.clientX-r.left)/r.width*ENDE,true)};
pr.onpointerdown=e=>{stopp();map.stop();pr.setPointerCapture(e.pointerId);zieh(e)};
pr.onpointermove=e=>{if(pr.hasPointerCapture(e.pointerId))zieh(e)};
addEventListener('resize',()=>{profil();zeige();rand();if(!laeuft)map.jumpTo(kamera(lage(tag)))});

/* Liste */
function liste(auf){$('#liste').classList.toggle('offen',auf);$('#listauf').setAttribute('aria-expanded',auf);if(auf)document.querySelector('#liste [aria-current]')?.scrollIntoView({block:'center'})}
$('#listauf').onclick=()=>liste(!$('#liste').classList.contains('offen'));$('#zu').onclick=()=>{liste(false);$('#listauf').focus()};
let land='';for(const s of S){if(s.l!==land){land=s.l;const h=document.createElement('h3');h.textContent=land;$('#liste').append(h)}
  const b=document.createElement('button');b.className='s';b.append(s.n);const d=document.createElement('span');d.textContent=df(s.t,{day:'2-digit',month:'2-digit'});b.append(d);
  b.onclick=()=>{gehe(s.i);if(innerWidth<640)liste(false)};$('#liste').append(b)}

/* Fotos: in der Grossansicht blättert man durch alle Bilder der Reise */
const galerie=S.flatMap(s=>(s.fotos||[]).map(f=>({...f,i:s.i})));let gi=0;const gross=$('#gross');
function fotos(s){$('#fotos').replaceChildren(...galerie.filter(f=>f.i===s.i).map(f=>{const b=document.createElement('button'),m=new Image(f.b,256);m.src=f.klein;m.alt=f.text;b.append(m);b.onclick=()=>{stopp();gi=galerie.indexOf(f);gz();gross.showModal()};return b}));$('#fotos').scrollLeft=0}
function gz(){const f=galerie[gi],m=gross.querySelector('img');m.src=f.gross;m.alt=f.text;gross.querySelector('p').textContent=`${f.text} (${gi+1} von ${galerie.length})`}
const gm=d=>{if(!d)return gross.close();gi=(gi+d+galerie.length)%galerie.length;gz()};
gross.onclose=()=>{const i=galerie[gi].i;if(i!==lage(tag).i)gehe(i)};
gross.querySelectorAll('button').forEach(b=>b.onclick=()=>gm(+b.dataset.d));
setTimeout(()=>galerie.forEach(f=>{new Image().src=f.klein}),3000);
let wx=0;gross.onpointerdown=e=>wx=e.clientX;gross.onpointerup=e=>{const d=e.clientX-wx;if(Math.abs(d)>60)gm(d<0?1:-1)};

addEventListener('keydown',e=>{
  if(gross.open){if(e.key==='ArrowRight')gm(1);if(e.key==='ArrowLeft')gm(-1);return}
  if(e.key===' '&&!e.target.closest('button')){e.preventDefault();$('#play').click()}
  else if(e.target.closest('#karte'))return;
  else if(e.key==='ArrowRight')$('#next').click();else if(e.key==='ArrowLeft')$('#prev').click();else if(e.key==='Escape')liste(false)});

const laender=new Set(S.map(s=>s.l.split(', ').pop()));laender.delete(S[0].l);
$('#unter').textContent=`${df(0,{day:'numeric',month:'long',year:'numeric'})} bis ${df(S[N-1].t,{day:'numeric',month:'long',year:'numeric'})}, ${laender.size} Länder, ${zahl(L.reduce((a,l)=>a+l.km,0)/1000)}'000 km`;
profil();knopf();zeige();
window.__reise={map,setze,gehe,start,stopp,get tag(){return tag},S,L};
