(()=>{
const el=document.querySelector('#weave'),ctx=el.getContext('2d'),F=document.querySelector('#motion'),g=F.getContext('2d'),toggle=document.querySelector('#play');
let seed=5379;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const {sin,cos,sqrt,PI,exp,round,pow}=Math,T=2*PI;
const unit=a=>{let m=Math.hypot(...a);return a.map(n=>n/m)};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const spin=([x,y,z],a)=>[x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z];
function spine(t){
 let [x,y,z]=spin([sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.17*sin(3*t)],-.47);
 let [q,r]=spin([y,z],.30);
 return [x,q,r]
}
function frame(t){
 let c=spine(t),d=spine(t+.0005),e=unit(d.map((n,i)=>n-c[i])),a=unit(cross(e,[0,0,1])),b=cross(e,a);
 return {a,b,c,t}
}
function pos({a,b,c,t},s,r,k){
 let phi=s+t*2+.38*sin(3*t+s)+k*.09*sin(9*t+s),u=cos(phi),v=sin(phi);
 let R=r*(.76+.09*sin(t*5+s*2)+.04*cos(t*9+s*3)),A=u*R,B=v*R;
 let x=c[0]+A*a[0]+B*b[0],y=c[1]+A*a[1]+B*b[1],z=c[2]+A*a[2]+B*b[2];
 let scale=82*(1+.049*z);
 return [380+x*scale,329+y*scale,z,v]
}
const palette=[[8,69,142],[10,164,221],[60,220,247],[165,242,255],[253,219,166],[255,171,48],[255,105,12]];
function color(x,y,t,s,q=1){
 let u=Math.max(0,Math.min(5.999,2.95+(x-390)/93+(y-350)/170+.55*sin(t*4+s)+.38*cos(s*3)));
 let i=u|0,k=u-i,c=palette[i],d=palette[i+1];
 return 'rgb('+c.map((n,j)=>round(q*(n+(d[j]-n)*k))).join(',')+')'
}
const N=144,L=7,frames=Array.from({length:N*L+1},(_,i)=>frame(T*i/(N*L)));
const order=Array.from({length:N},(_,n)=>n).sort((a,b)=>frames[a*L+3].c[2]-frames[b*L+3].c[2]);
const strands=Array.from({length:420},(_,i)=>({s:i/420*T,r:.83+.17*rnd(),k:rnd(),a:.11+pow(rnd(),4)*.53,w:.28+.53*rnd()}));
ctx.scale(2,2);ctx.lineCap='round';ctx.lineJoin='round';
function haze(x,y,r,c,a){
 let grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c);grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.globalAlpha=a;ctx.fillRect(x-r,y-r,r*2,r*2)
}
haze(255,323,290,'#026aa2',.23);haze(551,347,223,'#f0801a',.15)
for(let i=0;i<9800;i++){
 let a=rnd()*T,d=(rnd()+rnd()+rnd())*125,x=372+1.18*d*cos(a),y=353+d*sin(a),r=.2+pow(rnd(),7)*1.2;
 ctx.globalAlpha=rnd()*.6;ctx.fillStyle=color(x,y,a,1);ctx.fillRect(x,y,r,r)
}
let tracks=[];
for(let n of order){
 let idx=n*L,f=frames[idx+3],p=pos(f,0,0,0);
 ctx.globalCompositeOperation='source-over';
 ctx.globalAlpha=.65;ctx.fillStyle='#03090e';ctx.beginPath();ctx.arc(p[0],p[1],41,0,T);ctx.fill();
 ctx.globalCompositeOperation='lighter';
 for(let j=0;j<strands.length;j++){
  let {s,r,k,a,w}=strands[j];
  const [x,y,z,v]=pos(f,s,r,k),q=Math.max(.14,Math.min(1,.63+.24*z+.11*v));
  ctx.strokeStyle=color(x,y,f.t,s);ctx.lineWidth=w;
  ctx.globalAlpha=a*q;
  ctx.beginPath();
  for(let h=0;h<=L;h++){
   let pt=pos(frames[idx+h],s,r,k);if(!h)ctx.moveTo(...pt.slice(0,2));else ctx.lineTo(pt[0],pt[1])
  }
  ctx.stroke();
  if(j%4==0){
   let [px,py]=pos(frames[idx+(rnd()*L|0)],s,r+(rnd()-.4)*.18,k);
   let rad=.3+pow(rnd(),3)*.85;
   ctx.globalAlpha=q*(.28+.7*rnd());ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(px,py,rad,0,T);ctx.fill()
  }
 }
}
ctx.globalCompositeOperation='lighter';
for(let j=0;j<46;j++){
 let s=rnd()*T,r=1.06+pow(rnd(),2)*.58,k=rnd();
 let track=frames.map(f=>pos(f,s,r,k));
 tracks.push(track);
 for(let i=0;i<track.length-1;i+=3){
  let [x,y,z]=track[i],a=track[i+3];
  ctx.globalAlpha=(.045+.11*rnd())*Math.max(.12,.52+z/3);ctx.strokeStyle=color(x,y,frames[i].t,s);
  ctx.lineWidth=.64;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a[0],a[1]);ctx.stroke();
  if(rnd()<.14){
   let R=.3+pow(rnd(),3)*1.44;
   ctx.globalAlpha=.16+rnd()*.62;ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(x,y,R,0,T);ctx.fill();
   if(R>1.45)haze(x,y,9,ctx.fillStyle,.24)
  }
 }
}
let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,active=true,elapsed=0,prev=0,raf;
function sync(){cancelAnimationFrame(raf);toggle.setAttribute('aria-label',moving?'Pause animation':'Play animation');toggle.innerHTML=moving?'<svg viewBox="0 0 16 16"><path d="M5 3v10M11 3v10" stroke-width="2" stroke="currentColor"/></svg>':'<svg viewBox="0 0 16 16"><path d="M4 2L14 8L4 14Z" fill="currentColor"/></svg>';if(moving&&active){prev=performance.now();raf=requestAnimationFrame(frameLoop)}}
function frameLoop(now){
 raf=requestAnimationFrame(frameLoop);if(now-prev<31)return;
 elapsed+=Math.min(65,now-prev);prev=now;g.clearRect(0,0,760,730);g.globalCompositeOperation='lighter';
 tracks.forEach((pts,i)=>{
  const d=(elapsed*(.021+i%8*.002)+143*i)%(N*L);
  const [x,y,z]=pts[d|0]; if(z<-.85)return;
  g.strokeStyle=x<405?'#9aeeff':'#ffbe59';g.fillStyle=g.strokeStyle;
  for(let k=0;k<9;k++){
   let [a,b]=pts[(N*L+(d|0)-k)%(N*L)],[c,e]=pts[(N*L+(d|0)-k-1)%(N*L)];
   g.globalAlpha=(1-k/9)*.45;g.lineWidth=.9;g.beginPath();g.moveTo(a,b);g.lineTo(c,e);g.stroke()
  }
  g.globalAlpha=.88;g.beginPath();g.arc(x,y,1.25,0,T);g.fill()
 })
}
toggle.onclick=()=>{moving=!moving;sync()};sync();
new IntersectionObserver(entries=>{active=entries[0].isIntersecting;sync()}).observe(el)
})()
