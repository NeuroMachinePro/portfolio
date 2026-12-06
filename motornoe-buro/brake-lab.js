/* Parametric demonstration model, measured in arbitrary model-space units. */
function createBrakeLab(view, state, select, marker) {
  const T = window.THREE;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33,1,.1,80);
  const assembly = new T.Group(); scene.add(assembly);
  assembly.rotation.z = -.13;
  const names = ['disc','caliper','pads','hub'];
  const groups = {};
  const surfaces = [];
  const tau = 2 * Math.PI;
  const mat = (color,metalness,roughness) => new T.MeshStandardMaterial({color,metalness,roughness});
  const steel = mat(0xa6b8bf,.88,.25);
  // Concentric lathe marks stay attached to the rotor in model space.
  steel.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vMachinedPosition;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMachinedPosition=position;');
    shader.fragmentShader = 'varying vec3 vMachinedPosition;\n' + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float radius = length(vMachinedPosition.xy);
      float grain = sin(radius * 310.0) * 0.5 + 0.5;
      float angle = atan(vMachinedPosition.y, vMachinedPosition.x);
      float sweep = pow(abs(cos(angle - 0.65)), 3.0);
      roughnessFactor = 0.22 + grain * 0.17 + sweep * 0.08;
      diffuseColor.rgb *= 0.78 + 0.09 * grain + 0.24 * sweep;
    `);
  };
  const edge = mat(0x536973,.8,.33);
  const iron = mat(0x36434c,.82,.39);
  const black = mat(0x252a30,.42,.55);
  const ceramic = mat(0x403d3a,.17,.88);
  const aqua = mat(0x14b8b4,.62,.27);
  const finish = mat(0xcddee2,.91,.2);
  const wireMaterial = new T.MeshBasicMaterial({color:0x79ffee,wireframe:true,transparent:true,opacity:.46});
  for (const id of names) { groups[id] = new T.Group(); groups[id].userData.part = id; assembly.add(groups[id]); }
  function put(group,geometry,material,x=0,y=0,z=0) {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(x,y,z); mesh.userData.material = material; mesh.userData.part = group.userData.part;
    group.add(mesh); surfaces.push(mesh); return mesh;
  }
  function ring(outer,inner,thickness,drills=[]) {
    const shape = new T.Shape(); shape.absarc(0,0,outer,0,tau,false);
    function bore(x,y,r) { const hole = new T.Path(); hole.absarc(x,y,r,0,tau,true); shape.holes.push(hole); }
    bore(0,0,inner); drills.forEach(([x,y,r]) => bore(x,y,r));
    const geometry = new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:drills.length ? 16 : 32});
    geometry.translate(0,0,-thickness/2);
    return geometry;
  }
  function cylinder(radius,depth,segments=32) {
    const g = new T.CylinderGeometry(radius,radius,depth,segments); g.rotateX(Math.PI/2); return g;
  }
  function band(outer,inner,start,end,thickness) {
    const shape = new T.Shape();
    shape.absarc(0,0,outer,start,end,false);
    shape.lineTo(inner*Math.cos(end),inner*Math.sin(end));
    shape.absarc(0,0,inner,end,start,true);
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.034,bevelThickness:.028,curveSegments:28});
    geometry.translate(0,0,-thickness/2); return geometry;
  }
  const holes=[];
  for (let i=0;i<12;i++) for (let j=0;j<3;j++) {
    const a=tau*i/12+j*.077, r=1.22+j*.136;
    holes.push([Math.cos(a)*r,Math.sin(a)*r,.038]);
  }
  const rotor=ring(1.7,.73,.081,holes);
  put(groups.disc,rotor,steel,0,0,.115); put(groups.disc,rotor,steel,0,0,-.115);
  const vane = new T.BoxGeometry(.61,.043,.15);
  for (let i=0;i<38;i++) {
    const a=i/38*tau;
    put(groups.disc,vane,edge,Math.cos(a)*1.33,Math.sin(a)*1.33,0).rotation.z=a+.18;
  }
  for(const z of [.158,-.158]) for(const radius of [1.01,1.075,1.64,1.675]) {
    put(groups.disc,new T.TorusGeometry(radius,.004,4,96),edge,0,0,z);
  }
  const studs = [];
  for(let i=0;i<5;i++) {const a=tau*i/5; studs.push([Math.cos(a)*.56,Math.sin(a)*.56,.087]);}
  put(groups.disc,ring(.97,.37,.22,studs),iron,0,0,.07);
  put(groups.disc,ring(.83,.37,.062,studs),edge,0,0,.19);
  put(groups.hub,ring(.78,.28,.19,studs),iron,0,0,-.32);
  put(groups.hub,ring(.41,.25,.58),finish,0,0,-.04);
  const bolt = cylinder(.088,.115,6), shaft=cylinder(.057,.42,16);
  for(const [x,y] of studs) { put(groups.hub,shaft,edge,x,y,-.021); put(groups.hub,bolt,finish,x,y,.245); }
  const padOuter=1.57, padInner=1.05, start=-.27, end=.97;
  for(const sign of [-1,1]) {
    put(groups.pads,band(padOuter,padInner,start,end,.074),ceramic,0,0,sign*.206);
    put(groups.pads,band(1.62,1.025,start-.04,end+.04,.047),black,0,0,sign*.285);
  }
  for(const sign of [-1,1]) {
    put(groups.caliper,band(1.83,1.38,start-.08,end+.08,.225),aqua,0,0,sign*.425);
    for(const angle of [start+.085,end-.085]){
      const x=Math.cos(angle)*1.59,y=Math.sin(angle)*1.59;
      put(groups.caliper,cylinder(.1,.04,6),iron,x,y,sign*.568);
      put(groups.caliper,cylinder(.044,.045,6),finish,x,y,sign*.59);
    }
  }
  for(const angle of [start+.09,.38,end-.09]) {
    const bridge = put(groups.caliper,new T.BoxGeometry(.17,.22,.85),aqua,1.785*Math.cos(angle),1.785*Math.sin(angle),0);
    bridge.rotation.z=angle;
  }
  // Recessed casting ribs and piston caps give the caliper a readable profile.
  for (const sign of [-1,1]) {
    for (const angle of [.03,.37,.71]) {
      const px=1.55*Math.cos(angle), py=1.55*Math.sin(angle);
      put(groups.caliper,cylinder(.132,.043,28),edge,px,py,sign*.55);
      put(groups.caliper,cylinder(.103,.058,28),aqua,px,py,sign*.565);
    }
    for (let i=0;i<6;i++) {
      const angle=.07+i*.11;
      const rib=put(groups.caliper,new T.BoxGeometry(.14,.032,.038),edge,1.732*Math.cos(angle),1.732*Math.sin(angle),sign*.551);
      rib.rotation.z=angle;
    }
  }
  const hemi = new T.HemisphereLight(0xe4f6ff,0x26373e,2.1); scene.add(hemi);
  function light(color,strength,x,y,z) { const lamp = new T.DirectionalLight(color,strength); lamp.position.set(x,y,z); scene.add(lamp); }
  light(0xffffff,3.8,-3,6,6);light(0x87fff0,2.2,5,-1,3);light(0x8dbaff,3.8,-4,2,-4);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  let renderer = null, ctx = null;
  try {
    renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.7));
    renderer.setClearColor(0x000000,0);
    renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
    const envCanvas=document.createElement('canvas'); envCanvas.width=768; envCanvas.height=384;
    const env=envCanvas.getContext('2d');
    env.fillStyle='#192733';env.fillRect(0,0,768,384);
    for(const [x,y,w,h,color] of [[35,33,160,63,'#e5f4ff'],[230,15,45,210,'#ffffff'],[395,65,215,19,'#d7eaff'],[615,80,54,170,'#8bdad9'],[92,260,520,26,'#728c91']]) {
      env.fillStyle=color; env.fillRect(x,y,w,h);
    }
    const texture=new T.CanvasTexture(envCanvas);texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;
    const pmrem=new T.PMREMGenerator(renderer); scene.environment=pmrem.fromEquirectangular(texture).texture;
    pmrem.dispose();texture.dispose();
  } catch { renderer?.dispose(); renderer=null; }
  const displayCanvas = renderer ? canvas : document.createElement('canvas');
  if (!renderer) ctx = displayCanvas.getContext('2d');
  view.replaceChildren(displayCanvas,marker);
  select(state.part);
  let yaw=-.72, pitch=.24, zoom=1, spread=state.spread, targetSpread=state.spread;
  let active=false, frameId=0, previous=0, dirty=true;
  const raycaster=new T.Raycaster(), cursor=new T.Vector2();
  const focusPoints={disc:[-.76,.81,.2],pads:[1.24,.59,.31],caliper:[1.6,.6,.54],hub:[.2,.1,.26]};
  const point=new T.Vector3();
  let width=1,height=1;
  function pose() {
    groups.disc.position.z=-.42*spread;
    groups.hub.position.z=-2.2*spread;
    groups.pads.position.set(.56*spread,.13*spread,.94*spread);
    groups.caliper.position.set(1.15*spread,.32*spread,1.9*spread);
    const distance=(6.9+spread*1.65)*zoom*Math.max(1,1.19/camera.aspect);
    const centerX=.23*spread;
    camera.position.set(centerX+distance*Math.sin(yaw)*Math.cos(pitch),distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(centerX,0,0);camera.updateMatrixWorld();scene.updateMatrixWorld(true);
    point.set(...focusPoints[state.part]);groups[state.part].localToWorld(point);point.project(camera);
    marker.style.left=Math.max(16,Math.min(width-130,(point.x*.5+.5)*width))+'px';
    marker.style.top=Math.max(38,Math.min(height-60,(-point.y*.5+.5)*height))+'px';
  }
  // The software path draws the same geometry when GPU rendering is unavailable.
  const transform=new T.Matrix4(),vp=new T.Matrix4();
  function softwareDraw() {
    ctx.clearRect(0,0,width,height);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const triangles=[];
    for(const mesh of surfaces) {
      const geom=mesh.geometry, pos=geom.attributes.position, indices=geom.index?.array;
      transform.multiplyMatrices(vp,mesh.matrixWorld);
      const points=new Array(pos.count);
      for(let i=0;i<pos.count;i++) {
        point.fromBufferAttribute(pos,i).applyMatrix4(transform);
        points[i]=[(point.x*.5+.5)*width,(-point.y*.5+.5)*height,point.z];
      }
      const n=indices?.length || pos.count;
      const color=mesh.userData.material.color.clone().convertLinearToSRGB();
      for(let i=0;i<n;i+=3) {
        const a=points[indices?indices[i]:i], b=points[indices?indices[i+1]:i+1], c=points[indices?indices[i+2]:i+2];
        const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
        if(area>=-.09)continue;
        const dl=(b[2]-a[2])*width/(Math.abs(b[0]-a[0])+4);
        const shade=Math.max(.56,Math.min(1.33,1+dl*8));
        const fill='rgb('+[color.r,color.g,color.b].map(v=>Math.round(Math.min(255,(25+v*220)*shade))).join(',')+')';
        triangles.push({a,b,c,depth:a[2]+b[2]+c[2],fill});
      }
    }
    triangles.sort((a,b)=>b.depth-a.depth);
    ctx.lineWidth=.6;
    for(const {a,b,c,fill} of triangles) {
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();
      if(state.wire){ctx.strokeStyle='#5bd6d1';ctx.stroke();}else{ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=fill;ctx.stroke();}
    }
  }
  function draw(now) {
    frameId=0;if(!active || document.hidden)return;
    const dt=Math.min(.05,(now-previous)/1000 || 0);previous=now;
    if(state.spin)yaw+=dt*.32;
    const delta=targetSpread-spread;
    spread=Math.abs(delta)<.002||reduceMotion.matches?targetSpread:spread+delta*.22;
    if(dirty||state.spin||Math.abs(delta)>.001) {
      pose();
      if(renderer)renderer.render(scene,camera);else softwareDraw();
      dirty=false;
    }
    if(state.spin||Math.abs(spread-targetSpread)>.001)request();
  }
  function request() { if(active&&!frameId&&!document.hidden)frameId=requestAnimationFrame(draw); }
  function invalidate(){dirty=true;request();}
  function resize() {
    width=Math.max(1,view.clientWidth);height=Math.max(1,view.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();
    if(renderer){renderer.setSize(width,height,false);}else{displayCanvas.width=width;displayCanvas.height=height;}
    invalidate();
  }
  new ResizeObserver(resize).observe(view);
  new IntersectionObserver(entries=>{active=entries[0].isIntersecting;if(active)invalidate();},{rootMargin:'90px'}).observe(view);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)invalidate();});
  let drag=null;
  function stopSpin(){if(state.spin){state.spin=false;document.querySelector('#rotate').setAttribute('aria-pressed','false');}}
  view.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>4)drag.moved=true;
    if(!drag.moved)return;
    stopSpin();yaw=drag.yaw-dx*.009;pitch=Math.max(-1.25,Math.min(1.25,drag.pitch+dy*.008));invalidate();
  });
  view.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moved) {
      const rect=view.getBoundingClientRect();
      cursor.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
      raycaster.setFromCamera(cursor,camera);const hit=raycaster.intersectObjects(surfaces,false)[0];
      if(hit)select(hit.object.userData.part);
    }
    drag=null;
  });
  view.addEventListener('lostpointercapture',()=>{drag=null;});
  view.addEventListener('keydown',e=>{
    const action={ArrowLeft:()=>yaw-=.15,ArrowRight:()=>yaw+=.15,ArrowUp:()=>pitch=Math.min(1.25,pitch+.12),ArrowDown:()=>pitch=Math.max(-1.25,pitch-.12),'+':()=>zoom=Math.max(.7,zoom-.08),'-':()=>zoom=Math.min(1.5,zoom+.08)}[e.key];
    if(action){e.preventDefault();stopSpin();action();invalidate();}
  });
  resize();
  return {
    update(){targetSpread=state.spread;for(const mesh of surfaces)mesh.material=state.wire?wireMaterial:mesh.userData.material;invalidate();},
    reset(){yaw=-.72;pitch=.24;zoom=1;invalidate();}
  };
}
