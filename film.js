// One camera through still pictures that know their own depth. Scroll is the dolly.
(()=>{
const IW=1672,IH=941,Q=s=>[...document.querySelectorAll(s)],film=document.querySelector('.film'),cv=document.querySelector('canvas');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,tallQ=matchMedia('(max-width:700px),(orientation:portrait)');
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,out=x=>1-Math.pow(1-x,3);
// a,b: scroll range in screens. c0,c1: camera centre and zoom, in picture pixels. f: point the depth pivots on. s: depth strength start,end. g: depth gain.
// p0,p1: the same camera for upright phones, as centre x and visible width. q: the picture row that must stay in the clear space above the words. w: waterline. sh: shade [left,right,top,bottom]. l: lamp x,y,radius
const SH=[
 {n:'01',a:0,  b:2.2, c0:[836,470,1.0],c1:[1066,486,2.42],f:[1000,520],s:[0,.10],g:2.6,p0:[1190,690],p1:[1110,470],w:622,sh:[.62,0,.12,.42],l:[1492,395,150,.5],e:1.9},
 {n:'02',a:1.88,b:3.75,c0:[836,470,1.0],c1:[960,330,1.62],f:[1080,300],s:[0,.2],g:1.5,p0:[640,520],p1:[860,500],top:1,w:808,sh:[.46,0,.1,.3],l:[1120,280,260,.35]},
 {n:'03',a:3.45,b:6.1,c0:[800,470,1.0],c1:[732,512,1.5],f:[420,520],s:[-.04,.20],g:.9,p0:[560,500],p1:[480,500],top:1,w:0,sh:[0,.55,.1,.2],l:[250,515,330,.4]},
 {n:'04',a:5.9,b:7.85,c0:[836,470,1.0],c1:[1150,545,2.1],f:[1200,560],s:[0,.12],g:1.5,p0:[1200,600],p1:[1235,520],q:690,w:0,sh:[.6,0,.1,.34],l:[1328,690,190,1]},
 {n:'05',a:7.5,b:9.4,c0:[800,470,1.05],c1:[985,500,1.34],f:[1050,560],s:[0,.12],g:1.1,p0:[830,620],p1:[850,570],q:640,w:0,sh:[0,.60,.06,.3],l:[0,0,1,0]},
 {n:'06',a:9.05,b:11.0,c0:[836,470,1.0],c1:[1040,330,1.75],f:[1180,300],s:[0,.20],g:1.1,p0:[1060,640],p1:[1090,560],q:480,w:0,sh:[.42,0,.3,.24],l:[1200,265,240,.4]},
 {n:'07',a:10.65,b:13,c0:[836,470,1.0],c1:[980,560,1.42],f:[900,480],s:[0,.30],g:1.1,p0:[1220,780],p1:[1340,640],q:625,w:0,sh:[.3,0,.5,.1],l:[0,0,1,0]},
 {n:'08',a:12.55,b:14.35,c0:[836,470,1.0],c1:[880,500,1.28],f:[1300,480],s:[0,.26],g:1.5,p0:[1190,700],p1:[1250,600],q:490,w:688,wave:.06,sh:[0,0,0,.2],l:[1385,505,230,1]},
 {n:'12',a:14.05,b:15.75,c0:[930,505,1.28],c1:[872,470,1.04],f:[1252,520],s:[.16,-.02],g:.9,p0:[1160,520],p1:[1130,560],top:1,w:0,sh:[.3,0,.1,.2],l:[1290,520,300,.35]},
 {n:'11',a:15.45,b:17.3,c0:[836,470,1.0],c1:[930,440,1.12],f:[1230,500],s:[0,.12],g:1.2,p0:[1296,752],p1:[1280,690],top:1,w:0,wave:-1,sh:[0,0,0,0],l:[0,0,1,0]},
 // night and dawn share one camera and one place, so the light can change while nothing moves
 {n:'09',a:17,b:21,c0:[985,520,1.75],c1:[836,470,1.0],f:[1200,560],s:[.14,0],g:2.2,drop:250,p0:[1010,560],p1:[1170,760],w:622,sh:[0,0,0,.1],l:[925,582,60,.9]},
 {n:'10',a:18.95,b:21,cam:17,dawn:1,till:19.95,c0:[985,520,1.75],c1:[836,470,1.0],f:[1200,560],s:[.14,0],g:2.2,drop:250,p0:[1010,560],p1:[1170,760],w:622,sh:[0,0,0,0],l:[0,0,1,0]}
];
const END=20.8;

const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const VS=`#version 300 es
in vec2 a;out vec2 q;void main(){q=a*.5+.5;q.y=1.-q.y;gl_Position=vec4(a,0,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D A,B,DA,DB;uniform vec4 ca,cb,fa,fb,la,lb,sa,sb;uniform vec2 wa,wb,mouse;uniform float x,t,eve,nite,dawn;uniform int N;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// c: centre xy, visible size xy. f: pivot xy, strength, gain. walk the ray from near to far until it meets the picture's own surface
vec3 shot(sampler2D T,sampler2D D,vec4 c,vec4 f,vec4 l,vec2 w){
  vec2 p0=c.xy+(q-.5)*c.zw,p=p0;float dz=1./float(N),z=1.,hit=0.,prev=0.;
  for(int i=0;i<=N;i++){z=1.-float(i)*dz;p=f.xy+(p0-f.xy)*(1.-f.z*z)-mouse*z;float d=min(1.,texture(D,clamp(p,0.,1.)).r*f.w);if(d>=z){hit=d-z;break;}prev=z-d;}
  float back=dz*hit/max(hit+prev,1e-4);z=min(1.,z+back);p=f.xy+(p0-f.xy)*(1.-f.z*z)-mouse*z;
  float wet=w.x>0.?w.y*smoothstep(w.x,w.x+.012,p.y):0.;
  if(wet>0.){float k=(p.y-w.x)/(1.-w.x);float y=1./(k+.05);p.x+=wet*(.0011+.0032*k)*sin(y*9.+t*1.1+ns(vec2(p.x*26.,y*3.+t*.5))*5.);p.y+=wet*(.0007+.0026*k)*sin(y*15.-t*1.5+ns(vec2(p.x*14.,y*4.-t*.4))*6.);}
  vec2 e=max(vec2(0),max(-p,p-1.));float lod=e.x+e.y>0.?min(7.,(e.x+e.y)*70.):0.;
  vec3 col=lod>0.?textureLod(T,clamp(p,.004,.996),lod).rgb:textureGrad(T,clamp(p,.001,.999),dFdx(q)*c.zw,dFdy(q)*c.zw).rgb;
  float far=1.-smoothstep(.0,.10,texture(D,clamp(p,0.,1.)).r);
  float mist=far*smoothstep(.30,.0,abs(p.y-(w.x>0.?w.x-.045:.62)))*ns(vec2(p.x*3.2-t*.035,p.y*9.+t*.02));col=mix(col,col*1.06+vec3(.055,.035,.028),mist*.55*step(0.,w.y));
  vec2 a=(p-l.xy)*vec2(1.7768,1.);float g=exp(-dot(a,a)/(l.z*l.z));float fl=.72+.28*ns(vec2(t*3.1,l.x*9.))+.16*ns(vec2(t*9.,2.));
  col+=col*g*l.w*(fl-.78)*1.5;
  return col;}
void main(){
  vec3 c=shot(A,DA,ca,fa,la,wa);vec4 s=sa;
  if(dawn>0.){vec3 d=shot(B,DB,cb,fb,lb,wb);
    // the standing man waits until the tent has gone: until then his few pixels are filled from the haze beside him
    vec2 fg=(cb.xy+(q-.5)*cb.zw-vec2(.5372,.664))/vec2(.0105,.085);float gone=(1.-smoothstep(.75,1.,length(fg)))*(1.-smoothstep(.9,1.,x));float py=cb.y+(q.y-.5)*cb.w;gone*=1.-smoothstep(.640,.644,py)*(1.-smoothstep(.660,.664,py));if(gone>0.){vec4 c2=cb;c2.x-=.0215;d=mix(d,shot(B,DB,c2,fb,lb,wb),gone);}float far=length((q-vec2(-.05,.55))*vec2(1.,.8));float m=smoothstep(0.,1.,clamp(x*1.55-far*.55,0.,1.));
    vec3 pre=c*vec3(.75,.72,.95)+d*vec3(.62,.40,.36);c=m<.5?mix(c,pre,smoothstep(0.,.5,m)):mix(pre,d,smoothstep(.5,1.,m));c+=vec3(.55,.27,.12)*exp(-far*far*9.)*sin(3.14159*x)*.45;s=mix(sa,sb,x);}
  else if(x>0.){vec3 d=shot(B,DB,cb,fb,lb,wb);float m=smoothstep(0.,1.,clamp(x*1.5-.5*ns(q*vec2(3.,2.2)+7.),0.,1.));vec3 hz=mix(vec3(.78,.50,.44),vec3(.40,.25,.26),eve);hz=mix(hz,vec3(.10,.155,.18),nite)*(.90+.16*(1.-q.y));c=mix(c,d,smoothstep(.12,.88,m));float pk=sin(3.14159*x);float fog=pk*(.70+.45*ns(q*vec2(2.6,3.4)+vec2(t*.05,x*1.6)));c=mix(c,hz,clamp(fog,0.,.93));s=mix(sa,sb,x)*(1.-.45*pk);}
  float k=(1.-s.x*pow(1.-smoothstep(0.,.62,q.x),1.1))*(1.-s.y*pow(smoothstep(.30,.75,q.x),1.1))*(1.-s.z*(1.-smoothstep(0.,.6,q.y)))*(1.-s.w*smoothstep(.52,1.,q.y));
  c*=mix(vec3(1),vec3(1.04,1.,.99),1.-k)*k;
  c+=(h(q*vec2(1931.,1097.)+fract(t)*17.)-.5)*.018;
  o=vec4(c,1);}`;
let U={},prog;
function boot(){
  const mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));return h};
  prog=gl.createProgram();gl.attachShader(prog,mk(gl.VERTEX_SHADER,VS));gl.attachShader(prog,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const n of['A','B','DA','DB','ca','cb','fa','fb','la','lb','sa','sb','wa','wb','mouse','x','t','N','eve','nite','dawn'])U[n]=gl.getUniformLocation(prog,n);
  ['A','B','DA','DB'].forEach((n,i)=>gl.uniform1i(U[n],i));
}
const img=src=>new Promise((y,n)=>{const i=new Image();i.decoding='async';i.onload=()=>i.decode().then(()=>y(i),()=>y(i));i.onerror=n;i.src=src});
let dead=false,gen=0;
function drop(s){gl.deleteTexture(s.t);gl.deleteTexture(s.d);s.t=s.d=null;s.ok=s.busy=0}
async function load(s){
  if(s.busy)return;s.busy=1;let im,dp;const g=gen;try{[im,dp]=await Promise.all([img(`film/${s.n}${Math.min(innerWidth,innerHeight)<700?'-s':''}.webp?v=9`),img(`film/${s.n}-d.png?v=9`)])}catch{setTimeout(()=>s.busy=0,2500);return}if(g!==gen||dead)return;
  const c=document.createElement('canvas');c.width=dp.width;c.height=dp.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(dp,0,0);const b=x.getImageData(0,0,c.width,c.height).data,f=new Float32Array(c.width*c.height);for(let i=0;i<f.length;i++)f[i]=(b[i*4]*256+b[i*4+1])/65535;
  s.d=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,s.d);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,c.width,c.height,0,gl.RED,gl.FLOAT,f);par(gl.LINEAR);
  s.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,s.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);par(gl.LINEAR_MIPMAP_LINEAR);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);s.ok=1;
}
function par(m){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,m);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
let W=0,H=0;
function size(){const r=Math.min(devicePixelRatio||1,2),w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h;gl&&gl.viewport(0,0,w,h)}}
function cam(s,u,L){
  const a0=s.cam||s.a,k=calm?(s.cam||s.n==='09'?1:0):cl((u-a0)/(s.b-a0)),e=k*k*(3-2*k)*.55+k*.45,asp=W/H;let cx,cy,vw,vh;
  if(tallQ.matches){vw=mix(s.p0[1],s.p1[1],e);const end=s.n==='09'||s.n==='10',sq=(end||s.n==='01')&&asp<=.6?ss(.47,.555,asp):0;if(asp>.6&&(end||s.n==='01'))vw*=1.36;vw*=1+.2*sq;vh=vw/asp;cx=mix(s.p0[0],s.p1[0],e);cy=vh>IH?(s.top?vh/2:IH-vh/2+Math.min(60,(vh-IH)*.12)):cl(mix(IH/2,s.c1[1],e),vh/2,IH-vh/2);cy-=(s.drop||0)*(1-ss(.45,.8,k))+(end?110*sq+(asp>.6?90:0):40*sq);if(s.q)cy=s.q+vh*(.5-(asp>.6?.38:mix(.42,.3,ss(.46,.56,asp))))}
  else{const z=s.c0[2]*Math.pow(s.c1[2]/s.c0[2],e),cov=Math.min(IW,IH*asp);vw=cov/z/1.012;vh=vw/asp;const q=(1-1/z)/(1-1/s.c1[2]||1);cx=mix(s.c0[0],s.c1[0],z===s.c0[2]?e:cl((1/s.c0[2]-1/z)/(1/s.c0[2]-1/s.c1[2])));cy=mix(s.c0[1],s.c1[1],cl((1/s.c0[2]-1/z)/(1/s.c0[2]-1/s.c1[2])));cx=cl(cx,vw/2,IW-vw/2);cy=cl(cy,vh/2,IH-vh/2)}
  const st=calm?0:mix(s.s[0],s.s[1],e)*(tallQ.matches?.7:1);
  gl.uniform4f(U['c'+L],cx/IW,cy/IH,vw/IW,vh/IH);gl.uniform4f(U['f'+L],s.f[0]/IW,s.f[1]/IH,st,s.g);gl.uniform4f(U['l'+L],s.l[0]/IW,s.l[1]/IH,s.l[2]/IH,s.l[3]);gl.uniform2f(U['w'+L],s.w/IH,s.wave||1);
  const h=s.sh;tallQ.matches?gl.uniform4f(U['s'+L],0,0,...(s.dawn?[0,.12]:s.n==='09'?[.36,.3]:s.n==='12'?[.9,.86]:s.n==='01'?[mix(.36,.62,ss(.25,.5,k)),.86]:[.36,.86])):gl.uniform4f(U['s'+L],...h);
}
let px=0,py=0,mx=0,my=0;
function draw(u,t){
  let i=0;while(i<SH.length-1&&u>=SH[i+1].a)i++;let A=SH[i],B=null,x=0;
  let dw=0;if(i>0&&u<(A.till||SH[i-1].b)){B=A;A=SH[i-1];x=B.dawn?cl((u-B.a)/(B.till-B.a)):ss(B.a,A.b,u);dw=B.dawn||0}
  load(SH[i]);if(SH[i].ok)for(const k of[i+1,i-1,i+2])SH[k]&&load(SH[k]);
  for(let k=0;k<SH.length;k++)if(SH[k].ok&&(k<i-2||k>i+3))drop(SH[k]);
  if(!A.ok&&B&&B.ok){A=B;B=null;x=0}if(!A.ok)return;if(B&&!B.ok){B=null;x=0}
  const bind=(n,tx)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,tx)};
  bind(0,A.t);bind(2,A.d);bind(1,(B||A).t);bind(3,(B||A).d);cam(A,u,'a');cam(B||A,u,'b');
  gl.uniform1f(U.x,x);gl.uniform1f(U.eve,ss(5.5,11.5,u));gl.uniform1f(U.nite,ss(12.4,13.1,u));gl.uniform1f(U.dawn,B?dw:0);gl.uniform1f(U.t,calm?0:t/1000);gl.uniform2f(U.mouse,px*.006,py*.005);gl.uniform1i(U.N,tallQ.matches?24:44);gl.drawArrays(gl.TRIANGLES,0,3);cv.style.opacity=1;
}

