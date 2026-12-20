/* Proyección de dos modelos de datos y de una órbita alrededor del teclado. */
// Muestra breve de cadencia al entrar. El ajuste reduce únicamente efectos decorativos.
(() => {
  const root=document.documentElement;
  const low=!!navigator.connection?.saveData||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4;
  root.dataset.quality=low?'eco':'normal';
  if(low||root.dataset.motion==='off')return;
  let n=0,last=0,slow=0;
  function sample(t){
    if(document.hidden||root.dataset.motion==='off')return;
    if(last&&t-last>28)slow++;
    last=t;
    if(++n<55)requestAnimationFrame(sample);
    else if(slow>11)root.dataset.quality='eco';
  }
  requestAnimationFrame(sample);
})();
(() => {
  'use strict';
  const root = document.documentElement;
  const stack = document.querySelector('.device-stack'), device = stack.querySelector('.calculator-device');
  const turner = document.querySelector('.turner');
  let angle=-19, start=null;
  function turn(value){
    angle=Math.max(-57,Math.min(57,value));
    stack.style.setProperty('--y',angle+'deg');
    turner.firstElementChild.disabled=angle===-57;
    turner.lastElementChild.disabled=angle===57;
  }
  turner.hidden=false;
  turner.firstElementChild.onclick=()=>turn(angle-19);
  turner.lastElementChild.onclick=()=>turn(angle+19);
  stack.addEventListener('pointerdown',event=>{
    if(event.target.closest('a,button') || event.button!==0) return;
    stack.setPointerCapture(event.pointerId);
    start={x:event.clientX,angle};
    stack.classList.add('dragging');
  });
  stack.onpointermove=e=>{if(start) turn(start.angle+(e.clientX-start.x)*.48)};
  stack.onlostpointercapture=()=>{start=null;stack.classList.remove('dragging')};

  const read=document.getElementById('reading'), keys=device.querySelector('.number-keys');
  const reset=document.getElementById('reset-calc'), del=document.getElementById('del-calc');
  const operations={'÷':(a,b)=>a/b,'×':(a,b)=>a*b,'−':(a,b)=>a-b,'+':(a,b)=>a+b};
  let buffer='0',saved=null,operation='',fresh=false;
  function press(key){
    if(buffer==='Error') clear();
    if(key==='AC') clear();
    else if(key==='DEL'){buffer=fresh?'0':buffer.slice(0,-1)||'0';fresh=false}
    else if(/^[0-9.]$/.test(key)){
      if(fresh){buffer='0';fresh=false}
      if(buffer.length<11 && !(key==='.' && buffer.includes('.'))) buffer=buffer==='0' && key!=='.'?key:buffer+key;
    }else{
      if(operation && (!fresh || key==='=')){
        const result=operations[operation](saved,Number(buffer));
        buffer=Number.isFinite(result)?String(Number(result.toPrecision(10))):'Error';
      }
      saved=Number(buffer);fresh=true;
      operation=key==='=' || buffer==='Error'?'':key;
    }
    const value=buffer.length>12?Number(buffer).toExponential(4):buffer;
    read.textContent=value.replace('.',',')+(operation && fresh?' '+operation:'');
    read.parentElement.classList.toggle('has-value',read.textContent.length>3);
    read.style.fontSize=read.textContent.length>12?'1.33em':'';
  }
  function clear(){buffer='0';operation='';saved=null;fresh=false}
  reset.hidden=del.hidden=keys.hidden=false;
  reset.onclick=()=>press('AC');del.onclick=()=>press('DEL');
  for(const key of '789÷456×123−0.=+'){
    const button=document.createElement('button');
    button.type='button';button.textContent=key==='.'?',':key;
    button.className=operations[key]?'operator-key':key==='='?'equals-key':'';
    button.onclick=()=>press(key);keys.append(button);
  }
  window.addEventListener('keydown',event=>{
    if(root.dataset.view!=='inicio'||document.querySelector('dialog[open]')||event.ctrlKey||event.metaKey||event.altKey) return;
    const k=({'*':'×','/':'÷','-':'−',',':'.',Backspace:'DEL',Delete:'AC'})[event.key]||event.key;
    if(k==='DEL'||k==='AC'||(k.length===1 && '789÷456×123−0.=+'.includes(k))){event.preventDefault();press(k)}
  });

  const canvas=document.getElementById('cosmos'), ctx=canvas.getContext('2d');
  if(!ctx)return;
  const {sin,cos,PI}=Math, tau=PI*2;
  let w,h,cx,cy,size,light,t=0,frame=0,last=0;
  function polygon(points,fill){
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function ring(x,y,r,yaw){
    ctx.save();ctx.translate(x,y);ctx.rotate(-.38);
    const colors=[['#8ffaff','#24b7fc','#19569e'],['#ffc3da','#f176c8','#982d89'],['#cab4ff','#8c6bff','#43249f']];
    const project=(a,k,z)=>[cos(a)*k*r,(sin(a)*k*.72+z*.29)*r];
    const edges=[0,.32,.57,1], surfaces=[];
    colors.forEach(([a,b,c],i)=>{
      const pts=[],bottom=[],start=yaw+edges[i]*tau+.045,end=yaw+edges[i+1]*tau-.045;
      for(let j=0;j<=50;j++){
        const u=start+(end-start)*j/50;
        pts.push(project(u,1,0));bottom.unshift(project(u,.52,0));
        if(j<50)for(const k of [1,.52]){
          const v=u+(end-start)/50;
          if((k===1)===(sin(u)>0))polygon([project(u,k,0),project(u,k,1),project(v,k,1),project(v,k,0)],c);
        }
      }
      const grad=ctx.createLinearGradient(-r,0,r,r);
      grad.addColorStop(0,a);grad.addColorStop(1,b);
      surfaces.push([pts.concat(bottom),grad]);
    });
    for(const surface of surfaces){polygon(...surface);ctx.strokeStyle='#fff6';ctx.lineWidth=.8;ctx.stroke()}
    ctx.restore();
  }
  function bars(x,y,s,theta){
    ctx.save();ctx.translate(x,y);ctx.rotate(.16);
    const project=([u,v,z])=>[(u*cos(theta)-v*sin(theta))*s,(.43*(u*sin(theta)+v*cos(theta))-z*.9)*s];
    const colors=[['#7b9aff','#4260c3','#c6d3ff'],['#a07bff','#5c3dc2','#d5bdff'],['#e885ef','#9b3eac','#ffc7fb']];
    for(let i=0;i<3;i++){
      const u=i-1.35,d=.69,z=[1.05,1.85,2.9][i], [front,side,top]=colors[i];
      const p=[[u,0,0],[u+d,0,0],[u+d,d,0],[u,d,0],[u,0,z],[u+d,0,z],[u+d,d,z],[u,d,z]].map(project);
      for(const [ids,c] of [[[1,2,6,5],side],[[2,3,7,6],front],[[4,5,6,7],top]])polygon(ids.map(k=>p[k]),c);
    }
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,w,h);
    const narrow=w<=740,alpha=light?.62:1;
    ctx.globalAlpha=alpha;
    for(let j=0;j<(root.dataset.quality==='eco'?55:110);j++){
      const x=((j*237.13)%997)/997*w,y=((j*372.63)%791)/791*h;
      ctx.fillStyle=light?'#4b35934a':'#bdb4ff45';
      ctx.fillRect(x,y,1.6,1.6);
    }
    const spread=Math.min(size*(narrow?1.05:1.2),(w-cx)*.94);
    ctx.save();ctx.translate(cx,cy);
    for(let n=0;n<3;n++){
      ctx.beginPath();ctx.setLineDash(n===1?[3,7]:[]);
      ctx.ellipse(0,0,spread*(1+n*.06),size*(.78-.13*n),-.72+.18*n,0,tau);
      ctx.strokeStyle=light?'#633aaa64':['#a685ff4f','#99dfff6e','#736bff4d'][n];ctx.lineWidth=1;ctx.stroke();
    }
    ctx.restore();
    for(let j=0;j<6;j++){
      const a=j*1.04+.2+t*.065;
      const x=cx+spread*cos(a)*.75+size*.51*sin(a), y=cy-spread*cos(a)*.66+size*.58*sin(a);
      const radius=size*[.025,.012,.019,.032,.014,.022][j];
      const g=ctx.createRadialGradient(x-radius*.35,y-radius*.5,.3,x,y,radius);
      const color=['#61e6ff','#a179ff','#ff74d1'][j%3];
      g.addColorStop(0,'#fff');g.addColorStop(.57,color);g.addColorStop(1,'#4d35b9');
      ctx.shadowColor=color;ctx.shadowBlur=15;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,radius,0,tau);ctx.fill();ctx.shadowBlur=0;
    }
    const margin=Math.min((w-cx)*.72,size*(narrow?.67:.82));
    ring(cx+margin,cy-size*.49+sin(t)*5,size*(narrow?.104:.14),.64+.22*sin(t*.47));
    bars(cx-margin,cy+size*.54+cos(t)*5,size*(narrow?.072:.093),.49+sin(t*.6)*.19);
    const gradient=ctx.createLinearGradient(0,0,w,0);
    gradient.addColorStop(0,'#6361ff00');gradient.addColorStop(.22,'#6567ff36');gradient.addColorStop(.56,'#46caff77');gradient.addColorStop(1,'#b478ff8c');
    ctx.strokeStyle=gradient;ctx.lineWidth=.76;ctx.globalAlpha=alpha*.7;
    for(let row=0;row<22;row+=root.dataset.quality==='eco'?2:1){
      ctx.beginPath();
      for(let i=0;i<=120;i++){
        const x=i/120, y=cy+size*(.69+.009*row+.09*sin(11*x+.07*row+t*.36)-.29*Math.exp(-((x-.94)**2)/.015));
        ctx.lineTo(x*w,y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  function animate(ms){
    if(ms-last>=(root.dataset.quality==='eco'?75:42)){t=ms*.001;draw();last=ms}
    frame=requestAnimationFrame(animate);
  }
  function layout(){
    cancelAnimationFrame(frame);
    if(root.dataset.view!=='inicio'||document.hidden||root.classList.contains('is-booting'))return;
    const bounds=canvas.getBoundingClientRect(), box=stack.getBoundingClientRect(),ratio=Math.min(devicePixelRatio,root.dataset.quality==='eco'?1:1.7);
    w=bounds.width;h=bounds.height;size=stack.offsetWidth;
    if(!size)return;
    cx=box.x+box.width/2-bounds.x;cy=box.y+box.height/2-bounds.y;
    canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
    light=root.dataset.theme==='light';draw();
    if(root.dataset.motion!=='off')frame=requestAnimationFrame(animate);
  }
  new ResizeObserver(layout).observe(canvas);
  new MutationObserver(layout).observe(root,{attributes:true,attributeFilter:['data-theme','data-view','data-motion','data-quality','class']});
  document.addEventListener('visibilitychange',layout);
  layout();
})();

// Carcasa tridimensional. La tapa gráfica queda siempre detrás del teclado accesible.
(() => {
  "use strict";
  const rig=document.querySelector('.device-rig'),face=rig.querySelector('.device-stack');
  const canvas=rig.querySelector('canvas'),ctx=canvas.getContext("2d"),root=document.documentElement;
  if(!ctx||!window.DOMMatrix)return;
  let request=0,until=0;
  const pi=Math.PI;
  function paint(time){
    if(rig.classList.contains("three-ready")){request=0;return}
    request=0;
    if(document.hidden||root.dataset.view!=='inicio'||root.classList.contains('is-booting'))return;
    const w=face.offsetWidth,h=face.offsetHeight,d=w/20;
    if(!w||!h)return;
    const scale=Math.min(devicePixelRatio||1,root.dataset.quality==='eco'?1:2);
    const cw=Math.round(w*1.5*scale),ch=Math.round(h*1.5*scale);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    ctx.setTransform(scale,0,0,scale,cw/2,ch/2);
    ctx.clearRect(-w,-h,2*w,2*h);
    const m=new DOMMatrix(getComputedStyle(face).transform);
    // Proyección con el mismo origen, matriz y distancia focal que la cara CSS.
    function ring(z,inset){
      const points=[];
      for(let c=0;c<4;c++){
        const r=d*(c<2?1.55:2);
        const cx=(c===0||c===3?-1:1)*(w/2-r),cy=(c<2?-1:1)*(h/2-r);
        for(let i=0;i<=10;i++){
          const a=(c+2+i/10)*pi/2;
          const p=m.transformPoint({x:cx+Math.cos(a)*(r-inset*d),y:cy+Math.sin(a)*(r-inset*d),z:z*d});
          const k=1150/(1150-p.z);
          points.push([p.x*k,p.y*k]);
        }
      }
      return points;
    }
    function fill(poly,color){
      ctx.beginPath();
      for(const point of poly)ctx.lineTo(...point);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    // Secciones transversales de la base, junta, banda luminosa y bisel.
    const sections=[[-1.48,.34,'#110e2b'],[-1.39,.13,'#444170'],[-1.26,.04,'#8983c3'],[-1.13,.02,'#1a1739'],[-.97,.02,'#302b5a'],[-.87,.02,'#8272e5'],[-.8,.02,'#211d46'],[-.35,.01,'#34345f'],[-.19,-.025,'#736eae'],[-.09,-.02,'#b0adec'],[0,0,'#615e98']];
    for(const [z,padding,middle] of sections){
      const grad=ctx.createLinearGradient(-w*.36,-h*.5,w*.36,h*.5);
      grad.addColorStop(0,'#a6a5dc');grad.addColorStop(.15,middle);
      grad.addColorStop(.67,z===-.87?'#82faff':middle);grad.addColorStop(1,'#15152c');
      fill(ring(z,padding),grad);
    }
    rig.classList.add('modeled');
    if(time<until)request=requestAnimationFrame(paint);
  }
  function schedule(ms=0){
    until=Math.max(until,performance.now()+ms);
    if(!request)request=requestAnimationFrame(paint);
  }
  new ResizeObserver(()=>schedule()).observe(face);
  new MutationObserver(()=>schedule(face.classList.contains('dragging')||root.dataset.motion==='off'?0:540)).observe(face,{attributes:true,attributeFilter:['style','class']});
  new MutationObserver(()=>schedule()).observe(root,{attributes:true,attributeFilter:['data-view','class']});
  document.addEventListener('visibilitychange',()=>schedule());
  face.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||root.dataset.motion==='off')return;
    const box=face.getBoundingClientRect();
    rig.style.setProperty('--shine-x',100*(event.clientX-box.left)/box.width+'%');
    rig.style.setProperty('--shine-y',100*(event.clientY-box.top)/box.height+'%');
  });
  schedule();
})();

// Núcleo de Jarvis, activo solo cuando el diálogo está abierto.
(() => {
  const dialog=document.getElementById('atlas'),root=document.documentElement;
  const ctx=dialog.querySelector('canvas').getContext('2d');
  if(!ctx)return;
  const points=Array.from({length:420},(_,i)=>{
    const y=(i+.5)/210-1,r=Math.sqrt(1-y*y),a=i*2.399963;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  });
  let frame,last=-100;
  function render(ms){
    if(!dialog.open||document.hidden)return;
    const eco=root.dataset.quality==='eco';
    if(ms-last>=(eco?55:30)){
      const t=ms/1000,c=Math.cos(t*.65),s=Math.sin(t*.65);
      const talk=dialog.classList.contains('speaking')&&root.dataset.motion==='on';
      ctx.clearRect(0,0,336,220);
      const energy=talk?window.energiaJarvis():0;
      const halo=ctx.createRadialGradient(168,110,42,168,110,106);
      halo.addColorStop(0,'#0a163822');halo.addColorStop(.55,'#4ecbff38');halo.addColorStop(1,'#6d43ff00');
      ctx.fillStyle=halo;ctx.fillRect(0,0,336,220);
      for(let ring=0;ring<3;ring++){
        ctx.strokeStyle=['#76faffaa','#c6a0ff99','#fc72c499'][ring];
        ctx.beginPath();ctx.ellipse(168,110,96+energy*9,25+energy*15,t*.28+ring*1.05,0,Math.PI*2);ctx.stroke();
      }
      for(let i=0;i<points.length;i+=eco?2:1){
        const [x,y,z]=points[i];
        const dz=x*s+z*c,r=78+(talk?energy*(12+6*Math.sin(14*t+6*y)):2*Math.sin(3*t+8*y));
        ctx.globalAlpha=.5+dz*.4;ctx.fillStyle=y>.35?'#ff92e4':dz>.25?'#b6fbff':'#afa1ff';
        ctx.beginPath();ctx.arc(168+r*(x*c-z*s),110+r*y,1.8+dz*.95,0,2*Math.PI);ctx.fill();
      }
      ctx.globalAlpha=1;last=ms;
    }
    if(root.dataset.motion==='on')frame=requestAnimationFrame(render);
  }
  function refresh(){cancelAnimationFrame(frame);last=-100;frame=requestAnimationFrame(render)}
  new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']});
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-motion']});
  document.addEventListener('visibilitychange',refresh);
})();
