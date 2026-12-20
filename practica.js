/* El laboratorio usa los mismos datos que las tarjetas y la narración. */
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const units=window.PORTAFOLIO.unidades;
  const el=(tag,cls,label)=>{
    const n=document.createElement(tag);
    n.className=cls;
    if(label!==undefined)n.textContent=label;
    return n;
  };
  function button(label,cls,fn){
    const b=el("button",cls,label);b.type="button";b.onclick=fn;return b;
  }
  const root=$("challenge"),bars=$("bin-bars"),slider=$("bins");
  const pressed=(id,v)=>$(id).setAttribute("aria-pressed",String(v));
  let stats,grouped=false,standardNote="";
  const num=x=>String(x).replace(".",",");
  function draw(){
    $("histogram").hidden=!grouped;
    $("frequency-chart").hidden=grouped;
    pressed("by-bin",grouped);pressed("by-value",!grouped);
    if(!stats)return;
    $("chart-note").textContent=grouped?"Cada barra agrupa los datos de un intervalo. Tócala o enfócala para ver su frecuencia y porcentaje.":standardNote;
    if(!grouped)return;
    const bins=Estadistica.histograma(stats,Number(slider.value));
    slider.disabled=!stats.rango;
    $("bin-count").value=String(bins.length);
    const peak=Math.max(...bins.map(b=>b.cantidad));
    const edge=x=>{
      const simple=Number(x.toPrecision(8));
      return num(Math.abs(simple-x)<stats.rango/bins.length*1e-6?simple:x);
    };
    $("left-edge").textContent=num(stats.minimo);
    $("right-edge").textContent=stats.rango?num(stats.maximo):"";
    $("bin-tip").textContent=!stats.rango?"Todos los datos tienen el mismo valor. Se muestra un solo grupo.":"Cada intervalo incluye su límite inferior. Solo el último incluye también el superior.";
    bars.replaceChildren();
    bins.forEach(({desde,hasta,cantidad},i)=>{
      const interval=stats.rango?edge(desde)+" ≤ x "+(i===bins.length-1?"≤ ":"< ")+edge(hasta):"x = "+num(desde);
      const message=interval+"   —   "+cantidad+" de "+stats.n+"   ·   "+num(+(100*cantidad/stats.n).toFixed(2))+" %";
      const select=()=>{
        for(const x of bars.children)x.setAttribute("aria-pressed",String(x===b));
        $("bin-readout").textContent=message;
      };
      const b=button("","bin",select);
      b.setAttribute("aria-label","Intervalo "+(i+1)+" de "+bins.length+", "+message);
      b.onfocus=b.onpointerenter=select;
      b.style.setProperty("--height",cantidad/peak*83+"%");
      b.append(el("span","",cantidad),el("i",""));
      bars.append(b);
    });
    bars.children[bins.findIndex(b=>b.cantidad===peak)].click();
  }
  $("by-bin").onclick=()=>{grouped=true;draw()};
  $("by-value").onclick=()=>{grouped=false;draw()};
  slider.oninput=draw;
  $("stats-form").addEventListener("atlas:resultados",({detail})=>{
    stats=detail.result;
    if(stats){standardNote=$("chart-note").textContent;draw()}
    else {bars.replaceChildren();$("bin-readout").textContent=""}
  });

  // Cada fila contiene la pregunta, la respuesta, dos distractores y el razonamiento.
  const bank=[
    [
      ["En 4, 6, 6, 8 y 11, cambia el 11 por 41. ¿Qué medida cambia más?","La media","La mediana","La moda","La suma aumenta en 30. Al dividir entre cinco, la media pasa de 7 a 13. La mediana y la moda se quedan en 6.",[["Media",7,13],["Mediana",6,6],["Moda",6,6]]],
      ["Cuatro estudiantes tardan 8, 3, 10 y 6 minutos. ¿Cuál es la mediana?","7 minutos","6 minutos","8 minutos","Al ordenar se obtiene 3, 6, 8 y 10. El promedio de los dos centrales es (6 + 8) ÷ 2 = 7."],
      ["Una clase leyó 2, 2, 3, 5 y 5 libros. ¿Qué valores son modas?","2 y 5","Solo 2","Solo 3","Tanto 2 como 5 aparecen dos veces. Comparten la frecuencia más alta.",[["2 libros",0,2],["3 libros",0,1],["5 libros",0,2]]],
      ["Las notas son 11, 14, 16 y 19. ¿Cuál es el rango?","8","15","19","Restamos la nota menor de la mayor. La distancia entre 11 y 19 es 8."],
      ["¿Qué escala corresponde a satisfacción baja, media y alta?","Ordinal","Nominal","De razón","Hay un orden entre las categorías, pero la distancia entre dos niveles consecutivos no está definida."]
    ],[
      ["En un grupo de 20 estudiantes, 8 van a pie. ¿Qué porcentaje representan?","40 %","8 %","25 %","La frecuencia relativa es 8 ÷ 20 = 0,4. Al multiplicar por 100 se obtiene 40 %."],
      ["¿Cuántos de estos tiempos caen en [5, 10)? Los tiempos son 4, 5, 7, 9 y 10.","3","4","2","El 5 sí entra y el 10 queda fuera. Contamos 5, 7 y 9."],
      ["¿Qué gráfico permite ver cómo se distribuyen las estaturas por intervalos?","Histograma","Gráfico circular","Diagrama de dispersión","Un histograma organiza una variable numérica en intervalos contiguos. Con anchos iguales, la altura puede indicar la frecuencia."],
      ["Tres intervalos sucesivos tienen frecuencias 3, 5 y 2. ¿Cuál es el porcentaje acumulado hasta el segundo?","80 %","50 %","30 %","Los dos primeros suman 8 de 10 observaciones. La frecuencia acumulada incluye todos los intervalos anteriores.",[["Grupo 1",3,3],["Grupo 2",5,8],["Grupo 3",2,10]]],
      ["Quieres cruzar el turno de clases con el medio de transporte. ¿Qué tabla usarías?","De contingencia","De una sola variable","De medias por edad","Una tabla de contingencia cuenta los casos de cada combinación de categorías de las dos variables."]
    ],[
      ["De 480 estudiantes se eligen 60 para una encuesta. ¿Cuál es el tamaño de la muestra?","60","420","480","La población son los 480 estudiantes. La muestra es el subconjunto de 60 que se eligió."],
      ["Se dividen los estudiantes por semestre y se sortea una muestra dentro de cada semestre. ¿Qué muestreo es?","Estratificado","Por conveniencia","Por conglomerados completos","Cada semestre es un estrato. Se escogen personas de cada uno, lo que garantiza su representación."],
      ["¿Qué evalúa el alfa de Cronbach en una escala de varios ítems?","Consistencia interna","Tamaño de la población","Media de las notas","Evalúa en qué medida se relacionan las respuestas a los ítems de la escala. Por sí solo no demuestra validez."],
      ["Se aplica el mismo cuestionario dos veces al mismo grupo para evaluar su estabilidad. ¿Qué método es?","Test y retest","Mitades partidas","Muestreo aleatorio","Se comparan las puntuaciones obtenidas en dos momentos para evaluar la estabilidad temporal."],
      ["Para medir hábitos de estudio, ¿qué pregunta recoge una única variable claramente definida?","¿Cuántos minutos estudiaste ayer?","¿Estudias y duermes bien?","¿Estudias bastante?","Los minutos tienen una unidad concreta y la pregunta delimita el período de recuerdo."]
    ],[
      ["Se rechaza una hipótesis nula que era verdadera. ¿Qué ocurrió?","Error de tipo I","Error de tipo II","Aumento de la muestra","Un error de tipo I consiste en rechazar una hipótesis nula verdadera. El tipo II consiste en no rechazar una falsa."],
      ["El valor p es 0,03 y el nivel de significación es 0,05. ¿Qué decisión corresponde?","Rechazar la hipótesis nula","No rechazar la hipótesis nula","Afirmar que la causa está probada","Como 0,03 es menor que 0,05, se rechaza la hipótesis nula bajo los supuestos de la prueba. Esto no establece causalidad."],
      ["¿Qué coeficiente mide la asociación lineal entre horas de estudio y nota, ambas numéricas?","Pearson","Alfa de Cronbach","Chi cuadrado","El coeficiente de Pearson mide dirección e intensidad de una relación lineal. No demuestra causalidad."],
      ["Quieres medir la asociación monótona entre dos clasificaciones por rangos. ¿Qué coeficiente usarías?","Spearman","Media aritmética","Varianza","Spearman compara los rangos de las observaciones y permite estudiar asociaciones monótonas."],
      ["Con observaciones independientes y frecuencias esperadas suficientes, ¿cómo contrastas la independencia entre dos variables categóricas?","Chi cuadrado de independencia","Correlación de Pearson","Prueba t de medias","Se comparan las frecuencias observadas de la tabla de contingencia con las esperadas bajo independencia."]
    ]
  ].map((rows,i)=>rows.map(([q,ok,a,b,why,chart])=>({unit:i+1,q,ok,options:[ok,a,b],why,chart})));
  function shuffle(list){
    const copy=[...list];
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  const key="jarvis-desafio-v1";
  const modes=[
    ["Entrenamiento","5 preguntas de una unidad · Sin reloj","Explorador"],
    ["Contrarreloj","5 preguntas del curso · 60 segundos","Velocista"],
    ["Desafío final","8 preguntas de las cuatro unidades · Sin reloj","Analista"]
  ];
  let progress=[0,0,0],unit="1",game=null,timer=null;
  try{
    const old=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(old)&&old.length===3&&old.every(x=>Number.isInteger(x)&&x>=0&&x<=100))progress=old;
  }catch{/* Sin almacenamiento, se conservan las marcas en memoria. */}
  function heading(node){
    if(root.hidden||location.hash!=="#laboratorio")return;
    node.tabIndex=-1;
    node.focus({preventScroll:true});
    if(root.getBoundingClientRect().top<80||root.getBoundingClientRect().top>innerHeight*.42)root.scrollIntoView({block:"start"});
  }
  function menu(focus=false){
    const title=el("h3","","Pon a prueba lo que sabes");
    const section=el("div","tasks");
    const pick=el("select","");pick.id="practice-unit";
    for(const u of units)pick.add(new Option(u.nombre,u.id));
    pick.value=unit;pick.onchange=()=>{unit=pick.value};
    const label=el("label","","Practicar una unidad");label.htmlFor=pick.id;
    modes.forEach(([name,desc,badge],i)=>{
      const card=el("section","task");
      card.append(el("span","micro","0"+(i+1)+"  /  "+(progress[i]>=80?"✦ "+badge:"Mejor marca · "+progress[i]+" %")),el("h4","",name),el("p","",desc));
      if(i===0)card.append(label,pick);
      const play=button("Empezar   →","button "+(i?"ghost":"primary"),()=>start(i));
      play.setAttribute("aria-label","Empezar "+name);card.append(play);section.append(card);
    });
    root.replaceChildren(el("span","micro accent","PRÁCTICA PERSONAL"),title,section,el("p","fine","Gana la insignia de cada modalidad con al menos el 80 % de aciertos. Tus mejores marcas se guardan en este navegador."));
    if(focus)heading(title);
  }
  function start(mode){
    const questions=mode===0?bank[+unit-1]:mode===1?shuffle(bank.flat()).slice(0,5):shuffle(bank.flatMap(list=>shuffle(list).slice(0,2)));
    game={mode,questions,score:0,i:0,locked:false,deadline:Date.now()+60000,missed:[]};
    question();
    if(mode===1)timer=setInterval(tick,200);
  }
  function tick(){
    if(game?.mode!==1)return;
    const left=Math.ceil((game.deadline-Date.now())/1000);
    if(left<=0)return finish(true);
    const clock=$("remaining");
    if(clock)clock.textContent=left+" s";
  }
  function finish(expired=false){
    if(!game)return;
    clearInterval(timer);
    const {mode,questions,score,missed,i,locked}=game;
    game=null;
    const mark=Math.round(100*score/questions.length);
    progress[mode]=Math.max(mark,progress[mode]);
    let saved=true;
    try{localStorage.setItem(key,JSON.stringify(progress))}catch{saved=false}
    const h=el("h3","",score+" de "+questions.length+" aciertos · "+mark+" %");
    const actions=el("div","task-actions");
    actions.append(button("Repetir","button primary",()=>start(mode)),button("Elegir modalidad","button ghost",()=>menu(true)));
    root.replaceChildren(el("span","micro accent",expired?"TIEMPO AGOTADO":"RONDA COMPLETADA"),h,
      el("p","", (mark>=80?"✦ Insignia "+modes[mode][2]+" · ":"")+"Mejor marca "+progress[mode]+" %"+(saved?"":" · Solo en esta sesión")),actions);
    if(expired)missed.push(...questions.slice(i+Number(locked)));
    if(missed.length){
      const recap=el("details","recap");
      recap.append(el("summary","","Repasar preguntas pendientes o incorrectas ("+missed.length+")"));
      missed.forEach(item=>recap.append(el("h4","",item.q),el("p","",item.ok+". "+item.why)));
      root.append(recap);
    }
    heading(h);
  }
  function question(){
    const g=game,item=g.questions[g.i];
    g.locked=false;
    const strip=el("div","round-top");
    const right=el("span","","");right.id="remaining";right.setAttribute("role","timer");
    strip.append(el("span","micro accent","U"+item.unit+" · "+modes[g.mode][0]+"   /   "+(g.i+1)+" de "+g.questions.length),right,button("Salir","quit",()=>{clearInterval(timer);game=null;menu(true)}));
    const track=el("div","track"),line=el("i","");
    line.style.width=100*(g.i+1)/g.questions.length+"%";track.append(line);
    const h=el("h3","",item.q),answers=el("div","answers"),output=el("div","feedback");
    output.setAttribute("role","status");
    const next=button(g.i+1===g.questions.length?"Ver resultado":"Siguiente   →","button primary",()=>{
      if(!g.locked||game!==g)return;
      if(++g.i===g.questions.length)finish();else question();
    });
    next.hidden=true;
    shuffle(item.options).forEach((choice,i)=>{
      const choose=button("","option",()=>{
        if(g.locked||game!==g)return;
        if(g.mode===1&&Date.now()>=g.deadline)return finish(true);
        g.locked=true;
        const correct=choice===item.ok;
        if(correct)g.score++;else g.missed.push(item);
        for(const answer of answers.children){
          answer.disabled=true;
          if(answer.lastChild.textContent===item.ok)answer.classList.add("correct");
          else if(answer===choose)answer.classList.add("wrong");
        }
        output.append(el("strong","",correct?"¡Correcto!":"Respuesta correcta · "+item.ok),el("p","",item.why));
        if(item.chart){
          const graph=el("div","comparison");
          const high=Math.max(...item.chart.flatMap(a=>a.slice(1)));
          for(const [label,from,to] of item.chart){
            const bar=el("i","");
            bar.style.setProperty("--before",from/high*100+"%");
            bar.style.width=to/high*100+"%";
            graph.append(el("span","",label),bar,el("strong","",from+" → "+to));
          }
          output.append(graph);
        }
        next.hidden=false;
        if(g.mode===1&&g.i===g.questions.length-1){clearInterval(timer);right.textContent="Listo"}
        next.focus({preventScroll:true});
        if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:"end"});
      });
      choose.append(el("span","",String.fromCharCode(65+i)),el("strong","",choice));answers.append(choose);
    });
    root.replaceChildren(strip,track,h,answers,output,next);
    tick();heading(h);
  }
  function show(challenge,simulation=false){
    $("simulations").hidden=!simulation;pressed("simulation-tab",simulation);
    root.hidden=!challenge;$("workbench").hidden=challenge||simulation;
    pressed("challenge-tab",challenge);pressed("analyze-tab",!challenge&&!simulation);
    if(!challenge&&game?.mode===1){clearInterval(timer);game=null;menu()}
    if(challenge){
      document.dispatchEvent(new Event("jarvis:silencio"));
      if(!root.childElementCount)menu();
    }
  }
  $("simulation-tab").onclick=()=>show(false,true);
  $("challenge-tab").onclick=()=>show(true);
  $("analyze-tab").onclick=()=>show(false);
  document.addEventListener("jarvis:practica",({detail})=>{
    show(detail==="challenge");
    if(detail==="histogram"&&stats)$("by-bin").click();
    const target=detail==="challenge"?root:stats?$("distribution"):$("data-input");
    target.scrollIntoView({block:"start"});
  });
  // El reloj sigue corriendo al consultar otra pestaña, sin capturar allí el foco.
  window.addEventListener("hashchange",()=>{
    if(location.hash!=="#laboratorio"&&game?.mode===1){clearInterval(timer);game=null;menu()}
  });
})();