Q('.say').forEach(p=>{p.innerHTML=p.innerHTML.split(/<br\s*\/?>/).map(l=>`<span class="ln"><span>${l.trim()}</span></span>`).join(' ')});
const beats=Q('.beat').map(el=>({el,a:+el.dataset.in,b:+el.dataset.out,lines:[...el.querySelectorAll('.ln>span')],li:el.querySelector('ol')?[...el.querySelectorAll('li')].reverse():[...el.querySelectorAll('li')],soft:[...el.querySelectorAll('.glyph,h2,.role,.hour,.kind')],note:el.querySelector('.note'),guide:el.querySelector('.guide .mv'),floor:el.querySelector('.floor'),aside:el.querySelector('.aside'),h1:el.querySelector('h1'),cue:el.querySelector('.cue')}));
function text(u){for(const t of beats){
  const i=cl((u-t.a)/.36),g=cl((u-t.b)/.3),on=u>t.a&&g<1;if(on!==t.on){t.on=on;t.el.classList.toggle('on',on)}if(!on)continue;const ge=g*g*(3-2*g);
  t.lines.forEach((l,k)=>{const p=out(cl(i*1.5-k*.2)),q=cl(g*1.5-k*.15);l.style.setProperty('--y',q>0?-1.3*q*q*(3-2*q):1-p)});
  t.li.forEach((l,k)=>{const p=out(cl((u-t.a-k*.06)/.24)),q=cl(g*1.4-k*.06);l.style.opacity=p*(1-q);l.style.transform=calm?'':`translate3d(${(1-p)*3}vw,${-q*3}vh,0)`});
  t.soft.forEach(l=>{const p=out(cl(i*1.3));l.style.opacity=p*(1-ge);l.style.transform=calm?'':`translate3d(0,${(1-p)*4-ge*4}vh,0)`});
  if(t.note)t.note.style.opacity=ss(.55,1,i)*(1-ge);
  if(t.guide){const p=out(cl((u-t.a-.12)/.36)),v=1-p+ge;if(calm)t.guide.style.opacity=1-cl(v);else t.guide.style.transform=`translate3d(${(v*-3-px*.5).toFixed(2)}vw,${(v*104).toFixed(2)}%,0) rotate(${(v*-3).toFixed(2)}deg)`;if(t.floor){t.floor.style.opacity=ss(0,.35,p)*(1-ge);t.guide.style.opacity=tallQ.matches?ss(.35,.95,p)*(1-ss(0,.5,ge)):1}}
  if(t.aside)t.aside.style.opacity=ss(t.a+.28,t.a+.4,u)*(1-ge);
  if(t.h1){t.h1.style.opacity=1-ge;t.h1.style.transform=calm?'':`translate3d(0,${-ge*8}vh,0)`}
  if(t.cue)t.cue.style.opacity=1-ss(.03,.2,u);
}}
let at=0,last=0,moved=0;for(const e of['wheel','touchmove','keydown'])addEventListener(e,()=>moved=1,{passive:true,once:true});const bar=Q('.bar a');
function tick(t){
  const dt=Math.min(50,t-last||16);last=t;size();const r=film.getBoundingClientRect(),want=cl(-r.top/(r.height-innerHeight))*END;
  at+=(want-at)*(calm||(t<1500&&!moved)?1:1-Math.exp(-dt/150));if(Math.abs(want-at)<1e-4)at=want;if(!calm){px+=(mx-px)*.045;py+=(my-py)*.045}
  if(gl&&!dead)draw(at,t);text(at);const T=tallQ.matches?[19.6,19.7,19.78,19.85]:[19.5,19.76,19.77,19.77];bar.forEach((l,i)=>l.classList.toggle('day',at>T[i]));document.documentElement.classList.toggle('day',at>19.7);document.documentElement.classList.toggle('first',at<.8);requestAnimationFrame(tick);
}
if(gl)try{boot();gl.disable(gl.DITHER)}catch(e){console.error(e)}
window.__film=()=>({at,ready:SH.map(s=>!!s.ok)});
let rw=innerWidth,rh=innerHeight;const fine=matchMedia('(pointer:fine)');addEventListener('resize',()=>{if(innerWidth===rw&&(!fine.matches||innerHeight===rh))return;rw=innerWidth;rh=innerHeight;const f=at/END;requestAnimationFrame(()=>scrollTo({top:film.offsetTop+f*(film.offsetHeight-innerHeight),behavior:'instant'}))});
{const st=document.querySelector('.stage');let n='';setInterval(()=>{if(gl&&!dead){if(n){n='';st.style.backgroundImage='';st.classList.remove('flat')}return}st.classList.add('flat');let i=0;while(i<SH.length-1&&at>=SH[i+1].a+.15)i++;if(SH[i].n!==n){n=SH[i].n;st.style.backgroundImage=`url(film/${n}-s.webp?v=9)`}},120)}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;gen++;cv.style.opacity=0});
cv.addEventListener('webglcontextrestored',()=>{SH.forEach(s=>{s.t=s.d=null;s.ok=s.busy=0});W=H=0;try{boot();gl.disable(gl.DITHER);dead=false}catch(e){console.error(e)}});
const root=document.documentElement;
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const t=document.querySelector(a.hash);if(!t)return;e.preventDefault();root.classList.add('jump');setTimeout(()=>{if(location.hash!==a.hash)history.pushState(null,'',a.hash);t.scrollIntoView({behavior:'instant'});at=cl(-film.getBoundingClientRect().top/(film.offsetHeight-innerHeight))*END;text(at);const land=beats.find(x=>at>=x.a&&at<=x.b+.3),hd=land&&(land.el.querySelector('h1,h2')||land.el.querySelector('.say'));if(hd&&a.closest('.skip,.bar')){hd.tabIndex=-1;hd.focus({preventScroll:true})}const t0=performance.now();(function w(){let i=0;while(i<SH.length-1&&at>=SH[i+1].a)i++;!gl||dead||SH[i].ok||performance.now()-t0>2500?setTimeout(()=>root.classList.remove('jump'),80):setTimeout(w,60)})()},300)});
{const me=document.querySelector('.me');let busy=0;const hi=()=>{if(busy||calm)return;busy=1;me.classList.add('on');setTimeout(()=>{me.classList.remove('on');setTimeout(()=>busy=0,400)},2100)};
 const go=()=>{root.classList.add('ready');if(calm)return;setTimeout(hi,1150);(function lid(){setTimeout(()=>{me.classList.add('lids');setTimeout(()=>me.classList.remove('lids'),130);lid()},2600+Math.random()*3200)})()};
 const t0=performance.now();(function w(){!gl||SH[0].ok||at>.6||performance.now()-t0>4000?setTimeout(go,at>.6?0:900):setTimeout(w,80)})();me.addEventListener('pointerenter',hi);me.addEventListener('click',hi)}
