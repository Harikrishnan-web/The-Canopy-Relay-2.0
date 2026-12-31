import {setupBatch} from './batch.js';
import {$,cloud,workspace} from './ui.js';
import {rackArt} from './art.js';
import {bedCount,plantCount,plantsInVertical,equalPlantsPerBed,bedLayoutDimensions} from './model.js';
$('loginArt').innerHTML=rackArt();
const msg=text=>{$('notice').textContent=text;};
const validSize = n => Number.isSafeInteger(n) && n > 0;

// Keep the number of inputs on screen small even for very tall farms.
function layoutEditor(form) {
  const pageSize=12;
  form.querySelector('.layout-settings').append($('layoutFields').content.cloneNode(true));
  const {verticals,plantsPerBed,bedsPerVertical,countMode}=form.elements;
  const uniformTotal=form.querySelector('.layout-total');
  const grid=form.querySelector('.vertical-counts');
  const pages=form.querySelector('.count-pages');
  const previous=pages.querySelector('[data-page="-1"]'),next=pages.querySelector('[data-page="1"]');
  let start=1,draft={},bedDraft={},sharedDefault,sharedBeds,legacyDefault,legacyOverrides={};
  const legacyNotice=old=>old?`Previous layout: ${old.total} plants across ${old.beds} beds. Enter plants per bed to make every bed equal.`:'';
  function uniformPreview(){
    const b=bedsPerVertical.valueAsNumber,p=plantsPerBed.valueAsNumber,v=verticals.valueAsNumber;
    const count=plantsInVertical(b,p);
    if(count!==null){
      const total=v*count;
      uniformTotal.textContent=`${count.toLocaleString()} plants per vertical`+
        (validSize(v)?validSize(total)?` · ${total.toLocaleString()} total plants`:' · Farm total exceeds numeric precision.':'');
    }else uniformTotal.textContent=legacyNotice(legacyDefault)||'Total plants = beds × plants per bed.';
    uniformTotal.hidden=countMode.value!=='uniform';
  }
  function draw(){
    const individual=countMode.value==='individual';
    const size=individual&&validSize(verticals.valueAsNumber)?verticals.valueAsNumber:0;
    bedsPerVertical.disabled=bedsPerVertical.parentElement.hidden=individual;
    plantsPerBed.disabled=plantsPerBed.parentElement.hidden=individual;
    uniformPreview();
    grid.hidden=!size;
    grid.replaceChildren();
    if(start>size)start=1;
    const end=Math.min(size,start+pageSize-1);
    for(let v=start;v<=end;v++){
      const row=document.createElement('fieldset'),title=document.createElement('legend');
      title.textContent='Vertical '+v;row.append(title);
      function input(key,text,state,fallback){
        const label=document.createElement('label');label.textContent=text;
        const field=document.createElement('input');
        field.type='number';field.inputMode='numeric';field.min='1';field.step='1';field.required=true;
        field.name=key+'-'+v;field.value=state[v]??fallback??'';
        field.oninput=()=>{state[v]=field.value;preview();};
        label.append(field);row.append(label);return field;
      }
      const beds=input('beds','Beds',bedDraft,sharedBeds);
      const plants=input('plants','Plants per bed',draft,sharedDefault);
      const hint=document.createElement('small');hint.setAttribute('aria-live','polite');
      function preview(){
        const count=plantsInVertical(beds.valueAsNumber,plants.valueAsNumber);
        const legacy=Object.hasOwn(legacyOverrides,v)?legacyOverrides[v]:legacyDefault;
        hint.textContent=count===null?legacyNotice(legacy):`${count.toLocaleString()} plants in this vertical`;
      }
      preview();row.append(hint);grid.append(row);
    }
    pages.hidden=size<=pageSize;
    pages.querySelector('output').textContent=start+'–'+end+' of '+size;
    previous.disabled=start===1;next.disabled=end===size;
  }
  previous.onclick=()=>{start-=pageSize;draw();};next.onclick=()=>{start+=pageSize;draw();};
  verticals.oninput=draw;
  bedsPerVertical.oninput=plantsPerBed.oninput=uniformPreview;
  countMode.onchange=()=>{
    if(countMode.value==='individual'){
      sharedDefault=plantsPerBed.valueAsNumber;sharedBeds=bedsPerVertical.valueAsNumber;
    }
    draw();
  };
  function load(farm){
    start=1;draft={};bedDraft={};legacyOverrides={};
    sharedBeds=farm?.bedsPerVertical??1;
    sharedDefault=equalPlantsPerBed(farm?.perVertical,sharedBeds)??'';
    legacyDefault=farm&&sharedDefault===''?{total:farm.perVertical,beds:sharedBeds}:null;
    for(const v of new Set([...Object.keys(farm?.counts||{}),...Object.keys(farm?.bedCounts||{})])){
      if(!validSize(Number(v))||Number(v)>farm.verticals)continue;
      const b=bedCount(farm,v),total=plantCount(farm,v),p=equalPlantsPerBed(total,b);
      bedDraft[v]=b;draft[v]=p??'';legacyOverrides[v]=p===null?{total,beds:b}:null;
    }
    bedsPerVertical.value=sharedBeds;plantsPerBed.value=sharedDefault;verticals.value=farm?.verticals??'';
    countMode.value=farm&&!farm.counts&&!farm.bedCounts?'uniform':'individual';
    draw();
  }
  function values(){
    const individual=countMode.value==='individual';
    try {
      return bedLayoutDimensions({verticals:verticals.valueAsNumber,individual,
        beds:individual?Number(sharedBeds):bedsPerVertical.valueAsNumber,
        perBed:individual?Number(sharedDefault):plantsPerBed.valueAsNumber,
        bedOverrides:bedDraft,plantOverrides:draft});
    }catch(error){
      if(individual&&error.vertical){
        start=Math.floor((error.vertical-1)/pageSize)*pageSize+1;draw();
        form.elements[error.field+'-'+error.vertical]?.focus();
      }
      throw error;
    }
  }
  load();return {load,values};
}

