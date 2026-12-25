const $=s=>document.querySelector(s), txt=id=>document.getElementById(id).textContent;
const blob=t=>URL.createObjectURL(new Blob([t],{type:'text/javascript'}));
const ml=await import(blob(txt('lib')));
ml.setWorkerUrl(blob(txt('worker')));
const {S,bewegungen:B,grenzen}=JSON.parse(txt('daten'));
const TAG=864e5, t0=Date.parse(S[0].d), N=S.length, ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Alle Zeiten in Tagen UTC seit t0. Angezeigt wird die Ortszeit, der Versatz steht bei jeder Bewegung. */
S.forEach((s,i)=>{s.i=i;s.t=s.a/1440});
const df=(ms,o)=>new Intl.DateTimeFormat('de-CH',{timeZone:'UTC',...o}).format(ms);
const zahl=n=>Math.round(n).toLocaleString('de-CH');
const klemm=(x,a,b)=>Math.max(a,Math.min(b,x));

/* Verkehrsmittel: Name, Symbol, Linien [Farbe, Breite, Strichelung] (zuerst Rand, dann Linie) */
const TINTE='#10222c';
const MODI={
  flug:{n:'Flugzeug',stil:[[TINTE,5],['#ffffff',2.8,[3,1.8]]],d:'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z'},
  schiff:{n:'Schiff',stil:[['#07303f',5],['#7fe9ff',2.8,[2,1.1]]],d:'M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z'},
  auto:{n:'Auto',stil:[[TINTE,5.4],['#f9c900',3.4]],d:'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z'},
  van:{n:'Camper',stil:[[TINTE,5.4],['#c39bff',3.4]],d:'M17 5H3c-1.1 0-2 .89-2 2v9h2c0 1.65 1.34 3 3 3s3-1.35 3-3h5.5c0 1.65 1.34 3 3 3s3-1.35 3-3H23v-5l-6-6zM3 11V7h4v4H3zm3 6.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm7-6.5H9V7h4v4zm4.5 6.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM15 11V7h1l4 4h-5z'},
  bus:{n:'Bus',stil:[[TINTE,5.4],['#ff8420',3.4]],d:'M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z'},
  bahn:{n:'Bahn',stil:[[TINTE,5.4],['#ff8fb0',3,[1.6,1.2]]],d:'M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2.23l2-2H14l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm2 0V6h5v4h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z'},
  velo:{n:'Velo',stil:[['#ffffff',5],['#1c8a45',3]],d:'M15.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM5 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5zm5.8-10l2.4-2.4.8.8c1.3 1.3 3 2.1 5.1 2.1V9c-1.5 0-2.7-.6-3.6-1.5l-1.9-1.9c-.5-.4-1-.6-1.6-.6s-1.1.2-1.4.6L7.8 8.4c-.4.4-.6.9-.6 1.4 0 .6.2 1.1.6 1.4L11 14v5h2v-6.2l-2.2-2.3zM19 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5z'},
  fuss:{n:'Zu Fuss',stil:[['#ffffff',5],['#d3202a',3,[.1,1.7]]],d:'M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7'}};
const bild=(m,g)=>`<svg width="${g}" height="${g}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${MODI[m].d}"/></svg>`;

/* Geometrie */
const R=Math.PI/180;
function kreis(a,b,n){
  const v=p=>[Math.cos(p.lat*R)*Math.cos(p.lng*R),Math.cos(p.lat*R)*Math.sin(p.lng*R),Math.sin(p.lat*R)];
  const A=v(a),B=v(b),w=Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])),out=[];
  for(let k=0;k<=n;k++){const f=k/n,s1=w<1e-7?1-f:Math.sin((1-f)*w)/Math.sin(w),s2=w<1e-7?f:Math.sin(f*w)/Math.sin(w);
    const q=A.map((x,j)=>x*s1+B[j]*s2);out.push([Math.atan2(q[1],q[0])/R,Math.atan2(q[2],Math.hypot(q[0],q[1]))/R])}
  return out}
const dist=(a,b)=>{const h=Math.sin((b[1]-a[1])*R/2)**2+Math.cos(a[1]*R)*Math.cos(b[1]*R)*Math.sin((b[0]-a[0])*R/2)**2;return 12742*Math.asin(Math.sqrt(h))};

