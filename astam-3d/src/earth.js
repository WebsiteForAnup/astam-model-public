import * as T from '../vendor/three.module.min.js';
import {Builder} from './masonry.js';
import {seededRandom} from './materials.js';

export function roadsideLinks(levels,drive){
  // Approximate the three ties on the mapped main lane, not the parking spur.
  return levels.map((f,i)=>{
    const station=[9,2,-5][i];
    const [u,v]=drive.reduce((a,b)=>Math.abs(b[0]-station)<Math.abs(a[0]-station)?b:a);
    const x=f.stairs,z=f.ring[2][1]+1.06;
    return [[x,z],[u-1.25,z],[u,v]];
  });
}

// The extension turns around the NW corner of proposal 3. Compress all
// three bands through the pinched parcel corner and reopen them to the south.
const smooth=t=>T.MathUtils.smoothstep(t,0,1);
const bendX=-35.8,bendZ=-30.55;
function widthScale(x,z){
  return 1-.4*smooth((-24-x)/11)+.32*smooth((z-bendZ)/6);
}
function section(x,z,rim){
  if(x>=-24)return rim-z;
  const dx=Math.max(0,bendX-x),dz=Math.max(0,bendZ-z);
  const inset=(bendZ-rim)*smooth((-24-x)/11);
  const signed=Math.hypot(dx,dz)+Math.min(0,Math.max(bendX-x,bendZ-z));
  return (signed+rim-bendZ+inset)/widthScale(x,z);
}

