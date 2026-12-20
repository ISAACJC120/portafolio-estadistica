// Diorama isométrico. Cada celda ocupa cuatro píxeles de ancho y tres de alto.
export function dibujar(canvas){
  const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height,N=88;
  let seed=1451;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pick=list=>list[Math.floor(rand()*list.length)];
  const project=(x,z,h=0)=>[214+2*(x-z),149+x+z-3*h];
  const path=(points,color,width=.7)=>{
    g.beginPath();for(const p of points)g.lineTo(...project(...p));
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  };
  function glow(x,y,r,hex){
    const gradient=g.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,hex+'af');gradient.addColorStop(.4,hex+'40');gradient.addColorStop(1,hex+'00');
    g.fillStyle=gradient;g.fillRect(x-r,y-r,r*2,r*2);
  }
  // Retícula de fondo con dos planos de cristal.
  for(let a=-8;a<=128;a+=8){
    path([[a,-14],[a,132]],'#57e8ff33');path([[-14,a],[132,a]],'#57e8ff33');
  }
  g.globalCompositeOperation='destination-in';
  const fade=g.createRadialGradient(214,237,128,214,237,210);
  fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');g.fillStyle=fade;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';
  for(const side of [0,1]){
    const p=(x,h)=>side?[x,0,h]:[0,x,h];
    g.beginPath();for(const a of [p(0,0),p(0,44),p(N,44),p(N,0)])g.lineTo(...project(...a));
    g.fillStyle=side?'#213663e8':'#1b2d59e8';g.fill();
    for(let i=0;i<=88;i+=4){
      path([p(i,0),p(i,44)],i%88?'#85dfff21':'#77edff99',i%88 ? .5:1);
      if(i<=44)path([p(0,i),p(88,i)],i===44?'#77edff99':'#85dfff21',i===44?1.2:.5);
    }
  }
  function sign(str,x,y,slope,size){
    g.save();g.translate(x,y);g.transform(1,slope,0,1,0,0);
    g.fillStyle='#a1faff';g.shadowColor='#24dfff';g.shadowBlur=4;
    g.font='bold '+size+'px Consolas, monospace';g.fillText(str,0,0);g.restore();
  }
  sign('ISAAC',51,119,-.5,21);sign('CHÁVEZ',51,143,-.5,21);
  sign('ESTADÍSTICA',226,45,.5,16);
  const line=[];
  for(let i=0;i<=68;i+=2)line.push([i+7,0,25+7*Math.exp(-((i-34)**2)/142)]);
  path(line,'#7df8ff',1.6);
  for(let i=0;i<72;i++){
    const x=Math.floor(rand()*W),y=Math.floor(rand()*H*.65);
    if(y<14+Math.abs(x-214)*.5-6){g.fillStyle=pick(['#a5e8ff','#8485be','#ffe5a0']);g.fillRect(x,y,1,1)}
  }
  // Matriz de vóxeles. La cámara mira desde las coordenadas positivas de ambos ejes.
  const pitch=112,layer=pitch*pitch,world=new Uint32Array(layer*66);
  const index=(x,z,h)=>x+12+(z+12)*pitch+(h+12)*layer;
  const cell=(x,z,h,c)=>{world[index(x,z,h)]=c};
  function box(x,z,h,w,d,t,c){
    for(let j=h;j<h+t;j++)for(let b=z;b<z+d;b++)for(let a=x;a<x+w;a++)
      cell(a,b,j,Array.isArray(c)?pick(c):c);
  }
  const grass=[0x4d9a51,0x52954b,0x42834a,0x4a8c51,0x609c50,0x378157];
  const dirt=[0x6c4547,0x784942,0x604046,0x734b47,0x684043,0x764e42];
  box(0,0,-11,N,N,11,0x493544);
  for(let i=0;i<N;i++)for(let y=-11;y<=-1;y++)for(const [x,z] of [[87,i],[i,87]]){
    cell(x,z,y,y>-3&&rand()>.18?pick(grass):rand()<.04?pick([0xa07f7c,0x474059,0xaf735d]):pick(dirt));
  }
  box(0,0,0,N,N,1,grass);
  for(let i=0;i<950;i++){
    const x=Math.floor(rand()*N),z=Math.floor(rand()*N);
    const c=rand()<.12?pick([0xffb728,0xff7e9c,0xfff1ca,0xbf90ff]):pick(grass);
    cell(x,z,1,c);
    if(rand()<.08){cell(x,z,1,0x306035);cell(x,z,2,c)}
  }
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
  tree(14,23,29,[0xffae29,0xf79021,0xf59b20,0xf67721,0xffba35,0xff9024]);
  tree(71,13,27,[0xe375ba,0xfc8ac1,0xfd9acd,0xff92c4,0xe178bb,0xffadcb]);
  // Madera, monitor, teclado, taza y silla.
  const oak=0xa55e36,edge=0x693743,ink=0x242342,white=0xfff6d9,light=0x69fafa;
  for(const x of [27,59])for(const z of [20,36])box(x,z,1,3,3,13,edge);
  box(25,19,13,39,21,2,oak);
  for(let z=19;z<40;z++)box(25,z,15,39,1,1,z%5===0?0xb4673d:pick([0xeea766,0xe39a5a,0xe89b52]));
  box(40,24,16,10,5,1,ink);box(44,25,17,3,2,4,ink);
  box(32,24,20,26,3,17,0x4b496c);box(32,27,20,26,1,17,ink);
  box(33,28,22,24,1,14,0x12345a);
  box(34,29,34,13,1,1,light);
  for(let i=0;i<6;i++)box(35+3*i,29,23,2,1,[3,6,9,7,5,2][i],i%2?0x88f8ff:0x72afff);
  box(36,32,16,17,5,1,ink);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)cell(37+i*2,33+j*2,17,0xbcd4fd);
  box(55,33,16,3,4,1,0xd4dbef);box(28,32,16,4,4,5,white);box(29,33,21,2,2,1,0x4c2626);
  box(27,33,17,1,2,3,white);
  for(const a of [36,47])for(const b of [43,53])box(a,b,1,2,2,7,ink);
  box(35,42,7,15,14,2,edge);box(35,42,9,15,14,2,0x536de2);box(35,54,9,15,2,11,0x384686);
  box(36,55,10,13,2,9,0x536de2);
  // Libros apilados y gráfico de frecuencias.
  for(let i=0;i<3;i++){
    const x=10+i%2*2,z=52-i%2*2,y=2+i*5,c=[0x3357bb,0xe75156,0xf7b73f][i];
    box(x,z,y,22,14,5,c);box(x+1,z+1,y+1,21,13,3,white);box(x+1,z+13,y,21,1,5,c);
    for(const a of [3,18])box(x+a,z+14,y,1,1,5,0xffde82);
  }
  box(14,56,17,12,3,1,0xffe888);box(14,61,17,8,1,1,oak);
  box(57,41,1,27,12,2,ink);box(58,42,3,25,10,1,0x99a4d2);
  for(let i=0;i<4;i++)box(59+6*i,43,4,5,8,[6,11,16,21][i],[0x54f2f6,0x598bfa,0xa67afa,0xff79bf][i]);
  const lamps=[[6,72],[76,71],[24,17]];
  for(const [x,z] of lamps){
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
  for(let s=-12;s<190;s++)for(let x=-1;x<=88;x++){
    const z=s-x;if(z< -3||z>88)continue;
    let start=index(x,z,-11);
    for(let h=-11;h<=44;h++,start+=layer){
      const color=world[start];if(!color)continue;
      const top=world[start+layer],a=world[start+1],b=world[start+pitch];
      if(top&&a&&b)continue;
      let k=1;
      for(let t=2;t<=42;t+=2){
        if(x<t/2||h+t>44)break;
        if(world[index(x-t/2,z+Math.floor(t/4),h+t)]){k=.63;break}
      }
      if(color===0xffdd72||color===light||z===29&&h>=23)k=1.6;
      let warm=0;
      for(const [lx,lz] of lamps)warm+=1/(1+((x-lx)**2+(z-lz)**2+(h-5)**2)/50);
      k+=warm*.35;
      const i=(149+s-3*h-3)*W+214+2*(x-z);
      if(!top){
        const shade=(world[start+layer+1]||world[start+layer+pitch]) ? .82:1;
        const cap=tint(color,k*shade*1.12,warm);
        pixels[i-1]=pixels[i]=pixels[i+W-1]=pixels[i+W]=cap;
      }
      if(!b){
        const front=tint(color,k*.81,warm);
        for(let j=1;j<=3;j++){pixels[i+(j+1)*W-1]=front;pixels[i+j*W-2]=front}
      }
      if(!a){
        const side=tint(color,k*.55,warm);
        for(let j=1;j<=3;j++){pixels[i+(j+1)*W]=side;pixels[i+j*W+1]=side}
      }
    }
  }
  ctx.putImageData(img,0,0);
  g.shadowBlur=20;g.shadowOffsetY=12;g.shadowColor='#0104179c';g.drawImage(sprite,0,0);
  g.shadowBlur=g.shadowOffsetY=0;
  for(const [x,z] of lamps)glow(...project(x,z,6),32,'#ffc449');
  glow(...project(45,29,29),42,'#4be5ff');
  for(const [x,z,h] of [[9,45,21],[20,73,7],[67,70,12],[60,22,24],[85,55,15],[37,70,6],[9,28,14],[80,17,20],[22,43,9]]){
    const [u,v]=project(x,z,h),dot=document.createElement('i');dot.className='spark';
    dot.style.cssText='left:'+u/W*100+'%;top:'+v/H*100+'%;--delay:-'+rand()*7+'s';
    canvas.parentElement.append(dot);
  }
}
