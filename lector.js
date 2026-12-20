(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const reader=$('reader'), sheet=$('sheet'), canvas=sheet.querySelector('canvas');
  const note=$('sheet-state'), info=$('paper-info'), side=$('paper-assistant'), pages=$('page-no');
  const next=$('next-page'), prev=$('prev-page'), results=$('passages'), hear=$('hear-page');
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  // Guías descriptivas de los mapas manuscritos. Un PDF nuevo cambia la firma de su miniatura.
  const guides={
    c1d4e8a14720:'El mapa distingue la tendencia central de la dispersión. La media se obtiene sumando los datos y dividiendo entre su cantidad. La mediana ocupa el centro de los datos ordenados y la moda es el valor que más se repite. Para 2, 4, 6, 6 y 7, la media es 5, la mediana es 6 y la moda es 6. El rango, la varianza y la desviación estándar describen qué tan separados están los valores. El mapa también distingue datos agrupados y no agrupados.',
    e4b99c63e0e6:'La probabilidad expresa la posibilidad de que ocurra un evento y va de 0 a 1. Se distinguen los enfoques clásico, experimental y subjetivo. En el lanzamiento de un dado, el espacio muestral incluye las seis caras. Obtener un número par corresponde al evento formado por 2, 4 y 6. Si las caras son equiprobables, hay tres resultados favorables entre seis posibles, es decir, un 50 por ciento. El mapa presenta aplicaciones en el clima, la medicina, los deportes y la toma de decisiones.',
    f30e6e3fb535:'El mapa conecta cuatro unidades de estadística aplicada a la educación. La primera organiza los tipos de variables, las medidas de tendencia central, de posición y de dispersión. La segunda incluye las tablas de frecuencias y las representaciones gráficas como barras, líneas, histogramas y diagramas de dispersión. La tercera aborda población, muestra y muestreo. La cuarta trata la estadística inferencial y las pruebas de hipótesis.'
  };
  let active,version=0,delay,ocrLib;
  const valid=d=>d===active&&reader.open;
  const actions=['extract','summary','scan'].map($).concat($('paper-query').querySelector('button'));
  function controls(d){
    const ready=!!d.pdf;
    $('annotate').disabled=!ready;
    $('present').hidden=!ready;
    if(ready)$('present').href='./exponer.html?'+new URLSearchParams({pdf:d.url,pagina:d.num});
    pages.value=d.num;pages.max=d.pdf?.numPages||1;pages.disabled=!ready;
    $('page-total').textContent='/ '+(d.pdf?.numPages||'…');
    next.disabled=!ready||d.num===d.pdf.numPages;prev.disabled=!ready||d.num===1;
    $('fit').textContent=d.zoom===1?'Ajustar':Math.round(100*d.zoom)+' %';
    $('smaller').disabled=!ready||d.zoom<=.5;$('bigger').disabled=!ready||d.zoom>=4;
    actions.forEach(b=>b.disabled=!ready||!!d.task);
    $('stop-task').hidden=!d.task;
  }
  function close(){
    window.tinta?.reset();
    const d=active;active=null;version++;clearTimeout(delay);
    if(!d)return;
    if(reader.classList.contains('max')&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    d.render?.cancel();d.worker?.terminate();d.loading?.destroy().catch(()=>{});
    document.dispatchEvent(new Event('jarvis:silencio'));
    canvas.width=canvas.height=0;canvas.hidden=true;
    reader.classList.remove('max');$('full-page').setAttribute('aria-pressed','false');
  }
  reader.querySelector('.close-dialog').onclick=()=>reader.close();
  reader.addEventListener('close',()=>{if(!reader.open)close()});
  function setSide(on){
    side.hidden=!on;$('read-ai').setAttribute('aria-expanded',String(on));
  }
  $('read-ai').onclick=()=>setSide(side.hidden);
  window.leerDocumento=async(url,title,mode,signature)=>{
    if(active)close();
    const d=active={num:1,zoom:1,text:new Map(),scanned:new Set(),low:new Set(),guide:Object.hasOwn(guides,signature)?guides[signature]:null};
    if(/^[a-f0-9]{12}$/.test(signature))url+='?v='+signature;
    d.url=url;
    if(d.guide)d.text.set(1,d.guide);
    $('extract').textContent=d.guide?'Leer guía':'Leer página';
    $('reader-name').textContent=title;$('original-pdf').href=url;
    info.textContent=d.guide?'Este mapa tiene una guía de lectura. Puedes consultar el manuscrito original en cualquier momento.':'';
    results.replaceChildren();hear.hidden=true;$('paper-term').value='';side.scrollTop=0;
    setSide(false);controls(d);note.textContent='Abriendo el PDF…';reader.showModal();
    try{
      const lib=await import('./pdf.min.js?v=6.5.438');
      if(!valid(d))return;
      lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.js?v=6.5.438',location.href).href;
      d.loading=lib.getDocument({url:new URL(url,location.href).href,useWasm:false,isEvalSupported:false});
      d.pdf=await d.loading.promise;
      if(valid(d)){
        if(mode)setSide(true);
        draw();
        if(mode)analyze(mode);
      }
    }catch{if(valid(d))note.textContent='No se pudo mostrar este PDF. Pulsa Original para abrirlo en otra pestaña.'}
  };
  async function draw(reset=true){
    const d=active;
    if(!d?.pdf||!valid(d))return;
    const id=++version;
    d.render?.cancel();controls(d);
    window.tinta?.page(d.url,d.num);
    if(reset){sheet.scrollTop=sheet.scrollLeft=0;canvas.hidden=true;note.textContent='Cargando página…'}
    try{
      const page=await d.pdf.getPage(d.num);
      if(id!==version)return;
      const size=page.getViewport({scale:1});
      const space=sheet.clientWidth-(matchMedia('(max-width:760px)').matches?12:24);
      const zoom=Math.max(.05,Math.min(space/size.width,1.8)*d.zoom);
      const ratio=Math.min(devicePixelRatio,document.documentElement.dataset.quality==='eco'?1.2:2);
      const scale=Math.min(zoom*ratio,Math.sqrt(6000000/(size.width*size.height)),4096/Math.max(size.width,size.height));
      const viewport=page.getViewport({scale});
      const out=document.createElement('canvas');
      out.width=Math.ceil(viewport.width);out.height=Math.ceil(viewport.height);
      d.render=page.render({canvas:out,viewport});
      await d.render.promise;
      if(id!==version)return;
      canvas.width=out.width;canvas.height=out.height;
      canvas.style.width=Math.floor(size.width*zoom)+'px';canvas.style.height='auto';
      canvas.getContext('2d').drawImage(out,0,0);out.width=out.height=0;
      canvas.setAttribute('aria-label','Página '+d.num+' de '+d.pdf.numPages);
      canvas.hidden=false;note.textContent='';d.render=null;
    }catch{if(id===version)note.textContent='Error al mostrar esta página. Prueba el enlace Original.'}
  }
  function go(n){
    if(!active?.pdf)return;
    active.num=Math.min(active.pdf.numPages,Math.max(1,Math.round(n)||1));draw();
  }
  prev.onclick=()=>go(active.num-1);next.onclick=()=>go(active.num+1);
  pages.onchange=()=>go(Number(pages.value));
  pages.onkeydown=e=>{if(e.key==='Enter')pages.blur()};
  $('smaller').onclick=()=>{active.zoom=Math.max(.5,active.zoom-.25);draw(false)};
  $('bigger').onclick=()=>{active.zoom=Math.min(4,active.zoom+.25);draw(false)};
  $('fit').onclick=()=>{active.zoom=1;draw()};
  $('full-page').onclick=async()=>{
    const on=reader.classList.toggle('max');
    $('full-page').setAttribute('aria-pressed',String(on));
    try{
      if(on&&document.fullscreenEnabled)await document.documentElement.requestFullscreen();
      else if(!on&&document.fullscreenElement)await document.exitFullscreen();
    }catch{/* El modo ampliado también sirve si el navegador impide pantalla completa. */}
  };
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement){reader.classList.remove('max');$('full-page').setAttribute('aria-pressed','false')}
  });
  reader.addEventListener('keydown',e=>{
    if(e.target.matches('input')||e.altKey||e.ctrlKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(active.num+(e.key==='ArrowRight'?1:-1))}
  });
  let width;
  new ResizeObserver(()=>{
    if(width===sheet.clientWidth)return;width=sheet.clientWidth;
    clearTimeout(delay);if(active?.pdf)delay=setTimeout(()=>draw(false),110);
  }).observe(sheet);
  function loadOCR(){
    if(!ocrLib)ocrLib=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='./tesseract.min.js?v=6.0.1';
      script.onload=()=>resolve(window.Tesseract);script.onerror=()=>{ocrLib=null;reject(Error('OCR'))};
      document.head.append(script);
    });
    return ocrLib;
  }
  async function recognize(d,page,job){
    const lib=await loadOCR();
    const local=name=>new URL(name,location.href).href;
    job.check();
    if(!d.worker){
      const worker=await lib.createWorker('spa',1,{
        workerPath:local('./worker.min.js'),corePath:local('./tesseract-core-lstm.wasm.js'),
        langPath:local('./').replace(/\/$/,''),workerBlobURL:false,
        logger:m=>{if(valid(d)&&d.task&&m.status==='recognizing text')info.textContent='Reconociendo página '+d.task.n+' · '+Math.round(m.progress*100)+' %'}
      });
      if(!valid(d)||d.task!==job){worker.terminate();job.check()}
      d.worker=worker;
    }
    const temp=document.createElement('canvas'), size=page.getViewport({scale:1});
    const limit=document.documentElement.dataset.quality==='eco'?1250:1550;
    const viewport=page.getViewport({scale:Math.min(3,limit/Math.max(size.width,size.height))});
    temp.width=Math.ceil(viewport.width);temp.height=Math.ceil(viewport.height);
    try{
      await page.render({canvas:temp,viewport}).promise;job.check();
      const result=await d.worker.recognize(temp);
      job.check();d.scanned.add(job.n);
      if(result.data.confidence<55)d.low.add(job.n);else d.low.delete(job.n);
      return result.data.text.trim();
    }finally{temp.width=temp.height=0}
  }
  function snippets(text,term){
    const words=norm(term).match(/[a-z0-9]+/g)||[];
    const content=text.replace(/\s+/g,' ').trim();
    const sentences=content.split(/(?<=[.?!])\s+|(?<=.{180})[,;]\s+/).flatMap(line=>line.match(/.{1,310}(?:\s|$)|\S{1,310}/g)||[]);
    if(words.length)return sentences.filter(line=>words.every(w=>norm(line).includes(w))).slice(0,4);
    const freq=new Map();
    const tokens=line=>norm(line).match(/[a-z]{5,}/g)||[];
    for(const w of tokens(content))freq.set(w,(freq.get(w)||0)+1);
    return sentences.map((line,i)=>{
      const terms=tokens(line);
      return {line,i,score:terms.reduce((n,t)=>n+(freq.get(t)||0),0)/Math.sqrt(terms.length||1)};
    }).filter(x=>x.line.trim().length>20).sort((a,b)=>b.score-a.score).slice(0,2).sort((a,b)=>a.i-b.i).map(x=>x.line);
  }
  function paragraph(n,text,ocr){
    const button=document.createElement('button'),label=document.createElement('small');
    label.textContent='Página '+n+(active.guide?' · Guía de lectura':ocr?' · OCR':'')+' ↗';
    button.append(label,document.createTextNode(text.trim()));button.onclick=()=>go(n);
    results.append(button);
  }
  function cancel(){
    if(!active?.task)return;
    active.task=null;active.worker?.terminate();active.worker=null;
    info.textContent='Lectura cancelada.';controls(active);
  }
  $('stop-task').onclick=cancel;
  async function analyze(mode){
    const d=active;if(!d?.pdf||d.task)return;
    const term=mode==='find'?$('paper-term').value.trim():'';
    if(mode==='find'&&!term)return;
    document.dispatchEvent(new Event('jarvis:silencio'));
    const single=mode==='page'||mode==='scan',first=single?d.num:1,last=single?d.num:d.pdf.numPages;
    const job=d.task={check(){if(!valid(d)||d.task!==job)throw Error('Cancelado')}};
    controls(d);results.replaceChildren();hear.hidden=true;
    let blank=0;
    try{
      for(let n=first;n<=last;n++){
        job.n=n;job.check();info.textContent='Leyendo página '+n+' de '+d.pdf.numPages+'…';
        let text=d.text.get(n);
        if(!text||mode==='scan'){
          const page=await d.pdf.getPage(n);job.check();
          if(!text)text=(await page.getTextContent()).items.map(t=>t.str||'').join(' ').replace(/\s+/g,' ').trim();
          job.check();
          if(text.length<40||mode==='scan'){
            info.textContent='Preparando reconocimiento local · Página '+n;
            const scan=await recognize(d,page,job);
            if(!d.low.has(n)&&scan&&!d.guide)text=scan;
            else if(mode==='scan'&&scan){
              if(d.low.has(n)){
                info.textContent='Reconocimiento de baja confianza. Revisa el original.'+(d.guide?' Se muestra la guía de lectura en su lugar.':'');
                if(d.guide)paragraph(n,d.guide,false);
              }else{
                info.textContent='Texto reconocido en la página '+n;
                paragraph(n,scan,true);
                results.lastElementChild.querySelector('small').textContent='Página '+n+' · OCR ↗';
              }
              return;
            }else if(d.low.has(n)&&text.length<40)text='';
          }
          job.check();d.text.set(n,text);
        }
        if(!text.trim()){blank++;continue}
        const pieces=single?[text]:snippets(text,term);
        for(const line of pieces)paragraph(n,line,d.scanned.has(n));
      }
      info.textContent=(d.guide?'Guía descriptiva del mapa manuscrito. ':'')+(results.children.length?(single?'Texto de la página '+first:term?'Coincidencias: '+results.children.length:'Ideas destacadas por página'):'Sin coincidencias legibles.')+(blank?' Páginas sin texto legible: '+blank+'.':'');
    }catch{if(valid(d)&&d.task===job)info.textContent='No se pudo leer la página '+job.n+'. Puedes volver a intentarlo o abrir el original.'}
    finally{
      if(valid(d)&&d.task===job){
        d.worker?.terminate();d.worker=null;d.task=null;controls(d);
        hear.hidden=!results.children.length;
        if(results.children.length){
          side.scrollTop+=info.getBoundingClientRect().top-side.getBoundingClientRect().top-12;
        }else info.scrollIntoView({block:'nearest'});
      }
    }
  }
  $('summary').onclick=()=>analyze('summary');
  $('extract').onclick=()=>analyze('page');
  $('scan').onclick=()=>analyze('scan');
  $('paper-query').onsubmit=e=>{e.preventDefault();analyze('find')};
  hear.onclick=()=>{
    if(hear.textContent==='Detener'){document.dispatchEvent(new Event('jarvis:silencio'));return}
    const lines=Array.from(results.children,b=>b.lastChild.textContent.replace(/\s+/g,' ')).flatMap(t=>t.match(/.{1,170}(?:\s|$)|\S{1,170}/g)||[]);
    document.dispatchEvent(new CustomEvent('jarvis:documento',{detail:lines}));
  };
})();
