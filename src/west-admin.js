import * as T from 'three';
import {courtyardWing,roofTiles} from './wenli-heritage.js';

const languageId = 'w368066316';
const presidentId = 'w368304652';
const religionId = 'w227103239';

// 行政中心 (campus map no. 13) is the complex opposite 行政大樓 (no. 12, the 校長室
// building) that houses 教務處, 學務處, 總務處, 勞作教育處, 軍訓室 and 會計室.
// OpenStreetMap maps its five wings separately (and names the lawn of the 校長室
// courtyard 行政大樓); here the wings share one landmark and select together.
export const administrationCenterId = 'administration-center';
export const administrationWings = ['w368283835', 'w368283836', 'w368283837', 'w368283838', 'w368283840'];

const material = (color, options={}) => new T.MeshLambertMaterial({color,...options});
const concrete = material('#9e9c8e');
const paleConcrete = material('#d2d0bd');
const white = material('#e7e2d1');
const grayRoof = material('#686a62');
const grayParapet = material('#888980');
const greenRoof = material('#709386');
const redRoof = material('#a34e43');
const brick = material('#9a5e4a');
const steel = material('#494d46');
const glazing = material('#546363');
const recess = material('#282d2a');
const shadowedGlazing = material('#33443e');
const boxGeometry = new T.BoxGeometry(1,1,1);

function measure(item,height) {
  const group = new T.Group();
  const grade = height(item.x,item.z);
  group.position.set(item.x,grade,item.z);
  const boundary = item.points.map(([x,z])=>new T.Vector2(x-item.x,z-item.z));
  const axis = boundary.reduce((longest,p,i)=>{
    const edge = boundary[(i+1)%boundary.length].clone().sub(p);
    return edge.lengthSq()>longest.lengthSq()?edge:longest;
  },new T.Vector2());
  if (axis.x<0) axis.negate();
  const rotation = Math.atan2(axis.y,axis.x);
  group.rotation.y = -rotation;
  const center = new T.Vector2();
  const points = boundary.map(p=>p.rotateAround(center,-rotation));
  const west = Math.min(...points.map(p=>p.x));
  const east = Math.max(...points.map(p=>p.x));
  const front = Math.min(...points.map(p=>p.y));
  const back = Math.max(...points.map(p=>p.y));
  const ground = Math.min(-.5,...item.points.map(([x,z])=>height(x,z)-grade-.38));
  return {group,points,west,east,front,back,ground};
}

function mesh(group,geometry,finish) {
  const object = new T.Mesh(geometry,finish);
  object.castShadow = object.receiveShadow = true;
  group.add(object);
  return object;
}

function box(group,finish,x,y,z,width,height,depth) {
  const object = mesh(group,boxGeometry,finish);
  object.position.set(x,y,z);
  object.scale.set(width,height,depth);
  return object;
}

function volume(group,points,bottom,top,finish) {
  const outline = new T.Shape(points.map(p=>new T.Vector2(p.x,-p.y)));
  const geometry = new T.ExtrudeGeometry(outline,{depth:top-bottom,bevelEnabled:false});
  geometry.rotateX(-Math.PI/2);
  const object = mesh(group,geometry,finish);
  object.position.y = bottom;
  return object;
}

function panel(group,corners,finish,uvs=[0,0,1,0,1,1,0,1]) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.computeVertexNormals();
  return mesh(group,geometry,finish);
}

function finish(group,id,top,pickables) {
  for (const object of pickables) object.userData.osm = id;
  return {group,top:group.position.y+top,pickables};
}

function facadeDetails(group) {
  const details = new Map();
  const marker = new T.Object3D();
  return {
    add(finish,x,y,z,width,height,depth,angle=0) {
      if (!details.has(finish)) details.set(finish,[]);
      marker.position.set(x,y,z);
      marker.scale.set(width,height,depth);
      marker.rotation.y = angle;
      marker.updateMatrix();
      details.get(finish).push(marker.matrix.clone());
    },
    render() {
      for (const [finish,transforms] of details) {
        const batch = new T.InstancedMesh(boxGeometry,finish,transforms.length);
        batch.castShadow = batch.receiveShadow = true;
        transforms.forEach((transform,index)=>batch.setMatrixAt(index,transform));
        group.add(batch);
      }
    },
  };
}

