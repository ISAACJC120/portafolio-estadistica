(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const tools=$('ink-tools'),toggle=$('annotate');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const colors=['#174fe0','#cc1249','#14784f','#23212d','#ffcf00'];
  let key='',records=[],stroke=null,mode=0,color=0,previous=null;
  tools.innerHTML='<button>Lápiz</button><button>Resaltar</button><button>Láser</button><select aria-label="Color de tinta">'+
    ['Azul','Rojo','Verde','Negro','Amarillo'].map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+
    '</select><button>Deshacer</button><button>Limpiar página</button><small role="status"></small>';
  const buttons=[...tools.querySelectorAll('button')],palette=tools.querySelector('select'),status=tools.querySelector('small');
  function select(i){
    mode=i;buttons.slice(0,3).forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
    svg.classList.toggle('laser',i===2);palette.disabled=i===2;
    palette.value=i===1?4:color;
  }
  buttons.slice(0,3).forEach((b,i)=>b.onclick=()=>select(i));
  palette.onchange=()=>{if(mode===0)color=+palette.value};
  function refresh(){
    buttons[3].disabled=!records.length&&!previous;buttons[4].disabled=!records.length;
  }
  function save(){
    refresh();
    try{
      if(records.length)localStorage.setItem(key,JSON.stringify(records));else localStorage.removeItem(key);
      status.textContent='Guardado solo en este navegador';
    }catch{status.textContent='Sin almacenamiento. Trazo temporal.'}
  }
  function path(record){
    const p=document.createElementNS(svg.namespaceURI,'path');
    p.setAttribute('fill','none');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');
    p.setAttribute('stroke',colors[record.c]||colors[0]);
    p.setAttribute('stroke-width',record.h?19:3);
    p.setAttribute('opacity',record.h?.4:1);
    p.setAttribute('d','M'+record.p.join(' '));svg.append(p);return p;
  }
  function render(){
    svg.replaceChildren();records.forEach(path);refresh();
  }
  function load(){
    previous=null;records=[];
    status.textContent='Solo en este navegador';
    try{
      const data=JSON.parse(localStorage.getItem(key)||'[]');
      if(Array.isArray(data))records=data.filter(r=>Array.isArray(r?.p)&&r.p.every(Number.isFinite)&&Number.isInteger(r.c));
    }catch{status.textContent='Almacenamiento no disponible'}
    render();
  }
  buttons[3].onclick=()=>{
    if(previous){records=previous;previous=null}else records.pop();
    render();save();
  };
  buttons[4].onclick=()=>{previous=records;records=[];render();save()};
  function set(on){
    tools.hidden=!on;toggle.setAttribute('aria-expanded',String(on));svg.classList.toggle('active',on);
    if(!on)svg.classList.remove('lit');
  }
  toggle.onclick=()=>set(tools.hidden);
  function point(e){
    const rect=svg.getBoundingClientRect();
    return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height].map(n=>Math.round(n*1000));
  }
  svg.onpointerdown=e=>{
    if(stroke||e.button!==0)return;
    svg.setPointerCapture(e.pointerId);
    if(mode===2){svg.onpointermove(e);return}
    const [x,y]=point(e),record={c:+palette.value,h:mode===1,p:[x,y,x+.1,y]};
    stroke={id:e.pointerId,record,el:path(record)};
  };
  svg.onpointermove=e=>{
    if(mode===2){
      const [x,y]=point(e);
      svg.style.setProperty('--lx',x/10+'%');svg.style.setProperty('--ly',y/10+'%');
      svg.classList.add('lit');return;
    }
    if(e.pointerId!==stroke?.id)return;
    const p=stroke.record.p,[x,y]=point(e);
    if(Math.hypot(x-p.at(-2),y-p.at(-1))<1)return;
    p.push(x,y);stroke.el.setAttribute('d','M'+p.join(' '));
  };
  svg.onpointerleave=()=>svg.classList.remove('lit');
  function finish(){
    if(!stroke)return;
    previous=null;records.push(stroke.record);stroke=null;save();
  }
  svg.onlostpointercapture=finish;
  window.addEventListener('storage',e=>{if(key&&key===e.key&&!stroke)load()});
  window.tinta={
    page(url,n,wrap=document.querySelector('.ink-page')){
      finish();wrap.append(svg);
      const next='isaac:ink:'+new URL(url,location.href).href+':'+n;
      if(next!==key){key=next;load()}
    },
    reset(){finish();set(false);key='';svg.replaceChildren();select(0)}
  };
  select(0);
})();
