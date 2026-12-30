import * as THREE from './vendor/three.module.js';

// Small seamless fabric maps, generated once in memory. No individual hair
// meshes or extra draw passes: only the baby's existing fabric surfaces.
function fabricMaps(){
 const N=128,rand=(()=>{let s=982417;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}})();
 const lattice=size=>({size,v:Float32Array.from({length:size*size},rand)});
 const layers=[lattice(8),lattice(16),lattice(32),lattice(64),lattice(128)];
 const sample=({size,v},x,y)=>{
  const xx=x*size/N,yy=y*size/N,a=Math.floor(xx),b=Math.floor(yy),tx=xx-a,ty=yy-b;
  const sm=t=>t*t*(3-2*t),u=sm(tx),w=sm(ty),at=(i,j)=>v[((j+size)%size)*size+((i+size)%size)];
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(a,b),at(a+1,b),u),THREE.MathUtils.lerp(at(a,b+1),at(a+1,b+1),u),w);
 };
 const h=new Float32Array(N*N),rgb=new Uint8Array(N*N*4),norm=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  // Irregular short velvet fibres and slightly larger clusters of plush nap.
  const w=sample(layers[0],x,y),m=sample(layers[1],x,y),f=sample(layers[2],x,y);
  const fibers=sample(layers[3],x,y+(w-.5)*1.7),micro=sample(layers[4],x,y);
  const i=y*N+x;h[i]=.18*w+.28*m+.22*f+.22*fibers+.10*micro;
  const col=Math.round(THREE.MathUtils.clamp(246+13*(m-.5)+11*(f-.5)+9*(fibers-.5),225,255));
  rgb.set([col,col,col,255],i*4);
 }
 const at=(x,y)=>h[((y+N)%N)*N+((x+N)%N)];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const nx=(at(x-1,y)-at(x+1,y))*3.4,ny=(at(x,y-1)-at(x,y+1))*3.4,l=Math.hypot(nx,ny,1);
  norm.set([Math.round((nx/l*.5+.5)*255),Math.round((ny/l*.5+.5)*255),Math.round((.5+.5/l)*255),255],(y*N+x)*4);
 }
 const tex=data=>{
  const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);t.magFilter=THREE.LinearFilter;
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t;
 };
 return {color:tex(rgb),normal:tex(norm)};
}

