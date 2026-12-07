const vertex = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = `
precision mediump float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  vec2 p = (uv - vec2(.73,.52)) * vec2(resolution.x/resolution.y,1.);
  float dust = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  float drift = time * .33;
  float x = p.x + (pointer.x - .5) * .10;
  float y = p.y + (pointer.y - .5) * .05;
  float fold = .12*sin(5.6*x + 1.1 + drift) + .14*sin(2.5*x - .8 + drift*.62);
  float compressed = 1.6 + .42*sin(x*3.5 + y*3.0 + drift);
  float ribbon = (y + fold + .19*sin(3.6*x + y*3.7 - .8))*compressed;
  float count = ribbon * 14.2;
  float dist = abs(fract(count + .5) - .5);
  float core = 1.0-smoothstep(.012,.045,dist);
  float bloom = 1.0-smoothstep(.04,.21,dist);
  float envelope = exp(-2.8*x*x - 6.4*(y+fold*.57)*(y+fold*.57));
  float split = .5+.5*sin(7.*x - 6.*y + .6);
  float focus = smoothstep(.18,.88,uv.x) * envelope;
  vec3 color = vec3(.094,.055,.16);
  color += vec3(.21,.086,.40)*envelope;
  color += vec3(.23,.09,.44)*focus*(.4+.6*split);
  color += mix(vec3(.28,.19,.58),vec3(.55,.4,.94),split)*core*focus*.98;
  color += vec3(.31,.15,.62)*bloom*focus*.33;
  color += (dust-.5)*.023;
  gl_FragColor = vec4(color,1.0);
}
`;

function webGLSurface(canvas) {
  const gl = canvas.getContext('webgl', {antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'low-power'});
  if (!gl) return;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    return shader;
  };
  const vs = compile(gl.VERTEX_SHADER,vertex);
  const fs = compile(gl.FRAGMENT_SHADER,fragment);
  const program = gl.createProgram();
  gl.attachShader(program,vs);
  gl.attachShader(program,fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) { gl.deleteProgram(program); return; }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const coordinates = gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(coordinates);
  gl.vertexAttribPointer(coordinates,2,gl.FLOAT,false,0,0);
  const resolution = gl.getUniformLocation(program,'resolution');
  const pointer = gl.getUniformLocation(program,'pointer');
  const time = gl.getUniformLocation(program,'time');
  return ({width,height,x,y,elapsed}) => {
    if (gl.isContextLost()) return;
    gl.viewport(0,0,width,height);
    gl.uniform2f(resolution,width,height);
    gl.uniform2f(pointer,x,y);
    gl.uniform1f(time,elapsed);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

function canvasSurface(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return;
  return ({width,height,x,y,elapsed}) => {
    context.clearRect(0,0,width,height);
    const centerX = width * (.76+(x-.5)*.045);
    const centerY = height * (.52+(y-.5)*.08);
    const light = context.createRadialGradient(centerX,centerY,0,centerX,centerY,width*.44);
    light.addColorStop(0,'#9d6bf451');
    light.addColorStop(.46,'#8056cc28');
    light.addColorStop(1,'#754fba00');
    context.fillStyle=light;
    context.fillRect(0,0,width,height);
    const drift=elapsed*.31;
    for (let row=0; row<38; row++) {
      const elevation=(row-19)/38;
      const color=context.createLinearGradient(width*.34,0,width,0);
      const intensity=.06+.58*(1-Math.abs(elevation)*1.65);
      color.addColorStop(0,'rgba(152,102,244,0)');
      color.addColorStop(.49,'rgba(176,132,255,'+intensity*.75+')');
      color.addColorStop(.77,'rgba(213,175,255,'+intensity+')');
      color.addColorStop(1,'rgba(148,102,238,'+intensity*.18+')');
      context.beginPath();
      for (let step=0;step<=100;step++) {
        const u=step/100;
        const px=width*(.32+.74*u);
        const t=u*Math.PI*2;
        const ridge=.125*Math.sin(t*.77+drift+elevation*.9)
          +.173*Math.sin(t+drift*.51+elevation*2.0)
          +.048*Math.cos(t*1.7-drift*.73-elevation*2.3);
        const py=centerY+height*(ridge+elevation*(.71+.53*Math.sin(t*.62+.4)));
        if (step===0) context.moveTo(px,py);
        else context.lineTo(px,py);
      }
      context.strokeStyle=color;
      context.lineWidth=row%5===0 ? 1.4 : .75;
      context.stroke();
    }
  };
}

export function mountShader(canvas) {
  if (!canvas || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const hero = canvas.closest('.hero');
  const switchToCanvas = () => {
    const replacement = document.createElement('canvas');
    replacement.id=canvas.id;
    canvas.replaceWith(replacement);
    canvas=replacement;
    return canvasSurface(replacement);
  };
  let draw = webGLSurface(canvas) ?? switchToCanvas();
  if (!draw) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = null;
  let visible = true;
  let last = 0;
  let x = .5;
  let y = .5;
  let targetX = .5;
  let targetY = .5;
  let elapsed = 0;
  const paint = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const scale = Math.min(1, 920 / canvas.clientWidth);
    const width = Math.max(1,Math.round(canvas.clientWidth*scale));
    const height = Math.max(1,Math.round(canvas.clientHeight*scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    x += (targetX-x)*.14;
    y += (targetY-y)*.14;
    draw?.({width,height,x,y,elapsed:motion.matches ? 0 : elapsed});
  };
  const tick = timestamp => {
    frame = null;
    if (!visible || document.hidden || motion.matches) return;
    if (!last || timestamp-last>=32) {
      if (last) elapsed += Math.min((timestamp-last)/1000,.08);
      last = timestamp;
      paint();
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    last = 0;
    if (visible && !document.hidden) {
      paint();
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }
  };
  hero.addEventListener('pointermove',event=>{
    if (motion.matches || event.pointerType === 'touch') return;
    const box = hero.getBoundingClientRect();
    targetX = (event.clientX-box.left) / box.width;
    targetY = 1-(event.clientY-box.top) / box.height;
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{ targetX=.5; targetY=.5; });
  new ResizeObserver(paint).observe(hero);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(hero);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',()=>{targetX=x=.5;targetY=y=.5;sync();});
  canvas.addEventListener('webglcontextlost',()=>{draw=switchToCanvas();sync();});
  sync();
}

export function mountMotion() {
  const bar = document.querySelector('#scroll-progress');
  let pending = false;
  const update = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(()=>{
      const page = document.documentElement;
      const extent = page.scrollHeight - page.clientHeight;
      bar.style.transform = 'scaleX(' + (extent > 0 ? Math.min(1,Math.max(0,page.scrollTop/extent)) : 0) + ')';
      pending = false;
    });
  };
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update,{passive:true});
  window.addEventListener('hashchange',update);
  update();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelector('#workspace').addEventListener('pointermove',event=>{
    if (motion.matches || event.pointerType === 'touch') return;
    const card = event.target.closest('[data-spot]');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', (event.clientX-rect.left)+'px');
    card.style.setProperty('--spot-y', (event.clientY-rect.top)+'px');
  },{passive:true});
}
