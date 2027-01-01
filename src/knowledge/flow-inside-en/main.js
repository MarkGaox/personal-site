(()=>{
if(!document.querySelector(".fm.flow-inside-en"))return;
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
   let buttons=min.map((label,j)=>{let b=add("button","choice",option);b.type="button";b.textContent=label;b.onclick=()=>{stop();state[i]=j;if(id==="vae"&&j===1){state[0]=0;state[1]=1}render()};return b});
   ui.push(v=>buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(v===j))));
  }else{
   let lab=add("label","",i===anim?ctl:option);lab.textContent=name;
   let input=add("input","",lab);input.type="range";input.min=min;input.max=max;input.step=step;input.setAttribute("aria-label",name);
   let valText=add("span","value",lab);
   input.oninput=()=>{stop();if(i===anim)first=false;state[i]=Number(input.value);if(id==="vae"&&i<2)state[3]=0;render()};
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
lab("score","The gradient of the log density",[["Position x",0,-3,3,.01],time()],(x,t)=>{
 let s=(t*center(x,t)-x)/D(t),X=xx(x),Y=209-230*density(x,t);
 let v=axis()+curve(f=>[24+512*f,209-density(8*f-4,t)*230],gr,3)+line(X,48,X,209,mut,1,"4 3")+dot(X,Y,6,or)+txt(24,22,"Density",gr,"start")+txt(536,22,"Score direction",or,"end");
 v+=Math.abs(s)<1e-7?dot(X,47,4,or):arrow(X,47,X+55*tanh(s/3),47,or);
 return [v,"x = "+F(x)+"    density = "+(density(x,t)<.0001?density(x,t).toExponential(2):F(density(x,t),4))+"\nScore = "+F(s,3)+"    velocity = "+F(field(x,t),3)]
},"Put x at 0 first and compare t = 0 with 0.8. The arrow only shows direction. Its length is compressed.",0,8);
const clouds=(()=>{const R=rng(521),g=Array.from({length:300},()=>normal(R));g[0]=1.5;
 const data=[[g,g,g]],a=exp(-.005);
 for(let k=1;k<=100;k++){
 let prev=data[k-1],eps=g.map(()=>normal(R));
 data.push([g,prev[1].map((x,i)=>x+.1*eps[i]),prev[2].map((x,i)=>a*x+sqrt(1-a*a)*eps[i])])}
 return data})();
lab("ou","Three groups of points sharing one initial state",[["Time t",0,0,1,.01]],t=>{
 let groups=clouds[Math.round(t*100)],s="",numbers=[];
 groups.forEach((g,i)=>{
 let y=43+i*80,avg=g.reduce((a,x)=>a+x,0)/g.length,variance=g.reduce((a,x)=>a+(x-avg)**2,0)/g.length;
 numbers.push(F(variance,3));
 let px=x=>280+47*x;
 s+=txt(14,y-24,["Stay still","Noise only","Noise with drift correction"][i],ink,"start")+txt(546,y-24,"theoretical variance "+F(i===1?1+t:1),mut,"end");
 s+=box(10,y-16,540,41,wash)+line(px(0),y-16,px(0),y+25,mut,1,"3 3")+g.map((x,j)=>dot(px(x),y+4+13*sin(j*81),2.2,i===1?bl:gr,.48)).join("")+dot(px(g[0]),y+4,6,or)
 });
 return [s,"Sample variance, top to bottom\n"+numbers.join("    ·    ")]
},"Each group has 300 points. The orange dot is the same starting point. Replays use the same random numbers. The variances written in the figure are theoretical.");
lab("cfg","Empty-prompt, conditional and guided velocity",[["Guidance weight w",1,0,3,.05]],w=>{
 let s=line(90,205,510,205,edge)+line(90,205,90,15,edge)+txt(105,231,"start",mut);
 s+=arrow(90,205,246,205,bl)+txt(265,211,"empty prompt [1, 0]",bl,"start")+arrow(90,205,246,149,gr)+txt(265,153,"with prompt [1, 2]",gr,"start");
 s+=arrow(90,205,246,205-56*w,or)+dot(246,205-56*w,4,or)+txt(531,25,"Guided velocity",or,"end");
 return [s,"guided velocity = [1, "+F(2*w)+"]   displacement = [0.10, "+F(.2*w)+"]\nposition after the update = [3.10, "+F(1+.2*w)+"]"]
},"The orange arrow is the guided velocity. When it coincides with another arrow it covers it. The two axes use different scales. The displacement uses a step size of 0.1.",0,6);
lab("vae","Prior, code distribution and sample",[["Mean μ",1,-2,2,.05],["Std σ",.5,.25,1.5,.05],["Noise ε",-1.2,-2,2,.05],["Distribution",0,["Manual","Match the prior"]]],(u,v,e,i)=>{
 let m=i?0:u,h=i?1:v,x=f=>280+50*f,z=m+h*e;
 let s=line(20,209,540,209,mut)+[-4,-2,0,2,4].map(a=>txt(x(a),232,a)).join("")+txt(22,21,"Prior",gr,"start")+txt(102,21,"Encoder",bl,"start")+txt(538,21,"Sample z",or,"end");
 s+=curve(f=>[x(10*f-5),209-108*pdf(f*10-5,m,h)],bl,3)+curve(f=>[x(10*f-5),209-108*pdf(f*10-5,0,1)],gr,2,"6 4")+line(x(z),38,x(z),209,or,1.8)+dot(x(z),209-108*pdf(z,m,h),5,or);
 return [s,"z = "+F(m)+" + "+F(h)+" × ("+F(e)+") = "+F(z,3)+"\nvariance = "+F(h*h,4)+"    KL = "+F(.5*(m*m+h*h-1-log(h*h)),6)]
},"Play only changes ε. \"Match the prior\" sets μ to 0 and σ to 1, so the two curves coincide and the KL is 0. Dragging μ or σ afterwards returns to Manual.",2,6);
lab("patch","From a position in the latent grid to a token index",[["Column",1,0,7,1,v=>v],["Row",2,0,7,1,v=>v],["Size",0,["2 × 2","4 × 4","8 × 8"]]],(c,r,i)=>{
 let p=[2,4,8][i],n=64/p,x=Math.floor(c/p),y=Math.floor(r/p),idx=y*n+x;
 let s=txt(126,20,"Top-left 8 × 8",mut)+seq(64,k=>{let a=k%8,b=Math.floor(k/8);return box(30+a*24,33+b*24,22,22,Math.floor(a/p)==x&&Math.floor(b/p)==y?gr:wash,2)});
 s+=dot(41+c*24,44+r*24,5,or)+arrow(244,127,309,127,mut)+box(324,66,211,120,wash,10)+txt(429,99,"Token #"+idx,gr)+txt(429,130,4*p*p+" input numbers")+txt(429,160,"→ a d-dim vector",mut);
 return [s,n+" × "+n+" = "+n*n+" tokens    patch side = "+p+"\nindex = "+y+" × "+n+" + "+x+" = "+idx]
},"The orange dot is the selected position and the green area is one whole patch. Only the top-left corner is shown. Indices count from 0 over the full 64 × 64 grid.",0,5);
lab("mask","Probabilities for one blank and a preset reveal order",[["Time t",.75,0,1,.01],["Probability of dog",.7,0,1,.01]],(t,p)=>{
 let h=Math.min(.05,1-t),a=t>=1?1:h/(1-t),probs=[1-a,a*p,a*(1-p)],s="";
 ["blank","dog","cat"].forEach((v,i)=>{let y=9+44*i;s+=txt(12,y+21,v,ink,"start")+box(91,y,354,30,wash)+box(91,y,354*probs[i],30,[mut,gr,bl][i])+txt(548,y+21,F(probs[i]*100,1)+"%",ink,"end")});
 if(t>=1)s=txt(280,77,"No words left to reveal",gr);
 s+=txt(12,161,"Below: a separate preset sentence",mut,"start");
 ["The","moon","glows","at","night"].forEach((w,j)=>{let open=t>=[.13,.84,.37,.67,.96][j];s+=box(10+j*109,177,100,46,open?gr:wash)+txt(60+109*j,206,open?w:"···",open?"var(--paper)":mut)});
 return [s,t>=1?"Reached the end. Jump rates are no longer computed.":"h = "+F(h)+"    fill probability = "+F(100*a,2)+"%\nrate of leaving the blank = "+F(1/(1-t))+" per unit time"]
},"The bars describe one position that is still blank. The sentence uses a fixed order and is independent of the dog probability slider. The last small step goes no further than 1.");
})();


