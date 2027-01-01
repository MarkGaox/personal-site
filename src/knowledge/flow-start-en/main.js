(()=>{
if(!document.querySelector(".fm.flow-start-en"))return;
"use strict";
const ink="var(--ink)",gr="var(--green)",bl="var(--blue)",or="var(--gold)",mut="var(--muted)",edge="var(--edge)",wash="var(--wash)";
const {exp,cos,sin,sqrt,PI,log,tanh}=Math, F=(v,n=2)=>(Math.abs(v)<1e-10?0:v).toFixed(n);
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const line=(x,y,X,Y,c=edge,w=1,d="")=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
const dot=(x,y,r,c,a=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+a+'"/>';
const txt=(x,y,s,c=ink,a="middle")=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" style="fill:'+c+'">'+s+'</text>';
const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
const path=(points,c=bl,w=2,d="")=>'<polyline fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-dasharray="'+d+'" points="'+points.map(p=>p.join(",")).join(" ")+'"/>';
function curve(fn,c,w=2,d=""){return path(Array.from({length:241},(_,i)=>fn(i/240)),c,w,d)}
function arrow(x,y,X,Y,c){let a=Math.atan2(Y-y,X-x);return line(x,y,X,Y,c,3)+[.52,-.52].map(b=>line(X,Y,X-10*cos(a+b),Y-10*sin(a+b),c,3)).join("")}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296}}
const normal=r=>sqrt(-2*log(r()))*cos(2*PI*r()), pdf=(x,m,s)=>exp(-.5*((x-m)/s)**2)/(s*sqrt(2*PI));
const D=t=>(1-t)**2+.1225*t*t, center=(x,t)=>2*tanh(2*t*x/D(t));
function field(x,t){let m=center(x,t);return m+(1.1225*t-1)/D(t)*(x-t*m)}
const density=(x,t)=>(pdf(x,-2*t,sqrt(D(t)))+pdf(x,2*t,sqrt(D(t))))/2;
const xx=x=>280+64*x,axis=()=>line(24,209,536,209,mut)+[-4,-2,0,2,4].map(x=>txt(xx(x),231,x,mut)).join("");
const r=rng(762), samples=Array.from({length:210},(_,i)=>{
 let a=normal(r),b=(r()<.5?-2:2)+.35*normal(r),y=115+86*r();
 if(!i){a=.42;b=-1.82;y=157}
 let z=a,track=[a];
 for(let j=0;j<200;j++){let u=j/200;z+=field(z+field(z,u)/400,u+.0025)/200;track.push(z)}
 return {a,b,y,track}
});
function lab(id,title,defs,draw,hint,anim=0,seconds=9){
 let host=document.querySelector('.fm [data-lab="'+id+'"]');if(!host||host.dataset.ready)return;host.dataset.ready='yes';
 let add=(tag,cls,parent=host)=>{let n=document.createElement(tag);n.className=cls;parent.append(n);return n};
 let option=add("div","options"),vis=add("div","visual"),out=add("output","numbers"),ctl=add("div","controls"),play=add("button","play",ctl),reset=add("button","reset",ctl);
 add("p","hint").textContent=hint;play.type=reset.type="button";reset.textContent="Reset";play.textContent="Play";
 if(id==="euler"){
  const next=add("button","next",ctl);next.textContent="Step forward";next.type="button";
  next.onclick=()=>{stop();first=false;let n=[1,4,5,30][state[1]];state[0]=Math.min(1,(Math.floor(state[0]*n+1e-7)+1)/n);render()}
 }
 let state=defs.map(a=>a[1]),ui=[],raf=0,first=true;
 function stop(){cancelAnimationFrame(raf);raf=0;play.textContent="Play"}
 function render(){
  ui.forEach((fn,i)=>fn(state[i]));
  let [svg,details]=draw(...state);
  
  vis.innerHTML='<svg viewBox="0 0 560 244" role="img" aria-label="'+title+'">'+svg+'</svg>';out.textContent=details;
 }
 defs.forEach(([name,val,min,max,step,format],i)=>{
  if(Array.isArray(min)){
   let buttons=min.map((label,j)=>{let b=add("button","choice",option);b.type="button";b.textContent=label;b.onclick=()=>{stop();state[i]=j;render()};return b});
   ui.push(v=>buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(v===j))));
  }else{
   let lab=add("label","",i===anim?ctl:option);lab.textContent=name;
   let input=add("input","",lab);input.type="range";input.min=min;input.max=max;input.step=step;input.setAttribute("aria-label",name);
   let valText=add("span","value",lab);
   input.oninput=()=>{stop();if(i===anim)first=false;state[i]=Number(input.value);render()};
   ui.push(v=>{input.value=v;valText.textContent=format?format(v):F(v)});
  }
 });
 reset.onclick=()=>{stop();first=true;state=defs.map(a=>a[1]);render()};
 play.onclick=()=>{if(raf){stop();return}
  host.closest(".fm").querySelectorAll("video").forEach(video=>video.pause()); const [,,lo,hi,step]=defs[anim];let start=performance.now(),a=(first||state[anim]>=hi-1e-8)?lo:state[anim];first=false;
  play.textContent="Pause";
  function tick(now){let v=Math.min(hi,a+(hi-lo)*Math.max(0,now-start)/1000/seconds);let prev=state[anim];state[anim]=Math.min(hi,lo+Math.round((v-lo)/step)*step);if(prev!==state[anim])render();if(v<hi)raf=requestAnimationFrame(tick);else stop()}
  raf=requestAnimationFrame(tick)
 };
 if("IntersectionObserver" in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()}).observe(host);
 host.closest(".fm").querySelectorAll("video").forEach(video=>video.addEventListener("play",stop));
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});render()
}
const time=(v=0)=>["Time t",v,0,1,.005];
lab("cloud","Fixed pairs versus integrating the vector field",[time(),["Mode",0,["Training pairs","Inference integration"]]],(t,mode)=>{
 let k=Math.round(t*200),pos=s=>mode?s.track[k]:s.a+t*(s.b-s.a),p=samples[0];
 let s=axis()+curve(f=>[24+512*f,103-density(8*f-4,t)*139],gr,2.5)+txt(24,18,"Theoretical density",gr,"start");
 s+=samples.slice(1).map(d=>dot(xx(pos(d)),d.y,2.6,bl,.52)).join("");
 s+=line(xx(p.a),p.y,xx(pos(p)),p.y,or,2,"4 3")+dot(xx(pos(p)),p.y,6,or);
 return [s,"Orange dot x = "+F(pos(p),3)+"   ·   t = "+F(t)+"\n"+(mode?"The model sees only the current position and time.":"Start +0.42, paired endpoint −1.82")]
},"Drag t to 1, then switch between the two ways of moving. The green line is the theoretical density. Points are spread vertically only so each one is visible.");
lab("euler","Euler's method and the exact solution",[["Progress",0,0,1,.001,v=>Math.round(v*100)+"%"],["Steps",1,["1 step","4 steps","5 steps","30 steps"]]],(t,i)=>{
 let n=[1,4,5,30][i],k=Math.floor(t*n+1e-7),x=j=>2*(1-(1-1/n)**j),X=f=>36+496*f,Y=a=>209-86*a;
 let s=line(36,209,532,209,mut)+line(36,37,36,209,mut)+txt(36,232,"0")+txt(532,232,"1")+txt(19,44,"2")+txt(284,232,"time",mut);
 s+=curve(f=>[X(f),Y(2*(1-exp(-f)))],gr,3)+txt(54,22,"Exact solution",gr,"start")+txt(520,22,"Euler",or,"end");
 s+=path(Array.from({length:k+1},(_,j)=>[X(j/n),Y(x(j))]),or,2.5)+seq(k+1,j=>dot(X(j/n),Y(x(j)),j===k?5:2.7,or));
 if(k<n)s+=line(X(k/n),Y(x(k)),X((k+1)/n),Y(x(k+1)),or,2,"5 4");
 return [s,"Step "+k+"/"+n+"    t = "+F(k/n,3)+"    x = "+F(x(k),5)+"\n"+(k<n?"Next step  "+F(x(k),4)+" + "+F(2-x(k),4)+" × 1/"+n+" = "+F(x(k+1),5):"Absolute error at the end = "+F(x(n)-2*(1-exp(-1)),5))]
},"The dashed line shows the next step. Reset, switch to 1 step, then click \"Step forward\" once and see how far it overshoots at t = 1.",0,6);
lab("pair","The same displacement on two clocks",[["Progress",.5,0,1,.01],["Clock",0,["0 → 1","1 → 0"]]],(t,i)=>{
 let X=f=>460-350*f,Y=f=>50+135*f,x=8-6*t,y=6-2*t;
 let s=line(X(0),Y(0),X(1),Y(1),edge,5)+dot(X(0),Y(0),6,bl)+dot(X(1),Y(1),6,gr)+txt(535,30,"noise [8, 6]",bl,"end")+txt(25,216,"data [2, 4]",gr,"start");
 s+=line(X(0),Y(0),X(t),Y(t),or,3)+dot(X(t),Y(t),7,or);
 if(t<1)s+=arrow(X(t),Y(t),X(Math.min(1,t+.25)),Y(Math.min(1,t+.25)),or);
 return [s,(i?"s = "+F(1-t):"t = "+F(t))+"   x = ["+F(x)+", "+F(y)+"]\n"+(i?"[6, 2] × (−0.25)":"[−6, −2] × 0.25")+" = [−1.5, −0.5]"]
},"The numbers use a full ¼ step. Near the end, the arrow in the figure is cut short. Both time coordinates give the same displacement.");
lab("mean","Mean squared error under contradicting labels",[["Your prediction",0,-5,5,.05],["Share of label +4",.5,0,1,.01]],(a,p)=>{
 let X=x=>280+48*x,L=x=>p*(x-4)**2+(1-p)*(x+4)**2,m=8*p-4,Y=x=>205-166*L(x)/Math.max(L(5),L(-5));
 return [line(40,205,520,205,mut)+txt(30,22,"Mean squared error",mut,"start")+curve(f=>[X(10*f-5),Y(10*f-5)],bl,3)+line(X(m),Y(m),X(m),205,gr,2,"5 3")+dot(X(m),Y(m),6,gr)+dot(X(a),Y(a),5,or)+[-4,-2,0,2,4].map(x=>txt(X(x),230,x)).join(""),"Loss = "+F(L(a))+"    Best prediction = "+F(m)+"\nLowest loss = "+F(L(m))+"    Excess = "+F((a-m)**2)]
},"Set the share to one half first, then to three quarters. Move the orange dot and try to put it on the green best point.");


