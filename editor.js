(() => {
  'use strict';
  const $=id=>document.getElementById(id), groups=window.PORTAFOLIO.secciones;
  const select=$('group'), list=$('rows'), form=$('editor'), modal=document.querySelector('dialog');
  const repo='ISAACJC120/portafolio-estadistica';
  const api='https://api.github.com/repos/'+repo;
  const here=location.hostname==='isaacjc120.github.io' && location.pathname==='/portafolio-estadistica/editor.html';
  const local=['127.0.0.1','localhost'].includes(location.hostname);
  const drafts=new Map(), savedNotes=new Map();
  let original, current, busy=false, checking=false, viewerUrl, dirty=false;
  const n2=n=>String(n).padStart(2,'0');
  const slug=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55);
  const files=()=>[...drafts.values()].filter(d=>d.file);
  function status(text,error=false){
    $('state').textContent=text;
    $('state').classList.toggle('error',error);
  }
  function update(){
    const total=[...drafts.values()].filter(d=>!d.original).length;
    $('counter').textContent=total+' '+(total===1?'trabajo nuevo':'trabajos nuevos')+' · '+(files().reduce((sum,d)=>sum+d.file.size,0)/1e6).toFixed(1)+' MB';
    $('back').href='./#seccion-'+current;
  }
  function changeGroup(){
    if(current)savedNotes.set(current,$('reflection').value.trim());
    current=select.value;
    for(const [row,d] of drafts)row.hidden=d.seccion!==current;
    $('reflection').value=savedNotes.get(current)??original.reflexiones[current]??'';
    update();
  }
  function preview(file){
    viewerUrl=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));
    modal.querySelector('iframe').src=viewerUrl;modal.showModal();
  }
  $('close').onclick=()=>modal.close();
  modal.onclose=()=>{
    modal.querySelector('iframe').removeAttribute('src');
    URL.revokeObjectURL(viewerUrl);
  };
  function add(file=null,prior=null){
    const row=$('row').content.firstElementChild.cloneNode(true);
    const fields=Object.fromEntries([...row.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el]));
    const seccion=prior?.seccion||current;
    const used=[...drafts.values()].filter(d=>d.seccion===seccion).map(d=>Number(d.fields.numero.value));
    fields.numero.value=prior?.numero||n2(Math.max(0,...used)+1);
    fields.titulo.value=prior?.titulo || (file?file.name.replace(/\.pdf$/i,'').replace(/_+/g,' ').slice(0,160):'');
    fields.url.value=prior?.url||'';
    fields.fecha.value=prior?.fecha||'';
    fields.descripcion.value=prior?.descripcion||'';
    fields.reflexion.value=prior?.reflexion||'';
    fields.url.required=!file && !prior?.pdf;
    row.querySelector('.filename').textContent=prior?'Publicado · '+prior.titulo:file?.name||'Documento de Drive';
    row.querySelector('.preview').hidden=!file;
    row.querySelector('.preview').onclick=()=>preview(file);
    row.querySelector('.remove').hidden=!!prior;
    row.querySelector('.remove').onclick=()=>{drafts.delete(row);row.remove();update()};
    row.hidden=current!==seccion;
    drafts.set(row,{file,original:prior,fields,seccion});list.append(row);
    if(!prior){dirty=true;update()}
    return fields;
  }
  $('add').onclick=()=>add().titulo.focus();
  async function importFiles(batch){
    if(busy||checking||!batch.length)return;
    checking=true;select.disabled=true;$('send').disabled=true;
    const warnings=[];
    try{
      let sum=files().reduce((n,d)=>n+d.file.size,0);
      for(const file of Array.from(batch).sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true}))){
        const why=()=> {
          if(!/\.pdf$/i.test(file.name))return 'elige un PDF';
          if(!file.size||file.size>20000000)return 'tamaño no válido';
          if(sum+file.size>60000000)return 'el lote supera los 60 MB';
          if(files().some(d=>d.seccion===current&&d.file.name===file.name&&d.file.size===file.size))return 'ya seleccionado';
        };
        const error=why();
        if(error||await file.slice(0,5).text()!=='%PDF-'){
          warnings.push(file.name+' · '+(error||'no se reconoce como PDF'));continue;
        }
        sum+=file.size;add(file);
      }
      status(warnings.join('\n'),!!warnings.length);
      $('counter').textContent+=warnings.length?' · '+warnings.length+' omitidos':'';
      if(warnings.length)$('counter').textContent+=' · '+warnings[0];
    }catch{status('No se pudo abrir el archivo. Vuelve a seleccionarlo.',true)}
    finally{checking=false;select.disabled=false;$('send').disabled=false;$('files').value=''}
  }
  $('files').onchange=e=>importFiles(e.target.files);
  const drop=$('drop');
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');if(!$('inputs').disabled)importFiles(e.dataTransfer.files)};
  select.onchange=changeGroup;
  form.addEventListener('input',e=>{
    if(!['access','approve','group'].includes(e.target.id)){dirty=true;$('approve').checked=false}
  });
  window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
  function drive(value){
    try{
      const url=new URL(value);
      return url.origin==='https://drive.google.com'&&!url.username&&!url.password &&
        (/^\/file\/d\/[\w-]+(?:\/|$)/.test(url.pathname)||(['/open','/uc'].includes(url.pathname)&&/^[\w-]+$/.test(url.searchParams.get('id')||'')));
    }catch{return false}
  }
  function prepare(){
    savedNotes.set(current,$('reflection').value.trim());
    const updated=structuredClone(original), uploads=[], ids=new Set();
    for(const [k,value] of savedNotes)if(value||original.reflexiones[k])updated.reflexiones[k]=value;
    updated.evidencias=[];
    for(const {fields,file,original:prior,seccion} of drafts.values()){
      const data={...prior,seccion};
      for(const [key,el] of Object.entries(fields))data[key]=el.value.trim();
      const issue=(el,text)=>{
        select.value=seccion;changeGroup();el.focus();
        throw Error(text);
      };
      if(!/^\d{1,4}$/.test(data.numero)||Number(data.numero)<1)issue(fields.numero,'El número debe estar entre 1 y 9999.');
      data.numero=n2(Number(data.numero));
      const id=seccion+'/'+data.numero;
      if(ids.has(id))issue(fields.numero,'Hay dos trabajos con el mismo número en este apartado.');
      ids.add(id);
      if(!data.titulo)issue(fields.titulo,'Introduce un título.');
      if((!file&&!data.pdf&&!data.url)||(data.url&&!drive(data.url)))issue(fields.url,'Usa el enlace de un archivo individual de Google Drive.');
      if(file){
        const folder=groups.find(group=>group.id===seccion).nombre.replaceAll(' ','');
        data.pdf='pdf/'+seccion+'/'+[slug(folder),data.numero,slug(data.titulo)||'Trabajo',data.fecha||'SinFecha','Chavez'].join('_')+'.pdf';
        if(original.evidencias.some(d=>d.pdf===data.pdf))issue(fields.numero,'Este archivo ya existe. Elige otro número.');
        uploads.push({path:data.pdf,file});
      }
      updated.evidencias.push(data);
    }
    if(JSON.stringify(updated)===JSON.stringify(original))throw Error('Añade un trabajo o modifica una reflexión antes de publicar.');
    return {updated,uploads};
  }
  function base64(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(Error('No se pudo leer el PDF.'));
      reader.readAsDataURL(file);
    });
  }

  async function publish(token,{updated,uploads}){
    // Las credenciales solo viajan a la API del repositorio elegido.
    async function request(path,method='GET',body){
      const response=await fetch(api+path,{
        method,redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined
      });
      if(!response.ok){
        const reason={
          401:'El token no es válido o caducó.',
          403:'Revisa que el token permita escribir en Contents y que no se haya agotado la cuota.',
          404:'No se encontró el archivo o no hay acceso al repositorio.',
          409:'Hay cambios recientes en GitHub. Comprueba el archivo antes de reintentar.',
          422:'GitHub rechazó el cambio. Revisa si se ha actualizado el portafolio.'
        };
        throw Error(reason[response.status]||'GitHub respondió con el código '+response.status+'. Revisa el repositorio antes de reintentar.');
      }
      return response.json();
    }
    status('Comprobando la versión de GitHub…');
    const ref=await request('/git/ref/heads/main');
    const head=ref.object.sha;
    const [parent,manifest]=await Promise.all([request('/git/commits/'+head),request('/contents/archivo.json?ref='+head)]);
    if(manifest.encoding!=='base64')throw Error('No se pudo leer el índice de evidencias.');
    const raw=new TextDecoder().decode(Uint8Array.from(atob(manifest.content),c=>c.charCodeAt(0)));
    if(JSON.stringify(JSON.parse(raw))!==JSON.stringify(original))throw Error('El archivo cambió desde que abriste el editor. Se ha detenido la subida para conservar los cambios. Espera a que Pages se actualice y vuelve a abrir el editor.');
    const tree=[];
    for(const [index,{file,path}] of uploads.entries()){
      status('Subiendo PDF '+(index+1)+' de '+uploads.length+'…');
      const blob=await request('/git/blobs','POST',{content:await base64(file),encoding:'base64'});
      tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
    }
    status('Guardando el lote en una única actualización…');
    tree.push({path:'archivo.json',mode:'100644',type:'blob',content:JSON.stringify(updated,null,2)+'\n'});
    const next=await request('/git/trees','POST',{base_tree:parent.tree.sha,tree});
    const commit=await request('/git/commits','POST',{message:'Actualizar evidencias y reflexiones de Estadística',tree:next.sha,parents:[head]});
    await request('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
    return commit.sha;
  }
  // Permite detectar errores de otra sección sin dejar un campo oculto sin foco.
  form.addEventListener('invalid',e=>{
    const item=drafts.get(e.target.closest('article'));
    if(item && current!==item.seccion){select.value=item.seccion;changeGroup()}
  },true);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy||checking)return;
    try{
      if(!(here||local)||!window.isSecureContext || window.top!==window.self)throw Error('Abre el editor directamente desde el sitio oficial del portafolio.');
      const packet=prepare();
      const token=$('access').value.trim();
      $('access').value='';
      if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token))throw Error('Usa un token de acceso específico de GitHub válido solo para este repositorio.');
      busy=true;$('inputs').disabled=true;$('state').scrollIntoView({block:'center'});
      const sha=await publish(token,packet);
      busy=false;dirty=false;
      status('Guardado en GitHub. Cuando termine la publicación de Pages, vuelve al portafolio para ver los cambios.');
      $('result').href='https://github.com/'+repo+'/commit/'+sha;
      $('result').hidden=false;
    }catch(error){
      busy=false;$('inputs').disabled=false;
      status(error instanceof TypeError?'No se pudo confirmar el cambio. Comprueba la conexión y el historial en GitHub antes de repetir.':error.message,true);
    }
  };
  async function init(){
    if((!here&&!local)||window.top!==window.self)throw Error();
    const response=await fetch('./archivo.json',{cache:'no-cache'});
    if(!response.ok)throw Error();
    original=await response.json();
    if(!Array.isArray(original.evidencias)||!original.reflexiones)throw Error();
    for(const group of groups)select.add(new Option(group.nombre,group.id));
    const id=new URLSearchParams(location.search).get('seccion');
    if(groups.some(s=>s.id===id)) select.value=id;
    for(const entry of original.evidencias){
      if(!groups.some(s=>s.id===entry.seccion))throw Error();
      add(null,entry);
    }
    changeGroup();$('inputs').disabled=false;status('');
  }
  init().catch(()=>status('No se pudo abrir el índice. Accede desde el sitio oficial de Isaac o comprueba tu conexión.',true));
})();
