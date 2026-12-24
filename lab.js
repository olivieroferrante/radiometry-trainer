/* Radiometry Trainer · Lab: interactive simulations, same symbols as the study book */
(function(){
"use strict";
const C = {blue:"#1f4e80", orange:"#d9822b", green:"#2e8b57", red:"#b03a2e", grey:"#8a8a8a", purple:"#6a4c93",
           teal:"#2a9d8f", ink:"#1d2733", muted:"#6b7480", line:"#e3ddd0", soft:"#dfe8f2", paper:"#fffdf8"};
const PI = Math.PI;

// ---------- small UI helpers ----------
function h(tag, cls, html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
function slider(box, o, on){
  const w=h("label","sl"); const l=h("span","sl-l",o.label); const inp=document.createElement("input");
  inp.type="range"; inp.min=o.min; inp.max=o.max; inp.step=o.step||((o.max-o.min)/200); inp.value=o.value;
  const v=h("span","sl-v"); w.append(l,inp,v); box.appendChild(w);
  const fmt=o.fmt||(x=>(+x).toFixed(2));
  const upd=()=>{ v.textContent=fmt(+inp.value); on&&on(+inp.value); };
  inp.addEventListener("input",upd); v.textContent=fmt(+inp.value);
  return {get value(){return +inp.value;}, set(x){inp.value=x; upd();}, el:inp};
}
function seg(box, label, opts, value, on){
  const w=h("div","sl"); w.appendChild(h("span","sl-l",label)); const s=h("div","seg");
  opts.forEach(([k,t])=>{ const b=h("button",k===value?"on":"",t); b.type="button"; b.onclick=()=>{ s.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)); on(k); }; s.appendChild(b); });
  w.appendChild(s); box.appendChild(w); return s;
}
function button(box, text, on, cls){ const b=h("button","btn sm"+(cls?" "+cls:""),text); b.type="button"; b.onclick=on; box.appendChild(b); return b; }
function readout(box){ const r=h("div","readout"); box.appendChild(r); return r; }

// canvas with device-pixel-ratio handling and automatic redraw on resize
function canvas(box, aspect, draw){
  const wrap=h("div","cvwrap"); const cv=document.createElement("canvas"); wrap.appendChild(cv); box.appendChild(wrap); const lg=h("div","cvleg"); lg.hidden=true; box.appendChild(lg); cv._legend=lg;
  const ctx=cv.getContext("2d"); const st={cv,ctx,w:0,h:0};
  st.resize=()=>{ const w=Math.max(260, wrap.clientWidth||600); const hh=Math.round(w*(w<520?Math.max(aspect*1.4,.7):aspect)); const r=window.devicePixelRatio||1;
    cv.width=Math.round(w*r); cv.height=Math.round(hh*r); cv.style.width=w+"px"; cv.style.height=hh+"px"; ctx.setTransform(r,0,0,r,0,0); st.w=w; st.h=hh; draw&&draw(); };
  st.redraw=()=>{ ctx.clearRect(0,0,st.w,st.h); draw&&draw(); };
  if(window.ResizeObserver){ const ro=new ResizeObserver(()=>{ if(Math.abs((wrap.clientWidth||0)-st.w)>2) st.resize(); }); ro.observe(wrap); }
  requestAnimationFrame(st.resize);
  return st;
}
// text on the canvas with subscripts: "R_V (V/W)", "φ_inv"
function sub(ctx,t,x,y){ const P=String(t).split(/_([A-Za-z0-9]+)/), al=ctx.textAlign, f=ctx.font, small=f.replace(/([\d.]+)px/,(m,n)=>(n*.76).toFixed(1)+"px"); if(P.length===1){ ctx.fillText(t,x,y); return; }
  const W=P.map((p,i)=>{ ctx.font=i%2?small:f; return ctx.measureText(p).width; }), tot=W.reduce((a,b)=>a+b,0); let X=al==="right"?x-tot:al==="center"?x-tot/2:x; ctx.textAlign="left"; P.forEach((p,i)=>{ ctx.font=i%2?small:f; ctx.fillText(p,X,y+(i%2?3:0)); X+=W[i]; }); ctx.font=f; ctx.textAlign=al; }
// axes inside a rectangle of a canvas
function Ax(ctx, r, xr, yr){
  const a={ctx, r, xr, yr};
  a.X=x=>r.x+(x-xr[0])/(xr[1]-xr[0])*r.w;
  a.Y=y=>r.y+r.h-(y-yr[0])/(yr[1]-yr[0])*r.h;
  a.frame=(xl,yl,o={})=>{
    ctx.save(); ctx.strokeStyle="#b9b2a4"; ctx.lineWidth=1; ctx.fillStyle=C.muted; ctx.font="12px system-ui, sans-serif";
    const x0 = (o.yAxisAt!=null)?a.X(o.yAxisAt):r.x, y0=(o.xAxisAt!=null)?a.Y(o.xAxisAt):r.y+r.h;
    ctx.beginPath(); ctx.moveTo(r.x,y0); ctx.lineTo(r.x+r.w,y0); ctx.moveTo(x0,r.y); ctx.lineTo(x0,r.y+r.h); ctx.stroke();
    (o.xt||[]).forEach(([v,t])=>{ const X=a.X(v); ctx.beginPath(); ctx.moveTo(X,y0); ctx.lineTo(X,y0+4); ctx.stroke(); ctx.textAlign="center"; ctx.fillText(t,X,y0+16); });
    (o.yt||[]).forEach(([v,t])=>{ const Y=a.Y(v); ctx.beginPath(); ctx.moveTo(x0-4,Y); ctx.lineTo(x0,Y); ctx.stroke(); ctx.textAlign="right"; ctx.fillText(t,x0-6,Y+4); });
    ctx.fillStyle=C.ink; ctx.font="13px system-ui, sans-serif";
    ctx.font="12px system-ui, sans-serif"; const mid=o.xAxisAt!=null&&y0<r.y+r.h-12;
    if(xl){ ctx.textAlign="right"; sub(ctx,xl, r.x+r.w, mid?r.y+r.h+14:r.y+r.h+29); }
    if(yl){ ctx.textAlign=o.yAxisAt!=null?"center":"left"; sub(ctx,yl, o.yAxisAt!=null?x0:Math.max(2,x0-26), r.y-14); }
    ctx.restore();
  };
  a.path=(xs,ys,col,lw,dash)=>{ ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=lw||2; if(dash) ctx.setLineDash(dash);
    ctx.beginPath(); let pen=false; for(let i=0;i<xs.length;i++){ const y=ys[i]; if(!isFinite(y)||y<yr[0]-5*(yr[1]-yr[0])||y>yr[1]+5*(yr[1]-yr[0])){ pen=false; continue; }
      const X=a.X(xs[i]), Y=a.Y(y); if(!pen){ ctx.moveTo(X,Y); pen=true; } else ctx.lineTo(X,Y); } ctx.stroke(); ctx.restore(); };
  a.fn=(f,col,lw,dash,x0,x1,n)=>{ x0=x0??xr[0]; x1=x1??xr[1]; n=n||300; const xs=[],ys=[]; for(let i=0;i<=n;i++){ const x=x0+(x1-x0)*i/n; xs.push(x); ys.push(f(x)); } a.path(xs,ys,col,lw,dash); };
  a.clip=(fnc)=>{ ctx.save(); ctx.beginPath(); ctx.rect(r.x,r.y,r.w,r.h); ctx.clip(); fnc(); ctx.restore(); };
  a.dot=(x,y,col,rad)=>{ ctx.save(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(a.X(x),a.Y(y),rad||5,0,2*PI); ctx.fill(); ctx.restore(); };
  a.vline=(x,col,dash)=>{ ctx.save(); ctx.strokeStyle=col; ctx.setLineDash(dash||[4,4]); ctx.beginPath(); ctx.moveTo(a.X(x),r.y); ctx.lineTo(a.X(x),r.y+r.h); ctx.stroke(); ctx.restore(); };
  a.hline=(y,col,dash)=>{ ctx.save(); ctx.strokeStyle=col; ctx.setLineDash(dash||[4,4]); ctx.beginPath(); ctx.moveTo(r.x,a.Y(y)); ctx.lineTo(r.x+r.w,a.Y(y)); ctx.stroke(); ctx.restore(); };
  a.text=(x,y,t,col,align,font)=>{ ctx.save(); ctx.fillStyle=col||C.ink; ctx.font=font||"13px system-ui, sans-serif"; ctx.textAlign=align||"left"; sub(ctx,t,a.X(x),a.Y(y)); ctx.restore(); };
  return a;
}
function arrow(ctx,x0,y0,x1,y1,col,lw){ ctx.save(); ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=lw||2; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
  const ang=Math.atan2(y1-y0,x1-x0), s=9; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1-s*Math.cos(ang-0.35),y1-s*Math.sin(ang-0.35)); ctx.lineTo(x1-s*Math.cos(ang+0.35),y1-s*Math.sin(ang+0.35)); ctx.closePath(); ctx.fill(); ctx.restore(); }
// the legend is HTML under the drawing, so it never covers a curve
function legend(ctx,items){ const el=ctx.canvas._legend; const t=items.map(([c,t,d])=>`<span><i style="border-top:3px ${d?"dashed":"solid"} ${c}"></i>${t}</span>`).join(""); if(el._t!==t){ el._t=t; el.innerHTML=t; el.hidden=false; } }
function animator(st, step){ // runs step(dt) while the canvas is in the page
  let last=null, on=true, raf=0;
  const loop=t=>{ if(!st.cv.isConnected){ on=false; return; } if(last==null) last=t; const dt=Math.min(0.05,(t-last)/1000); last=t; if(on) step(dt); raf=requestAnimationFrame(loop); };
  raf=requestAnimationFrame(loop);
  return {pause(){on=false;}, play(){on=true; last=null;}, get on(){return on;}, stop(){ cancelAnimationFrame(raf); }};
}
const fmt=(x,d=2)=>(Math.abs(x)<1e-9?0:x).toFixed(d);

// =====================================================================
const SIMS = [];

// ---------------- physics ----------------
const Q=1.602176634e-19, KT=1.380649e-23*300, VT=KT/Q, EPS=8.8541878e-12;
const sup=n=>String(n).split("").map(ch=>({"-":"⁻","0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹"})[ch]).join("");
const sc=(x,d=1)=>{ if(!x) return "0"; let e=Math.floor(Math.log10(Math.abs(x))),m=(x/10**e).toFixed(d); if(Math.abs(+m)>=10){ m=(+m/10).toFixed(d); e++; } return e===0?m:m+"·10"+sup(e); };
const PFX=[[1e9,"G"],[1e6,"M"],[1e3,"k"],[1,""],[1e-3,"m"],[1e-6,"µ"],[1e-9,"n"],[1e-12,"p"],[1e-15,"f"]];
const si=(x,u,d=2)=>{ if(!isFinite(x)||!x) return "0 "+u; let v=+Math.abs(x).toPrecision(d+1); const p=PFX.find(z=>v>=z[0]*.9995)||PFX[8]; return (x<0?"−":"")+String(+(v/p[0]).toPrecision(d+1))+" "+p[1]+u; };
const line=(ctx,x0,y0,x1,y1,col,lw,dash)=>{ ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=lw||1.5; if(dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); ctx.restore(); };
const txt=(ctx,x,y,t,col,al,font)=>{ ctx.save(); ctx.fillStyle=col||C.ink; ctx.textAlign=al||"left"; ctx.font=font||"12px system-ui, sans-serif"; sub(ctx,t,x,y); ctx.restore(); };
const lensShape=(ctx,x,y,hh,col)=>{ ctx.save(); ctx.strokeStyle=col||C.blue; ctx.fillStyle="rgba(31,78,128,.10)"; ctx.lineWidth=1.6; const b=Math.max(5,hh*.16); ctx.beginPath(); ctx.moveTo(x,y-hh); ctx.quadraticCurveTo(x+b*2,y,x,y+hh); ctx.quadraticCurveTo(x-b*2,y,x,y-hh); ctx.fill(); ctx.stroke(); ctx.restore(); };
// logarithmic axis: positions are log10
const dec=(a,b,s,u)=>{ const o=[]; for(let i=Math.ceil(a);i<=b;i+=s) o.push([i,u?u(i):"10"+sup(i)]); return o; };

// 1 · irradiance of disk, sphere, small source --------------------------------------------------
SIMS.push({id:"disk", ch:"3", title:"Irradiance of a disk, a sphere and a small source", secs:["sec:3.2","xsec:A2","xsec:A3"],
  intro:`Lambertian sources of radius $R$ with the same exitance $M$. Move the detector away along the axis, or to the side at an angle $\\theta$ on a parallel plane.`,
  notice:[`Touching the disk, $E=M$: more than this is impossible.`,`The formula of the small source goes to infinity at small $z$. From $z=5R$ its error is below 4&nbsp;%.`,`The sphere follows $1/d^2$ exactly, from its surface to infinity.`,`Off axis the small source falls as $\\cos^4\\theta$: at 45° only one quarter is left.`],
  mount(box){ let z=1.5,th=0; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"distance z / R",min:0,max:8,step:.05,value:z},v=>{z=v;st.redraw();}); slider(ctl,{label:"angle θ (°)",min:0,max:75,step:1,value:th,fmt:x=>x.toFixed(0)},v=>{th=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w/2; const A=Ax(ctx,{x:38,y:28,w:W-52,h:H-62},[0,8],[0,1.15]); A.frame("z / R","E / M (on the axis)",{xt:[[0,"0"],[2,"2"],[4,"4"],[6,"6"],[8,"8"]],yt:[[0,"0"],[.5,"0.5"],[1,"1"]]});
      const D=x=>1/(1+x*x),S=x=>1/(x*x); A.clip(()=>{ A.fn(S,C.red,1.8,[5,4],.05); A.fn(D,C.blue,2.6); A.fn(S,C.green,2.6,null,1,8); }); A.dot(z,D(z),C.orange,6);
      legend(ctx,[[C.blue,"disk: R²/(R²+z²)"],[C.green,"sphere: R²/d², from its surface"],[C.red,"small source: R²/z²",1]]);
      const B=Ax(ctx,{x:W+34,y:28,w:W-46,h:H-62},[0,75],[0,1.05]); B.frame("θ (degrees)","relative to the axis",{xt:[[0,"0"],[30,"30"],[60,"60"]],yt:[[0,"0"],[.5,"0.5"],[1,"1"]]}); const c4=x=>Math.cos(x*PI/180)**4; B.fn(c4,C.purple,2.6); B.fn(x=>Math.cos(x*PI/180),C.grey,1.4,[4,4]); B.dot(th,c4(th),C.orange,6); B.text(40,.86,"cos θ",C.grey); B.text(44,.34,"cos⁴θ",C.purple);
      const e=D(z),s=z?S(z):Infinity; out.innerHTML=`On the axis: E = ${e.toFixed(3)} M with the disk formula${z>0?` · ${s>99?"≫ M":s.toFixed(3)+" M"} with the small-source formula (error ${s>9?"huge":(100*(s/e-1)).toFixed(0)+" %"})`:""}. At θ = ${th}° a small source gives ${(100*c4(th)).toFixed(0)} % of the value on the axis.`; } }});

