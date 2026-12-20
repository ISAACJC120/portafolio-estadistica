import Reveal from './reveal.esm.js';
import * as pdfjs from './pdf.min.js?v=6.5.438';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const notice=$('notice'),main=document.querySelector('main'),slides=main.firstElementChild;
const dialog=document.querySelector('dialog');
const local=/^(?:\.\/)?(pdf\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.pdf)(?:\?v=[a-f0-9]{12})?$/;
async function start(){
  const url=params.get('pdf'),path=local.exec(url)?.[1];
  if(!path)throw Error('Ruta no válida');
  const {evidencias}=await fetch('./archivo.json',{cache:'no-cache'}).then(r=>r.json());
  const entry=evidencias.find(e=>e.pdf===path);
  if(!entry)throw Error('Evidencia no disponible');
  document.querySelector('h1').textContent=entry.titulo;
  document.title=entry.titulo+' · Exposición';
  $('back').href='./#seccion-'+entry.seccion;
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.js?v=6.5.438',location.href).href;
  const pdf=await pdfjs.getDocument({url:new URL(url,location.href).href,useWasm:false,isEvalSupported:false}).promise;
  const total=pdf.numPages;
  for(let i=0;i<total;i++)slides.append(document.createElement('section'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deck=new Reveal(main,{embedded:true,disableLayout:true,controls:false,progress:false,center:false,
    keyboard:false,touch:false,overview:false,help:false,transition:reduced?'none':'slide',transitionSpeed:'fast'});
  await deck.initialize();
  let stamp=0,render;
  async function paint(){
    const i=deck.getIndices().h,version=++stamp;
    render?.cancel();
    const section=slides.children[i];
    $('current').textContent=(i+1)+' / '+total;
    $('prior').disabled=i===0;$('after').disabled=i===total-1;
    notice.textContent='Cargando página…';
    try{
      const page=await pdf.getPage(i+1);
      if(stamp!==version)return;
      const {width,height}=page.getViewport({scale:1});
      const scale=Math.min((main.clientWidth-16)/width,(main.clientHeight-16)/height);
      const viewport=page.getViewport({scale:Math.min(scale*Math.max(1.5,devicePixelRatio),Math.sqrt(6000000/(width*height)),4096/Math.max(width,height))});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      canvas.setAttribute('aria-label','Página '+(i+1)+' de '+total);
      render=page.render({canvas,viewport});await render.promise;
      if(stamp!==version)return;
      const wrap=document.createElement('div');
      wrap.className='ink-page';wrap.style.width=width*scale+'px';wrap.style.height=height*scale+'px';
      wrap.append(canvas);section.replaceChildren(wrap);window.tinta.page(url,i+1,wrap);
      notice.textContent='';render=null;
      // Libera los lienzos que terminaron de salir durante la transición.
      setTimeout(()=>{for(const c of slides.querySelectorAll('canvas')){
        if(!deck.getCurrentSlide().contains(c)){c.width=c.height=0;c.parentElement.remove()}
      }},400);
    }catch{if(version===stamp)notice.textContent='No se pudo dibujar la página.'}
  }
  $('prior').onclick=()=>deck.prev();$('after').onclick=()=>deck.next();
  deck.slide(Math.max(0,Math.min(total-1,(parseInt(params.get('pagina'),10)||1)-1)));
  deck.on('slidechanged',paint);
  let timer;
  new ResizeObserver(()=>{
    const wrap=deck.getCurrentSlide()?.querySelector('.ink-page');
    if(wrap){
      const canvas=wrap.querySelector('canvas');
      const factor=Math.min((main.clientWidth-16)/canvas.width,(main.clientHeight-16)/canvas.height);
      wrap.style.width=canvas.width*factor+'px';wrap.style.height=canvas.height*factor+'px';
    }
    clearTimeout(timer);timer=setTimeout(paint,150);
  }).observe(main);
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.target.matches('select')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)){
      e.preventDefault();if(['ArrowRight','PageDown'].includes(e.key))deck.next();else deck.prev();
    }
  });
  const started=Date.now();
  setInterval(()=>{
    const t=Math.floor((Date.now()-started)/1000);
    $('clock').textContent=[Math.floor(t/60),t%60].map(v=>(''+v).padStart(2,'0')).join(':');
  },1000);
  $('share').onclick=()=>{
    const publicPdf=new URL(path,'https://isaacjc120.github.io/portafolio-estadistica/');
    if(!$('code').firstChild)new QRCode($('code'),{text:publicPdf.href,width:224,height:224,correctLevel:QRCode.CorrectLevel.M});
    dialog.showModal();
  };
  $('screen').hidden=!document.fullscreenEnabled;
  $('screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  paint();
}
start().catch(()=>{notice.textContent='No se pudo abrir la presentación. Vuelve a abrir el PDF desde el portafolio.'});
