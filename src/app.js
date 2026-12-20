import * as T from 'three';
import {defaultPlaceId,places,zones} from './places.js';
import {english, ui} from './i18n.js';
import {minutesOf, nextDeparture, route354Departures, taipeiMinutes} from './campus-bus.js';
import {createVehicleLayer, fixAge, query354, route354Busy, route354Snapshot, route354Wait, startCampusBusFeed, taipeiTime} from './live-bus.js';
import {zhihuiCentre, zhihuiId} from './zhihui-site.js';
import {managementCollegeId} from './management-college.js';
import {makeWorld} from './scene.js';
import {fineArtsId} from './fine-arts.js';
import {provincialBuildingId} from './provincial-building.js';
import {activityCenterId} from './activity-center.js';
import {newDormIds} from './new-dorms.js';
import {applyCampusRevisions} from './campus-revisions.js';
import {facultyResidenceId} from './faculty-residence.js';
import {mainGateId, secondGateId} from './gates.js';
import {technologyBuildingId} from './technology-building.js';
import {administrationCenterId} from './west-admin.js';
import {carbonParkId} from './carbon-park.js';
import {roseGardenId} from './rose-garden.js';
import {libraryCovers, libraryId, libraryModelPath, loadLibraryModel} from './library-model.js';
import {alumniBellId, wenliBoulevardId, wenliCourtyards} from './wenli-heritage.js';

const root=document.getElementById('tunghai-campus');
const el=selector=>root.querySelector(selector);
const {clamp}=T.MathUtils;
const select=el('#thu-destination');
const map=el('.thu-map');
const mapButtons=[...root.querySelectorAll('[data-action],[data-view]')];
const query=new URLSearchParams(window.location.search);
const requestedPlace=places.find(p=>p.id===query.get('place'));
const requestedView=(()=>{
  const values=(query.get('view')||'').split(',').map(Number);
  return values.length>=3&&values.every(Number.isFinite)?values:null;
})();
const defaultPlace=places.find(p=>p.id===defaultPlaceId)||places[0];
let selected=defaultPlace;
let navigate=()=>{};
const aerialLinks=new Map();
const compare=el('.thu-compare');
let showProposal=()=>{};

for (const [index,zone] of zones.entries()) {
  const group=document.createElement('optgroup');
  group.label=zone;
  for(const p of places.filter(p=>p.zone===index)){
    const item=document.createElement('option');
    item.value=p.id;
    item.textContent=ui.option(p);
    group.append(item);
  }
  select.append(group);
}

function writeDetails(place) {
  selected=place;
  select.value=place.id;
  compare.hidden=place.id!==zhihuiId&&place.id!==managementCollegeId;
  if(place.id===zhihuiId) showProposal(true);
  el('.thu-area').textContent=ui.area(zones[place.zone],place.number);
  el('.thu-place').textContent=place.name;
  el('.thu-english').textContent=place.english;
  el('.thu-description').textContent=place.description;
  el('.thu-place-source').href=place.source;
  writeAerialLink(place);
  writeLanguageLink(place);
}
// The link to the other language keeps the selected place.
const languageLink=el('.thu-lang');
const languageBase=languageLink?.getAttribute('href');
function writeLanguageLink(place) {
  if(languageLink) languageLink.href=`${languageBase}?place=${encodeURIComponent(place.id)}`;
}
function writeAerialLink(place) {
  const link=el('.thu-place-aerial');
  const href=aerialLinks.get(place.id);
  link.hidden=!href;
  if (href) link.href=href;
  else link.removeAttribute('href');
}
function choose(place,move=true){
  writeDetails(place);
  if(move) navigate(place);
  if(move && window.openai?.setWidgetState){
    window.openai.setWidgetState({modelContent:{[ui.widgetKey]:place.name},privateContent:{selected:place.id}}).catch(()=>{});
  }
}
select.addEventListener('change',()=>choose(places.find(p=>p.id===select.value)));
writeDetails(requestedPlace||places.find(p=>p.id===window.openai?.widgetState?.privateContent?.selected)||defaultPlace);
window.addEventListener('openai:set_globals',event=>{
  const saved=event.detail?.globals?.widgetState?.privateContent?.selected;
  const previous=places.find(p=>p.id===saved);
  if(previous) choose(previous,false);
});

// The landmark panel can be folded away so the map takes the whole width.
const panelToggle=el('.thu-panel-toggle');
panelToggle?.addEventListener('click',()=>{
  const collapsed=root.classList.toggle('thu-panel-collapsed');
  const label=collapsed?ui.panelShow:ui.panelHide;
  panelToggle.setAttribute('aria-expanded',String(!collapsed));
  panelToggle.setAttribute('aria-label',label);
  panelToggle.title=label;
});
// Full screen for the whole app (map and panel); hidden where the browser cannot do it.
const fullscreenButton=el('[data-action="fullscreen"]');
if(fullscreenButton&&!document.fullscreenEnabled) fullscreenButton.hidden=true;
function toggleFullscreen(){
  if(document.fullscreenElement) document.exitFullscreen?.();
  else root.requestFullscreen?.().catch(()=>{});
}
document.addEventListener('fullscreenchange',()=>{
  if(!fullscreenButton) return;
  const on=document.fullscreenElement===root;
  const label=on?ui.exitFullscreen:ui.fullscreen;
  fullscreenButton.setAttribute('aria-pressed',String(on));
  fullscreenButton.setAttribute('aria-label',label);
  fullscreenButton.title=label;
});

