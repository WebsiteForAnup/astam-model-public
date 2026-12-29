import {seededRandom} from './materials.js';
import {Builder,slab,stoneBase,lantern} from './masonry.js';

export const fanView={position:[-25.606,-17.61],target:[-25.606,-27]};
const degree=Math.PI/180;
const originZ=-27.254;
const halfAngle=70*degree;
const galleryRadius=10;
const rowPitch=1.05;
const frontRadius=4.8;

export function aisleMarkers(){
  return [-1,1].flatMap(side=>Array.from({length:5},(_,i)=>{
    const r=frontRadius+rowPitch*i+.24;
    return [fanView.position[0]+side*r*Math.sin(68*degree),originZ+r*Math.cos(68*degree)];
  }));
}

export function fanPlan(zone){
  const cx=(zone.ring[2][0]+zone.ring[0][0])/2;
  const polar=(r,a)=>[cx+r*Math.sin(a*degree),originZ+r*Math.cos(a*degree)];
  const arc=(r,a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>polar(r,a+Math.sign(b-a)*i));
  const parts=[];
  function add(kind,name,h,points,seats=0){
    parts.push({kind,name,h,seats,ring:[...points,points[0]]});
  }
  function band(kind,name,h,r,R,a,b,seats){
    add(kind,name,h,[...arc(r,a,b),...arc(R,b,a)],seats);
  }
  // A bowed timber apron and matching first step face the centre of the bowl.
  const lip=offset=>Array.from({length:41},(_,i)=>{
    const t=i/20-1;
    return [cx+3.5*t,-25.504-.5*t*t+offset];
  });
  add('Stage','Timber stage',.36,[[cx-3.5,-29.504],[cx+3.5,-29.504],...lip(0).reverse()]);
  add('Step','Stage step',.18,[...lip(0),...lip(.36).reverse()]);
  add('Court','Performance court',0,[...lip(.36),...arc(frontRadius,70,-70)]);
  for(let i=0;i<4;i++){
    const r=frontRadius+i*rowPitch,h=i*.36;
    for(const [a,b,side] of [[-56,-8,'West'],[8,56,'East']]){
      const label=side+' row '+(i+1);
      band('Tread',label+' floor',h,r,r+.57,a,b);
      band('Bench',label,h+.43,r+.57,r+rowPitch,a,b,7+i);
    }
    for(const [a,b,side] of [[-70,-56,'West'],[-8,8,'Centre'],[56,70,'East']]){
      for(let j=0;j<2;j++)band('Aisle',side+' stair '+(2*i+j+1),h+.18*j,r+.525*j,r+.525*(j+1),a,b);
    }
  }
  band('Gallery','Rear viewing gallery',1.44,9,galleryRadius,-70,70);
  const half=galleryRadius*Math.sin(5*degree);
  const edge=z=>[[cx-half,z],[cx+half,z]];
  for(let i=0;i<7;i++){
    const z=originZ+galleryRadius+i*.3;
    const start=i?edge(z):arc(galleryRadius,-5,5);
    add('Entry','South step '+(i+1),1.44-.18*(i+1),[...start,...edge(z+.3).reverse()]);
  }
  return parts;
}