addEventListener('popstate',()=>setTimeout(()=>{at=cl(-film.getBoundingClientRect().top/(film.offsetHeight-innerHeight))*END},30));
// the whole film can be walked with Tab: a scene comes to whoever's link has the focus
document.addEventListener('focusin',e=>{const t=beats.find(b=>b.el.contains(e.target));if(!t||e.target.tabIndex<0||(at>t.a+.3&&at<t.b))return;scrollTo({top:film.offsetTop+cl((t.a+Math.min(.62,(t.b-t.a)*.6))/END)*(film.offsetHeight-innerHeight),behavior:'instant'})});
(function late(){if(!gl||SH[0].ok||at>1||performance.now()>5000)Q('img[data-src]').forEach(i=>{i.src=i.dataset.src});else setTimeout(late,120)})();
requestAnimationFrame(tick);
if(!calm&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  const ring=document.createElement('div');ring.className='ring';document.body.append(ring);let x=0,y=0,X=0,Y=0;
  addEventListener('pointermove',e=>{X=e.clientX;Y=e.clientY;if(!ring.classList.contains('on')){x=X;y=Y;ring.classList.add('on')}mx=(X/innerWidth-.5)*2;my=(Y/innerHeight-.5)*2;ring.classList.toggle('big',!!e.target.closest('a'))});
  document.addEventListener('mouseleave',()=>ring.classList.remove('on'));
  (function go(){x+=(X-x)*.2;y+=(Y-y)*.2;ring.style.transform=`translate3d(${x}px,${y}px,0)`;requestAnimationFrame(go)})();
}
})();
