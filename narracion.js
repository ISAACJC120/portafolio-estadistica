/* Narración de los resultados a partir de una sola pista de voz de Jarvis.
   Las marcas son milisegundos en atlas-cifras.mp3. No se envían valores al servidor. */
(function (root) {
  'use strict';
  const cortes={
    0:[100,499],
    1:[579,917],
    2:[997,1446],
    3:[1526,1936],
    4:[2016,2475],
    5:[2555,3080],
    6:[3160,3693],
    7:[3773,4315],
    8:[4395,4846],
    9:[4926,5440],
    10:[5520,6096],
    11:[6176,6602],
    12:[6682,7136],
    13:[7216,7613],
    14:[7693,8205],
    15:[8285,8725],
    16:[8805,9466],
    17:[9546,10197],
    18:[10277,10954],
    19:[11034,11685],
    20:[11765,12232],
    21:[12312,12957],
    22:[13037,13706],
    23:[13786,14491],
    24:[14571,15343],
    25:[15423,16183],
    26:[16263,16996],
    27:[17076,17836],
    28:[17916,18659],
    29:[18739,19462],
    30:[19542,19994],
    40:[20074,20638],
    50:[20718,21436],
    60:[21516,22143],
    70:[22223,22871],
    80:[22951,23589],
    90:[23669,24309],
    100:[24389,24874],
    200:[25677,26338],
    300:[26418,27066],
    400:[27146,27936],
    500:[28016,28638],
    600:[28718,29467],
    700:[29547,30359],
    800:[30439,31238],
    900:[31318,32128],
    ciento:[24954,25597],
    mil:[32208,32711],
    menos:[32791,33238],
    coma:[33318,33626],
    y:[33706,33917],
    un:[33997,34324],
    veintiun:[34404,34952],
    millon:[35032,35663],
    millones:[35743,36390],
    billon:[36470,37124],
    billones:[37204,37885],
    suma:[37965,39467],
    dividir:[39547,41145],
    media:[41225,42756],
    centrales:[42836,44702],
    promedio:[44782,46562],
    central:[46642,51722],
    sinModa:[51802,54538],
    moda:[54618,55606],
    frecuente:[55686,57241],
    aparece:[57321,58106],
    veces:[58186,58861],
    varias:[58941,60085],
    frecuentes:[60165,62003],
    cada:[62083,63325],
    tabla:[63405,65814],
    rango:[65894,68911],
    solo:[68991,70046],
    coinciden:[70126,72264],
    cero:[72344,73548],
    sin:[73628,74530],
    iguales:[74610,76312],
    mismo:[76392,79652],
    minimo:[79732,80791],
    maximo:[80871,81979],
    diferencia:[82059,83916],
    aprox:[83996,85204]
  };
  const formato=new Intl.NumberFormat('es-EC',{maximumFractionDigits:6,useGrouping:false});

  // Escala larga del español. La suma del laboratorio puede llegar a 2.000 billones.
  function entero(n,apocopar=false){
    if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Entero no representable');
    if(n<30){
      if(apocopar && n===1)return ['un'];
      if(apocopar && n===21)return ['veintiun'];
      return [String(n)];
    }
    if(n<100){
      const resto=n%10;
      return [String(n-resto),...(resto?['y',...entero(resto,apocopar)]:[])];
    }
    if(n<1000){
      const resto=n%100;
      return [n<200&&resto?'ciento':String(n-resto),...(resto?entero(resto,apocopar):[])];
    }
    for(const [escala,uno,varios] of [[1e12,'billon','billones'],[1e6,'millon','millones'],[1000,'mil','mil']]){
      if(n<escala)continue;
      const cociente=Math.floor(n/escala), resto=n%escala;
      const prefijo=cociente===1?[uno]:[...entero(cociente,true),varios];
      return resto?[...prefijo,...entero(resto,apocopar)]:prefijo;
    }
  }

  function numero(valor){
    const mostrado=formato.format(valor);
    const [unidades,decimales='']=mostrado.replace('-','').split(',');
    const redondeado=Number(mostrado.replace(',','.'));
    const aprox=Math.abs(redondeado-valor)>Number.EPSILON*Math.max(1,Math.abs(valor))*2;
    const partes=[];
    if(aprox)partes.push('aprox',50);
    if(redondeado<0)partes.push('menos');
    partes.push(...entero(Number(unidades)));
    if(decimales){
      partes.push('coma');
      if(decimales.length===2&&decimales[0]!=='0')partes.push(...entero(Number(decimales)));
      else partes.push(...decimales);
    }
    return {texto:(aprox?'aproximadamente ':'')+mostrado,partes};
  }

  // La misma selección de casos produce la transcripción y su secuencia de voz.
  // Un número en la secuencia indica una pausa en ms. Las palabras son claves de cortes.
  function crear(s){
    const lineas=[],pasos=[];
    const paso=(texto,...partes)=>{lineas.push(texto);pasos.push(partes.flat())};
    const media=numero(s.media), mediana=numero(s.mediana);
    if(s.n===1){
      paso('Solo hay un dato. La media y la mediana coinciden en '+media.texto+'.','solo',275,'coinciden',75,media.partes);
      paso('El rango es cero. No hay moda.','cero',210,'sin');
    }else if(s.rango===0){
      paso('Todos los datos son iguales.','iguales');
      paso('La media, la mediana y la moda tienen el mismo valor, '+media.texto+'. El rango es cero.','mismo',120,media.partes,380,'cero');
    }else{
      const suma=numero(s.suma), mid=Math.floor(s.n/2);
      paso('La suma de los datos es '+suma.texto+'. Al dividir el total entre '+s.n+', obtenemos una media de '+media.texto+'.',
        'suma',35,suma.partes,300,'dividir',25,entero(s.n),180,'media',25,media.partes);
      if(s.n%2){
        paso('Al ordenar los datos, el valor central es la mediana. En este caso es '+mediana.texto+'.',
          'central',45,mediana.partes);
      }else{
        const a=numero(s.ordenados[mid-1]), b=numero(s.ordenados[mid]);
        paso('Los dos valores centrales son '+a.texto+' y '+b.texto+'. Su promedio nos da la mediana, '+mediana.texto+'.',
          'centrales',30,a.partes,75,'y',65,b.partes,310,'promedio',65,mediana.partes);
      }
      const cuantos=s.modas.length, veces=entero(s.maximaFrecuencia);
      if(!cuantos)paso('Ningún valor se repite, así que no hay moda.','sinModa');
      else if(cuantos===1){
        const moda=numero(s.modas[0]);
        paso('La moda es '+moda.texto+'. Es el valor más frecuente. Aparece '+s.maximaFrecuencia+' veces.',
          'moda',25,moda.partes,280,'frecuente',230,'aparece',20,veces,15,'veces');
      }else if(cuantos<=4){
        const valores=s.modas.map(numero), lista=[];
        valores.forEach((n,i)=>{
          if(i===cuantos-1)lista.push(70,'y',65);
          else if(i)lista.push(140);
          lista.push(...n.partes);
        });
        paso('Hay varias modas. Los valores más frecuentes son '+valores.slice(0,-1).map(n=>n.texto).join(', ')+' y '+valores.at(-1).texto+'. Cada uno aparece '+s.maximaFrecuencia+' veces.',
          'varias',200,'frecuentes',80,lista,275,'cada',20,veces,15,'veces');
      }else{
        paso('Hay varias modas. Puede consultarlas en la tabla de frecuencias. Cada valor modal aparece '+s.maximaFrecuencia+' veces.',
          'varias',180,'tabla',245,'cada',10,veces,15,'veces');
      }
      const minimo=numero(s.minimo),maximo=numero(s.maximo),rango=numero(s.rango);
      paso('El mínimo es '+minimo.texto+'. El máximo es '+maximo.texto+'. La diferencia nos da un rango de '+rango.texto+'.',
        'minimo',30,minimo.partes,260,'maximo',30,maximo.partes,270,'diferencia',30,rango.partes);
    }
    return {lineas,pasos};
  }

  function secuencia(pasos){
    const piezas=[],inicios=[];
    let ms=65;
    for(const paso of pasos){
      inicios.push(ms/1000);
      for(const parte of paso){
        if(typeof parte==='number'){ms+=parte;continue}
        const [inicio,fin]=cortes[parte];
        piezas.push({inicio,fin,ms});
        ms+=fin-inicio;
      }
      ms+=355;
    }
    return {piezas,inicios,duracion:ms/1000};
  }

  let contexto, pista;
  async function cargar(ctx){
    if(!pista){
      pista=fetch('./atlas-cifras.mp3').then(res=>{
        if(!res.ok)throw Error('No se pudo cargar la voz');
        return res.arrayBuffer();
      }).then(bytes=>ctx.decodeAudioData(bytes)).catch(error=>{pista=null;throw error});
    }
    return pista;
  }
  // Un único reproductor para toda la explicación evita los saltos entre MP3 cortos.
  function reproducir(pasos,estilo,paso,fin,fallo){
    let activo=true,fuente,reloj,espera;
    function detener(){
      activo=false;
      clearInterval(reloj);
      clearTimeout(espera);
      if(fuente){
        fuente.onended=null;
        try{fuente.stop()}catch{}
        fuente.disconnect();
        fuente=null;
      }
    }
    function error(){if(activo){detener();fallo()}}
    async function iniciar(){
      const Motor=root.AudioContext||root.webkitAudioContext;
      if(!contexto||contexto.state==='closed')contexto=new Motor({sampleRate:24000});
      const ctx=contexto;
      const [,banco]=await Promise.all([ctx.resume(),cargar(ctx)]);
      if(!activo)return;
      clearTimeout(espera);
      const {piezas,inicios,duracion}=secuencia(pasos);
      const hz=banco.sampleRate,muestra=ms=>Math.round(ms*hz/1000);
      const mezcla=ctx.createBuffer(1,Math.ceil(duracion*hz),hz);
      const original=banco.getChannelData(0),salida=mezcla.getChannelData(0);
      for(const {inicio,fin,ms} of piezas){
        if(muestra(fin)>original.length)throw Error('Grabación incompleta');
        salida.set(original.subarray(muestra(inicio),muestra(fin)),muestra(ms));
      }
      fuente=ctx.createBufferSource();
      fuente.buffer=mezcla;
      const ritmo=estilo==='slow' ? .90 : estilo==='natural' ? 1.055 : 1;
      fuente.playbackRate.value=ritmo;
      fuente.connect(ctx.destination);
      fuente.onended=()=>{if(activo){detener();fin()}};
      const comienzo=ctx.currentTime;
      let indice=0;
      paso(0);
      reloj=setInterval(()=>{
        if(!activo)return;
        const t=(ctx.currentTime-comienzo)*ritmo;
        while(indice+1<inicios.length&&inicios[indice+1]<=t)paso(++indice);
      },75);
      fuente.start(comienzo);
    }
    espera=setTimeout(error,12000);
    iniciar().catch(error);
    return detener;
  }
  const api={crear,entero,numero,secuencia,reproducir,cortes};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.AtlasCalculos=api;
})(globalThis);
