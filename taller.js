(() => {
  'use strict';
  const $=id=>document.getElementById(id),root=document.documentElement;
  const node=(tag,str)=>{const el=document.createElement(tag);el.textContent=str;return el};
  function journal(){
    if(!window.cuaderno?.length)return;
    const list=$('journal');
    list.parentElement.hidden=false;
    list.replaceChildren();
    for(const e of [...window.cuaderno].reverse()){
      const item=node('button',''),copy=node('span','');
      if(/^[a-f0-9]{12}$/.test(e.portada)){
        const cover=new Image();
        cover.loading='lazy';cover.alt='';cover.src=e.ruta.replace(/\.pdf$/,'.webp')+'?v='+e.portada;
        item.append(cover);
      }
      const title=String(e.titulo).trim();
      copy.append(node('small',[e.categoria,e.unidad?'Unidad '+e.unidad:''].filter(Boolean).join('   /   ')),
        node('strong',title===title.toUpperCase()?title.slice(0,1)+title.slice(1).toLocaleLowerCase('es'):title));
      const description=String(e.reflexion||e.descripcion||'').replace(/^Qué aprendí:\s*/i,'');
      if(description)copy.append(node('span',description));
      item.append(copy,node('b','↗'));
      item.onclick=()=>window.leerDocumento(e.ruta,title,null,e.portada);
      list.append(item);
    }
  }
  document.addEventListener('archivo:listo',journal);
  journal();
  const marker=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return;
    marker.disconnect();
    import('./rough-notation.esm.js').then(({annotate})=>{
      const line=annotate($('motto'),{type:'underline',color:'#ac7cff',strokeWidth:3,
        animate:root.dataset.motion!=='off',iterations:2,padding:3});
      line.show();
    }).catch(()=>{});
  });
  marker.observe($('motto'));

  // Reservar WebGL para la portada, si hay capacidad y la vista sigue activa.
  let loading=false;
  function enhance(){
    if(loading||root.dataset.view!=='inicio'||root.dataset.quality==='eco'||innerWidth<730||
      root.dataset.motion==='off'||root.classList.contains('is-booting')||!window.WebGL2RenderingContext)return;
    loading=true;
    import('./modelo.js?v=71').then(m=>m.iniciar()).catch(()=>{ /* Se mantiene la carcasa ligera. */ });
  }
  new MutationObserver(enhance).observe(root,{attributes:true,attributeFilter:['data-view','data-motion']});
  window.addEventListener('resize',enhance);
  (window.requestIdleCallback||window.setTimeout)(enhance);
})();

