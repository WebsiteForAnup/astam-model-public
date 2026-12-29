// Export the fan alternative with its model lanterns and supplemental lighting.
import {installLighting} from '../src/exterior.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from '../vendor/jsm/loaders/GLTFLoader.js';
import {fittings} from '../src/fittings.js';
import {createGround} from '../src/terrain.js';
import {inside,makeRoute,buildSite} from '../src/site.js';

const read=file=>fs.readFileSync(new URL('../data/'+file,import.meta.url));
const world=JSON.parse(read('world.json'));
world.neighborhood=JSON.parse(read('neighborhood.json'));
for(const g of world.grids){
  const blob=read(g.file);
  if(g.mask)g.fields=new Uint8Array(read(g.mask));
  g.values=new Float32Array(blob.buffer,blob.byteOffset,blob.length/4);
  g.maxX=g.minX+(g.width-1)*g.step;
  g.maxZ=g.minZ+(g.height-1)*g.step;
  assert.equal(g.values.length,g.width*g.height);
  assert.ok(g.values.every(Number.isFinite));
}
const scene=new T.Scene();
const material=new T.MeshBasicMaterial();
material.userData.meters=1;
const modelBytes=read('art/astam_fittings.glb');
const gltf=await new GLTFLoader().parseAsync(modelBytes.buffer.slice(modelBytes.byteOffset,modelBytes.byteOffset+modelBytes.length),'');
const mats=new Proxy({images:{},fittings:fittings(gltf,{})},{get:(target,key)=>target[key]??material});
const ground=createGround(scene,world.grids,mats);
world.fan=true;
const route=makeRoute(world,ground);
const site=buildSite(scene,world,ground,route,mats,{direction:new T.Vector3()});
mats.fittings.assemble(site.groups);

installLighting(site,world,mats,ground)(true);
const lights=mats.fittings.lanterns.map(({point:{x,z},layer,fixture})=>fixture??{x,z,zone:Object.keys(site.groups).find(k=>site.groups[k]===layer),type:'Model lantern',kelvin:2700});
for(const l of lights){
  const {x,z}=l;
  l.review=!inside(x,z,world.boundary.ring)?'Boundary':site.neighborhood.road(x,z)?'Road':world.buildings.some(f=>inside(x,z,f.ring))?'Building':'';
  if(l.type!=='Model lantern')assert(!l.review,JSON.stringify(l));
}
fs.writeFileSync(process.argv[2],JSON.stringify({lights,world:{boundary:world.boundary,zones:world.zones,buildings:world.buildings,origin:world.origin,access:world.access},route:route.path}));
