import fs from 'node:fs';
import path from 'node:path';
import {fanPlan} from '../src/fan.js';
import world from '../data/world.json' with {type:'json'};

// Register the simulation corners to the fourth polygon in proposed-areas.shp.
const [source,out]=process.argv.slice(2);
const data=fs.readFileSync(source);
let offset=100;
for(let i=0;i<3;i++)offset+=8+2*data.readInt32BE(offset+4);
if(data.readInt32LE(offset+8)!==5||data.readInt32LE(offset+48)!==5)throw Error('Expected play polygon');
const corners=Array.from({length:4},(_,i)=>[0,8].map(j=>data.readDoubleLE(offset+56+16*i+j)));
if(Math.abs(corners[0][0]-785103.23654)>.01||Math.abs(corners[0][1]-3133182.06245)>.01)throw Error('Verify source CRS and record order');
const zone=world.zones.find(f=>f.id===3);
const parts=fanPlan(zone);
function project([x,z]){
  const u=(x-zone.ring[0][0])/20,v=(zone.ring[0][1]-z)/16;
  if(u<0||u>1||v<0||v>1)throw Error('Outside play area');
  return [0,1].map(k=>+((1-v)*((1-u)*corners[0][k]+u*corners[3][k])+v*((1-u)*corners[1][k]+u*corners[2][k])).toFixed(6));
}
// Node every shared edge before projection so differently divided rows
// and stairs have identical boundaries after rounding to UTM coordinates.
const vertices=parts.flatMap(p=>p.ring.slice(0,-1));
function projectedRing(ring){
  const result=[];
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1],dx=ring[i][0]-x,dz=ring[i][1]-z;
    const along=p=>((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz);
    const points=vertices.filter(p=>Math.abs((p[0]-x)*dz-(p[1]-z)*dx)<1e-9&&along(p)>1e-8&&along(p)<1-1e-8);
    for(const p of [ring[i-1],...points.sort((a,b)=>along(a)-along(b))]){
      const q=project(p);
      if(q[0]!==result.at(-1)?.[0]||q[1]!==result.at(-1)?.[1])result.push(q);
    }
  }
  return [...result,result[0]];
}
const features=parts.map(({kind,name,h,seats,ring},i)=>({
  type:'Feature',properties:{id:i+1,part:kind,label:name,seats,rel_m:+h.toFixed(2),status:'Concept'},
  geometry:{type:'Polygon',coordinates:[projectedRing(ring)]}
}));
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'parts.geojson'),JSON.stringify({type:'FeatureCollection',features,crs:{type:'name',properties:{name:'EPSG:32644'}}}));
const colors={Stage:'#ab633e',Step:'#d4a27a',Court:'#e8d8b8',Tread:'#efe7d6',Bench:'#935731',Aisle:'#8e9c93',Gallery:'#b5bbad',Entry:'#8e9c93'};
const px=x=>+(64+(x+35.606)*37).toFixed(2),py=z=>+(150+(z+30.354)*37).toFixed(2);
const label=(x,y,s,size=16,weight=400,color='#203d37')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${s}</text>`;
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850" viewBox="0 0 1200 850" font-family="Segoe UI, Arial, sans-serif"><rect width="1200" height="850" fill="#fbf8f0"/>
${label(64,45,'MYSTIQUE HIGHLAND RESORT     /     ASTAM                                      CONCEPT STUDY     ·     03',15,600)}
${label(62,100,'Mountain amphitheatre',44,600)}
<rect x="64" y="150" width="740" height="592" fill="#dce6d4" stroke="#557366" stroke-width="2" stroke-dasharray="8 4"/>
${label(308,172,'NORTH   ↑   MOUNTAIN VIEW',16,600)}`;
for(const p of parts){
  svg+=`<polygon points="${p.ring.map(([x,z])=>[px(x),py(z)].join(',')).join(' ')}" fill="${colors[p.kind]}" stroke="#faf6eb" stroke-width="1"/>`;
  for(let i=0;i<p.seats;i++){
    const j=Math.round((i+.5)*48/p.seats),[x,z]=p.ring[j],[u,v]=p.ring[97-j];
    svg+=`<circle cx="${px((x+u)/2)}" cy="${py((z+v)/2)}" r="6.9" fill="#ffe2af"/>`;
  }
}
svg+=label(367,240,'Timber stage',21,600,'white')+label(376,268,'7.0 × 4.0 m',18,400,'white')+label(394,394,'Forecourt')+label(326,769,'South entrance   ↑',17,600);
svg+=label(846,175,'140° garden theatre',26,600)+label(846,211,'20 × 16 m proposal boundary')+label(846,238,'Original play area · 320 m²');
['68 seats in four curved rows','14  /  16  /  18  /  20 seats','1.05 m row pitch','0.36 m rise per row','Three stepped aisles','Rear gallery at +1.44 m'].forEach((s,i)=>svg+=label(846,300+i*30,s,18,i?400:600));
['Stage','Bench','Tread','Aisle','Gallery'].forEach((s,i)=>svg+=`<rect x="846" y="${498+i*31}" width="26" height="17" fill="${colors[s]}"/>`+label(888,512+i*31,['Timber performance platform','Continuous cushioned bench','Row floor','Stepped aisle','Viewing gallery'][i]));
svg+='<path d="M846 710h185" stroke="#203d37" stroke-width="6"/><path d="M883 710h37 M957 710h37" stroke="#d3b58d" stroke-width="6"/>'+label(846,738,'0')+label(1006,738,'5 m');
svg+=label(64,813,'Concept only   ·   Survey levels, accessible routes, edge protection, drainage and egress require review before construction.',16)+'</svg>';
fs.writeFileSync(path.join(out,'Mountain-amphitheatre.svg'),svg);