/* Bewegungen: Punkte p mit Zeiten t und aufgelaufenen Kilometern c. Flüge folgen dem Grosskreis. */
B.forEach((b,k)=>{b.k=k;b.t=b.t.map(t=>t/1440);
  if(b.m==='flug'){const [a,z]=b.p.map(([lng,lat])=>({lng,lat})),[u,v]=b.t;b.p=kreis(a,z,90);b.t=b.p.map((_,j)=>j<90?u+(v-u)*j/90:v)}
  for(let j=1;j<b.p.length;j++){while(b.p[j][0]-b.p[j-1][0]>180)b.p[j][0]-=360;while(b.p[j][0]-b.p[j-1][0]<-180)b.p[j][0]+=360}
  b.c=[0];for(let j=1;j<b.p.length;j++)b.c.push(b.c[j-1]+dist(b.p[j-1],b.p[j]));
  b.km=b.c.at(-1);b.von=b.t[0];b.bis=b.t.at(-1);
  const x=b.p.map(q=>q[0]),y=b.p.map(q=>q[1]);
  b.weite=b.m==='flug'?b.km:dist([Math.min(...x),Math.min(...y)],[Math.max(...x),Math.max(...y)])});
const ENDE=B.at(-1).bis+.5;
/* k: Bewegung, mit der eine Station erreicht wird; km: Strecke bis zur nächsten Station */
S.forEach(s=>{s.k=s.i?B.findIndex(b=>b.bis>=s.t-1e-6):-1;s.km=0});
S.forEach(s=>{const w=S[s.i+1];if(w)for(let k=s.k+1;k<=w.k;k++)s.km+=B[k].km});

/* letzter Index mit a[i]<=x, höchstens der zweitletzte */
const suche=(a,x)=>{let u=0,v=a.length-1;while(u<v-1){const m=u+v>>1;a[m]<=x?u=m:v=m}return u};
/* Zustand zur Zeit t: in Bewegung k unterwegs, oder in Ruhe danach */
function lage(t){let u=-1,v=B.length;while(v-u>1){const m=u+v>>1;B[m].von<=t?u=m:v=m}
  if(u<0)return{k:-1,ruht:true,pt:B[0].p[0]};
  const b=B[u];if(t>=b.bis)return{k:u,b,ruht:true,u:1,pt:b.p.at(-1)};
  const j=suche(b.t,t),f=(t-b.t[j])/(b.t[j+1]-b.t[j]),p=b.p[j],q=b.p[j+1];
  return{k:u,b,j,ruht:false,u:b.km?(b.c[j]+(b.c[j+1]-b.c[j])*f)/b.km:f,pt:[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],vor:q}}
const zeitBei=(b,u)=>{const x=u*b.km,j=suche(b.c,x),d=b.c[j+1]-b.c[j];return b.t[j]+(b.t[j+1]-b.t[j])*(d?klemm((x-b.c[j])/d,0,1):u)};
function station(t){let i=N-1;while(i&&S[i].t>t+1e-6)i--;return i}
const ab=i=>i>=N-1?ENDE:Math.max(S[i].t,S[i+1].t-.3);

/* Szenen für "Nah": Wege in derselben Stadt teilen sich einen Ausschnitt, jede längere Fahrt bekommt einen eigenen.
   Kurze Wege unterwegs (Rastplatz, Aussichtspunkt) bleiben im Ausschnitt der Fahrt. Flüge haben keine Szene. */
const kasten=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
const mass=k=>dist([k[0],k[1]],[k[2],k[3]]);
const SZENEN=[];
{const STADT=15;let z=null;
 for(const b of B){if(b.m==='flug'){z=null;continue}
  const x=b.p.map(q=>q[0]),y=b.p.map(q=>q[1]),k=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
  if(z&&mass(kasten(z.k,k))<=STADT){z.k=kasten(z.k,k);z.b.push(b)}
  else SZENEN.push(z={k,b:[b]})}
 for(let i=1;i<SZENEN.length;i++){const a=SZENEN[i-1],c=SZENEN[i];
  if(mass(a.k)>STADT&&c.b.length<3&&mass(c.k)<2&&a.b.at(-1).k+1===c.b[0].k&&mass(kasten(a.k,c.k))<mass(a.k)*1.1){a.b.push(...c.b);a.k=kasten(a.k,c.k);SZENEN.splice(i--,1)}}
 for(const z of SZENEN){z.weite=mass(z.k);z.stadt=z.weite<=STADT;z.mitte=[(z.k[0]+z.k[2])/2,(z.k[1]+z.k[3])/2];for(const b of z.b)b.sz=z}}

/* Kamera. Weltkugel: immer ganz im Bild und gleich gross. "Nah" zeigt je Szene den passenden Ausschnitt.
   plus: was man selbst hinein- oder hinausgezoomt hat, bleibt beim Abspielen bestehen. */
