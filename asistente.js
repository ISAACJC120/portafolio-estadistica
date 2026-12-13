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
  const canSpeak=Boolean(synth&&window.SpeechSynthesisUtterance);
  const toggle=$('voice-toggle'), style=$('voice-style'), source=$('voice-source');
  const guide=$('lab-guide'), labPlay=$('lab-play'), script=$('lab-script'), steps=$('lab-steps');
  const {frases,audios}=window.AtlasVoz;
  const intro=Object.fromEntries(['evidencias','laboratorio','documentos','perfil'].map(key=>[key,frases[key][0]]));
  const hasClips=Object.keys(audios).length>0 && typeof Audio==='function';
  const read=key=>{try{return localStorage.getItem('atlas-'+key)}catch{return null}};
  function save(key,value){try{localStorage.setItem('atlas-'+key,value)}catch{/* Solo durante esta sesión. */}}
  let active=null,recognition=null,available=[],analysis=[],muted=read('muted')==='1';
  let preferred=read('speaker')||'', readingResults=false;
  const styles={
    studio:{pitch:.72,rate:.95},
    natural:{pitch:1,rate:1},
    slow:{pitch:.86,rate:.84}
  };
  if(Object.hasOwn(styles,read('style')))style.value=read('style');

  function updateToggle(){
    toggle.setAttribute('aria-pressed',String(!muted));
    toggle.title=muted?'Activar narración automática':'Silenciar a Atlas';
  }
  function highlight(index){
    for(const [i,li] of [...script.children].entries())li.classList.toggle('current-step',i===index);
  }
  function indicator(){
    const playing=Boolean(active), lab=active?.kind==='lab';
    say.textContent=playing?'Detener':'Escuchar';
    $('lab-action').textContent=lab?'Detener explicación':'Escuchar a Atlas';
    dialog.classList.toggle('speaking',playing);
    open.classList.toggle('speaking',playing);
    labPlay.classList.toggle('speaking',lab);
    if(!lab)highlight(-1);
  }
  function releaseAudio(session){
    clearTimeout(session.timeout);
    const player=session.player;
    if(!player)return;
    session.player=null;
    player.onplaying=player.ontimeupdate=player.onerror=player.onended=null;
    player.pause();
    player.removeAttribute('src');
    player.load();
  }
  function stop(){
    if(!active)return;
    const session=active;
    active=null;
    releaseAudio(session);
    if(session.utterance)synth.cancel();
    indicator();
  }
  // Solo los textos completos del catálogo pueden reproducir una grabación.
  // Ninguna cifra introducida por el visitante se envía a Fish Audio.
  function recording(lines){
    if(preferred||typeof Audio!=='function')return;
    const key=Object.keys(frases).find(k=>frases[k].join(' ')===lines.join(' '));
    const file=key&&audios[key];
    if(typeof file==='string'&&/^atlas-[a-z0-9-]+\.mp3$/.test(file))return './'+file;
  }
  function playClip(session,file,lines,done,backup){
    const failed=()=>{
      if(active!==session||session.fallback)return;
      session.fallback=true;
      releaseAudio(session);
      backup();
    };
    try{
      const player=session.player=new Audio(file);
      player.playbackRate=style.value==='slow' ? .86 : 1;
      player.onerror=failed;
      player.onended=()=>{if(session.player===player)done()};
      player.onplaying=()=>{if(session.player===player)clearTimeout(session.timeout)};
      if(session.kind==='lab'){
        highlight(0);
        // Aproximación visual por longitud de frase para un único MP3 continuo.
        const total=lines.join(' ').length;
        let offset=0;
        const ends=lines.map(line=>(offset+=line.length+1)/total);
        player.ontimeupdate=()=>{
          if(session.player!==player||!Number.isFinite(player.duration)||!player.duration)return;
          highlight(ends.findIndex(end=>player.currentTime/player.duration<end));
        };
      }
      session.timeout=setTimeout(failed,3200);
      player.play()?.catch(failed);
    }catch{failed()}
  }
  function rank(v){
    const name=norm(v.name);
    const male=/\b(pablo|jorge|diego|raul|alvaro|carlos|andres|miguel|juan|manuel|alonso|dami[aá]n|gonzalo|tomas|luis|arturo|sebastian|rodrigo|javier|mateo|lorenzo|alex|martin|emilio|cesar|aaron|david|male)\b/.test(name);
    const quality=/natural|premium|enhanced|mejorada|neural/.test(name);
    return (v.localService?100:0)+(male?25:0)+(quality?10:0)+(/^es[-_](EC|MX|CO|US)/i.test(v.lang)?3:0);
  }
  function selected(){return available.find(v=>v.voiceURI===preferred)||available[0]}
  function describe(){
    const voice=selected();
    const automatic=!preferred && hasClips;
    voices.options[0].textContent=hasClips?'Atlas · Fish Audio':'Voz automática';
    const device=voice ? `${voice.name} · ${voice.localService?'En este dispositivo':'En línea. El proveedor recibe el texto para leerlo.'}`:'Voz en español del navegador';
    source.textContent=automatic?'Fish Audio · Español latino. Otros textos y cálculos personalizados con '+(canSpeak?device:'explicación escrita.'):device;
  }
  function load(){
    available=(canSpeak?synth.getVoices():[]).filter(v=>/^es(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a));
    voices.length=1;
    for(const v of available)voices.add(new Option(v.name+' · '+v.lang,v.voiceURI));
    if(available.some(v=>v.voiceURI===preferred))voices.value=preferred;
    voices.hidden=!available.length;
    describe();
  }

  // Una única locución por turno. Los eventos de un turno cancelado no
  // pueden reanudarlo, aunque el motor tarde en notificar el final.
  function speak(text,{kind='answer',manual=false,destination=location.hash}={}){
    stop();
    if((muted&&!manual)||document.hidden)return;
    if(!available.length)load();
    const lines=Array.isArray(text)?text:[text];
    const session={kind,destination,voice:selected(),style:styles[style.value]||styles.studio};
    active=session;
    indicator();
    function finish(error){
      if(active!==session)return;
      active=null;releaseAudio(session);indicator();
      if(error){
        info.textContent='No se pudo iniciar la lectura. Elige otra voz en español o consulta el texto.';
        if(kind==='lab')showSteps(true);
      }
    }
    function next(index){
      if(active!==session)return;
      if(index===lines.length)return finish(false);
      if(kind==='lab')highlight(index);
      const spoken=lines[index].replace(/Power BI/g,'Páuer bi ai').replace(/\bPDF\b/g,'pe de efe')
        .replace(/-(?=\d)/g,'menos ').replace(/(\d),(\d+)/g,(_,whole,part)=>whole+' coma '+(part.startsWith('0')?part.split('').join(' '):part));
      const u=new SpeechSynthesisUtterance(spoken);
      if(session.voice)u.voice=session.voice;
      u.lang=session.voice?.lang||'es-EC';
      const lab=kind==='lab';
      const cadence=style.value==='studio';
      u.pitch=session.style.pitch+(cadence&&index%2 ? .035 : 0);
      u.rate=session.style.rate*(lab ? .96 : 1);
      // Agrupar por idea conserva las pausas y evita una cola larga en móviles.
      session.utterance=u;
      u.onend=()=>{if(session.utterance===u)next(index+1)};
      u.onerror=()=>{if(session.utterance===u)finish(true)};
      try{synth.speak(u)}catch{finish(true)}
    }
    const file=recording(lines);
    const browserVoice=()=>canSpeak?next(0):finish(true);
    if(file)playClip(session,file,lines,()=>finish(false),browserVoice);
    else browserVoice();
  }
  function reply(text,options){
    readingResults=options?.kind==='results';
    answer.textContent=Array.isArray(text)?text.join(' '):text;
    speak(text,options);
  }
  function showSteps(visible){
    steps.setAttribute('aria-expanded',String(visible));
    steps.textContent=visible?'Ocultar explicación':'Ver explicación';
    script.hidden=!visible;
  }
  // Los números provienen del cálculo que produjo las tarjetas, nunca de una
  // lectura aproximada de sus textos ni de reconvertir la entrada del usuario.
  const fmt=new Intl.NumberFormat('es-EC',{maximumFractionDigits:6,useGrouping:false});
  const num=n=>fmt.format(n);
  function explain(s,example){
    if(s.n===1)return [
      `Solo hay un dato, ${num(s.media)}. Por eso la media y la mediana coinciden.`,
      'El rango es cero. En este laboratorio no hay moda si ningún valor se repite.'
    ];
    const mid=Math.floor(s.n/2);
    const mean=`La suma de los ${s.n} datos es ${num(s.suma)}. Al dividirla entre ${s.n}, obtenemos una media de ${num(s.media)}.`;
    const median=s.n%2
      ? `Al ordenar los datos, el valor de la posición ${mid+1} queda justo en el centro. Esa es la mediana, ${num(s.mediana)}.`
      : `Los dos valores centrales son ${num(s.ordenados[mid-1])} y ${num(s.ordenados[mid])}. Su promedio nos da la mediana, ${num(s.mediana)}.`;
    const modes=s.modas.length;
    let mode='Ningún valor se repite, así que no hay moda.';
    if(modes===1)mode=`La moda es ${num(s.modas[0])}. Aparece ${s.maximaFrecuencia} veces, más que cualquier otro valor.`;
    if(modes>1)mode=modes<=4
      ? `Hay ${modes} modas. ${s.modas.slice(0,-1).map(num).join(', ')} y ${num(s.modas.at(-1))} aparecen ${s.maximaFrecuencia} veces cada uno.`
      : `Hay ${modes} modas, todas con ${s.maximaFrecuencia} apariciones. Puede consultarlas en la tabla de frecuencias.`;
    if(s.rango===0)return [
      `Los ${s.n} datos son iguales. Tanto la media como la mediana valen ${num(s.media)}.`,
      `La moda también es ${num(s.modas[0])}, porque es el único valor que se repite. El rango es cero.`
    ];
    if(['extremo','bimodal','base'].includes(example))return frases[example];
    return [mean,median,mode,`Al restar el mínimo, ${num(s.minimo)}, del máximo, ${num(s.maximo)}, obtenemos un rango de ${num(s.rango)}.`];
  }
  $('stats-form').addEventListener('atlas:resultados',({detail})=>{
    const {result,example,announce}=detail;
    if(active?.kind==='lab'||active?.kind==='results'||(active&&document.documentElement.dataset.view==='laboratorio'))stop();
    analysis=result?explain(result,example):[];
    if(readingResults)answer.textContent=result?analysis.join(' '):'Los datos cambiaron. Pulse Analizar datos para actualizar la explicación.';
    script.replaceChildren(...analysis.map(line=>{
      const li=document.createElement('li');li.textContent=line;return li;
    }));
    guide.hidden=!result;
    if(result&&announce&&document.documentElement.dataset.view==='laboratorio')speak(analysis,{kind:'lab'});
  });
  steps.onclick=()=>showSteps(script.hidden);
  labPlay.onclick=()=>active?.kind==='lab'?stop():speak(analysis,{kind:'lab',manual:true});
  // El encendido y los módulos se anuncian por acción directa del visitante.
  // La carga inicial, el historial, los filtros y las teclas numéricas son silenciosos.
  document.addEventListener('atlas:encender',()=>{
    speak(frases.bienvenida,{kind:'intro',destination:'#panel'});
  });
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    const link=e.target.closest('a[href^="#"]');
    if(!link||link.target==='_blank')return;
    const route=link.hash.slice(1);
    if(!Object.hasOwn(intro,route)||document.documentElement.dataset.view===route)return;
    speak(intro[route],{kind:'intro',destination:link.hash});
  });
  window.addEventListener('hashchange',()=>{if(active&&active.destination!==location.hash)stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
  function ask(text){
    const intent=classify(text);
    const section=window.PORTAFOLIO.secciones.find(s=>'seccion-'+s.id===intent);
    if(intent==='resultados'){
      if(!analysis.length)return reply('Todavía no hay un cálculo válido. Introduzca datos en el laboratorio y pulse Analizar datos.');
      return reply(analysis,{kind:'results'});
    }
    if(help[intent])return reply(help[intent]);
    const title=section?.nombre||routes[intent];
    if(title){
      if(section)$('reset-filters').click();
      dialog.close('navigate');
      if(location.hash==='#'+intent && section){const target=$(intent);if(target){target.open=true;target.scrollIntoView()}}
      else location.hash=intent;
      return reply(intro[intent]||'Abriendo '+title+'.',{destination:'#'+intent});
    }
    const match=[...document.querySelectorAll('.evidence-item h4:first-of-type')].find(h=>[...tokens(h.textContent)].some(t=>tokens(text).has(t)));
    if(match){
      const target=match.closest('details');dialog.close('navigate');target.open=true;location.hash=target.id;
      return reply('Encontré un trabajo en '+target.querySelector('h3').textContent+'.',{destination:'#'+target.id});
    }
    reply('Puedo abrir tus secciones y explicar la media, mediana, moda y rango. Prueba con «abre el laboratorio» o «ver mapas mentales».');
  }
  if(canSpeak||hasClips){
    if(canSpeak)synth.addEventListener('voiceschanged',load);
    load();
    toggle.hidden=labPlay.hidden=$('voice-options').hidden=false;
    updateToggle();
    toggle.onclick=()=>{
      stop();muted=!muted;save('muted',muted?'1':'0');updateToggle();
    };
    say.onclick=()=>{
      if(active)return stop();
      if(readingResults&&analysis.length)return speak(analysis,{kind:'results',manual:true});
      speak(answer.textContent,{manual:true});
    };
    function preview(){speak(frases.prueba,{manual:true})}
    voices.onchange=()=>{preferred=voices.value;save('speaker',preferred);describe();preview()};
    style.onchange=()=>{save('style',style.value);preview()};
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