lab("scalar","The training label from 2 to 10",[time(.4),["Model's prediction",6,0,12,.1]],(t,v)=>{
 const X=x=>44+(x-2)*59,x=2+8*t;
 let s=line(44,119,516,119,edge,4)+line(44,119,X(x),119,bl,5);
 s+=seq(9,i=>dot(44+i*59,119,3,mut)+txt(44+i*59,153,i+2));
 s+=dot(X(x),119,8,or)+txt(X(x),84,F(x),or)+txt(44,191,"noise",bl)+txt(516,191,"data",gr);
 return [s,"x = "+F(x)+"   label = 8   prediction = "+F(v)+"   loss = "+F((v-8)**2)]
},"Move only the time first, then only the prediction. The label stays the same along the whole line.");
const imageSteps=(()=>{
 const rand=rng(1092),start=Array.from({length:256},()=>normal(rand));
 return [0,1].map(c=>{
  const M=start.map((_,i)=>{
   let x=i%16-7.5,y=Math.floor(i/16)-7.5,r=Math.hypot(x,y);
   let light=c?(r<6.5&&Math.hypot(x-2.9,y+1.8)>5.6):(r<4.1||(r>=5&&r<=7.5&&Math.min(Math.abs(x),Math.abs(y),Math.abs(Math.abs(x)-Math.abs(y)))<.6));
   return light?.9:-.9
  });
  let x=start,frames=[];
  for(let j=0;j<=32;j++){
   let t=j/32,d=(1-t)**2+.0064*t*t,k=(.0064*t-(1-t))/d;
   let u=x.map((v,i)=>M[i]+k*(v-t*M[i]));
   let next=j<32?x.map((v,i)=>v+u[i]/32):x;
   frames.push([x,u,next]);x=next
  }
  return frames
 })
})();
lab("imageflow","Per-pixel updates on the same noise",[["Step",16,0,32,1,v=>v+"/32"],["Prompt",0,["Sun","Moon"]]],(j,c)=>{
 const frame=imageSteps[c][j],selected=6*16+9;
 let s=frame.map((g,i)=>{
  let x=8+186*i;
  return txt(x+86,24,[j===32?"Final state":"Current state","Velocity",j===32?"Stopped":"Next state"][i],ink)+g.map((v,n)=>{
   let p=Math.min(1,Math.max(0,.5+v/(i===1?6:2.4))),rgb=[20+229*p,45+169*p,69+54*p].map(Math.round);
   return box(x+10.8*(n%16),39+10.8*Math.floor(n/16),10.9,10.9,"rgb("+rgb.join(",")+")",0)
  }).join("")+'<rect x="'+(x+9*10.8)+'" y="103.8" width="10.8" height="10.8" fill="none" stroke="#f43f5e" stroke-width="2"/>'+txt(x+86,235,F(g[selected],3),ink)
 }).join("");
 return [s,"Pixel [6, 9]   ·   t = "+F(j/32,4)+"\n"+(j<32?F(frame[0][selected],4)+" + ("+F(frame[1][selected],4)+") / 32 ≈ "+F(frame[2][selected],4):"Reached the end. No more updates.")]
},"Gold is positive and dark blue is negative. The velocity has its own color scale. Switching the pattern recomputes from the same initial noise up to the current step.",0,10);

})();