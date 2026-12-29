import {Builder, frame, stoneBase, lantern} from './masonry.js';
import {parking} from './arrival.js';
import {seededRandom} from './materials.js';

const TAU=Math.PI*2;
const stair={flights:[1.4,6.4,11.4],width:2.84,rise:.155,run:.34,start:-14.354,count:22};

function parasol(b,m,x,y,z,r) {
  const pole=y+2.82;
  b.rod(m.slate,[x,y,z],[x,y+.115,z],.35,.35,20);
  b.rod(m.timber,[x,y,z],[x,pole+.13,z],.044,.033,12);
  b.rod(m.brass,[x,pole+.10,z],[x,pole+.21,z],.066,.036);
  const p=(a,scale,h)=>[x+r*scale*Math.sin(a),pole+h,z+r*scale*Math.cos(a)];
  for(let j=0;j<10;j++){
    const a=j*TAU/10,d=(j+1)*TAU/10,v=(a+d)/2;
    const tip=p(a,1,-.6),next=p(d,1,-.6),center=p(v,.954,-.616);
    const lo=p(a,.59,-.39),hi=p(d,.59,-.39);
    b.face(m.linen,lo,hi,[x,pole,z]);
    b.face(m.linen,tip,center,lo);
    b.face(m.linen,center,hi,lo);
    b.face(m.linen,center,next,hi);
    b.rod(m.beam,[x,pole-.105,z],p(a,1,-.676),.019,.015,5);
    b.rod(m.beam,[x,pole-.78,z],p(a,.48,-.405),.015,.014,5);
    b.face(m.linen,tip,next,p(d,1,-.68),p(a,1,-.68));
    b.rod(m.timber,p(a,1,-.68),p(d,1,-.68),.01);
    b.face(m.blue,p(a,1.002,-.636),p(d,1.002,-.636),p(d,1.002,-.656),p(a,1.002,-.656));
    b.rod(m.ivory,p(a,1,-.59),p(a,.59,-.381),.012,.009,5);
    // Short knotted fringes hang from the fabric hem.
    for(let k=0;k<12;k++){
      const u=(k+.5)/12;
      const pos=h=>[x+r*((1-u)*Math.sin(a)+u*Math.sin(d)),pole+h,z+r*((1-u)*Math.cos(a)+u*Math.cos(d))];
      b.rod(m.ivory,pos(-.675),pos(-.747+.017*Math.cos(k*1.8)),.006,.013,4);
    }
  }
}

function chaise(b,m,x,y,z,yaw) {
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  const part=(mat,dx,dy,dz,w,h,d,tilt=0)=>b[mat===m.linen||mat===m.blue?'cushion':'box'](mat,x+dx*cs+dz*sn,y+dy,z-dx*sn+dz*cs,w,h,d,yaw,tilt);
  for(const side of [-1,1]){
    part(m.beam,side*.36,.245,0,.069,.115,2.14);
    for(const end of [-1,1])part(m.timber,side*.33,.14,end*.85,.077,.28,.073);
  }
  for(let i=0;i<12;i++)part(m.timber,0,.311,-.96+i*.174,.81,.055,.155);
  part(m.linen,0,.398,.36,.79,.128,1.36);
  part(m.timber,0,.496,-.678,.82,.073,.77,.49);
  part(m.linen,0,.56,-.63,.79,.123,.76,.49);
  part(m.blue,0,.756,-.81,.58,.115,.238,.49);
  part(m.blue,0,.478,.69,.66,.042,.32);
  for(const s of [-1,1])part(m.linen,0,.501,.69+s*.12,.66,.008,.013);
}

function table(b,m,x,y,z) {
  b.rod(m.beam,[x,y,z],[x,y+.46,z],.14,.079);
  b.rod(m.timber,[x,y+.45,z],[x,y+.50,z],.31,.31,24);
  b.rod(m.linen,[x-.12,y+.5,z],[x-.12,y+.61,z],.047,.054,10);
  b.rod(m.glass,[x+.12,y+.5,z],[x+.12,y+.72,z],.052,.045,12);
  b.rod(m.glass,[x+.12,y+.72,z],[x+.12,y+.78,z],.027,.019,12);
}