let nah=false,plus=0,folgen=true,geste=false;
const karteEl=$('#karte'),NAEHE=14,handy=matchMedia('(pointer:coarse)').matches||innerWidth<640;
/* Rand der Karte, der auf dem Handy von Titel und Schild verdeckt ist (hoch und quer) */
const verdeckt=()=>innerWidth<640?{top:64,bottom:150,left:0,right:0}:innerHeight<=560?{top:0,bottom:0,left:300,right:0}:{top:0,bottom:0,left:0,right:0};
const frei=()=>{const r=verdeckt();return[karteEl.clientWidth-r.left-r.right,karteEl.clientHeight-r.top-r.bottom]};
const szZoom=z=>klemm(Math.log2(Math.min(frei()[0],frei()[1]*1.1)*42*Math.cos(z.mitte[1]*R)/Math.max(z.weite,.3)),2,13);
/* in Ruhe gilt schon der Ausschnitt der nächsten Bewegung */
const szene=p=>p.ruht?B[p.k+1]?.sz||p.b?.sz:p.b.sz;
function basis(p,lat){
  if(!nah){const [w,h]=frei(),d=Math.min(w*.92,h*(innerWidth<640?.98:.88))*1.2;return Math.log2(d*Math.PI*Math.cos(lat*R)/512)}
  const s=szene(p);if(s)return szZoom(s);
  if(p.ruht)return 9;
  /* Flug: vom letzten Ausschnitt hinaus und zum nächsten hinein */
  const z=klemm(Math.log2(Math.min(innerWidth,innerHeight*1.2)*26/p.b.weite),1.5,9),n=B[p.k+(p.u<.5?-1:1)]?.sz,rand=n?Math.min(szZoom(n),11):9;
  return rand>z?z+(rand-z)*(1-Math.min(1,Math.sin(Math.PI*p.u)*2.2)):z}
function ziel(p=lage(tag)){const f=nah?0:klemm(1-plus/2,0,1),lat=p.pt[1]*(1-.25*f),zoom=klemm(basis(p,lat)+plus,0,NAEHE),s=nah&&szene(p);
  /* ohne eigenen Zoom bleibt der Ausschnitt ruhig stehen, mit eigenem Zoom folgt er dem Punkt */
  if(s){const g=klemm(1-plus,0,1);return{center:[p.pt[0]+(s.mitte[0]-p.pt[0])*g,p.pt[1]+(s.mitte[1]-p.pt[1])*g],zoom}}
  return{center:[p.pt[0],lat],zoom}}

/* Relief-Kacheln: eigener Speicher, damit der Film die nächsten Orte im Voraus laden kann.
   Zwei Adressen desselben Servers, weil Browser je Adresse nur sechs Verbindungen öffnen. */
const KACHEL=384,TIEF=13,speicher=new Map,fertig=new Set;
const quelle=(z,x,y)=>((x+y)%2?'https://elevation-tiles-prod.s3.amazonaws.com':'https://s3.amazonaws.com/elevation-tiles-prod')+`/terrarium/${z}/${x}/${y}.png`;
function hole(id){let v=speicher.get(id);if(v){speicher.delete(id);speicher.set(id,v);return v}
  v=fetch(quelle(...id.split('/').map(Number))).then(a=>{if(!a.ok)throw Error(a.status);return a.arrayBuffer()});
  speicher.set(id,v);v.then(()=>fertig.add(id),()=>speicher.delete(id));
  if(speicher.size>(handy?300:700)){const alt=speicher.keys().next().value;speicher.delete(alt);fertig.delete(alt)}
  return v}
ml.addProtocol('relief',async({url})=>({data:(await hole(url.slice(9))).slice(0)}));
function kacheln({center:[lng,lat],zoom},tz=Math.min(TIEF,Math.round(zoom+Math.log2(512/KACHEL)))){
  const n=2**tz,g=512*2**zoom/n,x=(lng+180)/360*n,y=(1-Math.asinh(Math.tan(lat*R))/Math.PI)/2*n,v=verdeckt(),w=karteEl.clientWidth/2/g,h=karteEl.clientHeight/2/g,mx=x-(v.left-v.right)/2/g,my=y-(v.top-v.bottom)/2/g,out=[];
  for(let b=Math.max(0,Math.floor(my-h));b<=Math.min(n-1,Math.floor(my+h));b++)for(let a=Math.floor(mx-w);a<=Math.floor(mx+w);a++)out.push([tz,(a%n+n)%n,b].join('/'));
  return out}
let reihe=[],aktiv=0;
function lade(){while(aktiv<8&&reihe.length){const id=reihe.shift();if(speicher.has(id))continue;aktiv++;hole(id).catch(()=>{}).finally(()=>{aktiv--;lade()})}}
/* Ausschnitte der nächsten rund 25 Filmsekunden bestimmen und ihre Kacheln der Reihe nach laden */
let plan='';
function vorausladen(){const p=lage(tag),neu=[p.k,p.ruht,nah,plus.toFixed(1),tempo].join();if(neu===plan)return;plan=neu;
  const ids=new Set,dazu=q=>{const z=ziel(q);if(z.zoom>2.5){for(const i of kacheln(z,Math.min(6,Math.floor(z.zoom))))ids.add(i);for(const i of kacheln(z))ids.add(i)}};
  dazu(p);let sek=0;const grenze=handy?15:25;
  for(let k=Math.max(0,p.ruht?p.k+1:p.k);k<B.length&&sek<grenze*Math.min(tempo,4)&&ids.size<(handy?220:450);k++){const b=B[k];
    /* Szenen stehen still, Flüge brauchen vor allem Mitte und Landung */
    for(const u of b.m==='flug'?[1,.5,.9]:nah&&plus<.1?[0]:[0,.25,.5,.75,1]){const i=Math.round(u*(b.p.length-1));dazu({k,b,u,ruht:false,pt:b.p[i]})}
    sek+=dauer(b)+pause(k-1)}
  reihe=[...ids].filter(i=>!speicher.has(i));lade()}