export function buildFan(group,zone,ground,m,planters,inside){
  const parts=fanPlan(zone),b=new Builder(group);
  const base=1516.58-ground.base;
  const mats={Stage:m.timber,Step:m.beam,Court:m.paving,Tread:m.path,Bench:m.beam,Aisle:m.timber,Gallery:m.path,Entry:m.timber};
  gardenEdges(b,m,base,ground);
  pavilion(b,m,base);
  for(const p of parts){
    const y=base+p.h;
    stoneBase(b,m.stone,p.ring,ground.floor,y-.055);
    stoneBase(b,mats[p.kind],p.ring,()=>y-.057,y,0);
    slab(b,mats[p.kind],p.ring,y);
    if(p.kind==='Step'){
      for(let i=41;i<81;i++){
        const [x,z]=p.ring[i],[u,v]=p.ring[i+1];
        b.rod(m.light,[x,y-.055,z+.005],[u,y-.055,v+.005],.012);
      }
    }
    if(p.kind==='Entry'){
      const [x,z]=p.ring.at(-2),[u]=p.ring.at(-3);
      b.box(m.light,(x+u)/2,y-.052,z+.004,(u-x)*.82,.016,.014);
    }
    if(p.seats){
      for(let j=0;j<48;j+=2){
        const [x,z]=p.ring[j],[u,v]=p.ring[j+2];
        b.rod(m.brass,[x,y-.025,z],[u,y-.025,v],.019);
        b.rod(m.light,[x,y-.095,z],[u,y-.095,v],.012);
      }
      for(let i=0;i<p.seats;i++){
        const j=Math.round((i+.5)*48/p.seats);
        const [x,z]=p.ring[j],[u,v]=p.ring[97-j];
        const angle=Math.atan2(u-x,v-z),px=(x+u)/2,pz=(z+v)/2;
        const accent=i===0||i===p.seats-1;
        b.cushion(accent?m.saffron:m.blue,px,y+.055,pz,.535,.11,.425,angle);
        for(const offset of [-.17,.17])b.box(m.linen,px+offset*Math.cos(angle),y+.111,pz-offset*Math.sin(angle),.017,.006,.35,angle);
      }
    }
  }
  for(const side of [-1,1]){
    const x=fanView.position[0]+side*3.92;
    for(const z of [-29.15,-27.85,-26.55]){
      b.rod(m.ceramic,[x,ground.floor(x,z)-.1,z],[x,base+.56,z],.32,.44,16);
      planters.push([x,base+.55,z,1.28]);
    }
    for(const z of [-29.17,-26.37])lantern(b,m,x-side*.8,base+.36,z,1);
    const post=fanView.position[0]+side*.87;
    for(let i=0;i<=7;i+=1){
      const z=-17.254+i*.3,h=base+1.44-i*.18;
      if(!i||i===4||i===7)b.rod(m.bronze,[post,h-.2,z],[post,h+.95,z],.041);
      if(i)b.rod(m.timber,[post,h+1.13,z-.3],[post,h+.95,z],.053);
    }
    const edge=parts.find(p=>p.kind==='Gallery').ring;
    let prev;
    for(let j=0;j<=63;j+=3){
      const [u,v]=edge[side===1?141+j:281-j];
      if(j%2===0)b.rod(m.bronze,[u,base+1.44,v],[u,base+2.44,v],.03);
      if(prev)for(const h of [1.87,2.44])b.rod(m.timber,[prev[0],base+h,prev[1]],[u,base+h,v],.033);
      prev=[u,v];
    }
  }
  b.finish();
  const at=(x,z)=>x<-35.606||x>-15.606||z<-29.6||z>-14.4?null:parts.find(p=>inside(x,z,p.ring));
  return {anchor:[-25.606,base+.7,-22],parts,base,update(){},
    floor(x,z){const p=at(x,z);return p?base+p.h:null;},
    blocked(x,z){
      const dx=Math.abs(x-fanView.position[0]),dz=z-originZ;
      if(dx>10||dz< -2.6||dz>12.8)return false;
      if(dx>3.16&&dx<4.42&&z> -29.58&&z< -25.82)return true;
      const r=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
      if(a>=.097&&a<=halfAngle&&r>=galleryRadius&&r<=12.42&&dx<=9.88)return true;
      const along=dx*Math.sin(halfAngle)+dz*Math.cos(halfAngle);
      const out=dx*Math.cos(halfAngle)-dz*Math.sin(halfAngle);
      if(along>=frontRadius&&along<=galleryRadius&&out>.05&&out<2.28&&dx<=9.88)return true;
      return at(x,z)?.kind==='Bench';
    }};
}