const editors = {create: layoutEditor($('create')), resize: layoutEditor($('resize'))};
let denied=false;
let service,version=0,unwatch=()=>{},stopPending=()=>{},shownLayout='';
let currentFarm;
const batch=setupBatch($('resize'),()=>service,()=>currentFarm?[currentFarm]:[],true);
const ws=workspace({admin:true,onRender(f){
 currentFarm=f?.schema===2?f:null;batch.refresh();
 $('deleteArea').hidden=!f;
 if(f)$('removeTitle').textContent='Delete '+f.name+'?';
 if($('deleteArea').dataset.farm!==f?.id){$('deleteArea').open=false;$('removeFarm').reset();$('deleteArea').dataset.farm=f?.id||'';}
 $('resize').hidden=f?.schema!==2;
 const signature=f?JSON.stringify([f.id,f.verticals,f.perVertical,f.counts,f.bedsPerVertical,f.bedCounts]):'';
 if(f?.schema===2&&shownLayout!==signature)editors.resize.load(f);
 shownLayout=signature;
},onError:e=>msg(e.message)});
$('login').onsubmit=async e=>{
 e.preventDefault();const form=e.target,btn=form.querySelector('button');btn.disabled=true;
 try{await (await cloud).login(form.email.value.trim(),form.password.value);form.reset();}catch(err){msg(err.message);}finally{btn.disabled=false;}
};
$('logout').onclick=()=>service.logout().catch(e=>msg(e.message));
cloud.then(c=>{
 service=c;c.userChanges(async user=>{
 const ticket=++version;ws.stop();unwatch();stopPending();$('controls').hidden=true;$('toggle').disabled=true;
 const signed=!!user&&!user.isAnonymous;$('login').hidden=signed;$('logout').hidden=!signed;
 if(!signed){msg(denied?'This account has no administrator access.':'Enter your administrator email and password.');denied=false;return;}
 try{const allowed=await c.isAdmin(user);if(ticket!==version)return;
 if(!allowed){denied=true;await c.logout();return;}
 $('controls').hidden=false;msg('Signed in as farm administrator.');await ws.start();if(ticket!==version)return;
 stopPending=c.pendingDeletions(items=>{
   $('pendingRemovals').replaceChildren(...items.map(f=>{
     const b=document.createElement('button');b.textContent='Finish removing '+f.name;
     b.onclick=async()=>{b.disabled=true;try{await c.finishRemoval(f.id);}catch(err){msg(err.message);b.disabled=false;}};
     return b;
   }));
 },e=>msg(e.message));
 unwatch=c.toggleChanges(value=>{$('toggle').checked=value;$('toggle').disabled=false;},err=>msg(err.message));
 }catch(err){msg(err.message);}
 });
}).catch(e=>msg('Firebase connection failed. '+e.message));
$('toggle').onchange=async e=>{
 const box=e.target,value=box.checked;box.disabled=true;
 try{await service.toggle(value);msg(value?'Public scanner enabled.':'Public scanner disabled.');}
 catch(err){box.checked=!value;msg(err.message);}finally{box.disabled=false;}
};
for (const [id,editor] of Object.entries(editors)) {
  $(id).onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const dimensions = editor.values();
      if (id === 'create') {
        const name = form.elements.namedItem('name').value.trim();
        if (!name) throw Error('Enter a farm name.');
        const ref = await service.createFarm(name, form.elements.location.value.trim(), dimensions);
        form.reset();
        editor.load();
        ws.select(ref.id);
        msg('Registered ' + name + '.');
      } else {
        await service.resize(ws.farm.id, dimensions);
        msg('Farm layout updated.');
      }
    } catch (err) {
      msg(err.message);
    } finally {
      button.disabled = false;
    }
  };
}
$('removeFarm').onsubmit=async e=>{
 e.preventDefault();
 const f=ws.farm,form=e.currentTarget;
 if(!f||!confirm('Permanently delete '+f.name+' and all its plant readings?'))return;
 const password=form.elements.password.value,button=form.querySelector('button');
 form.reset();button.disabled=true;
 try{await service.removeFarm(f.id,password);msg('Deleted '+f.name+'.');}
 catch(err){msg(err.code==='auth/invalid-credential'?'Incorrect administrator password.':err.message);}
 finally{button.disabled=false;}
};