function arch(group,x,y,z,width,height,radius,depth,face=1) {
  const middle = y+radius+.045;
  const outline = new T.Shape([
    new T.Vector2(x-width/2,y),new T.Vector2(x+width/2,y),
    new T.Vector2(x+width/2,y+height),new T.Vector2(x-width/2,y+height),
  ]);
  const opening = new T.Path();
  opening.absarc(x,middle,radius,0,Math.PI*2,true);
  outline.holes.push(opening);
  const wall = mesh(group,new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:24}),brick);
  wall.position.z = z-depth/2;
  const trim = mesh(group,new T.RingGeometry(radius-.06,radius+.15,48),material('#e5e1ce',{side:T.DoubleSide}));
  trim.position.set(x,middle,z+face*(depth/2+.015));
  return wall;
}

const signMaterials = new Map();
function sign(group,x,y,z,width,height,caption,palette,face=1) {
  if (!signMaterials.has(caption)) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = palette[0];
    ctx.fillRect(0,0,256,64);
    ctx.fillStyle = palette[1];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 35px serif';
    ctx.fillText(caption,128,32,232);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    signMaterials.set(caption,new T.MeshBasicMaterial({map}));
  }
  const plaque = mesh(group,new T.PlaneGeometry(width,height),signMaterials.get(caption));
  plaque.castShadow = false;
  plaque.position.set(x,y,z);
  plaque.rotation.y = face===1?0:Math.PI;
}

function languageGate(group,x,z) {
  const postX = 2.37;
  const postHeight = 6.9;
  const darkOpening = box(group,recess,x,2.24,z-1.7,4.6,4.25,.16);
  for (const side of [-1,1]) box(group,concrete,x+postX*side,postHeight/2,z-.5,.43,postHeight,2.2);
  arch(group,x,.24,z,4.46,3.65,1.37,.29);
  box(group,white,x,3.72,z,4.87,.42,1.92);
  const canopy = box(group,redRoof,x,4.1,z+.19,5.08,.24,1.53);
  canopy.rotation.x = .39;
  box(group,concrete,x,5.77,z-.56,5.1,.36,2.23);
  box(group,white,x,4.79,z+.11,4.34,.68,.21);
  sign(group,x,4.84,z+.223,2.35,.48,'館 文 語',['#e6e6dd','#31516b']);
  box(group,paleConcrete,x,.15,z+.63,5.2,.29,2.14);
  return [darkOpening,canopy];
}