/* Der Film wartet kurz, wenn der aktuelle Ausschnitt noch zum grossen Teil fehlt */
let gewartet=0;
function kartefehlt(dt){const p=lage(tag),z=ziel(p);if(z.zoom<2.5||!folgen||(!p.ruht&&p.b.m==='flug'&&p.u<.97))return false;
  const k=kacheln(z),da=k.filter(i=>fertig.has(i)).length/k.length;
  if(da>.8){gewartet=Math.max(0,gewartet-dt);return false}
  if(gewartet>5)return false;
  gewartet+=dt;return true}

/* Karte */
const linie=(c,k,m)=>({type:'Feature',id:k,properties:{m},geometry:{type:'LineString',coordinates:c}});
const fc=features=>({type:'FeatureCollection',features});
/* Je Verkehrsmittel eine Rand- und eine Farblinie. "route" zeigt nur, was schon gereist ist (feature-state "da"). */
const spuren=(quelle,schalten)=>Object.entries(MODI).flatMap(([m,{stil}])=>stil.map(([farbe,breite,strich],j)=>{
  const deckt=m==='flug'&&!j?.7:1;
  return{id:quelle+m+j,type:'line',source:quelle,filter:['==',['get','m'],m],
    layout:{'line-cap':strich&&m!=='fuss'?'butt':'round','line-join':'round'},
    paint:{'line-color':farbe,'line-width':['interpolate',['linear'],['zoom'],1,breite*.72,6,breite],...(strich?{'line-dasharray':strich}:{}),
      'line-opacity':schalten?['case',['boolean',['feature-state','da'],false],deckt,0]:deckt}}}));
const ANFANG=B[0].von-1/1440;
let tag=ANFANG,laeuft=false,tempo=1,letzte=-1,zeile=-2,gezeigt=0,gezeichnet=false,bereit=false;
let map;
try{map=new ml.Map({container:'karte',attributionControl:false,pixelRatio:Math.min(devicePixelRatio,2),minZoom:0,maxZoom:NAEHE,...ziel(),
 style:{version:8,projection:{type:'globe'},
  sky:{'atmosphere-blend':['interpolate',['linear'],['zoom'],0,.7,5,.4,7,0]},
  sources:{
   dem:{type:'raster-dem',encoding:'terrarium',tileSize:KACHEL,maxzoom:TIEF,tiles:['relief://{z}/{x}/{y}'],attribution:'Relief: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>, Grenzen: Natural Earth'},
   grob:{type:'raster-dem',encoding:'terrarium',tileSize:512,maxzoom:6,tiles:['relief://{z}/{x}/{y}']},
   grenzen:{type:'geojson',data:grenzen},
   route:{type:'geojson',tolerance:.2,data:fc(B.map(b=>linie(b.p,b.k,b.m)))},
   jetzt:{type:'geojson',data:fc([])},
   orte:{type:'geojson',data:fc(S.map(s=>({type:'Feature',properties:{i:s.i,n:S.some(v=>v.i<s.i&&v.n===s.n&&dist([v.lng,v.lat],[s.lng,s.lat])<60)?'':s.n},geometry:{type:'Point',coordinates:[s.lng,s.lat]}})))}},
  layers:[
   {id:'grund',type:'background',paint:{'background-color':'#2f7f98'}},
   /* grobes Relief darunter: die Karte ist nie leer, auch wenn feine Kacheln noch fehlen */
   {id:'grobfarbe',type:'color-relief',source:'grob',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],-7000,'#0f4560',-4000,'#1d617c',-2000,'#2f7f98',-200,'#62aebb',-1,'#97d0d2',0,'#c9d6b4',150,'#d9dfbd',700,'#e6dfbb',1600,'#dcc79d',2800,'#cdb394',4000,'#dcd2c8',5200,'#ffffff']}},
   {id:'farbe',type:'color-relief',source:'dem',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],-7000,'#0f4560',-4000,'#1d617c',-2000,'#2f7f98',-200,'#62aebb',-1,'#97d0d2',0,'#c9d6b4',150,'#d9dfbd',700,'#e6dfbb',1600,'#dcc79d',2800,'#cdb394',4000,'#dcd2c8',5200,'#ffffff']}},
   {id:'schatten',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.38,'hillshade-shadow-color':'#33424a','hillshade-highlight-color':'#fffbe8','hillshade-accent-color':'#5b6a63'}},
   {id:'grenzen',type:'line',source:'grenzen',paint:{'line-color':'#10222c','line-opacity':.35,'line-width':1}},
   {id:'offen',type:'line',source:'route',layout:{'line-cap':'round'},paint:{'line-color':'#fff','line-opacity':.35,'line-width':1}},
   ...spuren('route',true),...spuren('jetzt',false),
   {id:'orte',type:'circle',source:'orte',paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,3,6,6.5],'circle-color':'#fff','circle-stroke-color':'#10222c','circle-stroke-width':2}},
   {id:'namen',type:'symbol',source:'orte',minzoom:3.2,layout:{'text-field':['get','n'],'text-font':['Overpass Variable'],'text-size':14,'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':.9,'text-justify':'auto'},paint:{'text-color':'#10222c','text-halo-color':'#fff','text-halo-width':1.8}}
  ]}})}catch(e){$('#fehler').style.display='grid';throw e}