// 2 · irradiance in the image ---------------------------------------------------------------------
SIMS.push({id:"image", ch:"3", title:"The image: why distance disappears and f-number remains", secs:["sec:3.4","sec:1.3","xsec:B2","xsec:B3"],
  intro:`A Lambertian object, a lens, its image. The irradiance in the image is given only by the cone of light that arrives on each point, $E=\\pi L\\sin^2\\theta'$.`,
  notice:[`Move a far object ($|M_L|$ small): the cone does not change, and neither does $E$.`,`Near 1:1 the image goes away from the lens, to $2f$: the cone becomes narrower and $E$ is 4 times smaller than for a far object.`,`Halving $f_\\#$ gives 4 times more light.`],
  mount(box){ let m=.4,N=2; const ctl=h("div","ctl"); const st=canvas(box,.42,draw); box.appendChild(ctl);
    slider(ctl,{label:"magnification |M<sub>L</sub>|",min:.05,max:2,step:.01,value:m},v=>{m=v;st.redraw();}); slider(ctl,{label:"f<sub>#</sub>",min:1,max:8,step:.1,value:N,fmt:x=>x.toFixed(1)},v=>{N=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,y=H*.47; const f=w/10.2, xl=w*.62; let s1=f*(1+1/m),s2=f*(1+m); const cut=s1>xl-24; const xo=cut?24:xl-s1, xi=xl+Math.min(s2,w-xl-14); const D=f/N, ho=Math.min(H*.3,cut?H*.3:26/m,H*.3), hi=ho*m>H*.42?H*.42:ho*m;
      line(ctx,8,y,w-8,y,"#c9c2b4",1,[6,5]); [[xl-f,"F"],[xl+f,"F′"],[xl+2*f,"2F′"]].forEach(([x,t])=>{ if(x>w-10) return; ctx.fillStyle=C.muted; ctx.beginPath(); ctx.arc(x,y,2.5,0,7); ctx.fill(); txt(ctx,x,y+17,t,C.muted,"center"); });
      ctx.save(); ctx.fillStyle="rgba(217,130,43,.22)"; ctx.beginPath(); ctx.moveTo(xi,y); ctx.lineTo(xl,y-D/2*1.9); ctx.lineTo(xl,y+D/2*1.9); ctx.closePath(); ctx.fill(); ctx.restore();
      const hh=D/2*1.9; [[-hh],[hh]].forEach(([a])=>{ line(ctx,xo,y,xl,y+a,C.orange,1.4,cut?[6,4]:null); line(ctx,xl,y+a,xi,y,C.orange,1.6); });
      lensShape(ctx,xl,y,hh+3); arrow(ctx,xo,y,xo,y-ho,C.green,3); arrow(ctx,xi,y,xi,y+hi,C.red,3); txt(ctx,xo+6,y-ho+4,cut?"object (farther than drawn)":"object",C.green); txt(ctx,Math.min(xi,w-4),y+hi+15,"image",C.red,xi>w-40?"right":"center");
      const E=1/(4*N*N*(1+m)**2),far=1/(4*N*N); const bx=20,bw=w-150,by=H-20; ctx.fillStyle="#e8e2d6"; ctx.fillRect(bx,by,bw,9); ctx.fillStyle=C.orange; ctx.fillRect(bx,by,bw*E/far,9); txt(ctx,bx+bw+8,by+9,"E / E(far object)",C.muted);
      out.innerHTML=`s₁ = ${(1+1/m).toFixed(1)} f · s₂ = ${(1+m).toFixed(2)} f · θ′ = ${(Math.atan(1/(2*N*(1+m)))*180/PI).toFixed(1)}° · E = M/[4f<sub>#</sub>²(1+|M<sub>L</sub>|)²] = ${E.toPrecision(3)} M · ${(100*E/far).toFixed(0)} % of the far-object value`; } }});

// 3 · lens or close detector ------------------------------------------------------------------------
SIMS.push({id:"prox", ch:"3", title:"Lens or bare detector close to the source?", secs:["sec:3.4","sec:3.2","xsec:B3"],
  intro:`A Lambertian disk of radius $R_s$ and a detector of radius $R_d$. Which one collects more power: a lens with magnification $|M_L|$, or the detector alone at distance $d$?`,
  notice:[`The power through the lens has a maximum when the image is as large as the detector, $|M_L|=R_d/R_s$.`,`Larger image: light falls outside. Smaller image: the lens is too far from the source.`,`The bare detector wins up to the distance where the two curves cross.`],
  mount(box){ let N=2,r=.2,d=1.5; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"f<sub>#</sub> of the lens",min:1,max:5.6,step:.1,value:N,fmt:x=>x.toFixed(1)},v=>{N=v;st.redraw();}); slider(ctl,{label:"R<sub>d</sub> / R<sub>s</sub>",min:.05,max:1,step:.01,value:r},v=>{r=v;st.redraw();}); slider(ctl,{label:"distance d / R<sub>s</sub>",min:0,max:12,step:.1,value:d,fmt:x=>x.toFixed(1)},v=>{d=v;st.redraw();}); const out=readout(ctl);
    const P=m=>Math.min(1,(m/r)**2)/(4*N*N*(1+m)**2);    // power on the detector / (M · detector area)
    function draw(){ const {ctx,w,h:H}=st,W=w/2,best=P(r),mx=best*1.35; const A=Ax(ctx,{x:14,y:28,w:W-26,h:H-62},[0,1.2],[0,mx]); A.frame("|M_L|","power with the lens",{xt:[[0,"0"],[.5,"0.5"],[1,"1"]],yt:[]}); A.vline(r,C.grey); A.fn(P,C.blue,2.6,null,.005); A.dot(r,best,C.orange,6); A.text(Math.min(r+.04,.7),mx*.94,"image = detector",C.muted);
      const B=Ax(ctx,{x:W+36,y:28,w:W-48,h:H-62},[0,12],[-3,0]); B.frame("d / R_s","power (log scale)",{xt:[[0,"0"],[4,"4"],[8,"8"],[12,"12"]],yt:[[0,"1"],[-1,"10⁻¹"],[-2,"10⁻²"],[-3,"10⁻³"]]}); const L=Math.log10; B.fn(x=>-L(1+x*x),C.green,2.6); B.hline(L(best),C.blue,[1,0]); B.dot(d,-L(1+d*d),C.orange,6); legend(ctx,[[C.blue,"lens (right: best magnification)"],[C.green,"bare detector: R²/(R²+d²)"]]);
      const dc=Math.sqrt(1/best-1),p=1/(1+d*d); out.innerHTML=`Best |M<sub>L</sub>| = ${r.toFixed(2)}: E/M = ${best.toPrecision(3)}. Bare detector at ${d.toFixed(1)} R<sub>s</sub>: ${p.toPrecision(3)} → <b>${p>best?"no lens":"lens"}</b> is better by ${(p>best?p/best:best/p).toFixed(1)} times. They are equal at d = ${dc.toFixed(1)} R<sub>s</sub>.`; } }});