function poolDeck(b,m,ring,ground,level,planters,obstacles) {
  stoneBase(b,m.stone,ring,ground.floor,level-.16);
  const [west,south]=ring[0], [east,north]=ring[2];
  const deck=(x1,x2,z1,z2,mat)=>b.box(mat,(x1+x2)/2,level-.106,(z1+z2)/2,x2-x1,.212,z2-z1);
  const left=west+3,right=east-3,back=north+8,front=south-2;
  deck(west,east,north,back,m.deck);
  deck(west,east,front,south,m.tile);
  deck(west,left,back,front,m.tile);
  deck(right,east,back,front,m.tile);
  // Limestone coping around the cutout. The water is recessed below the coping.
  for(const [pos,dir] of [[back,-1],[front,1]]){
    for(let j=0;j<19;j++)b.box(m.plaster,left+(j+.5)*15/19,level-.035,pos+dir*.17,15/19-.008,.105,.38);
  }
  for(const [pos,dir] of [[left,-1],[right,1]]){
    for(let j=0;j<8;j++)b.box(m.plaster,pos+dir*.17,level-.035,back-.38+(j+.5)*6.76/8,.38,.105,.837);
  }
  // A recessed drain along the deck and a fine reveal under the coping.
  for(const [z,s] of [[back,-1],[front,1]]){
    b.box(m.bronze,(left+right)/2,level+.002,z+s*.421,14.96,.006,.067);
    for(let k=0;k<3;k++)b.box(m.copper,(left+right)/2,level+.006,z+s*(.398+k*.023),14.96,.006,.009);
    b.box(m.blue,(left+right)/2,level-.067,z-s*.008,14.96,.063,.012);
  }
  for(const x of [11.64,12.21]){
    const z=back;
    let last=[x,level,z-.76];
    for(let i=0;i<=16;i++){
      const a=i/16*Math.PI;
      const next=[x,level+.38+.45*Math.sin(a),z-.29-.47*Math.cos(a)];
      b.rod(m.bronze,last,next,.031);
      last=next;
    }
    b.rod(m.bronze,last,[x,level-.28,z+.18],.031);
  }
  const groups=[[-2.73,-26.55],[6.55,-26.97],[13.36,-26.53]];
  for(const [x,z] of groups) {
    parasol(b,m,x,level,z,1.86);
    table(b,m,x,level,z+.74);
    for(const side of [-1,1]){
      chaise(b,m,x+side*.83,level,z+.82,-side*.073);
      obstacles.push([x+side*.83,z+.82,.59]);
    }
    obstacles.push([x,z,.41]);
  }
  for(const z of [-17.2,-19.45,-21.7]){
    chaise(b,m,15.05,level,z,-Math.PI/2);
    obstacles.push([15.12,z,.63]);
  }
  const post=(x,z)=>b.rod(m.bronze,[x,level,z],[x,level+1.02,z],.027);
  for(const [a,c] of [[ring[0],ring[1]],[ring[1],[-1,north]],[[1,north],ring[2]],[ring[2],ring[3]]]){
    const {at,length}=frame(a,c);
    const n=Math.ceil(length/2.05);
    for(let j=0;j<=n;j++){
      const [x,,z]=at(length*j/n,level,-.01);
      post(x,z);
    }
    for(const h of [.36,.64,1.01])b.rod(h>1?m.timber:m.bronze,at(0,level+h),at(length,level+h),h>1?.037:.009);
  }
  for(const [x,z] of [[-4.18,-15.04],[-4.18,-22.78],[-3.97,-29.75],[15.72,-29.75],[8.89,-29.83],[2,-29.82],[15.8,-15.04]]){
    b.rod(m.ceramic,[x,level,z],[x,level+.59,z],.27,.44,16);
    b.rod(m.beam,[x,level+.57,z],[x,level+.65,z],.455,.455,16);
    planters.push([x,level+.61,z,1.16]);
    obstacles.push([x,z,.52]);
  }
  for(const x of [-3.5,1.9,9.62,15.57]) lantern(b,m,x,level,north+.28,1.04);
  for(const x of [-3.8,-.2,4,12.85,15.86])lantern(b,m,x,level,south-.17,.82);
  const {flights,width,rise,run,start,count}=stair;
  for(const x of flights){
    const lo=x-width/2,hi=x+width/2;
    for(let i=0;i<count;i++){
      const y=level-rise*(i+1),z=start+(i+.5)*run;
      const bottom=Math.min(ground.floor(lo,z),ground.floor(hi,z))-.12;
      if(bottom>=y-.036)break;
      b.box(m.stone,x,(bottom+y-.036)/2,z,width,y-.036-bottom,run);
      b.box(m.tile,x,y-.019,z+.009,width+.016,.038,run+.018);
    }
  }
  // Short stone retaining walls step down the slope in three-tread increments.
  for(const x of [-1.1,3.9,8.9,13.9]){
    for(let i=0;i<count;i+=3){
      const z=start+(i+1.5)*run,top=level+.17-i*rise;
      const foot=ground.floor(x,z);
      if(foot>top-.07)break;
      b.box(m.stone,x,(top+foot-.47)*.5,z,2.12,top-foot+.47,run*3);
      b.box(m.beam,x,top-.025,z,2.045,.052,run*3);
      for(const dx of [-.99,.99])b.box(m.slate,x+dx,top+.003,z,.148,.109,run*3-.007);
      for(const dx of [-.63,.01,.62])planters.push([x+dx,top,z,.71+.11*Math.sin(x+dx*3+i)]);
      obstacles.push([x-.51,z,.594],[x+.51,z,.594],[x,z,.584]);
    }
  }
  for(const x of [15.22]){
    const length=2.54;
    b.rod(m.bronze,[x-length/2,level+.91,south],[x+length/2,level+.91,south],.028);
    for(const side of [-1,1])b.rod(m.bronze,[x+side*length/2,level,south],[x+side*length/2,level+.92,south],.034);
  }
}

