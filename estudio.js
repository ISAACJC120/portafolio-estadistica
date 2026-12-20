// Isla de vóxeles con cámara orbital ortográfica y selección por píxel.
export function dibujar(canvas){
  const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height,N=88;
  let seed=1451;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pick=list=>list[Math.floor(rand()*list.length)];
  const initial=Math.PI/4,baseTilt=Math.PI/6,center=N/2;
  let angle=initial,tilt=baseTilt;
  const camera={};
  function project(x,z,h=0){
    const {ux,uz,vx,vz,rise}=camera;
    return [W/2+ux*(x-center)+uz*(z-center),H/2+vx*(x-center)+vz*(z-center)-rise*(h-14)];
  }
  const path=(points,color,width=.7)=>{
    g.beginPath();for(const p of points)g.lineTo(...project(...p));
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  };
  function glow(x,y,r,hex){
    const gradient=g.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,hex+'af');gradient.addColorStop(.4,hex+'40');gradient.addColorStop(1,hex+'00');
    g.fillStyle=gradient;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function backdrop(){
    g.clearRect(0,0,W,H);
    for(let a=-32;a<=120;a+=8){
      path([[a,-36],[a,124]],'#57e8ff33');path([[-36,a],[124,a]],'#57e8ff33');
    }
    g.globalCompositeOperation='destination-in';
    const fade=g.createRadialGradient(214,237,128,214,237,210);
    fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
    g.fillStyle=fade;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
    // Solo se ven los dos paneles del fondo. El texto siempre se lee desde el frente.
    for(const axis of [0,1]){
      const {vx,vz,ux,uz,rise}=camera;
      const fixed=(axis?vz:vx)>0?0:N;
      const dx=axis?ux:uz,dy=axis?vx:vz;
      const a=Math.abs(dx);
      if(a<.16)continue;
      const p=(u,h)=>{
        const b=dx>0?u:N-u;
        return axis?[b,fixed,h]:[fixed,b,h];
      };
      const left=dx*dy<0;
      g.save();g.globalAlpha=Math.min(1,a/.9);
      g.beginPath();for(const point of [p(0,0),p(0,44),p(N,44),p(N,0)])g.lineTo(...project(...point));
      g.fillStyle=left?'#1b2d59e8':'#213663e8';g.fill();
      for(let i=0;i<=88;i+=4){
        path([p(i,0),p(i,44)],i%88?'#85dfff21':'#77edff99',i%88 ? .5:1);
        if(i<=44)path([p(0,i),p(88,i)],i===44?'#77edff99':'#85dfff21',i===44?1.2:.5);
      }
      if(!left){
        const line=[];
        for(let i=0;i<=68;i+=2)line.push(p(i+7,25+7*Math.exp(-((i-34)**2)/142)));
        path(line,'#7df8ff',1.6);
      }
      g.translate(...project(...p(0,44)));
      g.transform(a/2,Math.sign(dx)*dy/2,0,rise/3,0,0);
      g.fillStyle='#a1faff';g.shadowColor='#24dfff';g.shadowBlur=4;
      g.font='bold '+(left?21:16)+'px Consolas, monospace';
      if(left){g.fillText('ISAAC',13,28);g.fillText('CHÁVEZ',13,52)}
      else g.fillText('ESTADÍSTICA',12,22);
      g.restore();
    }
    for(const [x,y,c] of stars){g.fillStyle=c;g.fillRect(x,y,1,1)}
  }
  const stars=[];
  for(let i=0;i<72;i++){
    const x=Math.floor(rand()*W),y=Math.floor(rand()*H*.65);
    if(y<14+Math.abs(x-214)*.5-6)stars.push([x,y,pick(['#a5e8ff','#8485be','#ffe5a0'])]);
  }
  // Objetos y destinos. El terreno no captura clics.
  const links=[null,...canvas.parentElement.querySelectorAll('.scene-link')];
  const parts=['','Portafolio ↗','Documentos ↗','Laboratorio ↗','Árbol dorado','Cerezo',
    'Escritorio','Taza','Silla','Farol','Farol','Farol','Sendero','Teclado','Ratón'];
  let part=0;
  const pitch=112,layer=pitch*pitch,world=new Uint32Array(layer*66);
  const index=(x,z,h)=>x+12+(z+12)*pitch+(h+12)*layer;
  const owner=new Uint8Array(world.length);
  const cell=(x,z,h,c)=>{const i=index(x,z,h);world[i]=c;owner[i]=part};
  function box(x,z,h,w,d,t,c){
    for(let j=h;j<h+t;j++)for(let b=z;b<z+d;b++)for(let a=x;a<x+w;a++)
      cell(a,b,j,Array.isArray(c)?pick(c):c);
  }
  const grass=[0x4d9a51,0x52954b,0x42834a,0x4a8c51,0x609c50,0x378157];
  const dirt=[0x6c4547,0x784942,0x604046,0x734b47,0x684043,0x764e42];
  box(0,0,-11,N,N,11,0x493544);
  for(let i=0;i<N;i++)for(let y=-11;y<=-1;y++)for(const [x,z] of [[87,i],[i,87],[0,i],[i,0]]){
    cell(x,z,y,y>-3&&rand()>.18?pick(grass):rand()<.04?pick([0xa07f7c,0x474059,0xaf735d]):pick(dirt));
  }
  box(0,0,0,N,N,1,grass);
  for(let i=0;i<950;i++){
    const x=Math.floor(rand()*N),z=Math.floor(rand()*N);
    const c=rand()<.12?pick([0xffb728,0xff7e9c,0xfff1ca,0xbf90ff]):pick(grass);
    cell(x,z,1,c);
    if(rand()<.08){cell(x,z,1,0x306035);cell(x,z,2,c)}
  }
  part=12;
  const rock=[0x9891a1,0xb0a5a3,0xa39ba1,0x8c8b9b];
  for(let i=0;i<6;i++){
    const x=40+i%2*2,z=45+7*i;
    box(x,z,1,10,5,1,rock);box(x+1,z-1,1,8,7,1,rock);
  }
  const bark=[0x663834,0x7b4837,0x5e3536];
  function tree(x,z,h,leaves){
    box(x-3,z-3,1,7,7,4,bark);box(x-2,z-2,3,5,5,h,bark);
    for(const [dx,dz,y] of [[-6,1,-4],[4,6,-3],[4,-4,1],[0,0,6]]){
      box(x+Math.min(dx,0),z+Math.min(dz,0),h+y-7,Math.abs(dx)+2,Math.abs(dz)+2,3,bark);
      box(x+dx,z+dz,h+y-7,3,3,8,bark);
      for(let a=-8;a<=8;a++)for(let b=-8;b<=8;b++){
        const edge=Math.max(Math.abs(a),Math.abs(b)),dist=Math.hypot(a,b);
        if(dist>10+rand()||edge===8&&rand()<.14)continue;
        const height=5-Math.max(0,Math.floor((dist-4)*.7));
        for(let k=-height;k<=height;k++)cell(x+dx+a,z+dz+b,h+y+k,pick(leaves));
        if(rand()<.18)cell(x+dx+a,z+dz+b,h+y+height+1,pick(leaves));
      }
    }
  }
  part=4;
  tree(14,23,29,[0xffae29,0xf79021,0xf59b20,0xf67721,0xffba35,0xff9024]);
  part=5;
  tree(71,13,27,[0xe375ba,0xfc8ac1,0xfd9acd,0xff92c4,0xe178bb,0xffadcb]);
  // Madera, monitor, teclado, taza y silla.
  const oak=0xa55e36,edge=0x693743,ink=0x242342,white=0xfff6d9,light=0x69fafa;
  part=6;
  for(const x of [27,59])for(const z of [20,36])box(x,z,1,3,3,13,edge);
  box(25,19,13,39,21,2,oak);
  for(let z=19;z<40;z++)box(25,z,15,39,1,1,z%5===0?0xb4673d:pick([0xeea766,0xe39a5a,0xe89b52]));
  part=2;
  box(40,24,16,10,5,1,ink);box(44,25,17,3,2,4,ink);
  box(32,24,20,26,3,17,0x4b496c);box(32,27,20,26,1,17,ink);
  // La parte posterior del monitor también es visible al girar.
  for(let i=0;i<9;i++)box(36+2*i,23,22,1,1,2,ink);
  for(let i=0;i<3;i++)box(41+3*i,23,27,2,1,3+i*2,[0x54f2f6,0xa67afa,0xff79bf][i]);
  box(33,28,22,24,1,14,0x12345a);
  box(34,29,34,13,1,1,light);
  for(let i=0;i<6;i++)box(35+3*i,29,23,2,1,[3,6,9,7,5,2][i],i%2?0x88f8ff:0x72afff);
  part=13;
  box(36,32,16,17,5,1,ink);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)cell(37+i*2,33+j*2,17,0xbcd4fd);
  part=14;
  box(55,33,16,3,4,1,0xd4dbef);
  part=7;
  box(28,32,16,4,4,5,white);box(29,33,21,2,2,1,0x4c2626);
  box(27,33,17,1,2,3,white);
  part=8;
  for(const a of [36,47])for(const b of [43,53])box(a,b,1,2,2,7,ink);
  box(35,42,7,15,14,2,edge);box(35,42,9,15,14,2,0x536de2);box(35,54,9,15,2,11,0x384686);
  box(36,55,10,13,2,9,0x536de2);
  // Libros apilados y gráfico de frecuencias.
  part=1;
  for(let i=0;i<3;i++){
    const x=10+i%2*2,z=52-i%2*2,y=2+i*5,c=[0x3357bb,0xe75156,0xf7b73f][i];
    box(x,z,y,22,14,5,c);box(x+1,z+1,y+1,21,13,3,white);box(x+1,z+13,y,21,1,5,c);
    for(const a of [3,18])box(x+a,z+14,y,1,1,5,0xffde82);
  }
  box(14,56,17,12,3,1,0xffe888);box(14,61,17,8,1,1,oak);
  part=3;
  box(57,41,1,27,12,2,ink);box(58,42,3,25,10,1,0x99a4d2);
  for(let i=0;i<4;i++)box(59+6*i,43,4,5,8,[6,11,16,21][i],[0x54f2f6,0x598bfa,0xa67afa,0xff79bf][i]);
  const lamps=[[6,72],[76,71],[24,17]];
  part=8;
  for(const [x,z] of lamps){
    part++;
    box(x-2,z-2,1,6,6,2,ink);box(x-1,z-1,3,4,4,7,0xffdd72);
    box(x-2,z-2,10,6,6,1,ink);box(x,z,11,2,2,1,edge);
  }
  // Luz direccional, sombras proyectadas y oclusión en las esquinas.
  const sprite=document.createElement('canvas');sprite.width=W;sprite.height=H;
  const ctx=sprite.getContext('2d'),img=ctx.createImageData(W,H),pixels=new Uint32Array(img.data.buffer);
  const byte=v=>Math.min(255,Math.round(v));
  function tint(rgb,k,warm){
    const r=byte((rgb>>16)*k+warm*58),green=byte(((rgb>>8)&255)*k+warm*29),b=byte((rgb&255)*k+11);
    return (255<<24)|(b<<16)|(green<<8)|r;
  }
  // Se calcula una vez la luz de cada cara expuesta. No hay un bucle
  // de renderizado mientras la isla está quieta.
  const exposed=[],offsets=[1,-1,pitch,-pitch,layer];
  for(let h=-11;h<=44;h++)for(let z=-3;z<=88;z++)for(let x=-1;x<=88;x++){
    const i=index(x,z,h),c=world[i];
    if(!c)continue;
    let mask=0;
    for(let j=0;j<5;j++)if(!world[i+offsets[j]])mask|=1<<j;
    if(!mask)continue;
    let k=1,warm=0;
    for(let t=2;t<=42;t+=2){
      if(x<t/2||h+t>44)break;
      if(world[index(x-t/2,z+Math.floor(t/4),h+t)]){k=.63;break}
    }
    if(c===0xffdd72||c===light||(owner[i]===2&&z===29&&h>=23))k=1.6;
    for(const [lx,lz] of lamps)warm+=1/(1+((x-lx)**2+(z-lz)**2+(h-5)**2)/50);
    k+=warm*.35;
    const shade=(world[i+layer+1]||world[i+layer+pitch]) ? .82:1;
    exposed.push({x:x+.5-center,z:z+.5-center,y:13-h,id:owner[i],mask,
      cap:tint(c,k*shade*1.12,warm),sideX:tint(c,k*.58,warm),sideZ:tint(c,k*.82,warm)});
  }
  // Por cuadrante, ordenar desde el fondo. La última superficie en cada
  // píxel da tanto su color como el objeto que recibe el puntero.
  const orders=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const mx=sx>0?1:2,mz=sz>0?4:8;
    orders.push(exposed.filter(b=>b.mask&(16|mx|mz))
      .sort((a,b)=>b.y-a.y||sz*(a.z-b.z)||sx*(a.x-b.x)));
  }
  const ids=new Uint8Array(W*H);
  function render(){
    const s=Math.sin(angle),c=Math.cos(angle),sn=Math.sin(tilt),cs=Math.cos(tilt);
    const scale=Math.min(Math.sqrt(8),178/(62.23*sn+37*cs));
    const ux=scale*c,uz=-scale*s,vx=scale*sn*s,vz=scale*sn*c,rise=scale*cs*1.2;
    Object.assign(camera,{ux,uz,vx,vz,rise});
    const swap=s*c<0,rx=Math.abs(swap?uz:ux),lx=Math.abs(swap?ux:uz);
    const ry=Math.abs(swap?vz:vx),ly=Math.abs(swap?vx:vz);
    const rightSlope=rx>1e-8?ry/rx:0,leftSlope=lx>1e-8?ly/lx:0;
    const order=orders[(s>0?2:0)+(c>0?1:0)];
    pixels.fill(0);ids.fill(0);
    for(const b of order){
      const u=W/2+ux*b.x+uz*b.z-(rx-lx)*.5;
      const v=H/2+vx*b.x+vz*b.z+rise*b.y-(ry+ly)*.5;
      const left=swap?b.sideX:b.sideZ,right=swap?b.sideZ:b.sideX;
      const last=Math.ceil(u+rx-.5);
      for(let x=Math.ceil(u-lx-.5);x<last;x++){
        const dx=x+.5-u,frontLeft=dx<rx-lx;
        const top=v+(dx<0?-dx*leftSlope:dx*rightSlope);
        const bottom=v+(frontLeft?ly+(dx+lx)*rightSlope:ry+(rx-dx)*leftSlope);
        const side=frontLeft?left:right;
        const mid=Math.ceil(bottom-.5),stop=Math.ceil(bottom+rise-.5);
        let y=Math.ceil(top-.5),i=y*W+x;
        for(;y<mid;y++,i+=W){pixels[i]=b.cap;ids[i]=b.id}
        for(;y<stop;y++,i+=W){pixels[i]=side;ids[i]=b.id}
      }
    }
    ctx.putImageData(img,0,0);
    paint(0);
    for(const {point,dot} of sparks){
      const [x,y]=project(...point);
      dot.style.left=x/W*100+'%';dot.style.top=y/H*canvas.clientHeight+'px';
      dot.hidden=!!ids[Math.floor(y)*W+Math.floor(x)];
    }
  }
  const sparks=[[9,45,21],[20,73,7],[67,70,12],[60,22,24],[85,55,15],[37,70,6],[9,28,14],[80,17,20],[22,43,9]].map(point=>{
    const dot=document.createElement('i');dot.className='spark';
    dot.style.setProperty('--delay',-rand()*7+'s');canvas.parentElement.append(dot);return {dot,point};
  });
  const mask=document.createElement('canvas');mask.width=W;mask.height=H;
  const mg=mask.getContext('2d'),overlay=mg.createImageData(W,H),lit=new Uint32Array(overlay.data.buffer);
  const tip=canvas.parentElement.querySelector('.scene-tip');
  let active=0,drag=null,frame=0;
  function paint(id){
    active=id;tip.hidden=true;
    canvas.toggleAttribute('data-link',!!links[id]);
    backdrop();
    g.save();g.shadowBlur=drag?0:16;g.shadowOffsetY=drag?0:10;g.shadowColor='#0104179c';
    g.drawImage(sprite,0,0);g.restore();
    for(const [j,lamp] of lamps.entries()){
      const [x,y]=project(...lamp,6);
      if(ids[Math.floor(y)*W+Math.floor(x)]===9+j)glow(x,y,32,'#ffc449');
    }
    const [mx,my]=project(45,29,29);
    if(camera.vz>0&&ids[Math.floor(my)*W+Math.floor(mx)]===2)glow(mx,my,38,'#4be5ff');
    if(!id)return;
    let min=W,max=0,top=H;
    lit.fill(0);
    for(let i=0;i<ids.length;i++){
      if(ids[i]!==id)continue;
      const x=i%W;
      min=Math.min(min,x);max=Math.max(max,x);top=Math.min(top,Math.floor(i/W));
      const edge=ids[i-1]!==id||ids[i+1]!==id||ids[i-W]!==id||ids[i+W]!==id;
      lit[i]=edge?0xffaff5ff:0x1854caff;
    }
    if(min>max)return;
    mg.putImageData(overlay,0,0);
    g.save();g.globalCompositeOperation='source-over';
    g.shadowColor='#ffaf27';g.shadowBlur=12;g.drawImage(mask,0,0);
    g.globalCompositeOperation='lighter';g.shadowBlur=5;g.drawImage(mask,0,0);g.restore();
    tip.textContent=parts[id];tip.hidden=false;
    const middle=(min+max)/2/W*canvas.clientWidth;
    const pad=tip.offsetWidth/2+4;
    tip.style.left=Math.max(pad,Math.min(canvas.clientWidth-pad,middle))+'px';
    tip.style.top=Math.max(tip.offsetHeight+3,top/H*canvas.clientHeight-9)+'px';
  }
  function pickAt(e){
    const box=canvas.getBoundingClientRect();
    const x=Math.floor((e.clientX-box.left)*W/box.width),y=Math.floor((e.clientY-box.top)*H/box.height);
    return x<0||x>=W||y<0||y>=H?0:ids[y*W+x];
  }
  function hover(id){if(active!==id)paint(id)}
  function schedule(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()});
  }
  const clamp=t=>Math.min(.77,Math.max(.29,t));
  function rotate(delta,vertical=0){
    angle=delta||vertical?angle+delta:initial;
    tilt=delta||vertical?clamp(tilt+vertical):baseTilt;schedule();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,tilt,hit:pickAt(e),moved:false};
    hover(drag.hit);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag){if(e.pointerType!=='touch')hover(pickAt(e));return}
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    drag.moved=true;canvas.classList.add('drag');
    angle=drag.angle-dx*2*Math.PI/canvas.clientWidth;
    tilt=clamp(drag.tilt+dy*1.25/canvas.clientHeight);schedule();
  });
  function finish(e){
    if(!drag||e.pointerId!==drag.id)return;
    const d=drag;drag=null;canvas.classList.remove('drag');
    if(e.type!=='pointerup'||d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>=5){
      schedule();return;
    }
    const id=pickAt(e);
    hover(id);
    if(id===d.hit&&links[id])links[id].click();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,finish);
  canvas.addEventListener('pointerleave',e=>{if(!drag&&e.pointerType!=='touch')hover(0)});
  canvas.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const commands={ArrowLeft:[-.26],ArrowRight:[.26],ArrowUp:[0,.08],ArrowDown:[0,-.08],Home:[0]};
    if(!Object.hasOwn(commands,e.key))return;
    e.preventDefault();e.stopPropagation();rotate(...commands[e.key]);
  });
  for(const b of canvas.parentElement.querySelectorAll('[data-turn]')){
    b.onclick=()=>rotate(Number(b.dataset.turn)*Math.PI/6);
  }
  links.forEach((link,id)=>{
    if(!link)return;
    link.addEventListener('focus',()=>{
      if(!link.matches(':focus-visible'))return;
      if(frame)cancelAnimationFrame(frame);frame=0;
      angle=initial;tilt=baseTilt;render();hover(id);
    });
    link.addEventListener('blur',()=>hover(0));
  });
  new ResizeObserver(()=>{if(canvas.clientWidth)schedule()}).observe(canvas);
  render();
}
