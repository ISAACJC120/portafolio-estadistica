// PDF.js de Mozilla, distribución 6.5.438. Solo se carga al publicar PDF.
import {getDocument,GlobalWorkerOptions} from './pdf.min.js?v=6.5.438';
GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.js?v=6.5.438',import.meta.url).href;

export async function crearPortada(file){
  const job=getDocument({
    data:new Uint8Array(await file.arrayBuffer()),stopAtErrors:true,
    isEvalSupported:false,useWasm:false,isOffscreenCanvasSupported:false,
    disableFontFace:true,useSystemFonts:true,verbosity:0
  });
  const canvas=document.createElement('canvas');
  let timer,render;
  try{
    const draw=async()=>{
      const doc=await job.promise;
      const page=await doc.getPage(1);
      const size=page.getViewport({scale:1});
      const scale=Math.min(860/size.width,900/size.height);
      if(!Number.isFinite(scale)||scale<=0)throw Error('Dimensiones no válidas');
      const viewport=page.getViewport({scale});
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      render=page.render({canvas,viewport,background:'white'});
      await render.promise;
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.82));
      if(image?.type!=='image/webp')throw Error('No se pudo generar la miniatura');
      return {image,pages:doc.numPages};
    };
    const timeout=new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Tiempo de espera agotado')),16000);
    });
    return await Promise.race([draw(),timeout]);
  }finally{
    clearTimeout(timer);
    render?.cancel();
    await job.destroy();
    canvas.width=canvas.height=0;
  }
}