// 4 · stops, pupils, windows -------------------------------------------------------------------------
SIMS.push({id:"stops", ch:"1", title:"Aperture stop and field stop in a two-lens system", secs:["sec:1.5","sec:1.6","sec:1.7","xsec:B1"],
  intro:`The relay system of the lecture: object at $2f$, lens 1, lens 2 at $4f$, image. Change the diameters and move the object point. Rays that hit a rim are stopped (grey).`,
  notice:[`From the axial point, the rim that cuts the rays first is the <b>aperture stop</b>. Its image in the object space is the entrance pupil.`,`Move the object point up: the other lens begins to cut. It is the <b>field stop</b>, and near the edge of the field the image becomes darker (vignetting).`,`Lens 2 is seen from the object as its image made by lens 1: 1.33f before lens 1, three times smaller.`],
  mount(box){ let D1=.2,D2=.6,y0=0; const ctl=h("div","ctl"); const st=canvas(box,.4,draw); box.appendChild(ctl);
    slider(ctl,{label:"D₁ / f",min:.05,max:.6,step:.01,value:D1},v=>{D1=v;st.redraw();}); slider(ctl,{label:"D₂ / f",min:.1,max:.8,step:.01,value:D2},v=>{D2=v;st.redraw();}); slider(ctl,{label:"object height / f",min:0,max:.3,step:.005,value:y0,fmt:x=>x.toFixed(3)},v=>{y0=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,f=(w-40)/8,x0=20,cy=H*.5,k=H*.9; const X=z=>x0+z*f,Y=v=>cy-v*k; line(ctx,8,cy,w-8,cy,"#c9c2b4",1,[6,5]); let pass=0,n=0; const amax=Math.max(D1,.15)/2*1.5;
      for(let i=-9;i<=9;i++){ const h1=i/9*amax; n++; const s=(h1-y0)/2; const okA=Math.abs(h1)<=D1/2; const h2=h1+(s-h1)*4; const okB=okA&&Math.abs(h2)<=D2/2; const s2=(s-h1)-h2, hi=h2+s2*2; if(okB) pass++;
        const col=okB?C.blue:"#cfc9bd"; line(ctx,X(0),Y(y0),X(2),Y(h1),col,okB?1.3:1); if(okA){ line(ctx,X(2),Y(h1),X(6),Y(h2),col,okB?1.3:1); if(okB) line(ctx,X(6),Y(h2),X(8),Y(hi),col,1.3); } }
      [[2,D1,"lens 1"],[6,D2,"lens 2"]].forEach(([z,D,t])=>{ line(ctx,X(z),Y(D/2),X(z),Y(-D/2),C.green,3); line(ctx,X(z),Y(D/2),X(z),6,C.ink,4); line(ctx,X(z),Y(-D/2),X(z),H-18,C.ink,4); txt(ctx,X(z),H-4,t,C.ink,"center"); }); ctx.fillStyle=C.orange; ctx.beginPath(); ctx.arc(X(0),Y(y0),5,0,7); ctx.fill(); txt(ctx,X(0)-8,H-4,"object",C.orange); txt(ctx,X(8)+10,H-4,"image",C.orange,"right");
      const t1=D1/2/2,t2=(D2/3/2)/(2-4/3),as=t1<=t2?1:2; const t=Math.min(t1,t2); legend(ctx,[[C.blue,"rays that arrive"],["#b9b2a4","rays stopped by a rim"]]);
      out.innerHTML=`Seen from the axial point: lens 1 under tan θ = ${t1.toFixed(3)}, lens 2 (through lens 1) under ${t2.toFixed(3)} → aperture stop = <b>lens ${as}</b>, field stop = <b>lens ${3-as}</b>, N.A. = ${Math.sin(Math.atan(t)).toFixed(3)}. Rays drawn from this point that arrive: ${pass}.`; } }});

// 5 · integrating sphere ------------------------------------------------------------------------------
SIMS.push({id:"sphere", ch:"3", title:"Integrating sphere: the light that bounces", secs:["sec:3.3","xsec:A6"],
  intro:`Photons enter the sphere and bounce in random directions until the wall absorbs them. On average each photon gives $r/(1-r)$ illuminations after the first spot: this is the multiplier of the sphere.`,
  notice:[`After a few reflections the light has forgotten where it entered: the wall is uniform.`,`From $r=0.95$ to $0.98$ the multiplier goes from 19 to 49: a little dirt changes everything.`,`The same beam at a different angle would give the same signal: this is why the sphere measures any beam.`],
  mount(box){ let r=.9,p=null,hist=[],tot=0,nb=0; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"reflectivity r",min:.5,max:.99,step:.01,value:r},v=>{r=v;hist=[];tot=nb=0;p=null;st.redraw();}); const out=readout(ctl); const tr=[];
    function start(){ p={a:PI,b:null,t:0,n:0}; p.b=(Math.random()-.5)*.5; tr.length=0; }
    function step(dt){ if(!p) start(); p.t+=dt*7; if(p.t>=1){ tr.push([p.a,p.b]); if(p.n>0) hist.push(p.b); if(hist.length>500) hist.shift(); if(Math.random()<r){ if(p.n>=0) nb++; const u=Math.random()*2*PI; p.a=p.b; p.b=u; p.t=0; p.n++; } else { tot++; start(); } } st.redraw(); }
    animator(st,step);
    function draw(){ const {ctx,w,h:H}=st,cx=w*.27,cy=H/2,R=Math.min(w*.24,H*.44); ctx.save(); ctx.lineWidth=7; ctx.strokeStyle="#ddd5c6"; ctx.beginPath(); ctx.arc(cx,cy,R+3,0,7); ctx.stroke(); ctx.restore(); const pt=a=>[cx+R*Math.cos(a),cy+R*Math.sin(a)]; line(ctx,cx-R-20,cy,cx-R,cy,C.orange,3);
      hist.forEach(a=>{ const [x,y]=pt(a); ctx.fillStyle="rgba(217,130,43,.35)"; ctx.beginPath(); ctx.arc(x,y,3,0,7); ctx.fill(); }); tr.forEach(([a,b],i)=>{ const A=pt(a),B=pt(b); line(ctx,...A,...B,`rgba(31,78,128,${Math.max(.05,.5-.04*(tr.length-i))})`,1.2); }); if(p){ const A=pt(p.a),B=pt(p.b),t=Math.min(1,p.t); line(ctx,...A,A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,C.blue,2); ctx.fillStyle=C.red; ctx.beginPath(); ctx.arc(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,4,0,7); ctx.fill(); }
      const A=Ax(ctx,{x:w*.6,y:28,w:w*.36,h:H-62},[.5,1],[0,50]); A.frame("r","multiplier r/(1−r)",{xt:[[.5,"0.5"],[.75,"0.75"],[1,"1"]],yt:[[0,"0"],[25,"25"],[50,"50"]]}); A.clip(()=>A.fn(x=>x/(1-x),C.blue,2.6,null,.5,.985)); if(r/(1-r)<=50) A.dot(r,r/(1-r),C.orange,6); else A.dot(.98,49,C.orange,6);
      out.innerHTML=`Theory: r/(1−r) = ${(r/(1-r)).toFixed(1)}. Photons absorbed so far: ${tot}; reflections per photon: ${tot?(nb/tot).toFixed(1):"–"}.`; } }});