export function earthBanks(levels,level,ground,m,parents,drive,family=false){
  const links=roadsideLinks(levels,drive);
  const lane=drive.filter(([x])=>x>=-27&&x<=14).sort((a,b)=>a[0]-b[0]);
  function shoulder(x){
    let high=lane.length-1,low=0;
    while(high-low>1){
      const mid=(high+low)>>1;
      if(lane[mid][0]<x)low=mid;else high=mid;
    }
    const [a,b]=lane[low],[u,v]=lane[high];
    const slope=(v-b)/(u-a);
    return b+(x-a)*slope+1.57*Math.hypot(1,slope);
  }
  const ties=links.map(link=>ground.floor(...link[2]));
  const rim=levels[0].ring[0][1];

  function padWeight(x,z){
    if(family)return 0;
    const dx=Math.abs(x-swingSite.x)-swingSite.halfWidth;
    const dz=Math.abs(z-swingSite.z)-swingSite.halfDepth;
    return 1-smooth(Math.hypot(Math.max(0,dx),Math.max(0,dz))/1.12);
  }
  function grade(x,z){
    if(z>rim&&x>=-4.606)return null;
    if(x<-49.95||x>12||z<rim-15.4||z>=-2.55)return null;
    const pad=padWeight(x,z);
    if(z>rim+.72&&x>=bendX&&!pad)return null;
    const offset=section(x,z,rim);
    if(offset>15.4)return null;
    const extent=smooth((-2.55-z)/3.45);
    const turn=smooth((-21-x)/14);
    const fall=turn*(2.1-1.35*smooth((z-bendZ)/19));
    const base=ground.floor(x,z);
    const clearance=x< -26?3:z-shoulder(x);
    if(clearance<=0)return null;
    let y=base;
    for(let i=2;i>=0;i--){
      const f=levels[i],[,s]=f.ring[0],[,n]=f.ring[2];
      const end=links[i][2][0];
      const east=smooth((end+2.4-x)/2.9);
      const approach=smooth((x-f.stairs-1)/(end-f.stairs-2));
      const station=rim-offset;
      const south=i===0?smooth((s+.67*(1-turn)-station)/(1.94-.6*turn)):smooth((s+1.04-station)/1.08);
      const next=levels[i+1];
      const cut=next?smooth((Math.abs(x-next.stairs)-.94)/.52):1;
      const start=i===2?.24:i===1?.83:.53;
      const run=i===2?1.70:i===1?1.32:1.66;
      const bank=smooth((station-n+run-start+.085*Math.sin(x*1.9+turn*z*.7))/run);
      const north=T.MathUtils.lerp(station>=n?1:0,bank,cut);
      const blend=extent*east*north*south;
      const tie=ties[i];
      const shelf=T.MathUtils.lerp(level-f.drop-fall,tie,approach);
      y+=Math.max(0,shelf-y)*blend;
    }
    // Carry the pool rim into the first planted slope, leaving the stairs open.
    const skirt=smooth((x+5.5)/1.2)*smooth((4.4-x)/1.9)*smooth((Math.abs(x)-.98)/.42);
    if(z<=rim+.12)y+=Math.max(0,level-y)*skirt*smooth((z-rim+1.65)/1.65);
    y=base+(y-base)*smooth(clearance/1.55);
    y=T.MathUtils.lerp(y,level-2.25,pad);
    return y>base+.001?y:null;
  }
  const floors=(x,z)=>{
    for(const f of levels){
      const d=f.ring[0][1]-z;
      if(Math.abs(x-f.stairs)<=1&&d>=0&&d<2.7)return level-f.drop+.15*(9-Math.floor(d/.3));
    }
    return grade(x,z);
  };
  function routeDistance(x,z){
    let nearest=Infinity;
    for(const path of links)for(let j=1;j<path.length;j++){
      const [a,c]=path[j-1],[u,v]=path[j],dx=u-a,dz=v-c;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)));
      nearest=Math.min(nearest,(x-a-t*dx)**2+(z-c-t*dz)**2);
    }
    return Math.sqrt(nearest);
  }
  const b=parents.map(p=>new Builder(p)),rand=seededRandom(380);
  // Fine sampling at the steps, coarser sampling across the open lawns.
  const xs=Array.from({length:126},(_,i)=>-50.1+i*.2)
    .concat(Array.from({length:374},(_,i)=>-24.9+i*.1));
  const zs=Array.from({length:165},(_,i)=>rim-15.5+i*.1)
    .concat(Array.from({length:136},(_,i)=>rim+.9+(i+1)*.2));
  const cols=xs.length-1,rows=zs.length-1;
  const pos=[],uv=[],colors=[],idx=[[],[],[]];
  const color=new T.Color(),soil=new T.Color(0xc2ad72),raised=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=xs[i],z=zs[j];
    const h=grade(x,z),d=x< -15?Infinity:routeDistance(x,z);
    const path=d<.76&&z>=shoulder(x)-.12;
    const y=path?(h??ground.floor(x,z))+.028:(h??ground.floor(x,z)-.08);
    const slope=Math.abs((grade(x,z+.08)??ground.floor(x,z+.08))-y)+
      Math.abs((grade(x+.08,z)??ground.floor(x+.08,z))-y);
    raised.push(h!==null||path);
    color.set(0xffffff).lerp(soil,smooth((slope-.035)/.16)*.64);
    if(padWeight(x,z)===1&&Math.abs(x-swingSite.x)<1.85&&Math.abs(z-swingSite.z)<1.63)color.setRGB(1.75,1.06,.68);
    if(path)color.setRGB(1.85,1.12,.72);
    colors.push(color.r,color.g,color.b);
    pos.push(x,y,z);
    uv.push(x/3,z/3);
    const row=Math.min(2,Math.max(0,Math.floor(section(x,z,rim)/4.6)));
    const k=j*(cols+1)+i;
    if(i&&j&&[k,k-1,k-cols-1,k-cols-2].some(v=>raised[v])){
      idx[row].push(k-cols-2,k-1,k-cols-1,k-cols-1,k-1,k);
    }
    if(d<.89||h===null||slope<.023||rand()>(x< -25?(z>rim?.54:.3):.16)||levels.some(f=>Math.abs(x-f.stairs)<1.22&&Math.abs(z-f.ring[0][1])<3))continue;
    for(let t=0;t<6;t++){
      const a=rand()*6.28,r=.06+rand()*.18;
      const tip=[x+r*Math.sin(a),y+.11+rand()*.29,z+r*Math.cos(a)];
      b[row].face(t%2?m.laurel:m.sprout,[x-.03,y-.065,z],[x+.03,y-.065,z+.03],tip);
      if(t===1&&rand()<.26)b[row].rod(rand()<.5?m.marigold:m.cream,tip,[tip[0],tip[1]+.048,tip[2]],.035,.022,5);
    }
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  surface.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  surface.setIndex(idx.flat());
  surface.computeVertexNormals();
  const grass=m.lawn.clone();
  grass.vertexColors=true;
  for(const [i,parent] of parents.entries()){
    const geo=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(surface.attributes))geo.setAttribute(name,attr);
    geo.setIndex(idx[i]);
    const mesh=new T.Mesh(geo,grass);
    mesh.name='Planted terrace '+(i+1);
    mesh.receiveShadow=mesh.castShadow=true;
    parent.add(mesh);
    b[i].finish();
  }
  return floors;
}

