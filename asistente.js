/* Atlas clasifica consultas cortas en el dispositivo y consulta el portafolio real. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const dialog=$('atlas'), answer=$('atlas-answer'), open=$('voice-open');
  const synth=window.speechSynthesis, Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const voices=$('speaker'), say=$('say'), mic=$('listen'), info=$('voice-info');
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const examples=[], docs=new Map();
  function tokens(text){
    return new Set(norm(text).split(' ').filter(w=>w.length>1 && !/^(que|el|la|los|las|de|del|para|es|un|una|al|en|me|mi|por|favor|quiero|como|ver|abrir|abre|ir|donde|lleva|llevame|mis|explica|explicame|muest[a-z]+)$/.test(w)).map(w=>w.length>4?w.replace(/s$/,''):w));
  }
  function train(key,...texts){
    for(const text of texts){
      const terms=tokens(text);
      examples.push({key,terms});
      for(const t of terms)docs.set(t,(docs.get(t)||0)+1);
    }
  }
  for(const s of window.PORTAFOLIO.secciones)train('seccion-'+s.id,s.nombre,...(s.id==='laboratorios'?[]:[s.nombre.split(' ')[0]]));
  train('seccion-mapas-mentales','mapa mental','mapas','mentales');
  train('seccion-examenes','examen','evaluaciones');
  train('seccion-lecciones','leccion grupal');
  train('seccion-laboratorios','informes laboratorio','pdf laboratorio','practicas laboratorio');
  train('laboratorio','laboratorio','calculadora estadistica','analizar datos','calcular','graficos','distribucion normal');
  train('evidencias','evidencias','trabajos','tareas','portafolio','pdf');
  train('perfil','perfil','quien isaac','sobre mi','estudiante','autor','contacto');
  train('documentos','documentos','hoja vida','certificado','power bi','curriculum');
  train('panel','menu principal','menu','panel','inicio');
  train('inicio','portada','calculadora','volver calculadora');
  train('resultados','resultados','leer resultados','mis datos','leer datos','leer media','cuanto da','cual es mi media','resultado');
  train('mediana','mediana','calcula mediana');
  train('media','media','promedio','media aritmetica');
  train('moda','moda','valor mas repetido');
  train('rango','rango','amplitud');
  train('carga','subir trabajos','subir','publicar pdf','agregar archivos','cargar pdf');
  const weight=t=>Math.log((examples.length+1)/((docs.get(t)||0)+1))+1;
  const length=v=>Math.sqrt([...v].reduce((n,k)=>n+weight(k)**2,0));
  function classify(question){
    const prompt=tokens(question);
    let best=.35, intent='';
    for(const {key,terms} of examples){
      let score=0;
      for(const k of terms)if(prompt.has(k))score+=weight(k)**2;
      score/=length(terms)*length(prompt);
      if(score>best){best=score;intent=key}
    }
    if(/^laboratorios\b/.test(norm(question))||/\blaboratorios$/.test(norm(question)))return 'seccion-laboratorios';
    if(norm(question)==='laboratorio'||/\b(al|abre) laboratorio$/.test(norm(question)))return 'laboratorio';
    return intent;
  }
  const help={
    media:'La media es la suma de todos los valores dividida entre la cantidad de datos. Para 2, 4 y 9, la media es 5.',
    mediana:'La mediana es el valor central de los datos ordenados. Cuando hay dos valores centrales, se calcula su promedio. Para 2, 4 y 9, la mediana es 4.',
    moda:'La moda es el valor más frecuente. Si 2 y 6 aparecen dos veces y los demás solo una, hay dos modas, 2 y 6.',
    rango:'El rango es la diferencia entre el mayor y el menor dato. Si el mínimo es 2 y el máximo es 9, el rango es 7.',
    carga:'Ve a Portafolio y elige Subir evidencias. Selecciona la sección y añade tus PDF o los enlaces de Drive. Solo el autor puede publicarlos.'
  };
  const routes={inicio:'la calculadora de entrada',panel:'el menú principal',laboratorio:'el laboratorio de estadística',perfil:'el perfil de Isaac',documentos:'la hoja de vida y el certificado',evidencias:'el archivo de evidencias'};
  let active=null,recognition=null,available=[];
  function stop(){
    if(active){active=null;synth.cancel()}
    say.textContent='Escuchar';dialog.classList.remove('speaking');open.classList.remove('speaking');
  }
  function load(){
    const selected=voices.value;
    available=synth.getVoices().filter(v=>/^es\b/i.test(v.lang));
    available.sort((a,b)=>rank(b)-rank(a));
    function rank(v){return 5*Number(v.localService)+Number(/es-(EC|MX|US|CO)/i.test(v.lang))+3*Number(/Jorge|Pablo|Ra[uú]l|Alvaro|Carlos|Diego|Andres|Miguel|Juan|Manuel|David|Dami[aá]n/i.test(v.name))}
    voices.length=1;
    for(const v of available)voices.add(new Option(v.name+' · '+v.lang,v.voiceURI));
    if(available.some(v=>v.voiceURI===selected))voices.value=selected;
    voices.hidden=available.length===0;
  }
  function speak(){
    if(!synth||!window.SpeechSynthesisUtterance)return;
    stop();
    const u=new SpeechSynthesisUtterance(answer.textContent);
    const v=available.find(v=>v.voiceURI===voices.value)||available[0];
    if(v)u.voice=v;
    u.lang=v?.lang||'es-EC';u.rate=.99;u.pitch=.83;
    active=u;say.textContent='Detener';dialog.classList.add('speaking');open.classList.add('speaking');
    u.onend=u.onerror=event=>{
      if(active!==u)return;
      if(event.type==='error')info.textContent='La voz no pudo iniciarse. Prueba otra voz en español o consulta la respuesta escrita.';
      active=null;stop();
    };
    synth.speak(u);
  }
  function reply(text){answer.textContent=text;speak()}
  function ask(text){
    const intent=classify(text);
    const section=window.PORTAFOLIO.secciones.find(s=>'seccion-'+s.id===intent);
    if(intent==='resultados'){
      if($('mean').textContent==='—')return reply('Todavía no hay un cálculo válido. Introduce datos en el laboratorio y pulsa Analizar datos.');
      return reply($('results-status').textContent+' La media es '+$('mean').textContent+', la mediana es '+$('median').textContent+'. '+$('lab-insight').textContent);
    }
    if(help[intent])return reply(help[intent]);
    const title=section?.nombre||routes[intent];
    if(title){
      if(section)$('reset-filters').click();
      dialog.close('navigate');
      if(location.hash==='#'+intent && section){const target=$(intent);if(target){target.open=true;target.scrollIntoView()}}
      else location.hash=intent;
      return reply('Abriendo '+title+'.');
    }
    const match=[...document.querySelectorAll('.evidence-item h4:first-of-type')].find(h=>[...tokens(h.textContent)].some(t=>tokens(text).has(t)));
    if(match){
      const target=match.closest('details');dialog.close('navigate');target.open=true;location.hash=target.id;
      return reply('Encontré un trabajo en '+target.querySelector('h3').textContent+'.');
    }
    reply('Puedo abrir tus secciones y explicar la media, mediana, moda y rango. Prueba con «abre el laboratorio» o «ver mapas mentales».');
  }
  if(synth&&window.SpeechSynthesisUtterance){
    synth.addEventListener('voiceschanged',load);load();
    say.onclick=()=>active?stop():speak();voices.onchange=speak;
  }else{say.parentElement.hidden=true;info.textContent='La síntesis de voz no está disponible. Puedes consultar las respuestas por escrito.'}
  open.hidden=false;
  open.onclick=()=>{stop();dialog.returnValue='';dialog.showModal();$('question').focus()};
  dialog.querySelector('.close-dialog').onclick=()=>dialog.close();
  dialog.onclose=()=>{if(dialog.returnValue!=='navigate')stop();recognition?.abort()};
  $('ask').onsubmit=e=>{e.preventDefault();const value=$('question').value.trim();if(value)ask(value);$('question').value=''};
  for(const button of dialog.querySelectorAll('.questions button'))button.onclick=()=>ask(button.textContent);
  if(Recognition&&window.isSecureContext){
    mic.hidden=false;
    info.textContent+=' El navegador puede enviar el audio al servicio de reconocimiento al usar el micrófono.';
    mic.onclick=()=>{
      if(recognition){recognition.abort();return}
      stop();
      const r=new Recognition();r.lang='es-EC';r.continuous=false;r.interimResults=false;
      r.onresult=e=>{if(dialog.open)ask(e.results[0][0].transcript)};
      r.onerror=e=>{if(e.error!=='aborted')answer.textContent='No pude escucharte. Puedes escribir tu pregunta o revisar el permiso del micrófono.'};
      r.onend=()=>{recognition=null;mic.textContent='Usar micrófono'};
      try{r.start();recognition=r;mic.textContent='Escuchando · Cancelar'}catch{r.onend();answer.textContent='Micrófono no disponible. Escribe tu pregunta.'}
    };
  }
})();
