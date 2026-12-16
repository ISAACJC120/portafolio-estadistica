// Búsqueda local sobre todas las fichas, incluso si el visitante aplicó filtros.
(() => {
  'use strict';
  const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const words={uno:'1',una:'1',primera:'1',dos:'2',segunda:'2',tres:'3',tercera:'3',cuatro:'4',cuarta:'4'};
  const unitRE=/\b(?:unidad|u)\s*(\d+|uno|una|dos|tres|cuatro)\b|\b(primera|segunda|tercera|cuarta) unidad\b/;
  const numberRE=/\b(?:evidencias?|trabajos?|mapas?|pdf|deber|tareas?|leccion|ensayo|laboratorios?|examen)\s+(?:(?:n|no|numero) )?(\d+|uno|dos|tres|cuatro)\b/;
  const stop=new Set(('a al de del sobre para por con los las un una informe informes unos unas en el la que me mis mi donde cual cuales es y o hay tengo tiene encuentras quiero favor dame puedes puedo necesito ver ir verlos abrir abre abreme mostrar muestra muestrame lista listar llevame encuentra encuentrame busca buscar buscame localiza localizar jarvis trabajos trabajo tarea tareas evidencia evidencias archivos archivo documento documentos drive pdf todos todas todo curso hice hicimos he hecho relacionado temas tema relacionada relacionados relacionadas acerca trata hable habla contiene aprendi aprendiste reflexion').split(' '));
  const singular=w=>w==='examenes'?'examen':w.length>5&&/(?:ales|ones|res)$/.test(w)?w.slice(0,-2):w.length>=5?w.replace(/s$/,''):w;
  const terms=s=>[...new Set(normalize(s).split(' ').filter(w=>w&&!stop.has(w)).map(singular))];
  // Acepta un único error de escritura en palabras largas.
  function similar(a,b){
    if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
    if(b.length>a.length)return similar(b,a);
    let errors=0;
    for(let i=0,j=0;i<a.length;i++,j++){
      if(a[i]===b[j])continue;
      if(++errors>1)return false;
      if(a.length!==b.length)j--;
    }
    return true;
  }
  function score(t,field){
    if(field.includes(t))return 3;
    if(t.length>=4&&field.some(w=>w.startsWith(t)))return 2;
    return field.some(w=>similar(t,w))?1:0;
  }
  function create(list,sections){
    const weights=[5,4,2,1];
    const index=list.map(e=>{
      const section=sections.find(s=>s.id===e.seccion)?.nombre||'Otros trabajos';
      return {e,section,fields:[terms(e.titulo),terms(section),terms(e.descripcion),terms(e.reflexion)]};
    });
    return input=>{
      let q=normalize(input);
      const onlyPDF=/\bpdf\b/.test(q);
      const onlyDrive=/\bdrive\b/.test(q);
      const u=q.match(unitRE);
      const unit=u&&(words[u[1]||u[2]]||String(Number(u[1])));
      q=q.replace(unitRE,' ');
      const num=q.match(numberRE);
      if(num)q=q.replace(num[0],num[0].split(' ')[0]);
      const number=num&&Number(words[num[1]]||num[1]);
      const query=terms(q);
      const matches=[];
      for(const {e,section,fields} of index){
        if((unit&&unit!==String(e.unidad))||(num&&number!==Number(e.numero)))continue;
        if((onlyPDF&&!e.pdf)||(onlyDrive&&!e.url))continue;
        let points=0,valid=true;
        for(const term of query){
          const best=Math.max(...fields.map((words,i)=>score(term,words)*weights[i]));
          if(!best){valid=false;break}
          points+=best;
        }
        if(valid)matches.push({e,section,points});
      }
      return matches.sort((a,b)=>b.points-a.points);
    };
  }
  window.BuscarEvidencias={create,terms};
})();
