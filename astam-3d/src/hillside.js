import {Builder,stoneBase,lantern} from './masonry.js';
import {seededRandom} from './materials.js';

// Metres relative to the GIS pool rim. Step west to leave the access lane open.
export function hillsideZones(pool){
  const rim=pool.ring[1][1], depth=4.6;
  return [
    ['Himalayan tea garden',-24,4,0],
    ['Yoga meadow & balance play',-24,-3,-6],
    ['Fire circle & event deck',-23,-11,-13]
  ].map(([name,w,e,stairs],i)=>{
    const s=rim-i*depth,n=rim-(i+1)*depth;
    return {name,id:21+i,part:1,status:'Concept',stairs,drop:1.5*(i+1),
      spanE:e-w,spanN:depth,area:(e-w)*depth,
      ring:[[w,s],[w,n],[e,n],[e,s],[w,s]]};
  });
}

export function hillsideFloor(zones,x,z,level){
  for(const f of zones){
    const [w,s]=f.ring[0],[e,n]=f.ring[2];
    if(x<w||x>e||z<n||z>=s)continue;
    const step=Math.abs(x-f.stairs)<1?Math.max(0,9-Math.floor((s-z)/.3)):0;
    return level-f.drop+step*.15;
  }
  return null;
}

export function hillside(group,f,ground,m,level,obstacles,next,earth=false,farm=false){
  const b=new Builder(group),[w,s]=f.ring[0],[e,n]=f.ring[2];
  const y=level-f.drop,x=(w+e)/2,z=(s+n)/2,a=f.stairs;
  const rand=seededRandom(f.id);
  if(!earth){
    stoneBase(b,m.stone,f.ring,ground.floor,y-.11);
    b.box(f.id===22?m.lawn:f.id===21?m.path:m.deck,x,y-.06,z,e-w,.12,s-n);
    function rail(l,r,t){
      const count=Math.ceil((r-l)/1.8);
      for(let i=0;i<=count;i++)b.rod(m.bronze,[l+i*(r-l)/count,y,t],[l+i*(r-l)/count,y+1,t],.026);
      for(const h of [.35,.67,1])b.rod(h===1?m.timber:m.bronze,[l,y+h,t],[r,y+h,t],h===1?.04:.012);
    }
    if(next){
      rail(w,next.stairs-1,n);
      rail(next.stairs+1,e,n);
    }else rail(w,e,n);
    for(const u of [w,e]){
      for(const h of [.35,.67,1])b.rod(h===1?m.timber:m.bronze,[u,y+h,n],[u,y+h,s],h===1?.04:.012);
      for(const t of [z,s])b.rod(m.bronze,[u,y,t],[u,y+1,t],.03);
      if(!farm||f.id!==23)lantern(b,m,u===w?w+(f.id===23?1.35:3.35):e-.92,y,n+1.15,.86);
    }
    if(f.id===21)rail(w,-4.61,s);
  }
  for(let i=0;i<9;i++){
    const h=(9-i)*.15,t=s-(i+.5)*.3;
    b.box(earth?m.beam:m.stone,a,y+h/2,t,2,h,.3);
    b.box(earth?m.timber:m.paving,a,y+h-.018,t,2.04,.04,.318);
    b.box(m.light,a,y+h-.064,t-.151,1.7,.016,.01);
  }
  for(const u of [a-1,a+1]){
    for(const i of [0,3,6,9])b.rod(m.bronze,[u,y+1.5-i*.15,s-i*.3],[u,y+2.45-i*.15,s-i*.3],.03);
    b.rod(m.timber,[u,y+2.45,s],[u,y+.95,s-2.7],.045);
  }
  const column=(mat,u,t,h,r,base=0,top=r)=>b.rod(mat,[u,y+base,t],[u,y+base+h,t],r,top,24);
  if(f.id===21){
    for(const u of [earth?-19.45:-21,-14,-7]){
      column(earth?m.timber:m.slate,u,z,.06,earth?1.04:1.64);
      column(m.bronze,u,z,.65,.09,.06);
      column(m.timber,u,z,.07,.54,.71);
      for(const side of [-1,1]){
        column(m.beam,u+side,z,.42,.34,.06);
        column(m.saffron,u+side,z,.1,.36,.48);
        obstacles.push([u+side,z,.36]);
      }
      obstacles.push([u,z,.56]);
    }
    if(!earth)for(const u of [-23,-17.5,-10.5,-3.5,2.7]){
      for(const t of [n+.47,s-.47]){
        if(t<z&&u>=-7&&u<0)continue;
        b.box(m.stone,u,y+.18,t,1.84,.36,.8);
        for(let j=0;j<28;j++){
          const p=u+rand()*1.65-.825,q=t+rand()*.64-.32,h=.2+rand()*.39;
          column(m.laurel,p,q,h,.085,.36,.012);
          column(j%2?m.marigold:m.blossom,p,q,.075,.066,.36+h,.035);
        }
        obstacles.push([u,t,.8]);
      }
    }
    for(let i=0;i<10;i++)b.box(m.paving,-.3-i*.62,y+.016,n+1.04,.56,.032,.79);
  }else if(f.id===22){
    for(let i=0;i<6;i++){
      const u=(earth?-17.9:-18.5)+i*1.32;
      b.box(i%2?m.blue:m.sage,u,y+.015,z,.73,.03,1.88);
      b.rod(m.ivory,[u-.36,y+.1,z+.8],[u+.36,y+.1,z+.8],.09);
    }
    for(let i=0;i<7;i++){
      const u=(earth?-19.96:-22)+.54*Math.sin(i*1.4),t=earth?n+1.23+i*.33:n+.8+i*.49;
      column(m.bark,u,t,.17+.055*(i%3),.23);
      column(m.timber,u,t,.03,.235,.17+.055*(i%3));
      obstacles.push([u,t,.26]);
    }
  }else if(!farm){
    const fire=-20.35;
    column(m.slate,fire,z,.05,earth?1.69:1.93);
    column(m.bronze,fire,z,.39,.36,.05,.68);
    column(m.light,fire,z,.04,.61,.44);
    for(let j=0;j<13;j++)column(j%2?m.light:m.marigold,fire+rand()*.66-.33,z+rand()*.66-.33,.2+rand()*.46,.12,.48,.002);
    obstacles.push([fire,z,.88]);
    for(let j=2;j<=10;j++){
      const angle=j*Math.PI/6,u=fire+1.6*Math.cos(angle),t=z+(earth?1.35:1.6)*Math.sin(angle);
      b.box(m.beam,u,y+.22,t,.76,.4,.54,Math.PI/2-angle);
      b.cushion(j%2?m.linen:m.saffron,u,y+.47,t,.74,.12,.56,Math.PI/2-angle);
      obstacles.push([u,t,.38]);
    }
    b.box(m.timber,-16,y+.09,n+1.13,3.45,.18,2);
    for(const t of [n+.2,s-.2]){
      const point=i=>[earth?w+1.2+i*.48:w+.3+i*.57,y+2.85-.58*Math.sin(Math.PI*i/20),t];
      for(const i of [0,20])b.rod(m.beam,[point(i)[0],earth?ground.floor(point(i)[0],t):y,t],point(i),.055);
      for(let i=1;i<=20;i++){
        b.rod(m.bronze,point(i-1),point(i),.012);
        const [u,h]=point(i);
        column(m.light,u,t,.12,.06,h-y-.12,.035);
      }
    }
  }
  b.finish();
  return [x,y+.6,z];
}