const rand=()=>map.setPadding(verdeckt());rand();
map.addControl(new ml.AttributionControl({compact:handy}),'bottom-right');
if(handy)map.once('idle',()=>$('.maplibregl-ctrl-attrib').classList.remove('maplibregl-compact-show'));
const punkt=document.createElement('div');punkt.id='ort';
const marker=new ml.Marker({element:punkt,opacityWhenCovered:'0'}).setLngLat([S[0].lng,S[0].lat]).addTo(map);

/* Zustand und Anzeige */
const ortszeit=p=>t0+(tag+(p.b?p.ruht?p.b.z:p.b.a:60)/1440)*TAG;
function zeige(){
  const p=lage(tag),i=station(tag),s=S[i],w=S[i+1];
  marker.setLngLat(p.pt);
  if(bereit){
    /* fertige Bewegungen einblenden, die laufende bis zur aktuellen Stelle zeichnen */
    const bis=p.ruht?p.k+1:p.k;
    for(;gezeigt<bis;gezeigt++)map.setFeatureState({source:'route',id:gezeigt},{da:true});
    while(gezeigt>bis)map.setFeatureState({source:'route',id:--gezeigt},{da:false});
    if(!p.ruht||gezeichnet){gezeichnet=!p.ruht;map.getSource('jetzt').setData(p.ruht?fc([]):linie([...p.b.p.slice(0,p.j+1),p.pt],p.k,p.b.m))}}
  const art=p.ruht?'':p.b.m;
  if(punkt.dataset.m!==art){punkt.dataset.m=art;punkt.innerHTML=art?bild(art,24):''}
  if(art==='flug'){const a=map.project(p.pt),b=map.project(p.vor);punkt.firstChild.style.transform=`rotate(${Math.atan2(b.x-a.x,a.y-b.y)}rad)`}
  const x=tag/ENDE*100;$('#zeiger').style.left=x+'%';$('#zeiger').classList.toggle('rechts',x>80);
  const ms=ortszeit(p),datum=df(ms,{day:'numeric',month:innerWidth<900?'short':'long',year:'numeric'});
  $('#dtag').textContent=innerWidth<640?df(ms,{day:'numeric',month:'short'}):datum;$('#dzeit').textContent=df(ms,{hour:'2-digit',minute:'2-digit'});
  $('#profil').setAttribute('aria-valuenow',Math.floor(tag));$('#profil').setAttribute('aria-valuetext',datum+', '+s.n);
  if(i!==letzte){letzte=i;zeile=-2;
    const an=Date.parse(s.d),am=df(an,{day:'numeric',month:'long'}),naechte=w?Math.round((Date.parse(w.d)-an)/TAG):0;
    $('#hoehe').textContent=zahl(s.h)+' m ü. M.';
    $('#name').textContent=s.n;
    $('#info').textContent=w?`${s.l}, ${am}`+(i?` (${naechte}\u00a0${naechte===1?'Nacht':'Nächte'})`:', Abreise'):`Zurück in der ${s.l}, ${am}`;
    if(s.notiz)$('#info').textContent+='. '+s.notiz;
    fotos(s);
    document.querySelectorAll('#liste .s').forEach((b,j)=>j===i?(b.setAttribute('aria-current','true'),$('#liste').classList.contains('offen')&&zurZeile(b)):b.removeAttribute('aria-current'))}
  /* Zeile unter dem Ortsnamen: laufende Bewegung, sonst die nächste Station. Kurze Pausen im Film ändern sie nicht. */
  const neu=p.ruht?-1:p.k;
  if(neu!==zeile&&!(p.ruht&&laeuft&&zeile>=0)){zeile=neu;
    $('#weiter').style.display=w||!p.ruht?'':'none';
    if(!p.ruht){const an=w&&p.k<=w.k&&(p.k===w.k||p.b.km>s.km/2)?w:null;
      $('#wicon').innerHTML=bild(art,20);$('#wname').textContent=MODI[art].n+(an?' nach '+an.n:'');$('#wkm').textContent=(p.b.km<10?p.b.km.toFixed(1):zahl(p.b.km))+' km'}
    else if(w){$('#wicon').innerHTML=bild(w.m,20);$('#wname').textContent='Weiter nach '+w.n;$('#wkm').textContent=zahl(s.km)+' km'}}
}
function setze(t){tag=klemm(t,ANFANG,ENDE);zeige()}
function mitfolgen(ja){folgen=ja;$('#folgen').hidden=ja}
function schwenk(ms){mitfolgen(true);if(laeuft)return;const k=ziel();ruhig?map.jumpTo(k):map.easeTo({...k,duration:ms,essential:true})}
function gehe(i){setze(S[klemm(i,0,N-1)].t);schwenk(1500)}

