import fs from 'node:fs';import{execFileSync}from'node:child_process';import{mesh}from'topojson-client';import stations from'./stations.mjs';
const M=new URL('../node_modules/',import.meta.url).pathname,rd=f=>fs.readFileSync(f,'utf8');
const cache='hoehen.json',H=fs.existsSync(cache)?JSON.parse(rd(cache)):{};
for(const s of stations){const k=s[3]+','+s[4];if(k in H)continue;
 const z=11,n=2**z,X=(s[4]+180)/360*n,r=s[3]*Math.PI/180,Y=(1-Math.asinh(Math.tan(r))/Math.PI)/2*n;
 const png=Buffer.from(await(await fetch(`https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${z}/${X|0}/${Y|0}.png`)).arrayBuffer());
 const rgb=execFileSync('ffmpeg',['-v','error','-i','-','-f','rawvideo','-pix_fmt','rgb24','-'],{input:png,maxBuffer:1e7});
 const o=(((Y%1)*256|0)*256+((X%1)*256|0))*3;H[k]=Math.max(0,Math.round(rgb[o]*256+rgb[o+1]+rgb[o+2]/256-32768));console.log(s[0],H[k])}
fs.writeFileSync(cache,JSON.stringify(H));
const fotos=fs.existsSync('fotos.json')?JSON.parse(rd('fotos.json')):{};
const sp=JSON.parse(rd('spuren.json'));
const S=stations.map(([n,l,d,lat,lng,m,x],i)=>({n,l,d,lat,lng,m,h:H[lat+','+lng],...x,...(m!=='flug'&&sp.etappen[i]?{spur:sp.etappen[i]}:{}),...(fotos[i]?{fotos:fotos[i]}:{})}));
const w=JSON.parse(rd(M+'world-atlas/countries-50m.json'));const g=mesh(w,w.objects.countries,(a,b)=>a!==b);
const runden=c=>typeof c[0]==='number'?c.map(x=>+x.toFixed(3)):c.map(runden);g.coordinates=runden(g.coordinates);
const font=fs.readFileSync(M+'@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2').toString('base64');
const js=t=>t.replace(/\/\/# sourceMappingURL.*/,'').replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--');
const R={FONT:`@font-face{font-family:"Overpass Variable";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${font}) format("woff2")}`,
 MAPCSS:rd(M+'maplibre-gl/dist/maplibre-gl.css').replace(/\/\*# source.*/,''),WORKER:js(rd(M+'maplibre-gl/dist/maplibre-gl-worker.mjs')),LIB:js(rd(M+'maplibre-gl/dist/maplibre-gl.mjs')),
 DATEN:JSON.stringify({S,touren:sp.ausfluege,grenzen:{type:'Feature',properties:{},geometry:g}}).replace(/</g,'\\u003c'),APP:rd('app.js')};
let t=rd('template.html');for(const k in R)t=t.replace(`/*${k}*/`,()=>R[k]);
fs.writeFileSync('../index.html',t);console.log('ok',(t.length/1e6).toFixed(2),'MB');
