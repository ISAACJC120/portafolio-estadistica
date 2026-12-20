import * as T from './three.module.min.js';

// El cuerpo comparte perspectiva y matriz de giro con el teclado HTML.
export function iniciar(){
  const root=document.documentElement,rig=document.querySelector('.device-rig'),face=rig.querySelector('.device-stack');
  const canvas=document.createElement('canvas');
  canvas.className='case-mesh body-3d';canvas.setAttribute('aria-hidden','true');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:true});
  if(!context)return;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,20,2400);
  camera.position.z=1150;
  const group=new T.Group(),flip=new T.Matrix4().makeScale(1,-1,1);
  group.matrixAutoUpdate=false;
  const rim=new T.DirectionalLight(0xc9bcff,2.4),spot=new T.PointLight(0x83e9ff,1,0,2);
  rim.position.set(-4,6,4);
  scene.add(group,new T.HemisphereLight(0xfffaff,0x9e8fff,1.3),rim,spot);
  const materials=[
    new T.MeshStandardMaterial({color:0x333259,roughness:.48,metalness:.38}),
    new T.MeshStandardMaterial({color:0x6863a1,roughness:.34,metalness:.32}),
    new T.MeshBasicMaterial({color:0x69ecff}),
    new T.MeshStandardMaterial({color:0x15122c,roughness:.6})
  ];
  let w,h,frame=0,until=0,x=-.27,y=.42;
  function build(){
    for(const part of group.children)part.geometry.dispose();
    group.clear();
    const d=w/20;
    function layer(z,depth,inset,bevel,material){
      const a=w/2-d*(inset+bevel),b=h/2-d*(inset+bevel);
      const t=d*(1.55-inset-bevel),r=d*(2-inset-bevel),s=new T.Shape();
      s.moveTo(-a+t,b);s.lineTo(a-t,b);s.quadraticCurveTo(a,b,a,b-t);
      s.lineTo(a,-b+r);s.quadraticCurveTo(a,-b,a-r,-b);
      s.lineTo(-a+r,-b);s.quadraticCurveTo(-a,-b,-a,-b+r);
      s.lineTo(-a,b-t);s.quadraticCurveTo(-a,b,-a+t,b);
      const geom=new T.ExtrudeGeometry(s,{depth:(depth-2*bevel)*d,bevelSegments:4,curveSegments:9,bevelSize:bevel*d,bevelThickness:bevel*d});
      const mesh=new T.Mesh(geom,materials[material]);
      mesh.position.z=(z+bevel)*d;
      group.add(mesh);
    }
    layer(-1.52,.54,.08,.19,1);
    layer(-1.02,.26,.05,.05,3);
    layer(-.93,.065,.04,.015,2);
    layer(-.79,.63,.01,.1,0);
    layer(-.27,.22,0,.1,1);
    layer(-.16,.16,.06,.07,0);
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    renderer.setSize(w*1.5,h*1.5,false);
    camera.aspect=w/h;camera.fov=360*Math.atan(.75*h/1150)/Math.PI;camera.updateProjectionMatrix();
  }
  function paint(time){
    frame=0;
    if(document.hidden||root.dataset.view!=='inicio'||root.classList.contains('is-booting'))return;
    if(innerWidth<730||root.dataset.quality==='eco'||root.dataset.motion==='off'||context.isContextLost()){
      rig.classList.remove('three-ready');return;
    }
    if(!face.offsetWidth)return;
    if(w!==face.offsetWidth||h!==face.offsetHeight){w=face.offsetWidth;h=face.offsetHeight;build()}
    const m=new DOMMatrix(getComputedStyle(face).transform);
    group.matrix.fromArray(m.toFloat32Array()).premultiply(flip).multiply(flip);
    group.matrixWorldNeedsUpdate=true;
    spot.position.set(x*w,y*h,w*.55);spot.intensity=w*w*.52;
    renderer.render(scene,camera);
    rig.classList.add('three-ready');
    if(time<until)frame=requestAnimationFrame(paint);
  }
  function request(ms=0){
    until=Math.max(until,performance.now()+ms);
    if(!frame)frame=requestAnimationFrame(paint);
  }
  rig.prepend(canvas);
  new ResizeObserver(()=>request()).observe(face);
  new MutationObserver(()=>request(face.classList.contains('dragging')?0:540)).observe(face,{attributes:true});
  new MutationObserver(()=>request()).observe(root,{attributes:true,attributeFilter:['class','data-view','data-motion','data-quality']});
  document.addEventListener('visibilitychange',()=>request());
  canvas.addEventListener('webglcontextlost',()=>rig.classList.remove('three-ready'));
  canvas.addEventListener('webglcontextrestored',()=>request());
  face.addEventListener('pointermove',e=>{
    const box=face.getBoundingClientRect();
    x=(e.clientX-box.left)/box.width-.5;y=.5-(e.clientY-box.top)/box.height;request();
  });
  face.addEventListener('pointerleave',()=>{x=-.27;y=.42;request()});
  request();
}