// 6 · RC bandwidth and modulated light ----------------------------------------------------------------
SIMS.push({id:"rc", ch:"4", title:"Modulated light on a photodiode: signal, RMS and bandwidth", secs:["sec:4.3","sec:4.6","sec:9.7","xsec:C1","xsec:C2"],
  intro:`Light with average power $P$ and modulation depth $m$ gives a current in the load $R_L$. The capacitance $C=10$&nbsp;pF of the junction filters the fast part. Average current: 1&nbsp;µA.`,
  notice:[`The average voltage never depends on the frequency: only the oscillation is filtered.`,`At $f=\\Delta f$ the amplitude is 0.71 of the value at low frequency, with a delay of 45°.`,`A larger load gives a larger voltage, until $1/2\\pi R_LC$ comes down to the frequency of the signal. After that the oscillation does not grow any more.`],
  mount(box){ let lr=4,lf=5.5,m=1; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"load R<sub>L</sub>",min:1.7,max:6,step:.05,value:lr,fmt:x=>si(10**x,"Ω",1)},v=>{lr=v;st.redraw();}); slider(ctl,{label:"signal frequency",min:3,max:9,step:.05,value:lf,fmt:x=>si(10**x,"Hz",1)},v=>{lf=v;st.redraw();}); slider(ctl,{label:"modulation depth m",min:0,max:1,step:.05,value:m},v=>{m=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w/2,RL=10**lr,f=10**lf,df=1/(2*PI*RL*1e-11),g=1/Math.hypot(1,f/df),ph=Math.atan(f/df); const A=Ax(ctx,{x:30,y:28,w:W-42,h:H-62},[0,3],[0,2.1]); A.frame("time (periods)","light, voltage / average",{xt:[[0,"0"],[1,"1"],[2,"2"],[3,"3"]],yt:[[0,"0"],[1,"1"],[2,"2"]]}); A.hline(1,"#c9c2b4"); A.fn(x=>1+m*Math.cos(2*PI*x),C.orange,2,[5,4]); A.fn(x=>1+m*g*Math.cos(2*PI*x-ph),C.blue,2.6);
      const B=Ax(ctx,{x:W+34,y:28,w:W-46,h:H-62},[3,9],[-6.5,0]); B.frame("frequency (Hz)","amplitude (V)",{xt:[[3,"1k"],[6,"1M"],[9,"1G"]],yt:[[-6,"1µ"],[-3,"1m"],[0,"1"]]}); const L=Math.log10,V=(x,r)=>L(Math.max(m,1e-9)*1e-6*r/Math.hypot(1,10**x*2*PI*r*1e-11)); B.clip(()=>{ [50,1e3,1e5].forEach(r=>B.fn(x=>V(x,r),"#d5cfc3",1.3)); B.fn(x=>V(x,RL),C.blue,2.6); }); if(m) B.clip(()=>B.dot(lf,V(lf,RL),C.orange,6)); B.vline(L(df),C.red);
      legend(ctx,[[C.orange,"light",1],[C.blue,"voltage on the load"],[C.red,"Δf = 1/2πR<sub>L</sub>C",1]]); out.innerHTML=`Δf = ${si(df,"Hz")} · average ${si(1e-6*RL,"V")} · amplitude ${si(m*1e-6*RL*g,"V")} · RMS ${si(m*1e-6*RL*g/Math.SQRT2,"V")} · the filter leaves ${(100*g).toFixed(0)} %`; } }});