export function deckHeight(x,z,level,floor) {
  const base=floor(x,z);
  if(x>=-4.606&&x<=16.393&&z>=-30.354&&z<=stair.start)return level;
  if(stair.flights.some(cx=>Math.abs(x-cx)<=stair.width/2)&&z>stair.start){
    const i=Math.floor((z-stair.start)/stair.run);
    if(i<stair.count)return Math.max(base,level-stair.rise*(i+1));
  }
  return base;
}

function bathCourt(b,m,ground,planters){
  for(const x of [-29.3,-21.04]){
    const z=24.32;
    const rim=[[x-1.61,z-3.39],[x+1.61,z-3.39],[x+1.61,z+3.39],[x-1.61,z+3.39],[x-1.61,z-3.39]];
    const level=Math.max(...rim.map(p=>ground.floor(...p)))+.12;
    stoneBase(b,m.stone,rim,ground.floor,level-.035);
    b.box(m.deck,x,level-.027,z,3.3,.1,6.86);
    (b.group.userData.bathSeats??=[]).push([x,level+1,z-1.2]);
    // Sweep the flared stone shell and rolled lip around an ellipse.
    const profile=[[.72,.37,.024],[.78,.42,.065],[.96,.545,.59],
      [.958,.544,.625],[.94,.525,.64],[.89,.475,.64],[.875,.46,.62],[.84,.43,.51]];
    const point=([rx,rz,h],a)=>[x+rx*Math.sin(a),level+h,z-1.2+rz*Math.cos(a)];
    for(let i=0;i<64;i++){
      const a=i*TAU/64,c=(i+1)*TAU/64;
      for(let j=1;j<profile.length;j++){
        const lo=profile[j-1],hi=profile[j];
        b.face(m.tile,point(lo,a),point(lo,c),point(hi,c),point(hi,a));
      }
      b.face(m.bath,[x,level+.51,z-1.2],point(profile.at(-1),a),point(profile.at(-1),c));
    }
    // Solid backing keeps privacy independent of planting and night lighting.
    const panel=(dx,dz,w,d,h,base=0,yaw=0)=>
      b.box(m.timber,x+dx,level+base+h/2,z+dz,w,h,d,yaw);
    for(const edge of [-1,1]){
      panel(edge*1.54,-.48,.12,5.6,2.65);
      for(let k=0;k<35;k++)b.box(m.beam,x+edge*1.61,level+1.32,z-3.2+k*.16,.045,2.64,.055);
    }
    // Closed sliding door on the porch, with overlapping jambs.
    panel(-.51,2.2,2.1,.14,2.55);
    panel(1.02,2.29,1.18,.1,2.55);
    b.box(m.brass,x+.61,level+1.08,z+2.36,.04,.39,.055);
    // Offset reveals leave one unobstructed ridge window.
    panel(0,-3.2,3.1,.12,1.24);
    panel(.56,-3.2,1.98,.12,2.65);
    panel(0,-3.2,3.1,.12,.83,1.82);
    panel(.73,-1.98,1.64,.12,2.65);
    panel(-1.22,-1.98,.66,.12,2.65);
    panel(0,-1.98,3.1,.12,1.05);
    panel(0,-1.98,3.1,.12,1.41,1.24);
    panel(0,-2.55,3.1,1.56,.12,2.62);
    panel(-.66,-.23,1.75,.1,2.15);
    // A narrow eave on the uphill side screens steep downward views.
    panel(1.25,-.5,.65,5.55,.1,2.63);
    const pipe=(dz,h)=>[x-.18,level+h,z-dz-.96];
    for(const [a,h,c,k,r] of [[-2.98,.03,-2.98,2.31,.026],[-2.98,2.31,-2.15,2.31,.026],
      [-2.15,2.31,-2.15,2.2,.024],[-2.98,1.1,-2.87,1.1,.072],
      [-.55,.03,-.55,.81,.033],[-.55,.81,-.01,.81,.027],[-.01,.76,-.01,.81,.027]]){
      b.rod(m.brass,pipe(a,h),pipe(c,k),r);
    }
    b.rod(m.brass,pipe(-2.15,2.17),pipe(-2.15,2.21),.205,.205,32);
    for(const dz of [.36,1.26])b.box(m.stone,x-1.12,level+.22,z+dz,.43,.4,.16);
    b.box(m.tile,x-1.12,level+.46,z+.81,.52,.09,1.32);
    planters.push([x-1.15,level,z+2.85,1.35],[x+1.19,level,z-1.46,.8]);
    lantern(b,m,x-.56,level,z+2.78,.83);
  }
}

