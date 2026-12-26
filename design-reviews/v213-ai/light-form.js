import {RenderBudget,initialRenderTier} from './render-budget.js';
// Original local design studies. One full-screen triangle, no engine or textures.
const vertex=`#version 300 es
in vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
out vec4 pixel;
uniform vec2 resolution;
uniform float time;
uniform float lightTheme;
uniform int concept;
uniform vec4 audioLevels;
uniform float audioOnset;
uniform int activity;
uniform int detail;
const float PI=3.14159265359;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float n=.64*noise(p);if(detail>0)n+=.26*noise(p*2.03+4.7);if(detail>1)n+=.10*noise(p*4.1-3.4);return n;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 domain(vec2 p,float t,float seed){
 vec2 flow=vec2(fbm(p*1.3+vec2(t*.09,seed)),fbm(p.yx*1.4+vec2(seed+8.,-t*.08)))-.5;
 p+=flow*.34;
 p+=.11*vec2(sin(p.y*2.8+t*.4+seed),sin(p.x*2.6-t*.33+seed));
 p+=audioLevels.x*.075*vec2(sin(p.y*3.1+t*.63+seed),cos(p.x*2.6-t*.47+seed));
 p+=audioLevels.z*.028*vec2(sin(p.x*3.+p.y+t*.33),cos(p.y*2.7-p.x-t*.27));
 return p;
}
// Return signed cross-section, width, edge distance, and longitudinal coordinate.
vec4 membrane(vec2 uv,int layer,float t){
 float j=float(layer);vec2 p=domain(uv,t,j*.71);
 if(concept==0){
  p=turn(-.38+.16*sin(t*.23+j))*p;
  p.x+=.12*sin(p.y*3.+t*.31);p.y*=1.10;
  float a=atan(p.y,p.x),radius=.72+.12*sin(a*2.+t*.34)+.07*cos(a*3.-t*.29);
  float width=.205+.05*sin(a*2.-t*.27+j);
  radius+=j*.055-.045;
  float cross=(length(p)-radius)/width;
  return vec4(cross,width,abs(length(p)-radius)-width,sin(a)+.32*cos(2.*a+t*.2));
 }
 if(concept==1){
  p=turn(j==0.?-.14:j==1.?.20:.70)*p;
  p.x*=.88;
  float center=(j==1.?-.36:.36)*sin(p.x*2.9+t*.30+j*.85);
  center+=.10*sin(p.x*5.-t*.21+j);
  float taper=1.-smoothstep(.80,1.10,abs(p.x));
  float width=(.15+.045*cos(p.x*2.8+t*.24+j))*taper;
  float delta=p.y-center-(j==2.?.12:0.);
  float edge=max(abs(delta)-width,abs(p.x)-1.10);
  return vec4(delta/max(width,.015),width,edge,p.x*2.+j);
 }
 p=turn(-.20+.06*sin(t*.28))*p;
 vec2 a=p-vec2(-.23+.10*sin(t*.31),.34+.08*cos(t*.29));
 vec2 b=p-vec2(.29+.09*cos(t*.27),-.12+.08*sin(t*.35));
 vec2 c=p-vec2(-.20+.08*sin(t*.24),-.44+.06*cos(t*.30));
 float d=smin(length(a*vec2(1.05,.92))-.56,length(b*vec2(.98,1.15))-.53,.42);
 d=smin(d,length(c*vec2(1.2,1.05))-.40,.32);
 d+=.065*sin(p.x*4.1-t*.25)*sin(p.y*3.8+t*.34);
 d+=j*.055;
 return vec4(clamp((d+.5)/.5,0.,1.),.5,d,p.x*1.4+p.y);
}
vec3 palette(float v,float z,float j){
 vec3 deep=vec3(.055,.20,.39),mid=vec3(.31,.63,.81),pale=vec3(.86,.96,1.),warm=vec3(.66,.65,.88);
 if(concept==1){deep=vec3(.16,.19,.36);mid=vec3(.59,.64,.86);warm=vec3(.98,.82,.69);pale=vec3(1.,.97,.92);}
 if(concept==2){deep=vec3(.055,.30,.36);mid=vec3(.27,.68,.67);warm=vec3(.69,.84,.89);pale=vec3(.91,1.,.97);}
 float stream=.5+.5*sin(v*2.1+z*2.5-time*(.26+.12*audioLevels.z)+j*.9+audioLevels.y*.5);
 vec3 col=mix(deep,mid,smoothstep(.0,1.,stream));
 col=mix(col,warm,.33*(.5+.5*sin(v*3.2-z*1.5+time*.19+j)));
 return mix(col,pale,.18);
}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y)*2.85;
 // Small, asymmetric deformation follows measured energy, never equalizer bars.
 uv/=1.+.14*audioLevels.x+.035*audioLevels.y;
 uv.x+=audioLevels.x*.035*sin(uv.y*2.8+time*.37);
 uv.y+=audioLevels.w*.024*sin(uv.x*3.6-time*.29);
 if(activity==1){uv.x*=1.015;uv.y/=1.01;}
 if(activity==3){uv.y*=1.012;uv.x/=1.018;}
 if(activity==2){uv*=1.025;uv+=.016*vec2(sin(uv.y*2.+time*.65),cos(uv.x*2.-time*.5));}
 float t=time;
 vec3 accumulated=vec3(0.);float alpha=0.;
 for(int k=0;k<3;k++){
  if(detail==0&&k==2)break;
  int layer=2-k;float j=float(layer);
  vec4 m=membrane(uv,layer,t);
  float edge=m.z;
  float aa=max(fwidth(edge)*1.2,.002);
  float silhouette=1.-smoothstep(-aa,aa,edge);
  float cross=m.x;
  float depth=sqrt(max(0.,1.-clamp(cross*cross,0.,1.)));
  depth*=1.+audioLevels.x*.08;
  float gradient=m.x;
  vec2 derivative=vec2(dFdx(gradient),dFdy(gradient))*min(resolution.x,resolution.y)*.07;
  vec3 normal=normalize(vec3(derivative*cross,max(.22,depth)));
  float key=.5+.5*dot(normal,normalize(vec3(-.5,.65,1.2)));
  float current=fbm(domain(uv*1.7,t*(.8+.2*audioLevels.z),j+4.)+vec2(t*.06,-t*.05)+audioLevels.y*.16);
  float strand=.5+.5*sin(m.w*3.4+current*4.8-depth*3.2+t*.28+j*1.1);
  vec3 col=palette(m.w+current*.8,depth,j);
  vec3 pearl=concept==1?vec3(1.,.96,.91):vec3(.87,.98,1.);
  // Refracted laminar highlights follow the field, not a fixed sphere or spotlight.
  float phase=m.w*2.7+current*5.2-cross*.65+t*.22+j*.9;
  float fineFlow=.5+.5*sin(phase*3.1);
  float caustic=pow(strand,3.)*(.36+.34*depth)+pow(fineFlow,12.)*.24;
  col=mix(col,pearl,caustic);
  col*=.84+.24*key;
  col=mix(col,pearl,.06*pow(1.-depth,3.));
  float fold=sin(m.w*2.8+current*3.7+t*.22+j*.8);
  float veil=.30+.40*smoothstep(-.65,.95,fold);
  if(concept==2)veil=.30+.30*depth+.15*pow(strand,3.);
  veil*=1.+.09*audioLevels.x+.025*audioOnset;
  col=mix(col,pearl,.055*audioLevels.x+.025*audioLevels.w);
  float opacity=silhouette*veil*(layer==0?1.:.72);
  vec3 inLight=mix(col*.86,pearl,.08);
  col=mix(col,inLight,lightTheme);
  accumulated=col*opacity+accumulated*(1.-opacity);
  alpha=opacity+alpha*(1.-opacity);
 }
 // A small, non-circular edge scatter retains the silhouette's liquid contours.
 pixel=vec4(min(accumulated,vec3(alpha)),alpha);
}
`;