// 7 · shot noise as a count ---------------------------------------------------------------------------
SIMS.push({id:"shot", ch:"6", title:"Shot noise: counting electrons that arrive at random", secs:["sec:6.4","sec:12.6","xsec:C4","xsec:E5"],
  intro:`The light is perfectly constant, but the electrons arrive one by one at random. Count them in equal time intervals: the counts fluctuate by $\\sqrt N$.`,
  notice:[`The histogram becomes the Poisson distribution, with width $\\sqrt N$.`,`With 4 times more electrons the absolute noise doubles, but the relative noise is one half: SNR $=\\sqrt N$.`,`Nothing is wrong with the detector: this noise is in the light.`],
  mount(box){ let N=20,c=[],hist={}; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"average count N",min:2,max:200,step:1,value:N,fmt:x=>x.toFixed(0)},v=>{N=v;c=[];hist={};st.redraw();}); const row=h("div","row"); ctl.appendChild(row); button(row,"Clear",()=>{c=[];hist={};st.redraw();}); const out=readout(ctl);
    const pois=()=>{ if(N>60){ const u=Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*PI*Math.random()); return Math.max(0,Math.round(N+u*Math.sqrt(N))); } let L=Math.exp(-N),k=0,p=1; do{k++;p*=Math.random();}while(p>L); return k-1; }; let acc=0,all=0,s1=0,s2=0;
    animator(st,dt=>{ acc+=dt; if(acc>.05){ acc=0; if(!c.length){all=s1=s2=0;} for(let i=0;i<3;i++){ const k=pois(); c.push(k); if(c.length>80) c.shift(); hist[k]=(hist[k]||0)+1; all++; s1+=k; s2+=k*k; } st.redraw(); } });
    function draw(){ const {ctx,w,h:H}=st,W=w*.55,s=Math.sqrt(N),lo=Math.max(0,N-4.5*s),hi=N+4.5*s; const A=Ax(ctx,{x:36,y:28,w:W-46,h:H-62},[0,80],[lo,hi]); A.frame("interval number","electrons counted",{xt:[],yt:[[N,String(N)],[N+2*s,(N+2*s).toFixed(0)],[Math.max(lo,N-2*s),Math.max(0,N-2*s).toFixed(0)]]}); ctx.fillStyle="rgba(31,78,128,.09)"; ctx.fillRect(A.X(0),A.Y(N+s),A.X(80)-A.X(0),A.Y(Math.max(lo,N-s))-A.Y(N+s)); A.hline(N,C.grey); A.path(c.map((_,i)=>i),c,C.blue,1.6);
      const B=Ax(ctx,{x:W+16,y:28,w:w-W-26,h:H-62},[0,1.25],[lo,hi]); B.frame("how often","",{xt:[],yt:[]}); const pk=1/Math.sqrt(2*PI*N),bin=Math.max(1,Math.round(s/4)); const bh={}; for(const k in hist){ const b=Math.floor(k/bin); bh[b]=(bh[b]||0)+hist[k]; } ctx.fillStyle="rgba(217,130,43,.55)"; for(const b in bh){ const y0=+b*bin-.5,v=bh[b]/Math.max(1,all)/bin/pk; if(y0>hi||y0+bin<lo) continue; const yy=B.Y(Math.min(hi,y0+bin)); ctx.fillRect(B.X(0),yy,Math.min(1.25,v)*B.r.w/1.25,B.Y(Math.max(lo,y0))-yy-1); }
      const lg=[0]; for(let i=1;i<=300;i++) lg[i]=lg[i-1]+Math.log(i); const xs=[],ys=[]; for(let k=Math.ceil(lo);k<=Math.min(300,hi);k++){ xs.push(Math.exp(k*Math.log(N)-N-lg[k])/pk); ys.push(k); } ctx.save(); ctx.strokeStyle=C.red; ctx.lineWidth=2; ctx.beginPath(); xs.forEach((x,i)=>{ i?ctx.lineTo(B.X(x),B.Y(ys[i])):ctx.moveTo(B.X(x),B.Y(ys[i])); }); ctx.stroke(); ctx.restore();
      legend(ctx,[[C.blue,"counts"],[C.orange,"histogram"],[C.red,"Poisson"]]); const mean=all?s1/all:0,sd=all>1?Math.sqrt(Math.max(0,s2/all-mean*mean)):0; out.innerHTML=`Theory: noise √N = ${s.toFixed(1)}, SNR = √N = ${s.toFixed(1)}. Measured in ${all} intervals: average ${mean.toFixed(1)}, noise ${sd.toFixed(1)}.`; } }});

// 8 · shot or thermal noise -----------------------------------------------------------------------------
SIMS.push({id:"noise", ch:"6", title:"Which noise dominates? Shot noise, thermal noise and SNR", secs:["sec:6.3","sec:6.5","sec:9.8","xsec:C3","xsec:C4"],
  intro:`A photodiode without gain, with photocurrent $I$ and load $R_L$. The bandwidth is that of the signal, unless the RC of the circuit is slower ($C=10$&nbsp;pF).`,
  notice:[`The two noises cross where the voltage on the load is 52&nbsp;mV.`,`At the left of the crossing the SNR grows as $\\sqrt{R_L}$; at the right a larger load is useless: you have reached the quantum limit.`,`On 50&nbsp;Ω you need 1&nbsp;mA to see the shot noise.`],
  mount(box){ let li=-7,lr=3.5,lf=5; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"photocurrent I",min:-11,max:-3,step:.05,value:li,fmt:x=>si(10**x,"A",1)},v=>{li=v;st.redraw();}); slider(ctl,{label:"load R<sub>L</sub>",min:1.7,max:9,step:.05,value:lr,fmt:x=>si(10**x,"Ω",1)},v=>{lr=v;st.redraw();}); slider(ctl,{label:"bandwidth Δf",min:2,max:8,step:.1,value:lf,fmt:x=>si(10**x,"Hz",1)},v=>{lf=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w/2,L=Math.log10,I=10**li,R=10**lr,df=10**lf; const sh=Math.sqrt(2*Q*I),th=r=>Math.sqrt(4*KT/r); const A=Ax(ctx,{x:44,y:28,w:W-56,h:H-62},[1.7,9],[-15.5,-10]); const xt=[[2,"100"],[5,"100k"],[8,"100M"]]; A.frame("load (Ω)","noise density (A/√Hz)",{xt,yt:dec(-15,-10,1)}); A.clip(()=>{ A.fn(x=>L(th(10**x)),C.red,2.4); A.hline(L(sh),C.green,[1,0]); A.fn(x=>L(Math.hypot(th(10**x),sh)),C.blue,2.6); }); const xc=L(2*VT/I); if(xc>1.7&&xc<9) A.vline(xc,C.grey); A.dot(lr,L(Math.hypot(th(R),sh)),C.orange,6);
      const S=r=>I/(Math.hypot(th(r),sh)*Math.sqrt(df)),q=I/(sh*Math.sqrt(df)); const top=Math.ceil(L(q)*2+1)/2; const B=Ax(ctx,{x:W+36,y:28,w:W-48,h:H-62},[1.7,9],[top-5,top]); B.frame("load (Ω)","SNR",{xt,yt:dec(top-5,top,1)}); const xr=L(1/(2*PI*df*1e-11)); if(xr<9){ ctx.fillStyle="rgba(176,58,46,.10)"; const X0=Math.max(B.r.x,B.X(xr)); ctx.fillRect(X0,B.r.y,B.r.x+B.r.w-X0,B.r.h); B.text(Math.min(8.9,Math.max(xr+.1,1.8)),top-4.6,"too slow",C.red,xr>7?"right":"left"); } B.hline(L(q),C.green,[5,4]); B.clip(()=>B.fn(x=>L(S(10**x)),C.blue,2.6)); B.dot(lr,L(S(R)),C.orange,6);
      legend(ctx,[[C.red,"thermal"],[C.green,"shot (right: quantum limit)"],[C.blue,"total noise, SNR"]]); const sl=1/(2*PI*R*1e-11)<df; out.innerHTML=`Voltage on the load ${si(I*R,"V")} → <b>${I*R<2*VT?"thermal":"shot"} noise</b> dominates · i<sub>sh</sub> = ${si(sh*Math.sqrt(df),"A")} · i<sub>th</sub> = ${si(th(R)*Math.sqrt(df),"A")} · SNR = ${S(R)>999?sc(S(R)):S(R).toPrecision(3)}${sl?" · <b>the RC circuit is slower than Δf</b>":""}`; } }});