/* Abspielen: jede Bewegung der Reihe nach. Wie lange sie im Film dauert, hängt davon ab, wie gross sie auf der Karte erscheint. */
function dauer(b){const q=b.p[b.p.length>>1],px=b.km*512*2**ziel({k:b.k,b,u:.5,ruht:false,pt:q}).zoom/(40075*Math.cos(q[1]*R));
  /* Nah: grosse Distanzen gemächlich, Wege in der Stadt zügig */
  if(nah)return b.m==='flug'?3.5+Math.sqrt(b.km)/18:b.sz.stadt?klemm(.2+px/900,.25,1.3):klemm(.9+px/330,1,4.2);
  const fein=plus>3;return klemm(px/(b.m==='flug'?190:240),fein?.9:.3,b.m==='flug'?7:fein?5:3)}
function pause(k){const von=k<0?0:B[k].bis,a=B[k],b=B[k+1];
  if(S.some(s=>s.k===k&&s.fotos))return 3;
  if(nah&&a&&b&&a.sz&&b.sz&&a.sz!==b.sz)return klemm(Math.abs(szZoom(a.sz)-szZoom(b.sz))*.25,.3,.9);
  return b?.06+Math.min(nah?.2:.35,(b.von-von)*.35):.1}
function weiter(dt){
  for(let n=0;n<60&&dt>0;n++){const p=lage(tag);
    if(!p.ruht){const d=dauer(p.b),rest=(1-p.u)*d;
      if(dt<rest){tag=klemm(zeitBei(p.b,p.u+dt/d),tag+1e-8,p.b.bis-1e-8);return}
      dt-=rest;tag=p.b.bis}
    else{const w=B[p.k+1];if(!w){tag=ENDE;stopp();return}
      const von=p.k<0?0:p.b.bis,luecke=w.von-von,d=pause(p.k),rest=(w.von-tag)/luecke*d;
      if(dt<rest){tag+=dt/d*luecke;return}
      dt-=rest;tag=w.von}}}
function nachfuehren(dt){if(!folgen||geste)return;
  const z=ziel(),c=map.getCenter(),z0=map.getZoom(),f=1-Math.exp(-dt*(nah?7:4)),dl=((z.center[0]-c.lng)%360+540)%360-180;
  map.jumpTo({center:[c.lng+dl*f,c.lat+(z.center[1]-c.lat)*f],zoom:z0+(z.zoom-z0)*(1-Math.exp(-dt*(nah?2.2:4)))})}
/* Bildschirm bleibt an, solange der Film läuft */
let wach=null;
async function wachhalten(){try{if(laeuft&&!wach&&!document.hidden){wach=await navigator.wakeLock.request('screen');wach.onrelease=()=>wach=null}else if(!laeuft&&wach)await wach.release()}catch{}}
document.addEventListener('visibilitychange',wachhalten);
let vor=0;
function takt(n){if(!laeuft)return;const dt=klemm((n-vor)/1000,0,.1);vor=n;vorausladen();const fehlt=kartefehlt(dt);punkt.classList.toggle('wartet',fehlt);if(!fehlt)weiter(dt*tempo);zeige();nachfuehren(dt);requestAnimationFrame(takt)}
function knopf(){$('#playicon').setAttribute('d',laeuft?'M1 1h4v14H1zM9 1h4v14H9z':'M1 0l13 8L1 16z');$('#play b').textContent=laeuft?'Pause':'Abspielen';$('#play').setAttribute('aria-label',laeuft?'Pause':'Abspielen');$('#schild').setAttribute('aria-live',laeuft?'off':'polite');wachhalten()}
function stopp(){if(!laeuft)return;laeuft=false;punkt.classList.remove('wartet');knopf();zeige()}
function start(){if(tag>=ENDE-.01)tag=ANFANG;map.stop();laeuft=true;mitfolgen(true);knopf();liste(false);if(innerWidth<900||innerHeight<=560)$('#legende').open=false;vor=performance.now();requestAnimationFrame(takt)}
$('#play').onclick=()=>laeuft?stopp():start();
$('#prev').onclick=()=>{const i=station(tag);gehe(!laeuft&&tag-S[i].t>.05?i:i-1)};
$('#next').onclick=$('#weiter').onclick=()=>gehe(station(tag)+1);
$('#tempo').onclick=()=>{tempo=tempo===8?1:tempo*2;$('#tempowert').textContent=tempo+'×'};
$('#welt').onclick=()=>{nah=!nah;plus=0;$('#welt').textContent=nah?'Kugel':'Nah';schwenk(1500)};
$('#folgen').onclick=()=>schwenk(900);
const zoomen=d=>{if(!folgen)return map.easeTo({zoom:map.getZoom()+d,duration:300});
  const z=ziel().zoom;plus+=klemm(z+d,0,NAEHE)-z;schwenk(300)};