export function garden(group,feature,ground,m,center,level,planters,obstacles,farm=false) {
  const {ring,id}=feature;
  const [x,z]=center(ring),floor=ground.floor;
  const b=new Builder(group);
  const [west,south]=ring[0],[east,north]=ring[2];
  if(id===4){
    poolDeck(b,m,ring,ground,level,planters,obstacles);
  }else if(id===1){
    parking(b,m,ground,ring,planters);
  }else if(id===2){
    const rand=seededRandom(id+492);
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const u=x+side*(east-west)*.294+(farm&&feature.part===2&&side<0?.88:0),v=north+(j+.5)*(south-north)/4,w=(east-west)*.289-(farm&&feature.part===2&&side<0?1.76:0);
        // Level the planting soil while the stonework extends down to local grade.
        const edge=[[u-w/2,v-.61],[u+w/2,v-.61],[u+w/2,v+.61],[u-w/2,v+.61],[u-w/2,v-.61]];
        const y=Math.max(...edge.map(c=>floor(...c)))+.20;
        stoneBase(b,m.stone,edge,floor,y);
        b.box(m.beam,u,y-.021,v,w,.066,1.22);
        for(const sign of [-1,1]){
          b.box(m.timber,u,y+.026,v+sign*.596,w+.058,.098,.076);
          b.box(m.timber,u+sign*(w/2-.013),y+.026,v,.079,.098,1.176);
        }
        for(let k=0;k<7;k++)for(const sign of [-1,1])
          planters.push([u+w*(k/7-.42),y+.012,v+sign*.277,.61+rand()*.54]);
      }
    }
  }else if(id===5)bathCourt(b,m,ground,planters);
  else if(id===8){
    for(const side of [-1,1]){
      const px=x+side*1.77;
      b.rod(m.bark,[px,floor(px,z),z],[px,floor(px,z)+1.34,z],.095);
      lantern(b,m,px,floor(px,z)+1.22,z,.63);
    }
  }
  b.finish();
  return [x,id===4?level+1.25:floor(x,z)+1.85,z];
}