function languageBuilding(item,height) {
  const {group,points,west,east,back,ground} = measure(item,height);
  const courtGrade = height(-605.4,-143.2);
  const roofHeight = Math.max(courtGrade-group.position.y+9.15,7.25);
  const floor = roofHeight-9.15;
  const structure = volume(group,points,ground,roofHeight,white);
  const cap = volume(group,points,roofHeight-.26,roofHeight+.16,grayRoof);
  const details = facadeDetails(group);
  const winding = Math.sign(T.ShapeUtils.area(points));
  for (let i=0;i<points.length;i++) {
    const a = points[i], b = points[(i+1)%points.length];
    const dx = b.x-a.x, dz = b.y-a.y;
    const length = Math.hypot(dx,dz);
    if (length<2) continue;
    const nx = winding*dz/length, nz = -winding*dx/length;
    const middleX = (a.x+b.x)/2, middleZ = (a.y+b.y)/2;
    const angle = -Math.atan2(dz,dx);
    details.add(grayParapet,middleX+nx*.04,roofHeight+.27,middleZ+nz*.04,length+.12,.57,.28,angle);
    if (length<6) continue;
    const bays = Math.ceil(length/3.25);
    const bayWidth = length/bays;
    for (let level=0;level<3;level++) {
      const sill = floor+.18+level*3;
      details.add(concrete,middleX+nx*.05,sill,middleZ+nz*.05,length,.32,.27,angle);
      details.add(steel,middleX+nx*.12,sill+1.89,middleZ+nz*.12,length-.24,1.08,.14,angle);
      for (let bay=0;bay<bays;bay++) {
        const t = (bay+.5)/bays;
        const x = a.x+t*dx, z = a.y+t*dz;
        details.add(glazing,x+nx*.2,sill+1.89,z+nz*.2,bayWidth-.28,.86,.06,angle);
        details.add(steel,x+nx*.23,sill+1.89,z+nz*.23,.1,1.04,.07,angle);
      }
    }
  }
  if (item.osm==='w368304687') {
    box(group,paleConcrete,west+2.2,roofHeight+.38,back-2.1,3.3,.76,2.8);
    box(group,greenRoof,west+2.2,roofHeight+.83,back-2.1,3.6,.18,3.1);
  }
  const gate = item.osm==='w368304687'?languageGate(group,east-4.3,back+.48):[];
  details.render();
  return finish(group,languageId,roofHeight+.94,[structure,cap,...gate]);
}

