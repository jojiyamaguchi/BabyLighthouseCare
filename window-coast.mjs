import * as THREE from './vendor/three.module.js';
// A small, shallow 3-D coastal diorama immediately behind the existing window.
// All its layers move together when Chibby peers through the glass.
export function buildWindowCoast(room){
 const g=new THREE.Group();g.name='Window · seaside and lighthouse';g.position.set(.10,0,-5.31);
 room.traverse(o=>{if(o.isMesh&&/Pale_winter_sky|Outside_pale_hills|Outside_grass/.test(o.name))o.visible=false;});
 const basic=color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false});
 const clay=color=>new THREE.MeshStandardMaterial({color,roughness:.9});
 function mesh(geo,material,x,y,z,parent=g){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o;}
 function gradient(w,h,top,bottom,y,z){
  const geo=new THREE.PlaneGeometry(w,h),a=geo.getAttribute('position'),c=[];
  for(let i=0;i<a.count;i++){const color=new THREE.Color(bottom).lerp(new THREE.Color(top),(a.getY(i)/h)+.5);c.push(color.r,color.g,color.b);}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  return mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false}),0,y,z);
 }
 function shape(points,color,z){const sh=new THREE.Shape();sh.moveTo(...points[0]);for(const xy of points.slice(1))sh.lineTo(...xy);sh.closePath();return mesh(new THREE.ShapeGeometry(sh),basic(color),0,0,z);}
 gradient(10,5.4,0x9ebecb,0xe8e5ce,5.25,-.53);
 // A pale horizon and the calm blue-green sea, with little white ripples.
 gradient(10,2.55,0x9bbfc3,0x659da7,3.67,-.47);
 const distant=[[-5,4.59],[-4.2,4.81],[-3.8,4.77],[-3.1,4.93],[-2.6,4.79],[-1.9,4.70],[-1.3,4.65],[-1,4.59],[-1,4.54],[-5,4.54]];
 shape(distant,0x9db2ab,-.44);
 for(let i=0;i<19;i++){
  const x=-4.2+((i*2.317)%8.6),y=2.95+((i*.211)%1.56),w=.14+((i*.173)% .52);
  mesh(new THREE.PlaneGeometry(w,.018),basic(i%3===0?0xd9e5db:0xa8c9c9),x,y,-.405);
 }
 // Coastline on the left, sand and blue-gray rocks with rounded grassy tops.
 shape([[-5,2.6],[-5,3.9],[-3.8,4.00],[-3.15,3.86],[-2.5,3.67],[-1.55,3.67],[-.75,3.49],[-.10,3.22],[-.4,2.6]],0xbba58c,-.34);
 shape([[-5,3.7],[-5,4.06],[-3.8,4.12],[-3.14,3.98],[-2.4,3.86],[-1.5,3.82],[-.8,3.61],[-.55,3.49],[-1.55,3.60],[-2.50,3.56],[-3.6,3.82]],0x95a68a,-.315);
 for(let i=0;i<5;i++){
  const o=mesh(new THREE.SphereGeometry(1,12,8),basic(0x9caa9b),-4.28+i*.30,3.66-i*.055,-.30);
  o.scale.set(.23,.11,.06);
 }
 // A lantern room, flared ochre stone base and bell-shaped roof echo Mr. Lighthouse.
 // The tower is stationary architecture, not a duplicate character.
 const tower=new THREE.Group();tower.name='Distant lighthouse';tower.position.set(-1.97,3.80,-.19);tower.scale.set(.86,.62,.57);g.add(tower);
 const stone=clay(0xdfb27b),trim=clay(0x9d8974),frame=clay(0x887b6a),dark=clay(0x677f83),lamp=clay(0xf6cb83);
 function cyl(rTop,rBottom,h,y,mat){return mesh(new THREE.CylinderGeometry(rTop,rBottom,h,16),mat,0,y,0,tower);}
 cyl(.38,.50,.14,.07,trim);cyl(.22,.43,1.32,.80,stone);cyl(.34,.30,.09,1.48,trim);cyl(.38,.38,.12,1.58,stone);cyl(.30,.36,.05,1.655,frame);
 cyl(.265,.265,.44,1.9,dark);cyl(.265,.265,.22,1.88,lamp);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;mesh(new THREE.CylinderGeometry(.024,.024,.45,8),frame,.276*Math.sin(a),1.9,.276*Math.cos(a),tower);}
 for(const y of [1.765,1.98,2.125])cyl(.30,.30,.025,y,frame);
 cyl(.37,.37,.08,2.18,trim);
 const profile=[[.37,2.20],[.355,2.26],[.27,2.37],[.18,2.47],[.078,2.55],[.03,2.61],[0,2.62]].map(([x,y])=>new THREE.Vector2(x,y));
 mesh(new THREE.LatheGeometry(profile,20),stone,0,0,0,tower);
 mesh(new THREE.SphereGeometry(.055,12,8),stone,0,2.64,0,tower);
 mesh(new THREE.BoxGeometry(.12,.26,.025),frame,0,.25,.427,tower);
 // Small cream sail on the water, separated from the tower by the open sea.
 shape([[2.01,3.63],[2.56,3.63],[2.45,3.51],[2.13,3.51]],0xe1d6b7,-.33);
 shape([[2.28,3.68],[2.28,4.16],[2.54,3.68]],0xf7efdb,-.32);
 shape([[2.25,3.68],[2.25,4.12],[2.06,3.68]],0xe9e3ce,-.32);
 return g;
}