function roundedUV(source){
 const geometry=source.clone(),p=source.attributes.position;geometry.computeBoundingBox();
 const center=geometry.boundingBox.getCenter(new THREE.Vector3()),size=geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5);
 const uv=[],radial=[];for(let i=0;i<p.count;i++){
  const x=(p.getX(i)-center.x)/Math.max(size.x,.0001),y=(p.getY(i)-center.y)/Math.max(size.y,.0001),z=(p.getZ(i)-center.z)/Math.max(size.z,.0001);
  radial.push(Math.hypot(x,z));uv.push(Math.atan2(x,z)/(Math.PI*2)+.5,Math.asin(THREE.MathUtils.clamp(y/Math.max(Math.hypot(x,y,z),.0001),-1,1))/Math.PI+.5);
 }
 // Duplicate only seam vertices. Avoid the large triangles and stretched
 // fabric from interpolating across the rear wrapping seam.
 const indices=source.index?Array.from(source.index.array):Array.from({length:p.count},(_,i)=>i);
 const originals=[],seam=new Map();
 for(let i=0;i<indices.length;i+=3){
  const ids=indices.slice(i,i+3),u=ids.map(j=>uv[j*2]);if(Math.max(...u)-Math.min(...u)<=.5)continue;
  let best=u.slice(),span=Math.max(...u)-Math.min(...u);
  for(const a of [-1,0,1])for(const b of [-1,0,1]){
   const q=[u[0],u[1]+a,u[2]+b],w=Math.max(...q)-Math.min(...q);
   if(w<span){span=w;best=q;}
  }
  // At a pole the longitude is undefined. Use the neighboring longitudes
  // instead of letting a single vertex stretch the texture over the tip.
  if(span>.5){const pole=[0,1,2].sort((a,b)=>radial[ids[a]]-radial[ids[b]])[0],other=[0,1,2].filter(k=>k!==pole);
   const x=u[other[0]],y=u[other[1]]+Math.round(x-u[other[1]]);
   best[other[0]]=x;best[other[1]]=y;best[pole]=(x+y)/2;
  }
  for(let n=0;n<3;n++){const old=ids[n];if(Math.abs(best[n]-u[n])<1e-8)continue;
   const key=old+':'+best[n].toFixed(6);let fresh=seam.get(key);
   if(fresh===undefined){fresh=p.count+originals.length;seam.set(key,fresh);originals.push(old);uv.push(best[n],uv[old*2+1]);}
   indices[i+n]=fresh;
  }
 }
 if(originals.length)for(const [name,a] of Object.entries(source.attributes)){
  if(name==='uv')continue;
  const values=new a.array.constructor((a.count+originals.length)*a.itemSize);
  for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)values[i*a.itemSize+k]=a.array[i*a.itemSize+k];
  for(let n=0;n<originals.length;n++)for(let k=0;k<a.itemSize;k++)values[(a.count+n)*a.itemSize+k]=a.array[originals[n]*a.itemSize+k];
  geometry.setAttribute(name,new THREE.BufferAttribute(values,a.itemSize,a.normalized));
 }
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
 return geometry;
}
// Approximate contact occlusion baked into a tiny vertex attribute. The
// strongest soft shadows are beneath the head and where the feet meet the body.
// It follows every animated part without introducing a room-wide shadow map.
function occlusion(name,x,y,z){
 const smooth=(a,b,t)=>THREE.MathUtils.smoothstep(t,a,b);
 const r=Math.hypot(x,z);
 if(name.startsWith('Body_')){
  const neck=smooth(.79,1.17,y)*(1-smooth(.32,.63,r));
  const belly=1-smooth(.22,.43,y);
  return Math.max(.53,1-.46*neck-.12*belly);
 }
 if(name.startsWith('Head_'))return 1-.34*(1-smooth(1.11,1.33,y));
 if(name.startsWith('Foot'))return 1-.29*smooth(-.18,.045,y)-.07*(1-smooth(-.36,-.29,y));
 if(name.startsWith('Crown'))return 1-.27*(1-smooth(-.16,-.02,y));
 if(name.startsWith('Arm'))return .91+.09*smooth(.02,.18,Math.abs(x));
 return 1;
}
function applyOcclusion(geometry,name){
 const p=geometry.attributes.position,a=new Float32Array(p.count);
 for(let i=0;i<a.length;i++)a[i]=occlusion(name,p.getX(i),p.getY(i),p.getZ(i));
 geometry.setAttribute('plushAO',new THREE.BufferAttribute(a,1));
}
function softStudio(material,withAO){
 // The reference is a softly lit plush render, not a hard-lit fur model.
 // Mix a broad, wrapped key and bounce light into the normal-based shading
 // only on baby fabric.  No new lights or scene-wide post-processing.
 material.onBeforeCompile=shader=>{
  if(withAO){
   shader.vertexShader='attribute float plushAO; varying float vPlushAO;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPlushAO=plushAO;');
   shader.fragmentShader='varying float vPlushAO;\n'+shader.fragmentShader;
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 babySoftKey=normalize((viewMatrix*vec4(-0.60,0.90,0.62,0.0)).xyz);
   float babyWrap=clamp(dot(normal,babySoftKey)*0.5+0.5,0.0,1.0);
   float babyRim=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.0);
   vec3 babySoftBase=mix(diffuseColor.rgb,vec3(0.80,0.75,0.69),0.040);
   vec3 babySoftLight=babySoftBase*(vec3(0.84,0.82,0.81)+babyWrap*vec3(0.63,0.62,0.59)+babyRim*0.065);
   outgoingLight=mix(outgoingLight,babySoftLight,0.68);
   ${withAO?'outgoingLight *= vPlushAO;':''}
   #include <opaque_fragment>
  `);
 };
 material.customProgramCacheKey=()=>withAO?'plush-soft-studio-ao-v19':'plush-soft-studio-fibres-v19';
 material.needsUpdate=true;
}
// Short, gently curved tapered fibres. Each batch belongs to a single
// animated fabric part; no extra bones, textures, particles or per-frame work.
function makeFuzz(entry,seed){
 const source=entry.lightGeometry,pos=source.attributes.position,norm=source.attributes.normal,col=source.attributes.color;
 const ix=source.index?source.index.array:null,count=ix?ix.length:pos.count;
 const v=[],n=[],colors=[],indices=[],base=entry.lightMaterial.color;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const vec=(a,i)=>new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i));
 const mix=(a,b,c,u,w,t)=>a.clone().multiplyScalar(u).addScaledVector(b,w).addScaledVector(c,t);
 const lightNap=new THREE.Color(0xf4e5d0);
 const add=(p,normal,color,alpha)=>{const i=v.length/3;v.push(p.x,p.y,p.z);n.push(normal.x,normal.y,normal.z);colors.push(color.r,color.g,color.b,alpha);return i;};
 let hairs=0;
 for(let k=0;k<count;k+=3){
  const a=ix?ix[k]:k,b=ix?ix[k+1]:k+1,c=ix?ix[k+2]:k+2;
  const pa=vec(pos,a),pb=vec(pos,b),pc=vec(pos,c);
  const area=pb.clone().sub(pa).cross(pc.clone().sub(pa)).length()*.5;
  // Enough fibres to soften an outline at phone scale, but only on this model.
  const target=area*1150,amount=Math.floor(target)+(rand()<target%1?1:0);
  for(let j=0;j<amount;j++){
   const r=Math.sqrt(rand()),u=1-r,w=r*(1-rand()),t=r-w,p=mix(pa,pb,pc,u,w,t);
   const normal=mix(vec(norm,a),vec(norm,b),vec(norm,c),u,w,t).normalize();
   const face=entry.mesh.name.startsWith('Head_')&&p.z>.36&&p.y<1.56&&Math.abs(p.x)<.41;
   // Preserve the eyes and the little stitched expressions. A very short
   // soft nap remains on the lower face rather than growing over features.
   if(face&&rand()<.64)continue;
   if(entry.mesh.name.startsWith('Head_')&&p.z>.40&&p.y>1.25&&p.y<1.44&&Math.abs(p.x)<.18)continue;
   const axis=Math.abs(normal.y)<.90?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
   const t1=normal.clone().cross(axis).normalize(),t2=normal.clone().cross(t1).normalize(),angle=rand()*Math.PI*2;
   const tangent=t1.multiplyScalar(Math.cos(angle)).addScaledVector(t2,Math.sin(angle)).normalize();
   const cross=normal.clone().cross(tangent).normalize();
   const len=(.029+.027*rand())*(face?.36:1),width=(.0045+.0045*rand())*(face?.60:1);
   const p0=p.clone().addScaledVector(normal,-.002);
   const p1=p.clone().addScaledVector(normal,len*.58).addScaledVector(tangent,len*.24);
   const p2=p.clone().addScaledVector(normal,len*.86).addScaledVector(tangent,len*.72);
   const c0=col?new THREE.Color(col.getX(a)*u+col.getX(b)*w+col.getX(c)*t,col.getY(a)*u+col.getY(b)*w+col.getY(c)*t,col.getZ(a)*u+col.getZ(b)*w+col.getZ(c)*t):base.clone();
   c0.multiplyScalar((.95+.09*rand())*occlusion(entry.mesh.name,p.x,p.y,p.z));const c1=c0.clone().lerp(lightNap,.07),c2=c0.clone().lerp(lightNap,.13);
   // Two tapered ribbons share a curving central strand. Vertex alpha and
   // alpha-to-coverage soften the tips without sorting transparent hairs.
   for(const side of [cross,tangent]){
    const aa=add(p0.clone().addScaledVector(side,-width*.5),normal,c0,.80);
    const bb=add(p0.clone().addScaledVector(side,width*.5),normal,c0,.80);
    const cc=add(p1.clone().addScaledVector(side,-width*.31),normal,c1,.86);
    const dd=add(p1.clone().addScaledVector(side,width*.31),normal,c1,.86);
    const ee=add(p2,normal,c2,.12);
    indices.push(aa,bb,cc,bb,dd,cc,cc,dd,ee);
   }hairs++;
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));g.setIndex(indices);g.computeBoundingSphere();
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98,metalness:0,side:THREE.DoubleSide,alphaTest:.12,alphaToCoverage:true,depthWrite:true,transparent:false});
 softStudio(m,false);const mesh=new THREE.Mesh(g,m);mesh.name=entry.mesh.name+'・やわらかな産毛';mesh.userData.hairs=hairs;mesh.castShadow=false;mesh.receiveShadow=false;mesh.raycast=()=>{};
 entry.mesh.add(mesh);return mesh;
}
export function initializePlush(scene){
 if(scene.plushEntries)return;
 scene.plushEntries=[];
 scene.baby.model.traverse(o=>{
  if(!o.isMesh||!o.material?.name?.toLowerCase().includes('plush'))return;
  scene.plushEntries.push({mesh:o,lightMaterial:o.material,lightGeometry:o.geometry});
 });
}
export function applyPlush(scene,mode){
 scene.quality=mode==='light'?'light':'high';
 if(!scene.baby)return;
 initializePlush(scene);
 // In light mode use the exact original material and mesh. Shader maps and
 // altered geometry are not sampled, and a light-only device never makes them.
 if(scene.quality==='high'&&!scene.fabricMaps){
  scene.fabricMaps=fabricMaps();const materials=new Map();
  for(const e of scene.plushEntries){
   let m=materials.get(e.lightMaterial);
   if(!m){m=e.lightMaterial.clone();m.name=e.lightMaterial.name+' · ふんわり高画質';m.roughness=.96;m.metalness=0;
    m.sheen=.76;m.sheenColor.set(0xf6e4cc);m.sheenRoughness=.76;m.specularIntensity=.24;
    m.map=scene.fabricMaps.color;m.normalMap=scene.fabricMaps.normal;m.normalScale.set(.22,.22);softStudio(m,true);m.needsUpdate=true;materials.set(e.lightMaterial,m);
   }
   e.highMaterial=m;e.highGeometry=roundedUV(e.lightGeometry);applyOcclusion(e.highGeometry,e.mesh.name);e.fuzz=makeFuzz(e,29479+scene.plushEntries.indexOf(e)*915);
  }
 }
 for(const e of scene.plushEntries){
  e.mesh.material=scene.quality==='high'?e.highMaterial:e.lightMaterial;
  e.mesh.geometry=scene.quality==='high'?e.highGeometry:e.lightGeometry;
  if(e.fuzz)e.fuzz.visible=scene.quality==='high';
 }
}