$('#rein').onclick=()=>zoomen(1);$('#raus').onclick=()=>zoomen(-1);

/* Die Hand an der Karte hält den Film nicht an: Zoomen bleibt bestehen, Ziehen löst die Kamera von der Route.
   Während der Geste darf die Kamera nicht nachgeführt werden, das würde die Geste abbrechen. */
let uhr=0;
const greift=()=>{geste=true;clearTimeout(uhr)};
const loslassen=ms=>{clearTimeout(uhr);uhr=setTimeout(()=>{geste=false;if(folgen)plus+=map.getZoom()-ziel().zoom},ms)};
map.on('mousedown',greift);map.on('touchstart',greift);
addEventListener('mouseup',()=>geste&&loslassen(60));
for(const e of['touchend','touchcancel'])addEventListener(e,t=>geste&&!t.touches.length&&loslassen(350));
map.on('wheel',()=>{greift();loslassen(320)});map.on('dblclick',()=>{greift();loslassen(420)});
map.on('dragstart',e=>{if(e.originalEvent&&!(e.originalEvent.touches?.length>1))mitfolgen(false)});
map.on('click',e=>{const q=handy?16:5,{x,y}=e.point,f=map.queryRenderedFeatures([[x-q,y-q],[x+q,y+q]],{layers:['orte']}).map(f=>f.properties.i),j=station(tag);if(f.length)gehe(f.sort((a,b)=>Math.abs(a-j)-Math.abs(b-j))[0])});
map.on('mouseenter','orte',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','orte',()=>map.getCanvas().style.cursor='');
map.on('load',()=>{bereit=true;zeige();vorausladen()});map.on('idle',vorausladen);

/* Hoehenprofil als Zeitachse */
const pr=$('#profil'),svg=pr.querySelector('svg');
pr.setAttribute('aria-valuemin',0);pr.setAttribute('aria-valuemax',ENDE-1);
function profil(){const W=pr.clientWidth,H=pr.clientHeight,b=H-20,max=Math.max(...S.map(s=>s.h));
  const y=h=>b-4-Math.sqrt(Math.max(0,h)/max)*Math.max(14,b-26),x=t=>t/ENDE*W;
  let d=`M0 ${b}`;S.forEach((s,i)=>{d+=`L${x(s.t)} ${y(s.h)}L${x(ab(i))} ${y(s.h)}`});d+=`L${W} ${b}Z`;
  let m='',q=new Date(t0);q=Date.UTC(q.getUTCFullYear(),q.getUTCMonth()+1,1);
  for(;q<t0+ENDE*TAG;){const t=(q-t0)/TAG,D=new Date(q);m+=`<line x1="${x(t)}" x2="${x(t)}" y1="${b}" y2="${H}" stroke="#10222c" stroke-width="1"/>`;
    if(W-x(t)>40)m+=`<text class="monat" x="${x(t)+5}" y="${H-5}">${new Intl.DateTimeFormat('de-CH',{month:W<640?'short':'long',timeZone:'UTC'}).format(D)}</text>`;q=Date.UTC(D.getUTCFullYear(),D.getUTCMonth()+1,1)}
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=`<path d="${d}" fill="#c9d6b4"/><path d="${d}" fill="none" stroke="#10222c" stroke-width="1.5" stroke-linejoin="round"/><rect y="${b}" width="${W}" height="${H-b}" fill="#fff"/><line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#10222c"/>${m}`}
const zieh=e=>{const r=pr.getBoundingClientRect();setze((e.clientX-r.left)/r.width*ENDE);mitfolgen(true);map.jumpTo(ziel())};
pr.onpointerdown=e=>{stopp();map.stop();pr.setPointerCapture(e.pointerId);zieh(e)};
pr.onpointermove=e=>{if(pr.hasPointerCapture(e.pointerId))zieh(e)};
addEventListener('resize',()=>{profil();zeige();rand();if(!laeuft&&folgen)map.jumpTo(ziel())});

/* Legende mit Kilometern je Verkehrsmittel */
for(const [m,{n,stil:[a,b]}] of Object.entries(MODI)){const d=document.createElement('div'),km=B.reduce((s,x)=>x.m===m?s+x.km:s,0);
  d.innerHTML=`${bild(m,20)}<span>${n}</span><svg width="44" height="10" aria-hidden="true"><path d="M4 5H40" stroke="${a[0]}" stroke-width="${a[1]+1}" stroke-linecap="round"/><path d="M4 5H40" stroke="${b[0]}" stroke-width="${b[1]}" ${b[2]?`stroke-dasharray="${b[2].map(x=>x*b[1])}"`:''} stroke-linecap="${m==='fuss'?'round':'butt'}"/></svg><span>${zahl(km)} km</span>`;$('#legende').append(d)}
$('#legende').open=innerWidth>=900&&innerHeight>560;

/* Liste */
/* nur die Liste selbst scrollen, nicht die Seite */
function zurZeile(b){const l=$('#liste');if(b)l.scrollTop=b.offsetTop-l.clientHeight/2}
function liste(auf){$('#liste').classList.toggle('offen',auf);$('#listauf').setAttribute('aria-expanded',auf);if(auf)zurZeile(document.querySelector('#liste [aria-current]'))}
$('#listauf').onclick=()=>liste(!$('#liste').classList.contains('offen'));$('#zu').onclick=()=>{liste(false);$('#listauf').focus()};
let land='';for(const s of S){if(s.l!==land){land=s.l;const h=document.createElement('h3');h.textContent=land;$('#liste').append(h)}
  const b=document.createElement('button');b.className='s';b.append(s.n);const d=document.createElement('span');d.textContent=df(Date.parse(s.d),{day:'2-digit',month:'2-digit'});b.append(d);
  b.onclick=()=>{gehe(s.i);if(innerWidth<640)liste(false)};$('#liste').append(b)}

/* Fotos: in der Grossansicht blättert man durch alle Bilder der Reise */
const galerie=S.flatMap(s=>(s.fotos||[]).map(f=>({...f,i:s.i})));let gi=0;const gross=$('#gross');
function fotos(s){$('#fotos').replaceChildren(...galerie.filter(f=>f.i===s.i).map(f=>{const b=document.createElement('button'),m=new Image(f.b,256);m.src=f.klein;m.alt=f.text;b.append(m);b.onclick=()=>{stopp();gi=galerie.indexOf(f);gz();gross.showModal()};return b}));$('#fotos').scrollLeft=0}
function gz(){const f=galerie[gi],m=gross.querySelector('img');m.src=f.gross;m.alt=f.text;gross.querySelector('p').textContent=`${f.text} (${gi+1} von ${galerie.length})`}
const gm=d=>{if(!d)return gross.close();gi=(gi+d+galerie.length)%galerie.length;gz()};
gross.onclose=()=>{const i=galerie[gi].i;if(i!==station(tag))gehe(i)};
gross.querySelectorAll('button').forEach(b=>b.onclick=()=>gm(+b.dataset.d));
setTimeout(()=>galerie.forEach(f=>{new Image().src=f.klein}),3000);
let wx=0;gross.onpointerdown=e=>wx=e.clientX;gross.onpointerup=e=>{const d=e.clientX-wx;if(Math.abs(d)>60)gm(d<0?1:-1)};

addEventListener('keydown',e=>{
  if(gross.open){if(e.key==='ArrowRight')gm(1);if(e.key==='ArrowLeft')gm(-1);return}
  if(e.key===' '&&!e.target.closest('button')){e.preventDefault();$('#play').click()}
  else if(e.target.closest('#karte'))return;
  else if(e.key==='ArrowRight')$('#next').click();else if(e.key==='ArrowLeft')$('#prev').click();else if(e.key==='Escape')liste(false)});

const laender=new Set(S.map(s=>s.l.split(', ').pop()));laender.delete(S[0].l);
const lang=s=>df(Date.parse(s.d),{day:'numeric',month:'long',year:'numeric'});
$('#unter').textContent=`${lang(S[0])} bis ${lang(S[N-1])}, ${laender.size} Länder, ${zahl(B.reduce((a,b)=>a+b.km,0)/1000)}'000 km`;
profil();knopf();zeige();
window.__reise={map,setze,gehe,start,stopp,lage,dauer,pause,ziel,kacheln,fertig,SZENEN,get tag(){return tag},get folgen(){return folgen},get plus(){return plus},S,B};