// 9 · best gain of an APD -----------------------------------------------------------------------------------
SIMS.push({id:"apd", ch:"10", title:"The best gain of an avalanche photodiode", secs:["sec:10.4","sec:10.2","sec:8.7","xsec:C5"],
  intro:`SNR (ratio of currents) of a detector with gain $M$ and noise factor $F=M^x$. Change light, load and $x$. With $x=0$ you have an ideal amplifier, similar to a photomultiplier.`,
  notice:[`At low gain the noise is thermal and constant: the SNR grows as $M$.`,`At high gain the amplified shot noise dominates: the SNR falls as $M^{-x/2}$.`,`More light or a larger load move the best gain to the left. In strong light the best gain is 1: use a p-i-n.`,`With $x=0$ there is no maximum: more gain never hurts, but after a while it does not help.`],
  mount(box){ let li=-7.85,lr=1.7,x=.5; const df=1e8; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"primary current",min:-10,max:-4,step:.05,value:li,fmt:v=>si(10**v,"A",1)},v=>{li=v;st.redraw();}); slider(ctl,{label:"load R<sub>L</sub>",min:1.7,max:5,step:.05,value:lr,fmt:v=>si(10**v,"Ω",1)},v=>{lr=v;st.redraw();}); slider(ctl,{label:"x (F = Mˣ)",min:0,max:1,step:.05,value:x},v=>{x=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w/2,L=Math.log10,I=10**li,R=10**lr; const th=Math.sqrt(4*KT/R*df),sh=M=>Math.sqrt(2*Q*I*M**(2+x)*df),S=M=>M*I/Math.hypot(th,sh(M)); let Mo=x>0?(4*KT/(x*Q*I*R))**(1/(2+x)):Infinity; Mo=Math.max(1,Mo); const xt=[[0,"1"],[1,"10"],[2,"100"],[3,"10³"]]; const lo=Math.floor(L(Math.min(th,sh(1),I))),A=Ax(ctx,{x:44,y:28,w:W-56,h:H-62},[0,3],[lo,Math.ceil(L(Math.max(1e3*I,sh(1e3))))]); A.frame("gain M","current (A)",{xt,yt:dec(A.yr[0],A.yr[1],2)}); A.clip(()=>{ A.hline(L(th),C.red,[1,0]); A.fn(m=>L(sh(10**m)),C.green,2.4); A.fn(m=>L(I)+m,C.orange,2.4); });
      const mx=S(Math.min(Mo,1e3)),top=Math.ceil(L(mx)+.3); const B=Ax(ctx,{x:W+36,y:28,w:W-48,h:H-62},[0,3],[top-4,top]); B.frame("gain M","SNR",{xt,yt:dec(top-4,top,1)}); B.clip(()=>B.fn(m=>L(S(10**m)),C.blue,2.6)); if(Mo<=1e3){ B.dot(L(Mo),L(mx),C.orange,6); }
      legend(ctx,[[C.orange,"signal"],[C.red,"thermal noise"],[C.green,"shot noise"],[C.blue,"SNR"]]); out.innerHTML=`Δf = 100 MHz · best gain M = ${Mo<=1e3?Mo.toFixed(0):x>0?"above 1000":"no maximum"} · SNR there ${mx.toPrecision(3)} · without gain ${S(1).toPrecision(2)}`; } }});

// 10 · pyroelectric ----------------------------------------------------------------------------------------
SIMS.push({id:"pyro", ch:"7", title:"Pyroelectric detector: two poles and a plateau", secs:["sec:7.4","sec:7.1","xsec:D1","xsec:D2"],
  intro:`Left: chopped light, temperature and current of the detector in time. Right: voltage responsivity against the frequency. The preset buttons use the data of the exams.`,
  notice:[`Constant light gives a constant temperature and zero current: the responsivity goes to zero at low frequency.`,`Between the two poles the responsivity does not depend on the frequency.`,`In the exam of 07/07/2023 the electrical pole is the lower one: the plateau is $pA/G_{th}C_e$ and not $pAR_L/C_{th}$.`],
  mount(box){ const PR={a:{n:"23/07/2018",pA:5e-9,C:2e-2,G:.3,Ce:4e-11,R:1e6,f:20},b:{n:"13/02/2023",pA:1.25e-8,C:1e-2,G:.2,Ce:1e-10,R:1e7,f:20},c:{n:"07/07/2023",pA:5.75e-9,C:7.5e-3,G:.6,Ce:1e-10,R:1e10,f:2}}; let P={...PR.a}; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl); let s1,s2,s3;
    seg(ctl,"exam",[["a",PR.a.n],["b",PR.b.n],["c",PR.c.n]],"a",k=>{ P={...PR[k]}; s1.set(Math.log10(P.f)); s2.set(Math.log10(P.R)); s3.set(P.G); });
    s1=slider(ctl,{label:"frequency",min:-2,max:4,step:.02,value:Math.log10(P.f),fmt:x=>si(10**x,"Hz",1)},v=>{P.f=10**v;st.redraw();}); s2=slider(ctl,{label:"load R<sub>L</sub>",min:5,max:11,step:.05,value:6,fmt:x=>si(10**x,"Ω",1)},v=>{P.R=10**v;st.redraw();}); s3=slider(ctl,{label:"G<sub>th</sub> (W/K)",min:.02,max:1,step:.02,value:.3},v=>{P.G=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w*.44,L=Math.log10,tt=P.C/P.G,te=P.R*P.Ce,wv=f=>2*PI*f; const Rv=f=>P.pA*P.R/P.G*wv(f)/Math.hypot(1,wv(f)*tt)/Math.hypot(1,wv(f)*te); const f=P.f;
      const per=1/f,n=240; let T=0; const Tm=[],xs=[]; const dt=per/n; T=.5/P.G*(1-0); const a=Math.exp(-per/2/tt); const Th=1/P.G/(1+a),Tl=a*Th; for(let i=0;i<=2*n;i++){ const t=(i%n)/n*per; xs.push(i/n); Tm.push(t<per/2?1/P.G-(1/P.G-Tl)*Math.exp(-t/tt):Th*Math.exp(-(t-per/2)/tt)); }
      const mxT=Math.max(Th-Tl,1e-12),hh=(H-46)/3; const row=(i,name,ys,lo,hi,col)=>{ const A=Ax(ctx,{x:14,y:14+i*(hh+6),w:W-26,h:hh-8},[0,2],[lo,hi]); line(ctx,A.r.x,A.r.y+A.r.h,A.r.x+A.r.w,A.r.y+A.r.h,"#c9c2b4",1); A.path(xs,ys,col,2.2); txt(ctx,A.r.x+2,A.r.y+4,name,col); };
      row(0,"light",xs.map(x=>x%1<.5?1:0),-.1,1.5,C.orange); const cen=(Th+Tl)/2; row(1,"temperature",Tm.map(v=>(v-cen)/mxT),-.6,1,C.red); const ic=xs.map((x,i)=>(x%1<.5?1:0)-P.G*Tm[i]); const mi=Math.max(...ic.map(Math.abs)); row(2,"current ∝ dT/dt",ic.map(v=>v/mi),-1.1,1.8,C.blue); txt(ctx,W-14,H-6,"time (2 periods)",C.muted,"right");
      const ys=[]; for(let k=-2;k<=4;k+=.1) ys.push(L(Rv(10**k))); const top=Math.ceil(Math.max(...ys)+.2); const B=Ax(ctx,{x:W+40,y:28,w:w-W-52,h:H-62},[-2,4],[top-4,top]); B.frame("frequency (Hz)","R_V (V/W)",{xt:[[-2,"0.01"],[0,"1"],[2,"100"],[4,"10k"]],yt:dec(top-4,top,1)}); const ft=1/(2*PI*tt),fe=1/(2*PI*te); B.clip(()=>{ B.vline(L(ft),C.red); B.vline(L(fe),C.green); B.fn(x=>L(Rv(10**x)),C.blue,2.6); }); B.clip(()=>B.dot(L(f),L(Rv(f)),C.orange,6));
      legend(ctx,[[C.blue,"R<sub>V</sub>"],[C.red,"thermal pole",1],[C.green,"electrical pole",1]]); const pl=ft<fe?["pAR_L/C_th",P.pA*P.R/P.C]:["pA/(G_th·C_e)",P.pA/(P.G*P.Ce)]; const in1=f>Math.min(ft,fe)&&f<Math.max(ft,fe); out.innerHTML=`f<sub>th</sub> = ${si(ft,"Hz")} · f<sub>e</sub> = ${si(fe,"Hz")} · R<sub>V</sub> = ${Rv(f).toPrecision(3)} V/W · plateau ${pl[0].replace(/_(L|th|e)/g,"<sub>$1</sub>")} = ${pl[1].toPrecision(3)} V/W · ${in1?"f is between the poles":"f is <b>not</b> between the poles"}`; } }});