// Timber ribs follow a shallow arch. The open centre keeps the ridge visible.
function pavilion(b,m,y){
  const cx=fanView.position[0];
  const crown=x=>y+3.37+1.03*(1-(x/4.25)**2);
  for(const side of [-1,1]){
    for(const z of [-29.23,-26.27]){
      const x=cx+side*3.35;
      b.box(m.beam,x,y+1.96,z,.18,3.26,.18);
      for(const h of [.57,2.99,3.15])b.box(m.brass,x,y+h,z,.205,.057,.205);
      b.rod(m.timber,[x,y+2.56,z],[x-side*.94,crown(2.41)-.08,z],.092,.073,8);
    }
    for(let i=0;i<9;i++){
      const z=-28.99+i*.31;
      b.box(m.timber,cx+side*3.38,y+1.94,z,.08,3.18,.13,side*.46);
    }
    for(const z of [-28.75,-27.9,-27.05]){
      const x=cx+side*2.95,top=crown(2.95),bottom=y+(z===-27.9?2.64:2.92);
      b.rod(m.bronze,[x,top,z],[x,bottom,z],.012);
      b.rod(m.light,[x,bottom-.28,z],[x,bottom,z],.106,.086,12);
      for(const h of [bottom,bottom-.28])b.rod(m.beam,[x,h,z],[x,h+.036,z],.127,.127,12);
    }
  }
  for(let i=-18;i<=18;i++){
    const x=i*.235;
    b.box(m.timber,cx+x,crown(x)+.07,-27.76,.13,.155,3.96+.48*Math.cos(i*.16));
    if(i===18)continue;
    for(const z of [-29.23,-27.75,-26.27]){
      const a=[cx+x,crown(x)-.088,z],c=[cx+x+.235,crown(x+.235)-.088,z];
      b.rod(m.beam,a,c,.134,.134,8);
      if(z===-26.27)b.rod(m.brass,[a[0],a[1],z+.127],[c[0],c[1],z+.127],.024);
    }
  }
  // Brass and slate compass rose in the forecourt.
  const point=(r,t,h)=>[cx+Math.sin(t)*r,y+h,-23.84+Math.cos(t)*r];
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,d=a+Math.PI/32;
    b.face(m.brass,point(.87,a,.009),point(.91,a,.009),point(.91,d,.009),point(.87,d,.009));
    if(i%4===0){
      const tip=point(i%8===0?.83:.59,a,.012);
      b.face(m.slate,point(0,0,.012),point(.24,a-.196,.012),tip);
      b.face(m.copper,point(0,0,.012),tip,point(.24,a+.196,.012));
    }
  }
}

// Plant the outside of the fan, leaving the stair opening and aisles clear.
function gardenEdges(b,m,base,ground){
  const rand=seededRandom(536),cx=fanView.position[0];
  function bank(sample,n){
    for(let i=0;i<n;i++)for(let j=0;j<6;j++){
      const u=i/n,v=j/6;
      b.face(m.lawn,sample(u,v),sample(u+1/n,v),sample(u+1/n,v+1/6),sample(u,v+1/6));
      if(rand()>.61)continue;
      const [x,y,z]=sample(u+rand()/n,v+rand()/6);
      const height=.19+rand()*.34;
      for(let k=0;k<9;k++){
        const a=k*2.4,w=.035+rand()*.046,r=.06+rand()*.22;
        const tip=[x+r*Math.cos(a),y+height*(.45+rand()*.68),z+r*Math.sin(a)];
        b.face(k%3?m.laurel:m.sprout,[x-w,y-.09,z],[x+w,y-.09,z+w],tip);
        if(k===1&&rand()<.6){
          b.rod(m.sprout,[x,y,z],tip,.012);
          b.rod(i%12<6?m.marigold:m.cream,tip,[tip[0],tip[1]+.079,tip[2]],.061,.035,6);
        }
      }
    }
  }
  for(const side of [-1,1]){
    bank((u,v)=>{
      const a=.097+u*(halfAngle-.097);
      const r=9.99+v*Math.min(2.42,9.88/Math.sin(a)-9.99);
      const x=cx+side*r*Math.sin(a),z=originZ+r*Math.cos(a);
      const y=base+1.24+.12*Math.sin(u*15);
      return [x,y+(ground.floor(x,z)-.08-y)*v**1.6,z];
    },62);
    bank((u,v)=>{
      const r=frontRadius+5.2*u,a=halfAngle-.003;
      const w=Math.min(2.28,(9.88-r*Math.sin(a))/Math.cos(a));
      const x=cx+side*(r*Math.sin(a)+v*w*Math.cos(a)),z=originZ+r*Math.cos(a)-v*w*Math.sin(a);
      const y=base-.19+u*1.48;
      return [x,y+(ground.floor(x,z)-.08-y)*v**1.65,z];
    },42);
  }
}