// S2 uses a common pivot for the two-person bench and its four suspension lines.
export const swingSite={x:-37.95,z:-10,halfWidth:2.8,halfDepth:3.2};
export function viewSwing(m,level){
  const {x,z,halfWidth:w,halfDepth:d}=swingSite;
  const group=new T.Group(),pivot=new T.Group(),b=new Builder(group),seat=new Builder(pivot);
  const y=level-2.25,axis=3.12,length=2.58;
  group.position.set(x,y,z);
  pivot.position.y=axis;
  group.add(pivot);
  const ring=[[x-w,z+d],[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
  const feature={id:24,status:'Concept',name:'S2 · Mountain-view swing',ring,spanE:w*2,spanN:d*2,area:4*w*d};
  const random=seededRandom(402);
  for(const s of [-1,1]){
    const u=1.53*s;
    for(const t of [-1,1]){
      b.rod(m.beam,[u,0,t*.94],[u,axis+.18,0],.112,.095,12);
      b.rod(m.bronze,[u,0,t*.94],[u,.24,t*.874],.125,.125,12);
      seat.rod(m.rope,[s*.97,0,0],[s*.97,-length+.18,t*.285],.022,.022,10);
      seat.rod(m.brass,[s*.97,-length+.18,t*.285],[s*.97,-length-.06,t*.285],.032);
    }
    b.rod(m.timber,[u,1.27,-.61],[u,1.27,.61],.064);
    b.rod(m.timber,[u,2.45,0],[s*.92,axis+.14,0],.062);
    b.rod(m.bronze,[s*.9,axis+.16,0],[s*1.04,axis+.16,0],.155,.155,16);
    b.rod(m.brass,[s*.97,axis+.16,0],[s*.97,axis,0],.049);
    b.rod(m.brass,[s*1.86,axis+.16,0],[s*1.94,axis+.16,0],.155,.15,16);
    b.rod(m.bronze,[s*1.77,axis+.12,0],[s*1.77,axis-.32,0],.014);
    b.rod(m.light,[s*1.77,axis-.64,0],[s*1.77,axis-.32,0],.103,.103,12);
    for(const h of [-.64,-.32])b.rod(m.bronze,[s*1.77,axis+h,0],[s*1.77,axis+h+.04,0],.135,.135,12);
    seat.box(m.beam,s*.97,-length-.075,0,.083,.105,.7);
    seat.box(m.timber,s*.97,-length+.23,0,.092,.08,.72);
    seat.cushion(m.blue,s*.46,-length+.01,-.027,.9,.13,.54);
    seat.pillow(s<0?m.saffron:m.ivory,s*.65,-length+.29,.114,.37,.38,.15,0,-.13);
  }
  b.rod(m.timber,[-2,axis+.16,0],[2,axis+.16,0],.14,.14,20);
  for(let i=0;i<6;i++){
    seat.box(m.timber,0,-length-.081,-.28+i*.112,2,.058,.097);
    seat.box(m.timber,0,-length+.035+i*.095,.294+i*.016,2,.082,.058,0,-.16);
  }
  // West edge screen and planting. The east side stays open for through traffic.
  for(let i=0;i<=6;i++){
    const v=-3+i;
    b.box(m.beam,-2.66,.55,v,.09,1.1,.09);
    for(let j=0;j<8;j++){
      const a=-2.54+random()*.38,c=v+random()*.6-.3,h=.29+random()*.52;
      b.rod(m.laurel,[a,-.04,c],[a,h,c],.1,.021,6);
      b.rod(j%3?m.cream:m.marigold,[a,h,c],[a,h+.08,c],.052,.025,6);
    }
  }
  for(const h of [.3,.57,.84,1.1])b.box(h===1.1?m.timber:m.bronze,-2.66,h,0,.072,h===1.1?.08:.025,6.08);
  b.finish();seat.finish();
  return {group,pivot,feature,anchor:[x,y+1.3,z],
    blocked(a,c){
      const u=a-x,v=c-z;
      return (Math.abs(u)<1.76&&Math.abs(v)<1.27)||(u< -2.05&&u> -2.87&&Math.abs(v)<3.15);
    },
    update(time){pivot.rotation.x=.115*Math.sin(time*Math.sqrt(9.81/length));}
  };
}

// S1 occupies the lower strip west of the apartment path.
export function familySwing(m,ground){
  const x=-25.55,z=5,w=2.12,d=3.25;
  const group=new T.Group(),b=new Builder(group);
  let y=-Infinity;
  for(let i=-20;i<=20;i++)for(let j=-32;j<=32;j++)
    y=Math.max(y,ground.floor(x+i/10,z+j/10)+.035);
  group.position.set(x,y,z);
  const ring=[[x-w,z+d],[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
  const feature={id:25,status:'Concept',name:'S1 · Family swing garden',ring,spanE:2*w,spanN:2*d,area:4*w*d};
  const axis=2.72,length=axis-.17-.49,pivots=[];
  b.box(m.beam,0,-.21,0,2*w,.39,2*d);
  b.box(m.mulch,0,-.025,0,2*w-.07,.05,2*d-.07);
  for(const s of [-1,1]){
    const u=s*1.77;
    for(const t of [-1,1]){
      b.rod(m.timber,[u,0,t*.93],[u,axis,0],.103,.088,12);
      b.rod(m.bronze,[u,0,t*.93],[u,.22,t*.855],.121,.116,12);
    }
    b.rod(m.beam,[u,1.18,-.57],[u,1.18,.57],.066);
    b.rod(m.beam,[u,1.95,0],[u-s*.57,axis,0],.065);
    const pivot=new T.Group();
    pivot.position.set(s*.79,axis-.17,0);
    group.add(pivot);pivots.push(pivot);
    for(const t of [-1,1]){
      const a=s*.79+t*.326;
      b.rod(m.bronze,[a-.06,axis,0],[a+.06,axis,0],.148,.148,12);
      b.rod(m.brass,[a,axis,0],[a,axis-.18,0],.033);
    }
    m.fittings.swing(pivot,length);
    b.rod(m.sage,[s*1.9,axis,0],[s*2.04,axis,0],.145,.145,14);
  }
  b.rod(m.beam,[-2.08,axis,0],[2.08,axis,0],.13,.13,16);
  // A separate bench faces the play area from its northern end.
  const grade=(u,v)=>ground.floor(x+u,z+v)-y;
  const sit=grade(0,-4.08)+.48;
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const u=s*.87,v=-4.08+t*.23;
      b.box(m.beam,u,sit-.36,v,.1,.62,.11);
    }
    b.box(m.beam,s*.87,sit+.21,-4.32,.093,.74,.1);
    const u=s*1.56;
    b.rod(m.ceramic,[u,grade(u,-4.1)-.09,-4.1],[u,sit+.03,-4.1],.21,.32,16);
    for(let j=0;j<22;j++){
      const a=j*2.4,p=[u+.29*Math.sin(a),sit+.28+.14*Math.cos(3*a),-4.1+.29*Math.cos(a)];
      b.rod(m.laurel,[u,sit,-4.1],p,.065,.015,6);
      b.rod(j%2?m.marigold:m.cream,p,[p[0],p[1]+.07,p[2]],.065,.034,6);
    }
  }
  b.box(m.timber,0,sit-.068,-4.08,2.22,.11,.58);
  b.cushion(m.blue,0,sit+.025,-4.08,2.16,.11,.53);
  for(let i=0;i<3;i++)b.box(m.timber,0,sit+.16+i*.14,-4.31,2.22,.106,.06);
  const logs=[];
  for(let i=0;i<6;i++){
    const u=-1.82+i*.59,v=4.22+.22*Math.cos(i*1.8),h=grade(u,v)+.16+.045*(i%3);
    logs.push([u,v]);
    b.rod(m.bark,[u,grade(u,v)-.12,v],[u,h,v],.22,.21,14);
    b.rod(m.timber,[u,h,v],[u,h+.034,v],.214,.214,14);
  }
  b.finish();
  return {feature,group,anchor:[x,y+1,z],pivots,
    floor(a,c){return Math.abs(a-x)<=w&&Math.abs(c-z)<=d?y:null;},
    blocked(a,c){
      const u=a-x,v=c-z;
      return Math.abs(u)<2.01&&Math.abs(v)<1.25 ||
        Math.abs(u)<1.94&&Math.abs(v+4.08)<.45 ||
        logs.some(([p,q])=>Math.hypot(u-p,v-q)<.3);
    },
    update(time){pivots.forEach((p,i)=>p.rotation.x=.15*Math.sin(time*Math.sqrt(9.81/length)+i*1.76));}
  };
}

// Concept centrelines only. The planted bend and garden pinch need a
// surveyed cross-section and a swept-path check for the actual equipment.
export function fieldTracks(){
  const main=[[-3.341,-43.67],[-5.4,-42.58],[-7,-42.22],[-9,-42.2],[-24,-42.2]];
  for(let j=1;j<=24;j++){
    const x=-24-11.8*j/24;
    main.push([x,-30.55-11.65*widthScale(x,bendZ)]);
  }
  for(let j=1;j<=24;j++){
    const a=j*Math.PI/48;
    main.push([bendX-6.99*Math.sin(a),bendZ-6.99*Math.cos(a)]);
  }
  for(let j=1;j<=24;j++){
    const z=bendZ+j/4;
    main.push([bendX-11.65*widthScale(bendX,z),z]);
  }
  main.push([-46.518,-11],[-46,-8],[-45.15,-5],[-44.1,-2],[-43.5,1],[-43.3,4],
    [-42.1,9],[-40.6,14],[-39.4,18],[-38,23]);
  return [
    {name:'Lower terrace lane',path:main},
    {name:'West field',path:[[-46.518,-11],[-47,-8.5],[-48.5,-6.5],[-50,-5]]},
    {name:'Garden field',path:[[-40.6,14],[-40.9,16],[-42.1,18.5],[-43.8,21.5]]},
    {name:'South field',path:[[-39.4,18],[-37.9,19.3],[-35.8,19.8],[-33.65,19.8]]}
  ];
}

export function drawFieldTracks(parent,tracks,ground,floor,m){
  const b=new Builder(parent);
  const height=(x,z)=>floor(x,z)??ground.floor(x,z);
  const soil=m.mulch.clone();
  soil.polygonOffset=true;
  soil.polygonOffsetFactor=-2;
  soil.polygonOffsetUnits=-2;
  for(const [index,{path}] of tracks.entries()){
    const curve=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)));
    const points=curve.getSpacedPoints(Math.ceil(curve.getLength()/.18));
    let last;
    for(let i=0;i<points.length;i++){
      const p=points[i],dir=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      const row=[-1.12,-.93,-.49,-.27,0,.27,.49,.93,1.12].map(offset=>{
        const x=p.x+dir.z*offset,z=p.z-dir.x*offset;
        return [x,height(x,z)+.048,z];
      });
      if(last)for(let k=0;k<row.length-1;k++){
        b.face(k===1||k===6?soil:k===3||k===4?m.lawn:m.path,last[k],row[k],row[k+1],last[k+1]);
      }
      last=row;
    }
    const [x,z]=path.at(-1),y=height(x,z);
    if(typeof document==='undefined')continue;
    const marker=document.createElement('canvas');
    marker.width=marker.height=128;
    const ctx=marker.getContext('2d');
    ctx.fillStyle='#173b35';ctx.strokeStyle='#ffdb8d';ctx.lineWidth=7;
    ctx.beginPath();ctx.arc(64,64,57,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffecbc';ctx.font='bold 55px sans-serif';ctx.textAlign='center';
    ctx.fillText(index?'F'+index:'T',64,83);
    const map=new T.CanvasTexture(marker);
    map.colorSpace=T.SRGBColorSpace;
    const pin=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,sizeAttenuation:false}));
    pin.scale.setScalar(.042);pin.position.set(x,y+1.45,z);pin.renderOrder=20;
    pin.raycast=()=>{};parent.add(pin);
  }
  b.finish();
}