// 11 · MOS capacitor --------------------------------------------------------------------------------------------
const mosQ=(V0,V)=>(Math.sqrt(V0/2+V)-Math.sqrt(V0/2))**2;
SIMS.push({id:"mos", ch:"11", title:"MOS capacitor: bands and C–V curve", secs:["sec:11.3","sec:11.4","sec:11.5","sec:11.6","xsec:E1"],
  intro:`p-type silicon. Move the gate voltage and choose how you measure. Left: the bands under the oxide. Right: capacitance against $V_G$.`,
  notice:[`Accumulation: holes at the interface, $C=C_i$. Depletion: the layer $W$ grows and $C$ falls.`,`Above $V_T$ in equilibrium $W$ stops. The slow signal sees the electrons ($C_i$ again), the fast one does not ($C_T$).`,`In deep depletion $\\phi_s$ and $W$ keep growing: an empty well. This is the state of a CCD pixel.`],
  mount(box){ let V=1,mode="lf",ln=21.5,ti=50; const ctl=h("div","ctl"); const st=canvas(box,.5,draw); box.appendChild(ctl);
    slider(ctl,{label:"gate voltage V<sub>G</sub> (V)",min:-2,max:6,step:.05,value:V},v=>{V=v;st.redraw();}); seg(ctl,"measure",[["lf","low freq."],["hf","high freq."],["dd","fast step"]],mode,v=>{mode=v;st.redraw();}); slider(ctl,{label:"log₁₀ N<sub>a</sub> (m⁻³)",min:20.5,max:22.5,step:.1,value:ln,fmt:x=>x.toFixed(1)},v=>{ln=v;st.redraw();}); slider(ctl,{label:"oxide t<sub>i</sub> (nm)",min:10,max:150,step:5,value:ti,fmt:x=>x.toFixed(0)},v=>{ti=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w*.48,Na=10**ln,Ci=3.9*EPS/(ti*1e-9),es=11.8*EPS,V0=Q*es*Na/Ci/Ci,pi=2*VT*Math.log(Na/1.45e16),Vt=pi+Math.sqrt(2*V0*pi); const Cd=v=>1/Math.sqrt(1+2*v/V0); const cv=(v,m)=>v<=0?1:v<Vt||m==="dd"?Cd(v):m==="lf"?1:Cd(Vt); const inv=V>=Vt&&mode!=="dd"; const ps=V<=0?0:inv?pi:mosQ(V0,V); const Wd=Math.sqrt(2*es*ps/(Q*Na));
      const xo=W*.30,xm=W*.17,X1=W-10,wm=2.2e-6*Math.sqrt(3.16e21/Na),k=(X1-xo)/wm; const mid=H*.34,pv=Math.min(H*.075,H*.36/Math.max(ps,1.2)); const ev=pv*1.12, bend=x=>{ const d=x/k; if(V<0) return Math.min(.25,-V*.12)*pv*2*Math.exp(-d/(wm*.04)); return d<Wd?-ps*pv*(1-d/Wd)**2:0; }; 
      ctx.save(); ctx.fillStyle="#e4ddcf"; ctx.fillRect(xm,14,xo-xm,H-44); ctx.fillStyle="#c8cdd3"; ctx.fillRect(4,14,xm-4,H-44); ctx.restore(); txt(ctx,(4+xm)/2,H-14,"gate",C.muted,"center"); txt(ctx,(xm+xo)/2,w<560?H-1:H-14,"oxide",C.muted,"center"); txt(ctx,(xo+X1)/2,H-14,"p-type silicon",C.muted,"center"); if(Wd>0&&V>0){ ctx.fillStyle="rgba(31,78,128,.09)"; ctx.fillRect(xo,14,Math.min(Wd*k,X1-xo),H-44); }
      const cu=(o,col)=>{ ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=2.4; ctx.beginPath(); for(let x=xo;x<=X1;x++){ const y=mid+o-bend(x-xo); x===xo?ctx.moveTo(x,y):ctx.lineTo(x,y); } ctx.stroke(); ctx.restore(); }; cu(0,C.blue); cu(ev,C.red); line(ctx,xo,mid+ev*.86,X1,mid+ev*.86,C.grey,1.2,[5,4]); txt(ctx,X1-4,mid-5,"E_c",C.blue,"right"); txt(ctx,X1-4,mid+ev+14,"E_v",C.red,"right");
      if(V<0) for(let i=0;i<Math.min(9,Math.ceil(-V*5));i++){ ctx.fillStyle=C.red; ctx.beginPath(); ctx.arc(xo+5,mid+ev-bend(0)+5+i*8,3,0,7); ctx.fill(); } if(inv){ const m=Math.min(10,1+Math.round((V-Vt)*4)); for(let i=0;i<m;i++){ ctx.fillStyle=C.green; ctx.beginPath(); ctx.arc(xo+5+(i%2)*7,mid-bend(0)-6-Math.floor(i/2)*8,3,0,7); ctx.fill(); } }
      const B=Ax(ctx,{x:W+34,y:28,w:w-W-46,h:H-62},[-2,6],[0,1.12]); B.frame("V_G (V)","C / C_i",{xt:[[-2,"−2"],[0,"0"],[2,"2"],[4,"4"],[6,"6"]],yt:[[0,"0"],[.5,"0.5"],[1,"1"]]}); if(Vt<6) B.vline(Vt,C.grey); [["dd",C.purple,[4,3]],["hf",C.red,null],["lf",C.blue,null]].forEach(([m,c,d])=>B.fn(v=>cv(v,m),c,m===mode?3:1.4,d,-2,6,800)); B.dot(V,cv(V,mode),C.orange,6);
      legend(ctx,[[C.blue,"low frequency"],[C.red,"high frequency"],[C.purple,"fast step (deep depletion)",1]]); const reg=V<0?"accumulation":V===0?"flat bands":V<Vt?"depletion":mode==="dd"?"deep depletion: empty well":"strong inversion"; out.innerHTML=`<b>${reg}</b> · V<sub>T</sub> = ${Vt.toFixed(2)} V · V₀ = ${si(V0,"V")} · φ<sub>s</sub> = ${ps.toFixed(2)} V · W = ${(Wd*1e6).toFixed(2)} µm · C = ${cv(V,mode).toFixed(2)} C<sub>i</sub> = ${(cv(V,mode)*Ci*1e5).toFixed(1)} nF/cm²`; } }});

// 12 · filling a pixel ---------------------------------------------------------------------------------------------
SIMS.push({id:"well", ch:"12", title:"A pixel that fills: full well, exposure and SNR", secs:["sec:11.7","sec:12.1","sec:12.6","xsec:E2","xsec:E4","xsec:E5"],
  intro:`The pixel of the exams: $C_i=70$&nbsp;nF/cm², $V_0=0.4$&nbsp;V, $\\phi_{inv}=0.71$&nbsp;V. Light fills the well with electrons and $\\phi_s$ falls, until the pixel is full.`,
  notice:[`$\\phi_s$ falls almost linearly with the charge: the voltage moves from the silicon to the oxide.`,`When $\\phi_s=\\phi_{inv}$ the well is full: a longer exposure is useless.`,`The SNR follows $\\sqrt S$ as soon as $S$ is larger than the square of the read noise.`],
  mount(box){ let Vg=10,a=8,lE=-1,T=20,nr=10; const ctl=h("div","ctl"); const st=canvas(box,.46,draw); box.appendChild(ctl);
    slider(ctl,{label:"irradiance (W/m²)",min:-5,max:1,step:.02,value:lE,fmt:x=>sc(10**x)},v=>{lE=v;st.redraw();}); slider(ctl,{label:"exposure (ms)",min:1,max:200,step:1,value:T,fmt:x=>x.toFixed(0)},v=>{T=v;st.redraw();}); slider(ctl,{label:"gate V<sub>GH</sub> (V)",min:3,max:15,step:.5,value:Vg,fmt:x=>x.toFixed(1)},v=>{Vg=v;st.redraw();}); slider(ctl,{label:"pixel side (µm)",min:2,max:15,step:.5,value:a,fmt:x=>x.toFixed(1)},v=>{a=v;st.redraw();}); slider(ctl,{label:"read noise (e⁻)",min:0,max:50,step:1,value:nr,fmt:x=>x.toFixed(0)},v=>{nr=v;st.redraw();}); const out=readout(ctl);
    function draw(){ const {ctx,w,h:H}=st,W=w*.46,L=Math.log10,Ci=7e-4,V0=.4,pi=.71,Ap=a*a*1e-12; const qm=Ci*(Vg-pi-Math.sqrt(2*V0*pi)),Nm=qm*Ap/Q; const Ne=.5*10**lE*Ap*T*1e-3/3.31e-19,S=Math.min(Ne,Nm),ps=mosQ(V0,Vg-S*Q/Ap/Ci),p0=mosQ(V0,Vg); const x0=W*.22,x1=W*.8,top=34,dep=H-74; const y=v=>top+dep*v/p0;
      line(ctx,8,top,x0,top,C.ink,2.4); line(ctx,x0,top,x0,y(p0),C.ink,2.4); line(ctx,x0,y(p0),x1,y(p0),C.ink,2.4); line(ctx,x1,y(p0),x1,top,C.ink,2.4); line(ctx,x1,top,W-6,top,C.ink,2.4); ctx.fillStyle="rgba(46,139,87,.45)"; ctx.fillRect(x0+1.5,y(ps),x1-x0-3,y(p0)-y(ps)); line(ctx,x0,y(pi),x1,y(pi),C.red,1.6,[5,4]); txt(ctx,(x0+x1)/2,y(pi)-4,"full: φ_inv",C.red,"center"); txt(ctx,(x0+x1)/2,Math.min(y(ps)+16,y(p0)-4),`φ_s = ${ps.toFixed(1)} V`,C.ink,"center"); txt(ctx,(x0+x1)/2,H-14,"depth = surface potential",C.muted,"center"); for(let i=0;i<4;i++) arrow(ctx,x0+(x1-x0)*(i+.5)/4,2,x0+(x1-x0)*(i+.5)/4,14,C.orange,1.6);
      const B=Ax(ctx,{x:W+40,y:28,w:w-W-52,h:H-62},[0,7],[-1,3.6]); B.frame("electrons S","SNR",{xt:[[0,"1"],[2,"100"],[4,"10⁴"],[6,"10⁶"]],yt:[[0,"1"],[1,"10"],[2,"100"],[3,"1000"]]}); const sn=s=>s/Math.sqrt(s+nr*nr); B.clip(()=>{ B.fn(x=>x/2,C.grey,1.4,[5,4]); B.fn(x=>L(sn(10**x)),C.blue,2.6); }); B.vline(L(Nm),C.red); if(S>=1) B.clip(()=>B.dot(L(S),L(sn(S)),C.orange,6)); legend(ctx,[[C.blue,"SNR"],[C.grey,"limit √S",1],[C.red,"full well",1]]);
      out.innerHTML=`Full well ${sc(Nm,2)} e⁻ · collected ${Ne<1?"less than 1":sc(S,2)} e⁻ (${Ne>=Nm?"<b>saturated</b>":(100*S/Nm).toPrecision(2)+" %"}) · SNR ${sn(S)>=10?sn(S).toFixed(0):sn(S).toPrecision(2)} · time to fill ${si(Nm/(Ne/T*1e3),"s",1)} (600 nm, η = 0.5)`; } }});

// 13 · two-phase transfer -----------------------------------------------------------------------------------------------
SIMS.push({id:"ccd", ch:"12", title:"Moving the charge: a two-phase CCD with stepped oxide", secs:["sec:12.2","sec:12.3","xsec:E3"],
  intro:`Class exercise 5.1. Each gate has a thick oxide (left half) and a thin one (right half). $V_{GH}=10$&nbsp;V, $V_{GL}=4$&nbsp;V. The profile is the surface potential, drawn downwards: electrons go to the lowest place. Press “Next step”.`,
  notice:[`The thick half is always higher: a barrier on the left of every well.`,`When the next gate goes high, the charge finds a way down only to the right.`,`Set the uniform oxide: the wells on the left and on the right are equal, and the charge splits.`],
  mount(box){ let s=0,step=true,pos=[{x:1,q:1}],vA=[10,4],cur=[10,4],anim=0; const ctl=h("div","ctl"); const st=canvas(box,.42,draw); box.appendChild(ctl);
    seg(ctl,"oxide",[["s","stepped"],["u","uniform"]],"s",k=>{ step=k==="s"; reset(); }); const row=h("div","row"); ctl.appendChild(row); button(row,"Next step",()=>next(),"primary"); button(row,"Start again",()=>reset()); const out=readout(ctl); const seq=[[10,4],[4,4],[4,10],[4,4]]; const NG=6;
    function reset(){ s=0; pos=[{x:2,q:1}]; cur=[10,4]; vA=[10,4]; st.redraw(); }
    function next(){ s++; vA=seq[s%4]; const hi=vA[0]>vA[1]?0:vA[1]>vA[0]?1:-1; if(hi>=0){ const np=[]; pos.forEach(p=>{ if(p.x%2===hi) np.push(p); else if(step) np.push({x:p.x+1,q:p.q}); else { np.push({x:p.x-1,q:p.q/2}); np.push({x:p.x+1,q:p.q/2}); } }); const m={}; np.forEach(p=>{ if(p.x>=0&&p.x<NG) m[p.x]=(m[p.x]||0)+p.q; }); tgt=Object.entries(m).map(([x,q])=>({x:+x,q})); } else tgt=pos; anim=0.0001; }
    let tgt=pos; pos=[{x:2,q:1}]; tgt=pos; animator(st,dt=>{ let ch=false; for(let i=0;i<2;i++){ const d=vA[i]-cur[i]; if(Math.abs(d)>.02){ cur[i]+=d*Math.min(1,dt*6); ch=true; } else cur[i]=vA[i]; } if(anim>0){ anim+=dt*1.6; ch=true; if(anim>=1){ anim=0; pos=tgt; } } if(ch) st.redraw(); });
    function draw(){ const {ctx,w,h:H}=st,g=(w-24)/NG,x0=12,top=62,dep=H-98; const V0A=.035,V0B=.316; const ps=(i,half)=>mosQ(step&&half===0?V0B:V0A,cur[i%2]); const y=v=>top+dep*v/10.2; for(let i=0;i<NG;i++){ const X=x0+i*g; const hot=cur[i%2]>7; ctx.fillStyle=hot?"#d9822b":"#8aa0b4"; ctx.fillRect(X+3,20,g-6,12); txt(ctx,X+g/2,14,`φ${i%2+1}: ${cur[i%2].toFixed(0)} V`,hot?C.orange:C.muted,"center",g<62?"10px system-ui, sans-serif":null); ctx.fillStyle="#e4ddcf"; if(step){ ctx.fillRect(X+3,33,g/2-3,18); ctx.fillRect(X+g/2,33,g/2-3,7); } else ctx.fillRect(X+3,33,g-6,7); }
      const well=(i,q,al)=>{ if(q<=0) return; const X=x0+i*g+(step?g/2:0),W=step?g/2:g,b=y(ps(i,1)),hh=Math.min(26,dep*.3)*q*(step?1:.7)*al; ctx.fillStyle="rgba(46,139,87,.6)"; ctx.fillRect(X+1,b-hh,W-2,hh); };
      if(anim>0){ pos.forEach(p=>{ const stay=tgt.find(t=>t.x===p.x); well(p.x,p.q,stay?1:1-anim); }); tgt.forEach(t=>{ if(!pos.find(p=>p.x===t.x)) well(t.x,t.q,anim); }); } else pos.forEach(p=>well(p.x,p.q,1));
      ctx.save(); ctx.strokeStyle=C.ink; ctx.lineWidth=2.2; ctx.beginPath(); ctx.moveTo(x0,y(ps(0,0))); for(let i=0;i<NG;i++) for(let k=0;k<2;k++){ const X=x0+i*g+k*g/2; ctx.lineTo(X,y(ps(i,k))); ctx.lineTo(X+g/2,y(ps(i,k))); } ctx.stroke(); ctx.restore(); txt(ctx,x0,H-8,"surface potential, downwards",C.muted);
      legend(ctx,[[C.ink,"φ<sub>s</sub>"],[C.green,"electrons"]]); const f=v=>mosQ(V0A,v).toFixed(2),b=v=>mosQ(V0B,v).toFixed(2); out.innerHTML=`Step ${s+1} · thin oxide: φ<sub>s</sub> = ${f(10)} V (high), ${f(4)} V (low)${step?` · thick oxide: ${b(10)} V, ${b(4)} V · the charge moves only to the right`:` · the same everywhere: ${pos.length>1||tgt.length>1?"<b>the charge has split</b>":"no barrier on the left"}`}`; } }});

// ---------------- public API ----------------
const byId = Object.fromEntries(SIMS.map(s=>[s.id,s]));
function mount(id, el, renderMath){
  const s=byId[id]; if(!s){ el.textContent="Unknown simulation"; return; }
  el.innerHTML=""; el.classList.add("sim");
  el.appendChild(h("p","sim-intro",s.intro));
  const stage=h("div","sim-stage"); el.appendChild(stage);
  s.mount(stage);
  const nb=h("div","sim-notice"); nb.innerHTML="<h4>What to notice</h4><ul>"+s.notice.map(x=>"<li>"+x+"</li>").join("")+"</ul>"; el.appendChild(nb);
  renderMath&&renderMath(el.querySelector(".sim-intro")); renderMath&&renderMath(nb);
  el.querySelectorAll(".sl-l").forEach(x=>{});
}
function forSections(labels){ const set=new Set(labels||[]); return SIMS.filter(s=>s.secs.some(l=>set.has(l))); }
window.PRT_LAB = {sims:SIMS, byId, mount, forSections};
})();