(() => {
  'use strict';
  const $=id=>document.getElementById(id),panel=$('experiment');
  const tabs=[...document.querySelectorAll('.experiments button')];
  const fmt=(v,n=1)=>Number(v.toFixed(n)).toLocaleString('es-EC',{maximumFractionDigits:n});
  const pct=v=>fmt(100*v)+' %';
  const motion=()=>document.documentElement.dataset.motion!=='off';
  const plot='<svg id="plot" viewBox="0 0 480 260" role="img"></svg>';
  const slider=(id,title,value,min,max,step=1)=>'<label>'+title+'<output id="'+id+'-value"></output><input id="'+id+'" type="range" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
  const grid=Array.from({length:5},(_,i)=>'<path d="M30 '+(20+i*50)+'h420" stroke="currentColor" opacity=".17"/>').join('');
  function layout(num,title,question,controls,chart){
    panel.innerHTML='<div class="settings"><small>EXPERIMENTO &nbsp; 0'+num+'</small><h3>'+title+'</h3><p>'+question+'</p>'+controls+
      '</div><div class="result-plot">'+chart+'<p id="finding" role="status"></p></div>';
  }
  const history=[[],[]];
  let bias=50;
  function toss(dice){
    const trials=history[+dice],names=dice?['1','2','3','4','5','6']:['Cara','Cruz'];
    const faces=dice?['⚀','⚁','⚂','⚃','⚄','⚅']:['C','+'];
    const angles=dice?['','rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)']:['','rotateY(180deg)'];
    const solid='<div class="prop"><div id="solid" class="'+(dice?'die':'coin')+'">'+faces.map((f,i)=>'<i style="transform:'+angles[i]+' translateZ('+(dice?38:2)+'px)">'+f+'</i>').join('')+'</div></div>';
    layout(dice?2:1,dice?'¿Un dado justo?':'¿Cara o cruz?',dice?'¿Todas las caras salen igual de veces? Compara tus resultados con la probabilidad de 1 entre 6.':'Cambia el peso de la moneda y compara 10 lanzamientos con 1 000. Al cambiar la probabilidad empieza otra serie.',
      (dice?'':slider('bias','Probabilidad de cara',bias,0,100))+
      '<div class="sim-launch">'+[1,10,100,1000].map(n=>'<button>+'+n+'</button>').join('')+'</div><div class="sim-actions"><button id="restart">Reiniciar</button><button id="transfer">Analizar serie ↗</button></div>',
      '<div class="sample">'+solid+'<div><small>LANZAMIENTOS</small><strong id="nt"></strong><span id="last"></span></div></div>'+
      '<div id="observations"></div><small class="legend">▰ Frecuencia observada　┃ Probabilidad teórica</small>');
    function update(animate=false){
      const n=trials.length,last=trials.at(-1)||0;
      $('nt').textContent=fmt(n);$('last').textContent=n?'Último resultado · '+names[last]:'Elige cuántas veces lanzar';
      $('transfer').disabled=!n||n>2000;
      $('restart').disabled=!n;
      const pose=angles[last].replace(/(-?\d+)deg/,(_,a)=>-a+'deg');
      const solid=$('solid');
      solid.style.transform=pose;
      if(animate&&motion()){
        solid.getAnimations().forEach(a=>a.cancel());
        solid.animate([{transform:'rotateY(-360deg) rotateX(-180deg) '+pose},{transform:'rotateY(0deg) rotateX(0deg) '+pose}],{duration:480,easing:'ease-out'});
      }
      const counts=names.map(()=>0);
      for(const i of trials)counts[i]++;
      const p=dice?1/6:bias/100;
      if(!dice)$('bias-value').textContent=pct(p);
      $('observations').innerHTML=names.map((name,i)=>{
        const v=n?counts[i]/n:0,q=i&&!dice?1-p:p;
        return '<div class="observation"><b>'+name+'</b><div><i style="width:'+100*v+'%"></i><em style="left:'+100*q+'%"></em></div><span>'+counts[i]+' · '+pct(v)+'</span></div>';
      }).join('');
      $('finding').textContent=(n?'La frecuencia de '+names[0]+' es '+pct(counts[0]/n)+'. Difiere del valor teórico ('+pct(p)+') en '+fmt(Math.abs(p-counts[0]/n)*100,2)+' puntos porcentuales.':'Con muchos lanzamientos, la frecuencia relativa tiende a acercarse a la probabilidad teórica.')+
        (n>2000?' Reinicia para enviar una serie de hasta 2 000 datos al análisis.':'');
    }
    if(!dice)$('bias').oninput=e=>{bias=+e.target.value;trials.length=0;update()};
    panel.querySelectorAll('.sim-launch button').forEach(btn=>btn.onclick=()=>{
      for(let i=0;i<Number(btn.textContent);i++)trials.push(dice?Math.floor(Math.random()*6):Number(Math.random()>=bias/100));
      update(true);
    });
    $('restart').onclick=()=>{trials.length=0;update()};
    $('transfer').onclick=()=>{
      const field=$('data-input');
      if(field.dataset.edited==='1'&&!confirm('¿Reemplazar los datos del análisis por la serie simulada?'))return;
      $('analyze-tab').click();
      field.value=trials.map(i=>dice?i+1:1-i).join('; ');
      field.dispatchEvent(new Event('input'));field.dataset.edited='0';
      $('stats-form').requestSubmit();field.focus();
    };
    if(!dice)$('transfer').insertAdjacentHTML('afterend','<small>Cara = 1 · Cruz = 0</small>');
    update();
  }
  $('data-input').addEventListener('input',e=>{if(e.isTrusted)e.target.dataset.edited='1'});
  function normal(){
    layout(3,'La curva normal','Desplaza el centro, cambia la dispersión y observa qué proporción queda en la zona sombreada.',
      slider('mu','Media (μ)',50,35,65)+slider('sigma','Desviación (σ)',10,5,15)+slider('factor','Distancia al centro',1,.25,3,.25),plot);
    function update(){
      const m=+$('mu').value,s=+$('sigma').value,k=+$('factor').value;
      const a=m-k*s,b=m+k*s;
      $('mu-value').textContent=m;$('sigma-value').textContent=s;$('factor-value').textContent=fmt(k,2)+' σ';
      const X=x=>30+(x+10)*3.5,Y=x=>220-970/s*Math.exp(-.5*((x-m)/s)**2);
      const path=(a,b)=>Array.from({length:241},(_,i)=>{const x=a+(b-a)*i/240;return (i?'L':'M')+X(x)+' '+Y(x)}).join('');
      $('plot').innerHTML=grid+'<path d="'+path(a,b)+' L'+X(b)+' 220 H'+X(a)+'Z" fill="var(--violet)" opacity=".42"/>'+
        '<path d="'+path(-10,110)+'" stroke="var(--accent-ink)" stroke-width="3" fill="none"/><path d="M'+X(m)+' 220V20" stroke="currentColor" stroke-dasharray="4 4"/>'+
        [0,25,50,75,100].map(x=>'<text x="'+X(x)+'" y="246">'+x+'</text>').join('');
      // Probabilidad central por integración de la densidad normal estándar.
      let area=0;
      for(let i=0;i<500;i++)area+=Math.exp(-.5*((i+.5)*k/500)**2);
      const result='Entre '+fmt(a,2)+' y '+fmt(b,2)+' se concentra aproximadamente el '+pct(2*area*k/500/Math.sqrt(2*Math.PI))+' de la distribución.';
      $('finding').textContent=result;$('plot').setAttribute('aria-label',result);
    }
    panel.querySelectorAll('input').forEach(input=>input.oninput=update);
    update();
  }
  function scatter(){
    const initial=[[1,2],[2,4],[3,2],[4,6],[5,5],[6,7],[7,6],[8,8],[9,9]];
    const pts=initial.map(p=>p.slice());
    layout(4,'¿Se mueven juntos?','Arrastra los puntos o selecciona uno y usa las flechas del teclado. ¿Qué pasa si alejas un solo punto del grupo?',
      '<button id="restore">Restaurar puntos</button><p>La correlación mide la relación lineal entre dos variables. Por sí sola no demuestra causalidad.</p>',plot);
    const svg=$('plot'),X=x=>30+42*x,Y=y=>220-20*y;
    svg.setAttribute('role','group');svg.setAttribute('aria-label','Diagrama de dispersión, ejes de 0 a 10');
    svg.innerHTML=grid+'<clipPath id="bounds"><rect x="30" y="20" width="420" height="200"/></clipPath><path id="regression" stroke="var(--pink)" stroke-width="2" stroke-dasharray="6 4" clip-path="url(#bounds)"/>'+
      [0,5,10].map(i=>'<text x="'+X(i)+'" y="246">'+i+'</text><text x="12" y="'+(Y(i)+5)+'">'+i+'</text>').join('')+
      pts.map(()=>'<circle r="10" tabindex="0" role="button"/>').join('');
    const circles=[...svg.querySelectorAll('circle')];
    function draw(){
      let xx=0,yy=0,xy=0;
      const avg=i=>pts.reduce((s,p)=>s+p[i],0)/pts.length,m=avg(0),n=avg(1);
      pts.forEach(([x,y],i)=>{
        xx+=(x-m)**2;yy+=(y-n)**2;xy+=(x-m)*(y-n);
        const c=circles[i];
        c.setAttribute('cx',X(x));c.setAttribute('cy',Y(y));
        c.setAttribute('aria-label','Punto '+(i+1)+', X '+fmt(x)+', Y '+fmt(y));
      });
      const slope=xx?xy/xx:0,r=xy/Math.sqrt(xx*yy);
      $('regression').setAttribute('d',xx?'M30 '+Y(n-m*slope)+'L450 '+Y(n+(10-m)*slope):'');
      $('finding').textContent=Number.isFinite(r)?'Coeficiente de Pearson · r = '+fmt(r,3)+'. '+(Math.abs(r)<.1?'Casi no hay tendencia lineal.':r>0?'Al aumentar X, Y tiende a aumentar.':'Al aumentar X, Y tiende a disminuir.'):'Correlación indefinida. Una variable no tiene variación.';
    }
    circles.forEach((c,i)=>{
      const move=(x,y)=>{pts[i]=[x,y].map(v=>Math.max(0,Math.min(10,Math.round(v*10)/10)));draw()};
      c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);c.focus()};
      c.onpointermove=e=>{
        if(!c.hasPointerCapture(e.pointerId))return;
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        move((p.x-30)/42,(220-p.y)/20);
      };
      c.onkeydown=e=>{
        const delta={ArrowUp:[0,.5],ArrowDown:[0,-.5],ArrowLeft:[-.5,0],ArrowRight:[.5,0]}[e.key];
        if(delta){e.preventDefault();e.stopPropagation();move(pts[i][0]+delta[0],pts[i][1]+delta[1])}
      };
    });
    $('restore').onclick=()=>{initial.forEach((p,i)=>pts[i]=p.slice());draw()};
    draw();
  }
  tabs.forEach((btn,i)=>btn.onclick=()=>{
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    if(i<2)toss(i===1);else if(i===2)normal();else scatter();
  });
  $('simulation-tab').addEventListener('click',()=>{if(!panel.childElementCount)toss(false)});
})();