// 行政大樓 (校長室), after a photograph of its courtyard (south) side: a two-storey
// block under a wide hipped roof of grey tiles. Five bays of exposed concrete columns;
// the ground floor is open at both ends and glazed in the middle three bays, the upper
// floor has timber casements under dark louvres behind a balcony of white posts and
// grey rails, and the 東海大學 board hangs above the middle door.
const presidentFinish = {
  column: material('#d9d6c9'),
  soffit: material('#e4e1d5'),
  dado: material('#a5a69d'),
  timber: material('#6b4b36'),
  rail: material('#6f7772'),
  post: material('#efede4'),
  paving: material('#a9614c'),
  curb: material('#cfccbf'),
  eaveEdge: material('#8bb2a5'),
  ridge: material('#4b4d48'),
  pipe: material('#eeeee8'),
  plaster: material('#e2ddcd'),
};
const presidentTextures = new Map();
function presidentFacade(kind) {
  if (presidentTextures.has(kind)) return presidentTextures.get(kind);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = kind==='ground'||kind==='door'?420:436;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const sashes = (x0,x1,y0,y1,cols,rows,frame,glass,mullion) => {
    ctx.fillStyle = frame;
    ctx.fillRect(x0,y0,x1-x0,y1-y0);
    const sw = (x1-x0)/cols, sh = (y1-y0)/rows;
    for (let c=0;c<cols;c++) for (let r=0;r<rows;r++) {
      ctx.fillStyle = typeof glass==='function'?glass(c,r):glass;
      ctx.fillRect(x0+c*sw+mullion,y0+r*sh+mullion,sw-mullion*2,sh-mullion*2);
    }
  };
  if (kind==='upper'||kind==='middle') {
    // louvres 7.6–6.45 m, casements 6.45–4.85 m, timber dado 4.85–4.15 m
    const louver = H*1.15/3.45, windows = H*1.6/3.45;
    ctx.fillStyle = '#4d514f';
    ctx.fillRect(0,0,W,louver);
    for (let y=6; y<louver; y+=11) {
      ctx.fillStyle = '#6a6f6c';
      ctx.fillRect(0,y,W,3);
    }
    ctx.fillStyle = '#5b4232';
    for (let x=0; x<=W; x+=W/4) ctx.fillRect(Math.min(W-6,x),0,6,louver);
    const pane = (c,r)=>r===0?'#e8e8e1':['#c3cdcc','#d9dcd5','#aab7b6'][(c+r)%3];
    if (kind==='upper') {
      for (let i=0;i<4;i++) sashes(i*W/4+4,(i+1)*W/4-4,louver+4,louver+windows-4,2,3,'#6e4c35',pane,3.5);
    } else {
      sashes(4,W*.3,louver+4,louver+windows-4,2,3,'#4f6656',pane,3.5);
      sashes(W*.7,W-4,louver+4,louver+windows-4,2,3,'#4f6656',pane,3.5);
      ctx.fillStyle = '#4f6656';
      ctx.fillRect(W*.3,louver,W*.4,windows);
      ctx.fillStyle = '#1d1f1e';
      ctx.fillRect(W*.33,louver+6,W*.34,windows-6);
    }
    ctx.fillStyle = '#7a563d';
    ctx.fillRect(0,louver+windows,W,H-louver-windows);
    ctx.fillStyle = '#5e432f';
    for (let x=W/8; x<W; x+=W/8) ctx.fillRect(x,louver+windows,3,H-louver-windows);
    ctx.fillRect(0,louver+windows,W,5);
  } else {
    // ground floor: 3.4–0.3 m, concrete dado to 1.3 m under grey-framed windows,
    // or, in the middle bay, glass doors in front of the staircase
    ctx.fillStyle = '#2a2d2b';
    ctx.fillRect(0,0,W,H);
    if (kind==='ground') {
      const dado = H*2.1/3.1;
      sashes(6,W-6,8,dado,8,2,'#555a57',(c,r)=>(c+r)%3===0?'#d6d9d3':'#9aa6a5',4);
      ctx.fillStyle = '#9fa098';
      ctx.fillRect(0,dado,W,H-dado);
      ctx.fillStyle = '#878880';
      ctx.fillRect(W/2-2,dado,4,H-dado);
    } else {
      sashes(6,W*.3,8,H-4,2,5,'#3b403d','#8d9998',4);
      sashes(W*.7,W-6,8,H-4,2,5,'#3b403d','#8d9998',4);
      ctx.fillStyle = '#3b403d';
      ctx.fillRect(W*.3,8,W*.4,H-12);
      ctx.fillStyle = '#121413';
      ctx.fillRect(W*.34,40,W*.32,H-44);
      ctx.fillStyle = '#e1593a';
      ctx.fillRect(W*.47,22,W*.06,10);
      for (let i=0;i<10;i++) {
        ctx.fillStyle = i%2?'#4a4d4a':'#6b6e69';
        ctx.fillRect(W*.36,H-30-i*22,W*.28,8);
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const finish = new T.MeshLambertMaterial({map});
  presidentTextures.set(kind,finish);
  return finish;
}

function hipRoof(group,x0,x1,z0,z1,eave,rise,inset) {
  const zc = (z0+z1)/2;
  const r0 = x0+inset, r1 = x1-inset, top = eave+rise;
  const positions = [], uvs = [];
  const slope = Math.hypot(rise,(z1-z0)/2), hip = Math.hypot(rise,inset);
  const tri = (a,b,c,ua,ub,uc) => { positions.push(...a,...b,...c); uvs.push(...ua,...ub,...uc); };
  for (const [edge,sign] of [[z1,1],[z0,-1]]) {
    const A=[x0,eave,edge], B=[x1,eave,edge], C=[r1,top,zc], D=[r0,top,zc];
    const uA=[x0/2.4,0], uB=[x1/2.4,0], uC=[r1/2.4,slope/3.2], uD=[r0/2.4,slope/3.2];
    if (sign>0) { tri(A,B,C,uA,uB,uC); tri(A,C,D,uA,uC,uD); }
    else { tri(B,A,D,uB,uA,uD); tri(B,D,C,uB,uD,uC); }
  }
  for (const [x,r,sign] of [[x0,r0,-1],[x1,r1,1]]) {
    const A=[x,eave,z0], B=[x,eave,z1], C=[r,top,zc];
    const uA=[z0/2.4,0], uB=[z1/2.4,0], uC=[zc/2.4,hip/3.2];
    if (sign>0) tri(B,A,C,uB,uA,uC); else tri(A,B,C,uA,uB,uC);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  const roof = mesh(group,geometry,roofTiles());
  return {roof,r0,r1,top,zc};
}

function presidentOffice(item,height) {
  const {group,west,east,front,back,ground} = measure(item,height);
  const center = (west+east)/2;
  const bay = (east-west-4.8)/5;
  const columns = Array.from({length:6},(_,i)=>center+(i-2.5)*bay);
  const face = back-2.9, balconyEdge = back-1.55, rear = front+2.0;
  const floor = .3, slab = 3.7, upper = 4.15, beam = 7.6, eave = 8.05, rise = 3.0;
  const f = presidentFinish;
  const details = facadeDetails(group);
  const pickables = [];

  // red-tiled paving under the building and along the lawn, on a low concrete plinth
  const plinth = box(group,f.curb,center,(floor+ground)/2-.02,(rear+balconyEdge)/2+.3,
    columns[5]-columns[0]+3.2,floor-ground-.04,balconyEdge-rear+1.8);
  details.add(f.paving,center,floor-.02,(rear+balconyEdge)/2+.2,columns[5]-columns[0]+2.9,.04,balconyEdge-rear+1.5);
  pickables.push(plinth);

  // closed ground-floor core in the middle three bays; the end bays stay open
  const core = box(group,f.plaster,center,(floor+slab)/2,(rear+face-.25)/2,
    columns[4]-columns[1],slab-floor,face-.25-rear);
  pickables.push(core);
  for (let i=1;i<4;i++) {
    const x = (columns[i]+columns[i+1])/2;
    const kind = i===2?'door':'ground';
    const glazing = mesh(group,new T.PlaneGeometry(bay-.5,3.1),presidentFacade(kind));
    glazing.position.set(x,floor+1.55,face-.24);
    const rearGlazing = mesh(group,new T.PlaneGeometry(bay-.5,3.1),presidentFacade('ground'));
    rearGlazing.position.set(x,floor+1.55,rear-.01);
    rearGlazing.rotation.y = Math.PI;
  }
  // first-floor slab and the balcony in front of it
  const floorSlab = box(group,f.soffit,center,(slab+upper)/2,(rear+face)/2,columns[5]-columns[0]+.5,upper-slab,face-rear+.5);
  const balcony = box(group,f.column,center,upper-.24,(face+balconyEdge)/2,
    columns[5]-columns[0]+1.8,.48,balconyEdge-face);
  pickables.push(floorSlab,balcony);
  // upper storey: timber casements under louvres; the middle bay has the door and board
  const upperWall = box(group,f.plaster,center,(upper+beam)/2,(rear+face)/2,columns[5]-columns[0],beam-upper,face-rear);
  pickables.push(upperWall);
  for (let i=0;i<5;i++) {
    const x = (columns[i]+columns[i+1])/2;
    const panel = mesh(group,new T.PlaneGeometry(bay-.42,beam-upper),presidentFacade(i===2?'middle':'upper'));
    panel.position.set(x,(upper+beam)/2,face+.012);
    const rearPanel = mesh(group,new T.PlaneGeometry(bay-.42,beam-upper),presidentFacade('upper'));
    rearPanel.position.set(x,(upper+beam)/2,rear-.012);
    rearPanel.rotation.y = Math.PI;
  }
  for (const [x,side] of [[columns[0],-1],[columns[5],1]]) {
    const end = mesh(group,new T.PlaneGeometry(face-rear-1.2,(beam-upper)*.47),presidentFacade('upper'));
    end.position.set(x+side*.012,upper+(beam-upper)*.5,(rear+face)/2);
    end.rotation.y = side*Math.PI/2;
  }
  // exposed concrete frame: columns front and back, a beam under the eaves
  for (const x of columns) {
    for (const z of [face+.12,rear+.1]) details.add(f.column,x,(floor+beam)/2,z,.5,beam-floor,.5);
  }
  for (const z of [face+.12,rear+.1]) {
    details.add(f.column,center,beam+.12,z,columns[5]-columns[0]+.5,.3,.52);
    details.add(f.column,center,slab+.2,z,columns[5]-columns[0]+.5,.42,.52);
  }
  for (const x of [columns[0],columns[5]]) details.add(f.column,x,beam+.12,(rear+face)/2,.52,.3,face-rear);
  // balcony: white posts, two grey rails and the timber fascia of the eaves
  const posts = 12;
  const p0 = columns[0]-.7, p1 = columns[5]+.7;
  for (let i=0;i<=posts;i++) details.add(f.post,p0+(p1-p0)*i/posts,upper+.55,balconyEdge-.14,.2,1.12,.2);
  for (const y of [upper+.58,upper+1.0]) details.add(f.rail,center,y,balconyEdge-.14,p1-p0,.06,.08);
  for (const x of [p0,p1]) {
    for (const y of [upper+.58,upper+1.0]) details.add(f.rail,x,y,(face+balconyEdge)/2,.06,.06,balconyEdge-face);
  }
  // rainwater pipes beside the second and fifth columns
  for (const x of [columns[1]-.42,columns[4]+.42]) {
    const pipe = mesh(group,new T.CylinderGeometry(.075,.075,eave-floor,8),f.pipe);
    pipe.position.set(x,(eave+floor)/2,face+.48);
  }
  // timber soffit under the eaves, closed with a pale green edge
  const x0 = west-.15, x1 = east+.15, z0 = front-.15, z1 = back+.15;
  details.add(f.timber,center,eave-.16,(z0+z1)/2,x1-x0-.06,.2,z1-z0-.06);
  for (const [x,z,w,d] of [[center,z1,x1-x0,.1],[center,z0,x1-x0,.1],[x0,(z0+z1)/2,.1,z1-z0],[x1,(z0+z1)/2,.1,z1-z0]]) {
    details.add(f.eaveEdge,x,eave-.04,z,w+.04,.12,d+.04);
  }
  const {roof,r0,r1,top,zc} = hipRoof(group,x0,x1,z0,z1,eave,rise,3.2);
  pickables.push(roof);
  details.add(f.ridge,(r0+r1)/2,top+.1,zc,r1-r0+.2,.24,.32);
  for (const x of [r0-.1,r1+.1]) {
    const finial = box(group,f.ridge,x,top+.32,zc,.34,.5,.34);
    finial.rotation.z = x<center?.35:-.35;
  }
  details.render();
  sign(group,center,(beam+6.45)/2+.02,face+.06,2.9,.62,'學 大 海 東',['#8a6440','#2b2117']);
  return finish(group,presidentId,top+.3,pickables);
}

let religiousTile;
function diamondGlaze() {
  if (religiousTile) return religiousTile;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d3a052';
  ctx.fillRect(0,0,128,128);
  ctx.lineWidth = 2;
  for (let i=-128;i<=128;i+=16) {
    ctx.strokeStyle = '#896a43';
    ctx.beginPath();
    ctx.moveTo(i,0);
    ctx.lineTo(i+128,128);
    ctx.stroke();
    ctx.strokeStyle = '#ad7f4e';
    ctx.beginPath();
    ctx.moveTo(i+128,0);
    ctx.lineTo(i,128);
    ctx.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  religiousTile = material('#ffffff',{map,side:T.DoubleSide});
  return religiousTile;
}

const cementPanel = material('#b0afa3',{side:T.DoubleSide});
function christianCenter(item,height) {
  const {group,points,west,east,front,back,ground} = measure(item,height);
  const center = (west+east)/2;
  const slope = .54;
  const frontZ = y=>front+.76+y*slope;
  const floor = .28;
  const high = 8.25;
  const centerHalf = 2.35;
  const base = volume(group,points,ground,floor,concrete);
  const core = box(group,paleConcrete,center,high/2,(frontZ(high)+back)/2,
    east-west-.8,high-.1,back-frontZ(high));
  const entranceZ = frontZ(3);
  // The pair of concrete inclines uses the same diamond-pattern yellow glaze as the chapel.
  for (const [a,b] of [[west+.38,center-centerHalf],[center+centerHalf,east-.35]]) {
    const width = b-a, middle = (a+b)/2;
    const face = (x1,x2,y1,y2,finish,offset=0)=>panel(group,[
      [x1,y1,frontZ(y1)+offset],[x2,y1,frontZ(y1)+offset],
      [x2,y2,frontZ(y2)+offset],[x1,y2,frontZ(y2)+offset],
    ],finish,[x1/2,y1/2,x2/2,y1/2,x2/2,y2/2,x1/2,y2/2]);
    for (const [lo,hi] of [[floor,.78],[2.36,3.82],[5.13,6.22],[6.46,6.94],[7.18,7.64],[7.87,8.06]]) {
      face(a,b,lo,hi,diamondGlaze());
    }
    for (const [lo,hi] of [[.78,.99],[2.11,2.36],[3.82,4.04],[4.9,5.13],[6.22,6.46],[6.94,7.18],[7.64,7.87],[8.06,high]]) {
      face(a,b,lo,hi,cementPanel,-.031);
    }
    for (const [lo,hi] of [[.99,2.11],[4.04,4.9]]) {
      const y = (lo+hi)/2;
      box(group,shadowedGlazing,middle,y,frontZ(hi)+.56,width-.19,hi-lo,.1);
      for (const x of [a+width*.26,a+width*.72]) box(group,steel,x,y,frontZ(hi)+.488,.105,hi-lo,.12);
      box(group,steel,middle,lo+.25,frontZ(lo)-.28,width-.32,.088,.082);
      for (const x of [a+.35,middle,b-.35]) box(group,steel,x,lo-.08,frontZ(lo)-.28,.084,.66,.08);
    }
    for (const x of [a,b]) face(x-.17,x+.17,floor,high,cementPanel,-.085);
    for (const x of [a,b]) panel(group,[
      [x,floor,frontZ(floor)],[x,floor,frontZ(high)+.1],
      [x,high,frontZ(high)+.1],[x,high,frontZ(high)],
    ],cementPanel);
    box(group,concrete,middle,high+.13,frontZ(high)+.06,width+.39,.46,.42);
  }
  const moonGate = arch(group,center,floor,entranceZ,centerHalf*2,3.39,1.27,.26,-1);
  const innerGlazing = box(group,glazing,center,4.7,entranceZ+.24,centerHalf*2,1.9,.3);
  for (const x of [center-1.16,center,center+1.16]) box(group,steel,x,4.7,entranceZ+.053,.082,1.88,.13);
  box(group,paleConcrete,center,6.05,entranceZ+.3,centerHalf*2,1.01,.5);
  box(group,concrete,center,3.63,entranceZ,centerHalf*2,.51,.43);
  sign(group,center,3.66,entranceZ-.22,3.33,.39,'基督教活動中心',['#77796e','#e0b86b'],-1);
  box(group,recess,center,1.54,entranceZ+.47,2.43,2.5,.08);
  const siding = group.children.filter(object=>object.material===religiousTile||object.material===cementPanel);
  return finish(group,religionId,high+.45,[base,core,moonGate,innerGlazing,...siding]);
}

// 秘書室, 公共關係室 and 人事室 close the lawn courtyard of 行政大樓 and select it.
const presidentWing = (item,height)=>courtyardWing(item,height,{id:presidentId,levels:1});
const administrationWing = (item,height)=>courtyardWing(item,height,{id:administrationCenterId,levels:1});

export const westAdminLandmarks = new Map([
  ...['w129849166','w129849225','w368304687','w368304689'].map(id=>[id,languageBuilding]),
  [presidentId,presidentOffice],
  ...['w367194690','w368304655','w368304666'].map(id=>[id,presidentWing]),
  [religionId,christianCenter],
  ...administrationWings.map(id=>[id,administrationWing]),
]);