async function openData() {
  const encoded=document.getElementById('thu-campus-data').textContent.trim();
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

function init({geo:sourceGeo,terrain,chapel,extras,roofColors,bus}) {
  const geo=applyCampusRevisions(sourceGeo,extras);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 1.8));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.localClippingEnabled=true; // Only the proposed building's ground cut uses clipping planes.
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const canvas=renderer.domElement;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',ui.canvas);
  el('.thu-canvas').append(canvas);

  const scene=new T.Scene();
  scene.add(new T.HemisphereLight('#fff4df','#acb4a1',2.06));
  const sun=new T.DirectionalLight('#fff2d4',2.14);
  sun.position.set(-1500,2500,-1040);
  sun.castShadow=true;
  const shadow=sun.shadow;
  Object.assign(shadow.camera,{left:-1550,right:1550,top:1330,bottom:-1330,near:400,far:6300});
  shadow.mapSize.set(2048,2048);
  shadow.normalBias=2.5;
  shadow.bias=-.00028;
  scene.add(sun);
  const {height,board,byId,hits,detailedGroups,busLayer,zhihui}=makeWorld(scene,geo,terrain,chapel,roofColors,bus);

  const coordinates=new Map([...geo.buildings,...geo.land,...geo.pois].map(f=>[f.osm,f]));
  const [originLon,originLat]=geo.origin;
  const metresPerDegreeLon=111320*Math.cos(originLat*Math.PI/180);
  for (const place of places) {
    const point=coordinates.get(place.id);
    if (!place.aerialHeight || !point) continue;
    const {aerialHeight}=place;
    const latitude=originLat-(point.z+aerialHeight*Math.tan(39.6*Math.PI/180))/110770;
    const longitude=originLon+point.x/metresPerDegreeLon;
    aerialLinks.set(place.id,`https://www.google.com/maps/@${latitude.toFixed(7)},${longitude.toFixed(7)},${aerialHeight}a,35y,39.6t/data=!3m1!1e3`);
  }
  writeAerialLink(selected);
  const markers=places.flatMap(place=>{
    const point=coordinates.get(place.id);
    if(!point) return [];
    const y=byId.get(place.id) ?? height(point.x,point.z)+8;
    const button=document.createElement('button');
    button.type='button';
    button.className='thu-marker btn';
    button.textContent=place.name;
    button.hidden=true;
    button.addEventListener('click',()=>choose(place));
    el('.thu-labels').append(button);
    return [{place,point,y,button}];
  });
  compare.textContent=ui.originalLot;
  showProposal=visible=>{
    if(zhihui.group.visible===visible) return;
    zhihui.show(visible);
    compare.textContent=visible?ui.originalLot:ui.proposedHall;
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
  };
  compare.addEventListener('click',()=>showProposal(!zhihui.group.visible));

  // Campus shuttle: stop labels on the map and the departures panel.
  let busOn=false;
  const busStops=(busLayer?.stops??[]).map(stop=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='thu-marker thu-stop btn'+(stop.city?' is-city':'');
    button.textContent=english?stop.stop.en:stop.stop.zh;
    button.hidden=true;
    button.addEventListener('click',()=>{
      overview=false;
      go({x:stop.x,y:stop.y-3.4,z:stop.z,size:150,...(view==='top'?bird:{az:state.az,el:Math.max(.55,state.el)})},800);
    });
    el('.thu-labels').append(button);
    return {...stop,button};
  });
  const busPanel=el('.thu-bus');
  const busToggle=el('.thu-bus-toggle');
  if(!busLayer&&busToggle) busToggle.hidden=true;
  // Live positions: the campus shuttles, polled only while the bus layer is shown and
  // the page visible, and Taichung city bus 354, looked up only when the person asks.
  const cityLine=bus?.city?.[0];
  const shuttleLive=busLayer?{kind:'shuttle',labels:new Map(),snapshot:null,issue:null,stop:null,
    layer:createVehicleLayer(scene,height,geo.origin,bus.routes.map(route=>route.path))}:null;
  const cityLive=busLayer&&cityLine?{kind:'city',labels:new Map(),answer:null,closed:null,issue:null,
    layer:createVehicleLayer(scene,height,geo.origin,cityLine.directions.map(direction=>direction.path),
      {bounds:terrain[0],stripe:cityLine.color,length:11.6})}:null;
  const liveSources=[shuttleLive,cityLive].filter(Boolean);
  const liveVehicles=shuttleLive?.layer;
  function vehicleLabel(source,id){
    if(!source.labels.has(id)){
      const button=document.createElement('button');
      button.type='button';
      button.className='thu-marker thu-vehicle btn'+(source.kind==='city'?' is-city':'');
      button.hidden=true;
      button.addEventListener('click',()=>{
        const vehicle=source.layer.vehicles.get(id);
        if(!vehicle) return;
        overview=false;
        go({x:vehicle.x,y:height(vehicle.x,vehicle.z),z:vehicle.z,size:140,...(view==='top'?bird:{az:state.az,el:Math.max(.55,state.el)})},800);
      });
      el('.thu-labels').append(button);
      source.labels.set(id,button);
    }
    return source.labels.get(id);
  }
  const fixTime=time=>time?(english?` (${taipeiTime(time)})`:`（${taipeiTime(time)}）`):'';
  const clockOf=time=>Date.parse(time)?taipeiTime(Date.parse(time)):'';
  // One list row per vehicle, and the vehicle's label on the map.
  function vehicleRows(source,now,name){
    return [...source.layer.vehicles.values()].sort((a,b)=>(b.gpsTime??0)-(a.gpsTime??0)).map(vehicle=>{
      const age=fixAge(vehicle.gpsTime,now);
      const stale=!age||age.hours||age.minutes>=5;
      const item=document.createElement('li');
      item.className=stale?'is-stale':'';
      const button=document.createElement('button');
      button.type='button';
      button.className='thu-live-vehicle';
      button.textContent=name(vehicle);
      button.addEventListener('click',()=>vehicleLabel(source,vehicle.id).click());
      const when=document.createElement('span');
      when.textContent=ui.fixAge(age)+fixTime(vehicle.gpsTime);
      item.append(button,when);
      const mark=vehicleLabel(source,vehicle.id);
      mark.textContent=`${source.kind==='city'?cityLine.ref:ui.vehicle} · ${ui.labelAge(age)}`;
      mark.classList.toggle('is-stale',stale);
      return item;
    });
  }
  function dropLabels(source){
    for(const [id,button] of source.labels){
      if(!source.layer.vehicles.has(id)){ button.remove(); source.labels.delete(id); }
    }
  }
  function writeLive(){
    if(!shuttleLive) return;
    const {snapshot,issue}=shuttleLive;
    const status=el('.thu-live-status'), list=el('.thu-live-list');
    const time=clockOf(snapshot?.fetchedAt);
    if(issue?.kind==='limit') status.textContent=ui.liveLimit(issue.seconds);
    else if(issue) status.textContent=snapshot?ui.liveKept(time):ui.liveFailed;
    else if(snapshot) status.textContent=liveVehicles.vehicles.size?ui.liveCount(liveVehicles.vehicles.size,time):ui.liveNone(time);
    status.classList.toggle('is-issue',Boolean(issue));
    list.replaceChildren(...vehicleRows(shuttleLive,Date.now(),vehicle=>`${ui.vehicle} ${vehicle.id}`));
    dropLabels(shuttleLive);
  }
  function startLive(){
    if(!shuttleLive||shuttleLive.stop||document.hidden) return;
    shuttleLive.stop=startCampusBusFeed({
      onSnapshot(snapshot){
        shuttleLive.snapshot=snapshot;
        shuttleLive.issue=null;
        shuttleLive.layer.update(snapshot);
        writeLive();
        renderer.shadowMap.needsUpdate=true;
        requestDraw();
      },
      onIssue(issue){
        shuttleLive.issue=issue;
        writeLive();
      },
    });
  }
  function stopLive(){
    shuttleLive?.stop?.();
    if(shuttleLive) shuttleLive.stop=null;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) stopLive();
    else if(busOn) startLive();
  });

  // The 354 card's live block: built once and moved into each redrawn card, so its
  // button and state survive. Its countdowns tick on the local clock only.
  const cityBox=cityLive?document.createElement('div'):null;
  if(cityBox){
    cityBox.className='thu-live thu-city-live';
    cityBox.setAttribute('aria-live','polite');
    const button=Object.assign(document.createElement('button'),{type:'button',className:'btn btn-sm thu-query-354'});
    button.addEventListener('click',ask354);
    cityBox.append(button,
      Object.assign(document.createElement('p'),{className:'thu-live-status'}),
      Object.assign(document.createElement('p'),{className:'thu-city-arrival'}),
      Object.assign(document.createElement('ul'),{className:'thu-live-list'}),
      Object.assign(document.createElement('p'),{className:'thu-live-source',textContent:ui.cityLiveSource}));
  }
  async function ask354(){
    writeCity();
    const pending=query354();
    writeCity();
    const result=await pending;
    if(result.status==='ok'){
      Object.assign(cityLive,{answer:result,closed:null,issue:null});
      cityLive.layer.update(route354Snapshot(result));
    } else if(result.status==='outside_service_hours'||result.status==='monthly_limit'){
      // No live data: clear the buses and the arrival estimate, keep the timetable.
      Object.assign(cityLive,{answer:null,closed:result.status,issue:null});
      cityLive.layer.update(route354Snapshot(null));
    } else if(result.status!=='busy'){
      cityLive.issue=result;
    }
    writeCity();
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
  }
  // Arrival at 東海路思義教堂 (toward Tunghai), from the last answer.
  function chapelArrival(now){
    const arrival=cityLive.answer?.chapelArrivals?.[0];
    if(!cityLive.answer) return '';
    if(!arrival) return ui.arrivalEmpty;
    if(arrival.stopStatus===0){
      if(typeof arrival.estimateSeconds!=='number'||arrival.estimateSeconds<0) return ui.arrivalNone;
      if(arrival.estimateSeconds===0) return ui.arrivalNow;
      const at=(Date.parse(arrival.updatedAt)||Date.parse(cityLive.answer.fetchedAt))+arrival.estimateSeconds*1000;
      const left=at-now;
      return left>0?ui.arrivalIn(Math.ceil(left/60000),taipeiTime(at)):ui.arrivalPast(clockOf(arrival.updatedAt));
    }
    return ui.arrivalStatus[arrival.stopStatus]??ui.arrivalNone;
  }
  function writeCity(){
    if(!cityBox) return;
    const now=Date.now();
    const button=cityBox.querySelector('.thu-query-354');
    const wait=route354Wait(now), busy=route354Busy();
    const asked=cityLive.answer||cityLive.closed||cityLive.issue;
    button.disabled=busy||wait>0;
    const label=asked?ui.refresh354:ui.query354;
    button.textContent=busy?ui.querying354:wait>0?ui.wait354(label,wait):label;
    const status=cityBox.querySelector('.thu-live-status');
    const {answer,closed,issue}=cityLive;
    const time=clockOf(answer?.fetchedAt);
    if(issue?.status==='limit') status.textContent=ui.city354Limit(issue.seconds)+(answer?` · ${ui.city354Last(time)}`:'');
    else if(issue&&issue.status!=='wait') status.textContent=ui.city354Failed(answer?time:'');
    else if(closed==='outside_service_hours') status.textContent=ui.city354Closed;
    else if(closed==='monthly_limit') status.textContent=ui.city354Quota;
    else if(answer) status.textContent=cityLive.layer.vehicles.size?ui.city354Count(cityLive.layer.vehicles.size,time):ui.city354None(time);
    else status.textContent=ui.city354Hint;
    status.classList.toggle('is-issue',Boolean(issue&&issue.status!=='wait')||Boolean(closed));
    const arrival=cityBox.querySelector('.thu-city-arrival');
    const text=chapelArrival(now);
    arrival.hidden=!text;
    arrival.textContent=text?ui.chapelArrival(text):'';
    cityBox.querySelector('.thu-live-list').replaceChildren(...vehicleRows(cityLive,now,vehicle=>`${cityLine.ref} ${vehicle.id}`));
    dropLabels(cityLive);
  }
  // Today's 354 departures from each terminus, the next one marked.
  function cityTimes(){
    const box=document.createElement('div');
    box.className='thu-city-times';
    box.append(Object.assign(document.createElement('p'),{className:'thu-city-times-title',textContent:ui.timetable354}));
    const now=taipeiMinutes();
    for(const direction of route354Departures){
      const row=document.createElement('p');
      row.append(Object.assign(document.createElement('span'),{className:'thu-city-from',textContent:ui.departFrom(english?direction.fromEn:direction.from)}));
      const next=direction.times.find(time=>minutesOf(time)>=now);
      for(const time of direction.times){
        const item=Object.assign(document.createElement('span'),{textContent:time});
        if(time===next) item.className='is-next';
        else if(minutesOf(time)<now) item.className='is-past';
        row.append(' ',item);
      }
      if(!next) row.append(' ',Object.assign(document.createElement('span'),{className:'is-past',textContent:ui.noMoreToday}));
      box.append(row);
    }
    return box;
  }
  function writeBus(){
    if(!busLayer) return;
    const routes=el('.thu-bus-routes');
    routes.replaceChildren(...bus.routes.map(route=>{
      const next=nextDeparture(route);
      const card=document.createElement('div');
      card.className='thu-bus-route';
      card.style.setProperty('--route',route.color);
      const title=document.createElement('h3');
      title.textContent=english?route.en:route.zh;
      const when=document.createElement('p');
      when.className='thu-bus-next';
      when.textContent=next.today?ui.busNext(next.time,next.wait,next.left):ui.busLater(ui.weekdays[next.day],next.time);
      const stops=document.createElement('ol');
      for(const id of route.stops){
        const item=document.createElement('li');
        item.textContent=english?bus.stops[id].en:bus.stops[id].zh;
        stops.append(item);
      }
      const link=document.createElement('a');
      link.href=route.source;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.textContent=`${ui.busTimetable} ↗`;
      card.append(title,when,stops,link);
      return card;
    }));
    // Taichung city buses: route, the stops on this map, and the city's live service.
    for(const line of bus.city??[]){
      const card=document.createElement('div');
      card.className='thu-bus-route is-city';
      card.style.setProperty('--route',line.color);
      const title=document.createElement('h3');
      title.textContent=english?line.en:line.zh;
      const what=document.createElement('p');
      what.className='thu-bus-next';
      what.textContent=english?line.lineEn:line.lineZh;
      const stops=document.createElement('ol');
      for(const stop of line.directions[0].stops){
        const item=document.createElement('li');
        item.textContent=english?stop.en:stop.zh;
        stops.append(item);
      }
      const onward=document.createElement('li');
      onward.className='is-onward';
      onward.textContent=ui.busOnward(english?'Shuinan Transfer Station':line.directions[0].to);
      stops.append(onward);
      const link=document.createElement('a');
      link.href=line.source;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.textContent=`${ui.busCityLive} ↗`;
      card.append(title,what,stops,cityTimes(),...(line===cityLine&&cityBox?[cityBox]:[]),link);
      routes.append(card);
      if(line===cityLine) writeCity();
    }
  }
  let busTimer=0, cityTimer=0;
  function setBus(on){
    if(!busLayer) return;
    busOn=on;
    busLayer.group.visible=on;
    for(const source of liveSources) source.layer.group.visible=on;
    busPanel.hidden=!on;
    busToggle.setAttribute('aria-pressed',String(on));
    busToggle.classList.toggle('btn-primary',on);
    clearInterval(busTimer);
    clearInterval(cityTimer);
    if(on){
      writeBus();
      writeLive();
      busTimer=setInterval(()=>{writeBus();writeLive();requestDraw();},30000);
      // Local clock only: the 354 button's wait and the arrival countdown.
      if(cityBox) cityTimer=setInterval(writeCity,1000);
      root.classList.remove('thu-panel-collapsed');
      startLive();
    } else {
      stopLive();
    }
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
  }
  const ring=new T.Mesh(new T.RingGeometry(1,1.13,48),new T.MeshBasicMaterial({color:'#eabb50',side:T.DoubleSide,depthTest:true,transparent:true,opacity:.9}));
  ring.rotation.x=-Math.PI/2;
  ring.renderOrder=20;
  ring.visible=false;
  scene.add(ring);

  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,12500);
  const ray=new T.Raycaster();
  const target=new T.Vector3();
  const tmp=new T.Vector3();
  const compass=el('.thu-compass i');
  const scaleBar=el('.thu-scale span');
  const scaleText=el('.thu-scale b');
  const help=el('.thu-help');
  const preferReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbit={az:.42,el:.91};
  const bird={az:0,el:Math.PI/2-.0008};
  let view='orbit';
  let widthPx=map.clientWidth,heightPx=map.clientHeight;
  let state={x:board.x,y:76,z:board.z,az:orbit.az,el:orbit.el,size:1};
  let tween=null, frame=0, overview=true, focusActive=false;
  const active=new Map();
  const detailedLandmarks = new Set([fineArtsId, provincialBuildingId, activityCenterId, facultyResidenceId,
    alumniBellId, wenliBoulevardId, ...newDormIds, ...wenliCourtyards.map(court=>court.id), ...aerialLinks.keys(),
    mainGateId, secondGateId, technologyBuildingId, administrationCenterId, carbonParkId, roseGardenId, zhihuiId]);
  const closeAngles = {
    // Seen from the north-west, as in the garden's published aerial photograph.
    [roseGardenId]:{az:4.0,el:.62},
    [zhihuiId]:{az:.31,el:.58}, // southeast: the glass entrance and the long gallery
    [mainGateId]:{az:2.72,el:.46},
    [technologyBuildingId]:{az:1.29,el:.3},
    [administrationCenterId]:{az:.45,el:.55},
    [carbonParkId]:{az:2.6,el:.6},
    [secondGateId]:{az:2.62,el:.5},
    w227101621:{az:.72,el:.49},
    [fineArtsId]:{az:1.03,el:.43},
    [provincialBuildingId]:{az:2.49,el:.48},
    [activityCenterId]:{az:2.76,el:.48},
    [facultyResidenceId]:{az:.14,el:.47},
    [alumniBellId]:{az:1.13,el:.34},
    [wenliBoulevardId]:{az:.03,el:.94},
    w368071581:{az:.34,el:.60},
    w368249647:{az:-.84,el:.74},
    w368071586:{az:2.62,el:.71},
    w368071570:{az:.34,el:.65},
    w368071571:{az:.34,el:.65},
    w368071585:{az:2.74,el:.65},
    w368304680:{az:2.74,el:.65},
    w367195923:{az:.95,el:.43},
    w367196899:{az:1.14,el:.62},
    w367195941:{az:1.29,el:.45}, // entrance faces east, like the library's
    w368066316:{az:1.50,el:.62},
    w368304652:{az:-.15,el:.34},
    [managementCollegeId]:{az:1.96,el:.73}, // keep both courtyards and the entrance clear of the new tower
    w227103239:{az:-2.75,el:.38},
    w227106503:{az:-1.22,el:.54},
    w227104642:{az:-1.25,el:.47},
    w1309048743:{az:-1.2,el:.46},
    w227111396:{az:.36,el:.49},
    w367193104:{az:1.1,el:.68},
    w227124380:{az:.14,el:.40},
    w367762370:{az:.24,el:.55},
    r5467507:{az:.04,el:.94},
    [newDormIds[0]]:{az:2.86,el:.50},
    [newDormIds[1]]:{az:2.86,el:.50},
  };

  function pageFit(angle) {
    const aspect=widthPx/Math.max(1,heightPx);
    const c=Math.abs(Math.cos(angle.az)), s=Math.abs(Math.sin(angle.az));
    const w=board.width*c+board.depth*s;
    const d=(board.width*s+board.depth*c)*Math.sin(angle.el)+175*Math.cos(angle.el);
    return Math.max(w/(aspect*.91),d/.84);
  }
  state.size=pageFit(orbit);
  function cameraConfig() {
    const aspect=widthPx/Math.max(1,heightPx);
    camera.left=-state.size*aspect/2;
    camera.right=-camera.left;
    camera.top=state.size/2;
    camera.bottom=-camera.top;
    target.set(state.x,state.y,state.z);
    const reach=4200;
    camera.position.set(state.x+Math.cos(state.el)*Math.sin(state.az)*reach,
      state.y+Math.sin(state.el)*reach,state.z+Math.cos(state.el)*Math.cos(state.az)*reach);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
  }
  function updateUI() {
    const northAngle=Math.atan2(Math.sin(state.az),Math.cos(state.az)*Math.sin(state.el));
    compass.style.transform='rotate('+(northAngle*180/Math.PI)+'deg)';
    const pxPerMetre=heightPx/state.size;
    const tick=[1,2,5,10,20,50,100,200,500,1000].findLast(i=>i*pxPerMetre<71)||1;
    scaleBar.style.width=(tick*pxPerMetre)+'px';
    scaleText.textContent=tick>=1000?(tick/1000)+' km':tick+' m';

    const markOrder=[...markers].sort((a,b)=>Number(b.place===selected)-Number(a.place===selected)||b.place.featured-a.place.featured);
    const shown=[];
    for(const source of liveSources) for(const [id,button] of source.labels){
      const vehicle=source.layer.vehicles.get(id);
      if(!busOn||!vehicle){ button.hidden=true; continue; }
      tmp.set(vehicle.x,height(vehicle.x,vehicle.z)+4,vehicle.z).project(camera);
      const x=(tmp.x*.5+.5)*widthPx, yPx=(.5-tmp.y*.5)*heightPx;
      const bw=button.textContent.length*(english?6.6:11)+30;
      const rect=[x-bw/2,yPx-29,x+bw/2,yPx+4];
      const inMap=rect[0]>6&&rect[1]>11&&rect[2]<widthPx-7&&rect[3]<heightPx-27;
      button.hidden=!inMap;
      if(inMap){
        button.style.left=x+'px';
        button.style.top=(yPx-4)+'px';
        shown.push(rect);
      }
    }
    for(const stop of busStops){
      if(!busOn){ stop.button.hidden=true; continue; }
      tmp.set(stop.x,stop.y,stop.z).project(camera);
      const x=(tmp.x*.5+.5)*widthPx, yPx=(.5-tmp.y*.5)*heightPx;
      const bw=stop.button.textContent.length*(english?6.4:12)+30;
      const rect=[x-bw/2,yPx-29,x+bw/2,yPx+4];
      const inMap=rect[0]>6&&rect[1]>11&&rect[2]<widthPx-7&&rect[3]<heightPx-27;
      const occupied=shown.some(o=>rect[0]<o[2]+4&&rect[1]<o[3]+3&&rect[2]+4>o[0]&&rect[3]+3>o[1]);
      stop.button.hidden=!(inMap&&!occupied);
      if(!stop.button.hidden){
        stop.button.style.left=x+'px';
        stop.button.style.top=(yPx-4)+'px';
        shown.push(rect);
      }
    }
    for(const marker of markOrder){
      const {place,point,button,y}=marker;
      if(place.id===zhihuiId&&!zhihui.group.visible){button.hidden=true;continue;}
      const current=place===selected;
      tmp.set(point.x,y,point.z).project(camera);
      const x=(tmp.x*.5+.5)*widthPx, yPx=(.5-tmp.y*.5)*heightPx;
      const bw=place.name.length*12+21;
      const rect=[x-bw/2,yPx-29,x+bw/2,yPx+4];
      const inMap=rect[0]>6&&rect[1]>11&&rect[2]<widthPx-7&&rect[3]<heightPx-27;
      const behindControl=(rect[0]<56&&rect[1]<60)||(rect[2]>widthPx-55&&rect[3]>heightPx-150);
      const occupied=shown.some(o=>rect[0]<o[2]+4&&rect[1]<o[3]+3&&rect[2]+4>o[0]&&rect[3]+3>o[1]);
      const visible=inMap&&!behindControl&&!occupied&&(current||Boolean(place.featured)||state.size<520);
      button.hidden=!visible;
      button.classList.toggle('is-selected',current);
      button.setAttribute('aria-pressed',String(current));
      if(visible){
        button.style.left=x+'px';
        button.style.top=(yPx-4)+'px';
        shown.push(rect);
      }
    }
    const point=coordinates.get(selected.id);
    ring.visible=focusActive&&Boolean(point)&&!detailedLandmarks.has(selected.id)&&selected.id!=='r5467507';
    if(ring.visible){
      const radius=selected.id==='w227101621'?17:Math.min(44,Math.max(6,selected.width*.088));
      ring.position.set(point.x,height(point.x,point.z)+1.2,point.z);
      ring.scale.set(radius,radius,1);
    }
  }
  function render(time) {
    frame=0;
    if(tween){
      const t=Math.min(1,(time-tween.start)/tween.duration);
      const a=t*t*(3-2*t);
      for(const k of Object.keys(state)) state[k]=tween.from[k]+(tween.to[k]-tween.from[k])*a;
      if(t>=1) tween=null;
    }
    cameraConfig();
    updateUI();
    renderer.render(scene,camera);
    if(tween) requestDraw();
  }
  function requestDraw(){if(!frame) frame=requestAnimationFrame(render);}
  function go(values,duration=650){
    if(preferReduced||duration===0){
      tween=null;
      Object.assign(state,values);
    } else {
      tween={from:{...state},to:{...state,...values},start:performance.now(),duration};
    }
    requestDraw();
  }
  function updateViewButtons() {
    for(const button of root.querySelectorAll('[data-view]')){
      const pressed=button.dataset.view===view;
      button.setAttribute('aria-pressed',String(pressed));
      button.classList.toggle('btn-primary',pressed);
    }
    help.textContent=view==='top'?ui.helpTop:matchMedia('(pointer: coarse)').matches?ui.helpTouch:ui.helpMouse;
  }
  function showOverview(){
    overview=true;
    focusActive=false;
    const angle=view==='top'?bird:orbit;
    go({x:board.x,y:76,z:board.z,size:pageFit(angle),...angle});
  }
  navigate=place=>{
    const point=coordinates.get(place.id);
    if(!point) return;
    overview=false;
    focusActive=true;
    const grade=height(point.x,point.z);
    const angle=view==='top'?bird:(closeAngles[place.id]??{az:.54,el:.72});
    const size=place.width*Math.max(1,.92*heightPx/widthPx);
    if(place.id===zhihuiId){
      // Label the tower but frame the whole 90 m base. The standard 6 m
      // focal height crops the crown of this taller building.
      const [x,z]=zhihuiCentre;
      go({x,y:zhihui.level+26,z,size,...angle},920);
    } else {
      go({x:point.x,y:grade+(byId.has(place.id)?6:0),z:point.z,size,...angle},920);
    }
  };

  let focusedOnLoad=false;
  const resize=new ResizeObserver(()=>{
    widthPx=map.clientWidth;
    heightPx=map.clientHeight;
    renderer.setSize(Math.max(1,widthPx),Math.max(1,heightPx),false);
    busLayer?.setResolution(Math.max(1,widthPx),Math.max(1,heightPx));
    if(requestedPlace&&!focusedOnLoad){
      focusedOnLoad=true;
      const point=coordinates.get(requestedPlace.id);
      if(point) navigate(requestedPlace);
    }
    // ?view=x,z,size[,azimuth,elevation] opens a camera position in scene metres.
    if(requestedView&&!focusedOnLoad){
      focusedOnLoad=true;
      const [x,z,size,az=orbit.az,el=orbit.el]=requestedView;
      overview=false;
      go({x,z,y:height(x,z),size,az,el},0);
    }
    if(overview) {
      if(tween){tween.to.size=pageFit(view==='top'?bird:orbit);}
      else {state.size=pageFit(view==='top'?bird:orbit);}
    }
    canvas.style.width='100%';
    canvas.style.height='100%';
    requestDraw();
  });
  resize.observe(map);

  function zoom(multiplier){
    overview=false;
    const size=clamp((tween?.to.size??state.size)*multiplier,52,Math.max(3300,pageFit(view==='top'?bird:orbit)*1.25));
    go({size},150);
  }
  function pan(dx,dy,parameters=state){
    const unit=parameters.size/heightPx;
    const c=Math.cos(state.az),s=Math.sin(state.az);
    const longitudinal=dy*unit/Math.max(.27,Math.sin(state.el));
    parameters.x=clamp(parameters.x-dx*unit*c-longitudinal*s,-1450,1120);
    parameters.z=clamp(parameters.z+dx*unit*s-longitudinal*c,-780,790);
  }
  function resetView(next){
    view=next;
    updateViewButtons();
    if(overview) showOverview();
    else{
      const angle=next==='top'?bird:orbit;
      go(angle,520);
    }
  }
  for(const button of mapButtons) button.addEventListener('click',()=>{
    switch(button.dataset.action){
      case 'in': zoom(.71); break;
      case 'out': zoom(1.41); break;
      case 'home': showOverview(); break;
      case 'focus': navigate(selected); break;
      case 'fullscreen': toggleFullscreen(); break;
      case 'bus': setBus(!busOn); if(busOn) showOverview(); break;
      default: resetView(button.dataset.view);
    }
  });
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    zoom(Math.exp(clamp(event.deltaY*(event.deltaMode===1?15:1),-180,180)*.0023));
  },{passive:false});

  let moved=false;
  canvas.addEventListener('pointerdown',event=>{
    if(active.size===0) moved=false;
    if(event.button!==0&&event.button!==1&&event.button!==2) return;
    active.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,button:event.button});
    canvas.setPointerCapture(event.pointerId);
    if(active.size>1)moved=true;
  });
  canvas.addEventListener('pointermove',event=>{
    const previous=active.get(event.pointerId);
    if(!previous) return;
    const x=event.clientX,y=event.clientY;
    const dx=x-previous.x,dy=y-previous.y;
    if(Math.hypot(x-previous.startX,y-previous.startY)>4) moved=true;
    if(moved){
      tween=null;
      overview=false;
      if(active.size===2){
        const other=[...active.entries()].find(([id])=>id!==event.pointerId)[1];
        const oldDistance=Math.hypot(previous.x-other.x,previous.y-other.y);
        const distance=Math.hypot(x-other.x,y-other.y);
        if(distance>7&&oldDistance>7) state.size=clamp(state.size*oldDistance/distance,52,Math.max(3300,pageFit(view==='top'?bird:orbit)*1.25));
        pan(dx/2,dy/2);
      }else if(view==='top'||previous.button!==0||event.shiftKey){
        pan(dx,dy);
      }else{
        state.az-=dx*.008;
        state.az=Math.atan2(Math.sin(state.az),Math.cos(state.az));
        state.el=clamp(state.el+dy*.006,.22,Math.PI/2-.016);
      }
      requestDraw();
    }
    previous.x=x;previous.y=y;
  });
  function endPointer(event) {
    const wasActive=active.delete(event.pointerId);
    if(!wasActive||event.type!=='pointerup'||moved||event.button!==0) return;
    const bounds=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2*(event.clientX-bounds.left)/bounds.width-1,1-2*(event.clientY-bounds.top)/bounds.height),camera);
    const hit=ray.intersectObjects(hits,false)[0];
    const place=hit&&places.find(p=>p.id===hit.object.userData.osm);
    if(place) choose(place);
  }
  canvas.addEventListener('pointerup',endPointer);
  canvas.addEventListener('lostpointercapture',endPointer);
  canvas.addEventListener('pointercancel',endPointer);
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    el('.thu-error').hidden=false;
    mapButtons.forEach(button=>button.disabled=true);
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    mapButtons.forEach(button=>button.disabled=false);
    el('.thu-error').hidden=true;
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
  });

  updateViewButtons();
  // ?bus=1 opens with the campus shuttle shown.
  if(query.get('bus')==='1') setBus(true);
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  root.dataset.ready='true';
  requestDraw();

  // Swap in the detailed library model once it has downloaded; the hand-built one
  // stays if it cannot be loaded. Browsers do not fetch files for a page opened from
  // disk, so there the hand-built library is kept without trying.
  const libraryUrl=new URL((root.dataset.assetBase??'')+libraryModelPath,document.baseURI).href;
  const libraryModel=location.protocol==='file:'?Promise.reject(new Error('page opened from disk')):loadLibraryModel(libraryUrl,height);
  libraryModel.then(model=>{
    const old=detailedGroups.get(libraryId);
    if(old){
      old.group.removeFromParent();
      for(const mesh of old.pickables){
        const index=hits.indexOf(mesh);
        if(index>=0) hits.splice(index,1);
      }
    }
    const covered=[];
    scene.traverse(object=>{if(libraryCovers.includes(object.userData.osm)) covered.push(object);});
    for(const object of covered){
      object.removeFromParent();
      object.traverse(mesh=>{
        const index=hits.indexOf(mesh);
        if(index>=0) hits.splice(index,1);
      });
    }
    scene.add(model.group);
    hits.push(...model.pickables);
    const marker=markers.find(m=>m.place.id===libraryId);
    if(marker) marker.y=model.top+2.5;
    renderer.shadowMap.needsUpdate=true;
    requestDraw();
    root.dataset.library='loaded';
  }).catch(error=>{
    if(location.protocol!=='file:') console.warn('Library model not loaded:',error);
    root.dataset.library='failed';
  });
}
openData().then(init).catch(error=>{
  console.error(error);
  el('.thu-error').hidden=false;
  mapButtons.forEach(button=>button.disabled=true);
  root.dataset.ready='error';
});