export class LightForm {
 constructor(canvas,onError,options={}){
  this.canvas=canvas;this.onError=onError;this.concept=0;this.light=0;this.targetLight=0;this.time=8;this.frames=0;this.running=true;this.visible=true;this.painted=true;this.high=false;this.last=0;this.raf=0;this.disposed=false;this.lost=false;this.motion=1;this.activity=0;this.audioSampler=null;this.audio={available:false,source:'none',envelope:0,low:0,mid:0,high:0,onset:0};
  this.gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!this.gl)throw Error('Bu tarayıcıda WebGL 2 kullanılamıyor. Konseptleri WebGL 2 destekleyen bir tarayıcıda inceleyebilirsiniz.');
  const debug=this.gl.getExtension('WEBGL_debug_renderer_info');this.renderer=debug?this.gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):this.gl.getParameter(this.gl.RENDERER);this.budget=new RenderBudget(options.tier??initialRenderTier({renderer:this.renderer,cores:navigator.hardwareConcurrency,memory:navigator.deviceMemory,mobile:matchMedia('(pointer: coarse)').matches||innerWidth<600,saveData:navigator.connection?.saveData}),options.adaptive!==false);this.nextAt=0;this.frameCpuMs=0;this.gpuMs=null;this.gpuQuery=null;this.gpuTimer=this.gl.getExtension('EXT_disjoint_timer_query_webgl2');this.setup();this.resize();
  this.resizeObserver=new ResizeObserver(()=>{this.resize();this.invalidate()});this.resizeObserver.observe(canvas);
  this.intersection=new IntersectionObserver(([e])=>{this.visible=e.isIntersecting;this.invalidate()});this.intersection.observe(canvas);
  this.visibility=()=>this.invalidate();document.addEventListener('visibilitychange',this.visibility);
  this.lostHandler=e=>{e.preventDefault();this.lost=true;this.gpuQuery=null;this.gpuMs=null;cancelAnimationFrame(this.raf);this.onError('Grafik bağlamı kesildi. Yeniden hazırlanıyor…')};
  this.restored=()=>{this.lost=false;this.setup();this.resize();this.onError('');this.invalidate()};
  canvas.addEventListener('webglcontextlost',this.lostHandler);canvas.addEventListener('webglcontextrestored',this.restored);
  this.tick=this.tick.bind(this);this.invalidate();
 }
 setup(){const gl=this.gl;
  const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error('Shader hazırlanamadı: '+error)}return shader};
  const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Işık çizimi hazırlanamadı.');this.program=program;gl.useProgram(program);
  this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const location=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
  this.uniforms=Object.fromEntries(['resolution','time','lightTheme','concept','audioLevels','audioOnset','activity','detail'].map(name=>[name,gl.getUniformLocation(program,name)]));gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
 }
 resize(){const rect=this.canvas.getBoundingClientRect(),profile=this.budget.profile(),cap=this.high&&this.budget.tier===0?960:profile.cap,ratio=Math.min(devicePixelRatio||1,this.budget.tier>=2?1:1.5),scale=Math.min(ratio,cap/Math.max(1,rect.width,rect.height));const width=Math.max(1,Math.round(rect.width*scale)),height=Math.max(1,Math.round(rect.height*scale));if(this.canvas.width!==width)this.canvas.width=width;if(this.canvas.height!==height)this.canvas.height=height;this.gl.viewport(0,0,width,height);this.canvas.dataset.renderProfile=profile.name}
 clearQuery(){if(this.gpuQuery){this.gl.deleteQuery(this.gpuQuery);this.gpuQuery=null}}
 pollGpu(){if(!this.gpuQuery)return;const gl=this.gl;if(gl.getParameter(this.gpuTimer.GPU_DISJOINT_EXT)){this.clearQuery();this.gpuMs=null;return}if(gl.getQueryParameter(this.gpuQuery,gl.QUERY_RESULT_AVAILABLE)){this.gpuMs=gl.getQueryParameter(this.gpuQuery,gl.QUERY_RESULT)/1e6;this.clearQuery()}}

 setConcept(value){this.concept=value;this.invalidate()}
 setMotion(value){this.motion=Math.max(.2,Math.min(1.5,value));this.invalidate()}
 setActivity(value){this.activity=value;this.invalidate()}
 setAudioSampler(read){this.audioSampler=read}
 setSignalListener(listener){this.signalListener=listener}
 setTheme(light){this.targetLight=light?1:0;if(!this.running)this.light=this.targetLight;this.invalidate()}
 setRunning(value){this.running=value;this.canvas.dataset.paused=String(!value);this.invalidate()}
 setQuality(high){this.high=high;this.resize();this.invalidate()}
 invalidate(){cancelAnimationFrame(this.raf);if(this.disposed||this.lost)return;this.last=0;this.nextAt=0;if(document.hidden||!this.visible){this.clearQuery();return}this.raf=requestAnimationFrame(t=>this.tick(t))}
 tick(now){if(this.disposed||this.lost)return;const animate=this.running&&this.visible&&!document.hidden;
  if(animate)this.raf=requestAnimationFrame(this.tick);
  if(document.hidden||!this.visible){this.clearQuery();return}
  const interval=1000/this.budget.profile().fps;
  if(animate&&this.last&&now+.5<this.nextAt)return;
  const gap=this.last?now-this.last:interval,dt=this.last?Math.min(.15,gap/1000):0;this.last=now;this.nextAt=this.nextAt?this.nextAt+interval:now+interval;if(this.nextAt<now)this.nextAt=now+interval;if(animate)this.time+=dt*this.motion;
  this.light+=(this.targetLight-this.light)*Math.min(1,dt*8||1);this.pollGpu();
  if(animate&&this.budget.observe(gap,this.gpuMs,now))this.resize();
  const begun=performance.now(),gl=this.gl,u=this.uniforms,sample=animate&&this.audioSampler?this.audioSampler():null;
  const measured=sample?.available&&((this.activity===1&&sample.source==='microphone')||(this.activity===3&&['piper','device-tts'].includes(sample.source)));
  const priorSource=this.audio.source,priorAvailable=this.audio.available;
  this.audio=measured?sample:{available:false,source:sample?.source??'none',rms:0,envelope:0,low:0,mid:0,high:0,onset:0};
  if(priorSource!==this.audio.source||priorAvailable!==this.audio.available)this.signalListener?.(this.audio);
  const query=this.gpuTimer&&!this.gpuQuery&&animate?gl.createQuery():null;if(query)gl.beginQuery(this.gpuTimer.TIME_ELAPSED_EXT,query);
  gl.useProgram(this.program);gl.uniform2f(u.resolution,this.canvas.width,this.canvas.height);gl.uniform1f(u.time,this.time);gl.uniform1f(u.lightTheme,this.light);gl.uniform1i(u.concept,this.concept);gl.uniform1i(u.activity,this.activity);gl.uniform1i(u.detail,this.budget.profile().detail);gl.uniform4f(u.audioLevels,this.audio.envelope,this.audio.low,this.audio.mid,this.audio.high);gl.uniform1f(u.audioOnset,this.audio.onset);gl.drawArrays(gl.TRIANGLES,0,3);this.frames++;
  if(query){gl.endQuery(this.gpuTimer.TIME_ELAPSED_EXT);this.gpuQuery=query}if(!animate)this.clearQuery();this.frameCpuMs=performance.now()-begun;
 }
 stats(){const gl=this.gl;return {frames:this.frames,time:this.time,concept:this.concept,running:this.running,visible:this.visible,high:this.high,width:this.canvas.width,height:this.canvas.height,layers:this.budget.profile().layers,passes:1,profile:this.budget.profile(),frameCpuMs:this.frameCpuMs,gpuMs:this.gpuMs,audio:this.audio,activity:this.activity,glError:gl.getError(),renderer:this.renderer,disposed:this.disposed,resources:{raf:!this.disposed&&this.running&&this.visible&&!document.hidden?1:0,queries:this.gpuQuery?1:0,buffers:this.disposed?0:1,programs:this.disposed?0:1}}}
 dispose(){this.disposed=true;this.clearQuery();this.audioSampler=null;this.signalListener=null;cancelAnimationFrame(this.raf);this.resizeObserver.disconnect();this.intersection.disconnect();document.removeEventListener('visibilitychange',this.visibility);this.canvas.removeEventListener('webglcontextlost',this.lostHandler);this.canvas.removeEventListener('webglcontextrestored',this.restored);this.gl.deleteBuffer(this.buffer);this.gl.deleteProgram(this.program)}
}
