/* Jarvis clasifica consultas cortas en el dispositivo y consulta el portafolio real. */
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
  const {frases,audios,marcas={}}=window.AtlasVoz;
  const help=Object.fromEntries(['media','mediana','moda','rango','carga'].map(key=>[key,frases[key][0]]));
  const routes={inicio:'la calculadora de entrada',panel:'el menú principal',laboratorio:'el laboratorio de estadística',perfil:'el perfil de Isaac',documentos:'la hoja de vida y el certificado',evidencias:'el archivo de evidencias'};
  const canSpeak=Boolean(synth&&window.SpeechSynthesisUtterance);
  const toggle=$('voice-toggle'), style=$('voice-style'), source=$('voice-source');
  const guide=$('lab-guide'), labPlay=$('lab-play'), script=$('lab-script'), steps=$('lab-steps');
  const intro=Object.fromEntries(['evidencias','laboratorio','documentos','perfil'].map(key=>[key,frases[key][0]]));
  const hasClips=Object.keys(audios).length>0 && typeof Audio==='function';
  const read=key=>{try{return localStorage.getItem('atlas-'+key)}catch{return null}};
  function save(key,value){try{localStorage.setItem('atlas-'+key,value)}catch{/* Solo durante esta sesión. */}}
  let active=null,recognition=null,available=[],analysis=[],narration=null,muted=read('muted')==='1';
  // Conservar la preferencia del dispositivo para consultas fuera del catálogo.
  const devicePreference=read('speaker')||'';
  const preferenceKey=hasClips?'narrator':'speaker';
  let preferred=read(preferenceKey)||'', readingResults=false;
  const styles={
    studio:{pitch:.72,rate:.95},
    natural:{pitch:1,rate:1},
    slow:{pitch:.86,rate:.84}
  };
  if(Object.hasOwn(styles,read('style')))style.value=read('style');

  function updateToggle(){
    toggle.setAttribute('aria-pressed',String(!muted));
    toggle.title=muted?'Activar narración automática':'Silenciar a Jarvis';
  }
  function highlight(index){
    for(const [i,li] of [...script.children].entries())li.classList.toggle('current-step',i===index);
  }
  let pulse=0, meterContext;
  function pulseWord(){pulse=performance.now()}
  window.energiaJarvis=()=>{
    if(!active)return 0;
    if(active.analyser){
      active.analyser.getByteTimeDomainData(active.wave);
      let sum=0;
      for(const a of active.wave)sum+=(a-128)**2;
      return Math.min(1,Math.sqrt(sum/active.wave.length)/20);
    }
    return Math.max(.12,1-(performance.now()-pulse)/235);
  };
  function indicator(){
    const playing=Boolean(active), lab=active?.kind==='lab';
    say.textContent=playing?'Detener':'Escuchar';
    $('lab-action').textContent=lab?'Detener explicación':'Escuchar a Jarvis';
    dialog.classList.toggle('speaking',playing);
    open.classList.toggle('speaking',playing);
    labPlay.classList.toggle('speaking',lab);
    const reading=active?.kind==='document';
    $('hear-page').textContent=reading?'Detener':'Escuchar';
    $('reader').classList.toggle('speaking',reading);
    if(!lab)highlight(-1);
  }
  function releaseAudio(session){
    clearTimeout(session.timeout);
    session.node?.disconnect();session.analyser?.disconnect();
    session.stopReport?.();
    session.stopReport=null;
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
    if(voices.value||typeof Audio!=='function')return;
    const key=Object.keys(frases).find(k=>frases[k].join(' ')===lines.join(' '));
    const file=key&&audios[key];
    if(typeof file==='string'&&/^atlas-[a-z0-9-]+\.mp3$/.test(file))return {file:'./'+file,starts:marcas[key]};
  }
  function playClip(session,{file,starts},lines,done,backup){
    const failed=()=>{
      if(active!==session||session.fallback)return;
      session.fallback=true;
      releaseAudio(session);
      backup();
    };
    try{
      const player=session.player=new Audio(file);
      player.defaultPlaybackRate=player.playbackRate=style.value==='slow' ? .86 : style.value==='natural' ? 1.06 : 1;
      player.onerror=failed;
      if(dialog.open&&window.AudioContext&&player instanceof HTMLMediaElement){
        try{
          meterContext??=new AudioContext();
          if(meterContext.state==='running'){
            const analyser=meterContext.createAnalyser();analyser.fftSize=256;
            const node=meterContext.createMediaElementSource(player);
            node.connect(meterContext.destination);node.connect(analyser);
            Object.assign(session,{node,analyser,wave:new Uint8Array(analyser.fftSize)});
          }
        }catch{/* El reproductor conserva la salida nativa. */}
      }
      player.onended=()=>{if(session.player===player)done()};
      player.onplaying=()=>{if(session.player===player)clearTimeout(session.timeout)};
      if(session.kind==='lab'){
        highlight(0);
        // El reloj del propio audio también sigue las pausas y los cambios de velocidad.
        const synced=starts?.length===lines.length;
        player.ontimeupdate=()=>{
          if(session.player!==player||!Number.isFinite(player.duration)||!player.duration)return;
          const position=player.currentTime;
          const index=synced?starts.findLastIndex(t=>t<=position):
            Math.min(lines.length-1,Math.floor(position/player.duration*lines.length));
          highlight(index);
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
  function selected(){return available.find(v=>v.voiceURI===(preferred||devicePreference))||available[0]}
  function describe(){
    const voice=selected();
    const automatic=!voices.value && hasClips;
    voices.options[0].textContent=hasClips?'Jarvis · Español latino':'Voz automática';
    const device=voice ? `${voice.name} · ${voice.localService?'En este dispositivo':'En línea. El proveedor recibe el texto para leerlo.'}`:'Voz en español del navegador';
    source.textContent=automatic?'Voz de Fish Audio. El laboratorio arma la explicación en tu dispositivo. Para otras consultas se usa '+(canSpeak?device:'la explicación escrita.'):device;
    style.options[0].textContent=automatic?'Original':'Asistente grave';
    style.options[1].textContent=automatic?'Ágil':'Natural';
  }
  function load(){
    available=(canSpeak?synth.getVoices():[]).filter(v=>/^es(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a));
    voices.length=1;
    for(const v of available)voices.add(new Option(v.name+' · '+v.lang,v.voiceURI));
    if(available.some(v=>v.voiceURI===preferred))voices.value=preferred;
    voices.hidden=!available.length&&!hasClips;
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
      u.onstart=u.onboundary=()=>{if(active===session)pulseWord()};
      u.onend=()=>{if(session.utterance===u)next(index+1)};
      u.onerror=()=>{if(session.utterance===u)finish(true)};
      try{synth.speak(u)}catch{finish(true)}
    }
    const clip=recording(lines);
    const browserVoice=()=>canSpeak?next(0):finish(true);
    if(kind==='document'){
      session.voice=available.find(v=>v.localService);
      if(!session.voice){
        $('paper-info').textContent='No hay voz local en español. Puedes leer el texto aquí.';
        return finish(false);
      }
      return browserVoice();
    }
    if(clip)playClip(session,clip,lines,()=>finish(false),browserVoice);
    else if(hasClips&&!voices.value&&narration&&lines===analysis){
      const fallback=()=>{
        if(active!==session)return;
        // Ninguna voz en la nube recibe los resultados al fallar el audio local.
        const local=available.find(v=>v.localService);
        if(!local)return finish(true);
        session.voice=local;
        browserVoice();
      };
      session.stopReport=window.AtlasCalculos.reproducir(
        narration,style.value,i=>{if(kind==='lab')highlight(i)},()=>finish(false),fallback
      );
    }else browserVoice();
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
  // Texto y voz comparten el resumen numérico que produjo las tarjetas.
  $('stats-form').addEventListener('atlas:resultados',({detail})=>{
    const {result,example,announce}=detail;
    if(active?.kind==='lab'||active?.kind==='results'||(active&&document.documentElement.dataset.view==='laboratorio'))stop();
    const builtIn=['base','extremo','bimodal'].includes(example);
    const report=result&&!builtIn?window.AtlasCalculos.crear(result):null;
    narration=report?.pasos||null;
    analysis=result?(builtIn?frases[example]:report.lineas):[];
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
  document.addEventListener('jarvis:silencio',stop);
  document.addEventListener('jarvis:documento',event=>speak(event.detail,{kind:'document',manual:true}));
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
  const matches=$('jarvis-matches');
  function findWork(cmd,required){
    const archive=window.archivoJarvis;
    if(!archive||archive.failure){
      if(required)reply(archive?'No se pudo cargar el archivo de trabajos. Actualiza la página e inténtalo otra vez.':'Estoy cargando las evidencias. Repite la búsqueda en un momento.');
      return required;
    }
    const instruction=cmd.match(/^(?:jarvis )?(resume|resumir|resumeme|lee|leeme|leer) (.+)$/);
    const mode=instruction?(instruction[1].startsWith('res')?'summary':'page'):null;
    const results=archive.buscar(mode?instruction[2]+' pdf':cmd);
    if(!results.length){
      if(required)reply('No encontré trabajos con esos datos. Prueba con menos palabras o cambia de unidad.');
      return required;
    }
    const openPDF=/\b(?:abrir|abre|abreme|ver|muestra|muestrame)\b/.test(cmd)&&/\bpdf\b/.test(cmd);
    function choose({e}){
      stop();dialog.close('navigate');
      archive.mostrar(e,mode||openPDF);
    }
    if(results.length===1&&(/\b(?:abre|abrir|abreme|llevame)\b/.test(cmd)||openPDF||mode)){
      choose(results[0]);return true;
    }
    const first=results[0].e;
    const summary=results.length===1?'Encontré un trabajo en '+results[0].section+'.':'Encontré '+results.length+' trabajos. Elige uno para verlo.';
    const reflection=results.length===1&&/\b(aprendi|aprendiste|reflexion)\b/.test(cmd)?(first.reflexion||'Esta evidencia aún no tiene reflexión individual.'):'';
    readingResults=false;
    answer.textContent=[summary,reflection].filter(Boolean).join(' ');
    speak(results.length===1?[summary,first.titulo,reflection].filter(Boolean):summary);
    let offset=0;
    function more(){
      for(const result of results.slice(offset,offset+5)){
        const {e,section}=result;
        const button=document.createElement('button'),tag=document.createElement('small'),title=document.createElement('strong');
        button.type='button';
        tag.textContent=[section,e.unidad?'Unidad '+e.unidad:'',e.numero?'N.º '+e.numero:''].filter(Boolean).join(' · ');
        title.textContent=(e.titulo||'Ver ficha')+' ↗';
        button.append(tag,title);button.onclick=()=>choose(result);
        matches.append(button);
      }
      offset+=5;
      if(offset<results.length){
        const next=document.createElement('button');
        next.textContent='Ver más resultados';next.type='button';
        next.onclick=()=>{next.remove();more();matches.children[offset-5]?.focus()};
        matches.append(next);
      }
    }
    more();matches.hidden=false;matches.scrollTop=0;
    answer.scrollIntoView({block:'nearest'});
    return true;
  }
  function ask(text){
    matches.hidden=true;matches.replaceChildren();
    const cmd=norm(text);
    if(/^(?:jarvis )?(?:resume|resumir|resumeme|(?:lee|leeme|leer) (?!resultados|mis datos|datos|media))/.test(cmd)){
      findWork(cmd,true);return;
    }
    const unit=cmd.match(/\b(?:unidad|u)\s*(1|2|3|4|uno|una|dos|tres|cuatro)\b/);
    const all=cmd.includes('todo el curso');
    const target=/\b(desafio|reto|jugar|histograma)\b/.test(cmd);
    const explicit=/\b(busca|buscar|buscame|encuentra|encuentrame|localiza|localizar|aprendi|aprendiste|reflexion)\b/.test(cmd);
    const subject=/\b(mapa|mapas|deber|deberes|ensayos?|leccion|lecciones|examen|examenes|trabajos?|tareas?|evidencias?|pdf|informes?)\b/.test(cmd);
    const sectionOnly=/^(?:(?:ver|abrir|abre|ir a|muestrame) )?(?:mis |los |las )?(?:mapas?(?: mentales?)?|mapa mental|deberes|ensayos|examenes(?: escritos)?|lecciones(?: grupales)?|trabajos|evidencias|informes laboratorio|pdf laboratorio)$/.test(cmd);
    const action=/\b(subir|publicar|cargar|agregar)\b/.test(cmd);
    const unitTopic=unit&&window.BuscarEvidencias.terms(cmd.replace(unit[0],'')).length>0;
    if(!action&&(explicit||unitTopic||(subject&&!sectionOnly&&!all)||/\b(?:primera|segunda|tercera|cuarta) unidad\b/.test(cmd))){
      findWork(cmd,true);return;
    }
    if(unit||all||target){
      const route=target?'laboratorio':'evidencias';
      stop();dialog.close('navigate');
      const run=()=>{
        if(target)document.dispatchEvent(new CustomEvent("jarvis:practica",{detail:cmd.includes("histograma")?"histogram":"challenge"}));
        else {
          const words={uno:'1',una:'1',dos:'2',tres:'3',cuatro:'4'};
          document.dispatchEvent(new CustomEvent('jarvis:curso',{detail:{unit:words[unit?.[1]]||unit?.[1]}}));
        }
      };
      if(location.hash==='#'+route)run();
      else {window.addEventListener('hashchange',run,{once:true});location.hash=route}
      return;
    }
    const intent=classify(text);
    if(intent==='carga'&&!['127.0.0.1','localhost'].includes(location.hostname))return reply('Entra en Portafolio y pulsa Modo admin. Solo el titular puede publicar trabajos.');
    const section=window.PORTAFOLIO.secciones.find(s=>'seccion-'+s.id===intent);
    if(intent==='resultados'){
      if(!analysis.length)return reply('Todavía no hay un cálculo válido. Introduzca datos en el laboratorio y pulse Analizar datos.');
      return reply(analysis,{kind:'results'});
    }
    if(!sectionOnly&&!action&&!/^(?:que es|como se|explica|explicame|define|calcula|leer|ir al|abre el laboratorio)/.test(cmd)
      &&window.BuscarEvidencias.terms(cmd).length&&(!intent||(!routes[intent]&&!section&&!help[intent])||cmd.split(' ').length>2)
      &&findWork(cmd,false))return;
    if(help[intent])return reply(help[intent]);
    const title=section?.nombre||routes[intent];
    if(title){
      if(section)$('reset-filters').click();
      dialog.close('navigate');
      if(location.hash==='#'+intent && section){const target=$(intent);if(target){target.open=true;target.scrollIntoView()}}
      else location.hash=intent;
      return reply(intro[intent]||'Abriendo '+title+'.',{destination:'#'+intent});
    }
    reply('Puedo buscar por tema, título, número o unidad. Prueba «Busca dispersión» o «Abre el mapa 1 de la unidad 1».');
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
    voices.onchange=()=>{preferred=voices.value;save(preferenceKey,preferred);describe();preview()};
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
