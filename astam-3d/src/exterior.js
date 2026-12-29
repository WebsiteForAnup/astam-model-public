import {aisleMarkers} from './fan.js';
import * as T from '../vendor/three.module.min.js';
import {Builder} from './masonry.js';

// Fixture groups are independent switching zones. Mounting heights in metres.
export function exteriorPlan(fan){
  const lights=[];
  function add(zone,type,height,kelvin,points){
    for(const [x,z] of points)lights.push({zone,type,height,kelvin,x,z});
  }
  add('Arrival','Cutoff post',3,3000,[[50,-47.9],[44,-45],[42.5,-42.5],[20,-37.75],[8,-41.4],[-2.5,-47.75],[-3.5,-56.7],[-4.45,-66.25],[-13.9,-72]]);
  add('Service','Cutoff post',2.6,3000,[[11,-53],[20,-59],[29,-62],[40,-60],[46,-50]]);
  add('Gardens','Hooded bollard',.72,2400,[[-12,-78],[-17,-84],[-6,-85],[-31,-3],[-38,2],[-37,10],[-31,14],[-26,19],[-26,31]]);
  add('Dining','Hooded bollard',.85,2700,[[-13,-11],[-7,-8],[-1,-11],[4,-6],[9,-9],[11,2],[10,10],[8,18],[5,21],[-5,29]]);
  add('Lodges','Hooded bollard',.72,2400,[[-10,-3],[-10,5],[-11,12],[-15,17],[-12,21],[-11,27],[-13,33],[-15,39],[-16,47],[-10,49],[-4,54],[-5,61],[-12,65],[-13,71],[-11,76],[-8,84]]);
  add('Pool access','Hooded bollard',.72,2700,[[-14,-16],[-13,-22],[-13,-28],[16.95,-23],[13,-12]]);
  add('Event','Hooded bollard',.72,2700,[[-26.8,-13.4],[-22,-12],[-30,-12]]);
  if(fan)add('Aisles','Step marker',.32,2400,aisleMarkers());
  return lights;
}

export function installLighting(site,world,m,ground){
  const group=site.groups.concept,b=new Builder(group);
  const emit=new T.MeshBasicMaterial({color:0xffdda1});
  const additions=exteriorPlan(world.fan);
  for(const f of additions){
    const {x,z,height:h}=f;
    const y=f.zone==='Aisles'?site.play.floor(x,z):ground.floor(x,z);
    const radius=h>2?.25:h>.5?.13:.065;
    const stem=h>2?.064:radius*.58;
    b.rod(m.bronze,[x,y-.17,z],[x,y+h-.08,z],stem,stem,10);
    b.rod(emit,[x,y+h-.08,z],[x,y+h,z],radius*.8,radius,12);
    b.rod(m.bronze,[x,y+h,z],[x,y+h+.06,z],radius*1.18,radius*.86,12);
    m.fittings.lanterns.push({layer:group,point:new T.Vector3(x,y+h-.05,z),fixture:f});
  }
  b.finish();
  // One additive point batch per layer keeps the full-site view inexpensive.
  const halos=[];
  for(const layer of [site.groups.concept,site.groups.existing,site.groups.trail]){
    const pts=m.fittings.lanterns.filter(l=>l.layer===layer).map(l=>l.point);
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(2400./max(1.,-p.z),10.,115.);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader:`void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float glow=pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(1.,.56,.19,glow*.78);
      }`
    });
    const dots=new T.Points(new T.BufferGeometry().setFromPoints(pts),material);
    dots.raycast=()=>{};
    layer.add(dots);
    halos.push(dots);
  }
  return night=>{
    emit.color.set(night?0xffdf90:0xc7bc99);
    for(const halo of halos)halo.visible=night;
  };
}
