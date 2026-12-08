(()=>{'use strict';
const canvas=document.getElementById('commerce-3d');if(!canvas)return;
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});if(!gl){canvas.parentElement.classList.add('no-webgl');return}
const vertex=`attribute vec3 position;attribute vec3 normal;uniform mat4 model;uniform mat4 viewProjection;varying vec3 n;varying vec3 world;void main(){vec4 p=model*vec4(position,1.);world=p.xyz;n=mat3(model)*normal;gl_Position=viewProjection*p;}`;
const fragment=`precision mediump float;varying vec3 n;varying vec3 world;uniform vec3 color;uniform float glow;void main(){vec3 nn=normalize(n);float key=max(dot(nn,normalize(vec3(-.5,1.,.7))),0.);float rim=max(dot(nn,normalize(vec3(.8,.1,-.8))),0.);vec3 c=color*(.28+key*.85)+vec3(.22,.34,.15)*rim*.25+color*glow;float fog=smoothstep(7.,20.,length(world));gl_FragColor=vec4(mix(c,vec3(.067,.075,.063),fog*.25),1.);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3D shader failed');return s}
let program;try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('3D program failed')}catch{canvas.parentElement.classList.add('no-webgl');return}
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
const loc={};['model','viewProjection','color','glow'].forEach(k=>loc[k]=gl.getUniformLocation(program,k));const pos=gl.getAttribLocation(program,'position'),norm=gl.getAttribLocation(program,'normal');
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const c=Array(16).fill(0);for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let k=0;k<4;k++)c[x*4+y]+=a[k*4+y]*b[x*4+k];return c}
function model(x,y,z,sx,sy,sz,ry=0,rx=0){const c=Math.cos(ry),s=Math.sin(ry),a=Math.cos(rx),b=Math.sin(rx);return mul([c,0,-s,0,0,1,0,0,s,0,c,0,x,y,z,1],[sx,0,0,0,0,a*sy,b*sy,0,0,-b*sz,a*sz,0,0,0,0,1])}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),v=1/(near-far);return[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*v,-1,0,0,2*far*near*v,0]}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function look(eye,target){const z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function mesh(vertices,normals){const v=gl.createBuffer(),n=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);return{v,n,count:vertices.length/3}}
const faces=[[[1,0,0],[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]],[[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]],[[0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],[[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]],[[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]]];
let vv=[],nn=[];faces.forEach(([n,p])=>[0,1,2,0,2,3].forEach(i=>{vv.push(...p[i]);nn.push(...n)}));const cube=mesh(vv,nn);
function torus(segments=64,sides=8){let v=[],n=[];const p=(u,t)=>[(1+.035*Math.cos(t))*Math.cos(u),.035*Math.sin(t),(1+.035*Math.cos(t))*Math.sin(u)],normal=(u,t)=>[Math.cos(t)*Math.cos(u),Math.sin(t),Math.cos(t)*Math.sin(u)];for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2,c=j/sides*Math.PI*2,d=(j+1)/sides*Math.PI*2;[[a,c],[b,c],[b,d],[a,c],[b,d],[a,d]].forEach(([u,t])=>{v.push(...p(u,t));n.push(...normal(u,t))})}return mesh(v,n)}const ring=torus();
const orange=[1,.37,.16],sage=[.65,.83,.43],paper=[.87,.91,.79],dark=[.15,.19,.12];
function renderMesh(m,matrix,color,glow=0){gl.bindBuffer(gl.ARRAY_BUFFER,m.v);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(pos);gl.bindBuffer(gl.ARRAY_BUFFER,m.n);gl.vertexAttribPointer(norm,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(norm);gl.uniformMatrix4fv(loc.model,false,new Float32Array(matrix));gl.uniform3fv(loc.color,color);gl.uniform1f(loc.glow,glow);gl.drawArrays(gl.TRIANGLES,0,m.count)}
const mq=matchMedia('(max-width:700px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');let w=0,h=0,visible=false,frame=0,last=0,time=0,paint=0,targetX=0,targetY=0,px=0,py=0,progress=0,paused=reduce.matches,lost=false;
const host=canvas.closest('.immersive'),toggle=document.getElementById('motion');
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,mq.matches?1:1.5);w=Math.round(r.width*d);h=Math.round(r.height*d);canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);request()}
function request(){if(!frame&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(draw)}
function draw(now){frame=0;if(!visible||document.hidden||lost)return;if(!paused&&now-paint<(mq.matches?40:16)){request();return}paint=now;if(!paused){if(last)time+=Math.min(.06,(now-last)/1000);last=now}else last=0;px+=(targetX-px)*.06;py+=(targetY-py)*.06;
gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const yaw=.5+(paused?0:Math.sin(time*.16)*.2)+px*.28,dist=mq.matches?13.5:11.8,eye=[Math.sin(yaw)*dist,7+py*1.2,Math.cos(yaw)*dist];gl.uniformMatrix4fv(loc.viewProjection,false,new Float32Array(mul(perspective(.7,w/h,.1,70),look(eye,[0,.2,0]))));
const t=time,explode=.13+(Math.sin(t*.65)+1)*.15;
// Dark circular platform, orbital rails and illuminated central stack.
renderMesh(cube,model(0,-1.5,0,8.6,.12,6.9,0),dark);
renderMesh(ring,model(0,-1.38,0,4.2,.5,3.3,t*.06),[.3,.39,.22]);
renderMesh(ring,model(0,.65,0,2.05,2.05,2.05,t*.18,.6),orange,.14);
renderMesh(ring,model(0,.65,0,2.5,2.5,2.5,-t*.13,1.15),sage,.07);
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const gap=.52+explode;renderMesh(cube,model(x*gap,.6+y*gap+Math.sin(t*.9)*.12,z*gap,.43,.43,.43,t*.16),Math.abs(x)+Math.abs(y)+Math.abs(z)>1?orange:paper,.03)}
// Four channel docks, each with a distinct miniature architectural scene.
const docks=[[-3.2,0],[0,-2.8],[3.2,0],[0,2.8]];docks.forEach(([x,z],i)=>{const bob=Math.sin(t*.9+i)*.08;renderMesh(cube,model(x,-1.13+bob,z,1.65,.16,1.35),dark);if(i===0){renderMesh(cube,model(x,-.62+bob,z,1.05,.9,.8),paper);for(let k=0;k<5;k++)renderMesh(cube,model(x-.48+k*.24,-.1+bob,z+.1,.23,.14,1.1),k%2?paper:orange);renderMesh(cube,model(x,-.6+bob,z+.43,.35,.65,.03),dark)}else if(i===1){renderMesh(cube,model(x,-.3+bob,z,1.3,1.5,.2),orange);for(let k=0;k<3;k++)renderMesh(cube,model(x-.4+k*.4,-.3+bob,z+.14,.25,.65,.09),paper)}else if(i===2){for(let k=0;k<3;k++){let bh=.35+k*.3+Math.sin(t+k)*.1;renderMesh(cube,model(x-.5+k*.45,-1+bh/2+bob,z,.28,bh,.6),k===2?orange:sage)}}else{renderMesh(cube,model(x,-.55+bob,z,1.05,1,.3,Math.sin(t*.5)*.18),sage);renderMesh(ring,model(x,.25+bob,z,.6,.6,.6,t*.6,1.55),orange,.15)}});
// Parcels travel between the inventory core and the channel docks.
for(let i=0;i<(mq.matches?8:16);i++){const dock=docks[i%4],p=(t*.14+i*.173)%1,arc=Math.sin(p*Math.PI)*.7;renderMesh(cube,model(dock[0]*p,-.6+arc,dock[1]*p,.13,.13,.13,t+i),i%2?orange:sage,.15)}
if(!paused)request()}
new IntersectionObserver(e=>{visible=e[0].isIntersecting;host.classList.toggle('in-view',visible);if(!visible){cancelAnimationFrame(frame);frame=0;last=0}else request()},{threshold:0}).observe(canvas);
new ResizeObserver(resize).observe(canvas);host.addEventListener('pointermove',e=>{if(mq.matches||paused)return;const r=host.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width-.5;targetY=(e.clientY-r.top)/r.height-.5;request()});host.addEventListener('pointerleave',()=>{targetX=targetY=0});
function sync(){paused=reduce.matches||document.body.classList.contains('motion-paused');const b=document.getElementById('scene-motion');b.textContent=paused?'Activar animación':'Pausar animación';b.setAttribute('aria-pressed',String(paused));last=0;request()}document.getElementById('scene-motion').addEventListener('click',()=>toggle.click());toggle.addEventListener('click',sync);reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelAnimationFrame(frame);frame=0}else request()});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;host.classList.add('no-webgl')});resize();sync();
})();

