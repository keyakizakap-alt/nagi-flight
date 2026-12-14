export async function start() {
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const pad = window.flightControls;
  const model = await (await fetch('dragon.json')).json();
  const gates = [[0,15,-48],[12,24,-103],[58,28,-139],[116,18,-117],[143,12,-58],[120,22,4],[65,18,26],[25,12,13],[0,8,0]];
  const islands = [[0,0,14],[60,-64,24],[-44,-76,24],[114,-166,24],[180,-14,24],[28,68,24]];
  const {sin,cos,hypot,atan2,PI,abs,round} = Math;
  const keys = new Set();
  let x,y,z,yaw,bank,pitch,time,index,flying,won,speed;
  function reset(){
    x=z=yaw=bank=pitch=time=index=speed=0;
    y=8;
    flying=won=false;
  }
  reset();
  const canLand = () => index===8 && hypot(x,z)<=10 && y<=15;
  window.addEventListener('keydown', e=>{
    if(e.target.tagName==='BUTTON' && e.code==='Space') return;
    keys.add(e.code);
    if(!e.repeat && e.code==='Space') pad.command='space';
    if(e.code==='KeyR') pad.command='reset';
    if(e.code==='Space'||e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>keys.clear());
  const held = (...names)=>Number(names.some(name=>keys.has(name)));
  const clamp = n=>Math.max(-1,Math.min(1,n));
  function step(dt){
    if(pad.command==='reset'||(won&&pad.command)) reset();
    else if(pad.command==='space'){
      if(!flying){flying=true;y=10;speed=14;}
      else if(canLand()){won=true;flying=false;y=8;}
    }
    pad.command='';
    if(!flying) return;
    time+=dt;
    const turn=clamp(pad.x+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'));
    const rise=clamp(-pad.y+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'));
    yaw+=turn*dt*1.65;
    bank+=(-turn*.48-bank)*dt*6;
    pitch+=(rise*.38-pitch)*dt*6;
    const targetSpeed=pad.boost||held('ShiftLeft','ShiftRight')?29:16;
    speed+=clamp((targetSpeed-speed)/(15*dt))*15*dt;
    const [gx,gy,gz]=gates[index];
    const before=gates[index===0?8:index-1], after=gates[(index+1)%9];
    const nx=after[0]-before[0],nz=after[2]-before[2];
    const distance=()=>nx*(x-gx)+nz*(z-gz);
    const previous=distance();
    x+=sin(yaw)*speed*dt;
    z-=cos(yaw)*speed*dt;
    y=Math.min(70,Math.max(10,y+rise*12*dt));
    for(const [ix,iz,r] of islands){
      if(r>14 && hypot(x-ix,z-iz)<25) y=Math.max(y,ix===60?33:19);
    }
    if(hypot(x+11,z-5)<3)y=Math.max(y,23);
    if(index<8 && previous*distance()<=0 && hypot(x-gx,y-gy,z-gz)<7.6) index++;
  }
  let w,h,f,horizon;
  function resize(){
    const scale=Math.min(1.5,devicePixelRatio);
    w=canvas.width=round(innerWidth*scale);
    h=canvas.height=round(innerHeight*scale);
    f=Math.min(w*.88,h*.79);
    horizon=h*.57-f*.41;
  }
  resize();
  window.addEventListener('resize',resize);
  function local(a,b,c){
    return [(a-x)*cos(yaw)+(c-z)*sin(yaw),b-y,(a-x)*sin(yaw)-(c-z)*cos(yaw)+10];
  }
  function project(a,b,d){
    return [w/2+f*a/d,horizon+(4.1-b)*f/d];
  }
  function oval(cx,cy,rx,ry,color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(cx,cy,rx,ry,0,0,2*PI);
    ctx.fill();
  }
  function drawIsland([ix,iz,r]){
    const [a,b,d]=local(ix,7,iz);
    if(d < -r*1.2) return;
    function disc(radius,level,color){
      ctx.fillStyle=color;
      ctx.beginPath();
      for(let i=0;i<48;i++){
        const angle=i*PI/24;
        const depth=Math.max(.1,d+radius*sin(angle));
        ctx.lineTo(...project(a+radius*cos(angle),level-y,depth));
      }
      ctx.fill();
    }
    disc(r*1.18,.1,'#65d7cc');
    disc(r*1.09,1,'#fada98');
    disc(r,4,'#41665f');
    disc(r,7,'#81b565');
    if(r===14){
      disc(10,7.1,'#fff0bb');
      disc(9.4,7.2,'#62995f');
    }else if(d>2){
      const [cx,cy]=project(a,b,d);
      const k=f/d;
      const radius=r*k;
      const depth=radius*Math.min(1,(y-2.9)/d);
      for(let i=0;i<11;i++){
        const tx=cx+radius*.77*sin(i*2.4);
        const ty=cy+depth*.54*cos(i*2.4);
        ctx.fillStyle=i%2?'#255949':'#36745b';
        ctx.beginPath();
        ctx.moveTo(tx-3*k,ty);
        ctx.lineTo(tx,ty-(8+i%5)*k);
        ctx.lineTo(tx+3*k,ty);
        ctx.fill();
      }
    }
    if(r===14||ix===60){
      const lamp=r===14?local(-11,7,5):local(ix,7,iz);
      if(lamp[2]<2)return;
      const [lx,ly]=project(...lamp),s=f/lamp[2];
      ctx.fillStyle='#ffeed1';
      ctx.fillRect(lx-1.6*s,ly-12*s,3.2*s,12*s);
      ctx.fillStyle='#ce4431';
      ctx.fillRect(lx-1.6*s,ly-8*s,3.2*s,2*s);
      ctx.fillRect(lx-2*s,ly-14*s,4*s,2*s);
    }
  }
  function drawOriginal(now){
    const flap=sin(now*.0054)*(flying ? .34 : .07);
    const faces=[];
    const wingAngles=[0,flap,-flap].map(angle=>[sin(angle),cos(angle)]);
    for(const tri of model){
      const [sa,ca]=wingAngles[tri[0]+1];
      const pts=[];
      let depth=0;
      for(let i=2;i<11;i+=3){
        const u=tri[i]/100,v=tri[i+1]/100,t=tri[i+2]/100;
        const h1=u*sa+v*ca,x1=u*ca-v*sa;
        const h2=h1*cos(pitch)-t*sin(pitch);
        const dist=10-t*cos(pitch)-h1*sin(pitch);
        depth+=dist;
        pts.push(project(x1*cos(bank)-h2*sin(bank),h2*cos(bank)+x1*sin(bank),dist));
      }
      const [p,q,r]=pts;
      const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
      if(tri[0]<0 && area<0) continue;
      faces.push({depth,pts,tint:tri[1]});
    }
    faces.sort((p,q)=>q.depth-p.depth);
    let currentTint='';
    for(const {pts,tint} of faces){
      if(tint!==currentTint){
        if(currentTint)ctx.fill();
        currentTint=tint;
        ctx.beginPath();
      }
      ctx.fillStyle='#'+tint;
      ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();
    }
    ctx.fill();
  }
  function render(now){
    ctx.fillStyle='#b8e5ed';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#198baa';
    ctx.fillRect(0,horizon,w,h);
    for(let i=0;i<155;i++){
      const [a,b,d]=local((i*73)%337-90,0,(i*37)%337-228);
      if(d<2) continue;
      const [u,v]=project(a,b,d);
      oval(u,v,3*f/d,Math.max(1,f/d*.06),'#66c4cf');
    }
    const depthOf=([a,c])=>local(a,0,c)[2];
    islands.slice().sort((a,b)=>depthOf(b)-depthOf(a)).forEach(drawIsland);
    const [a,b,d]=local(...gates[index]);
    if(index<8 && d>1){
      const [u,v]=project(a,b,d);
      ctx.lineWidth=Math.max(3,f*.75/d);
      ctx.strokeStyle='#ffb31b';
      ctx.beginPath();
      ctx.arc(u,v,f*8/d,0,2*PI);
      ctx.stroke();
    }
    if (!pad.paint?.(now/1000,flying,bank,pitch)) drawOriginal(now);
    const bearing=atan2(a,d-10)*180/PI;
    const direction=abs(bearing)<7?'正面':bearing>0?'右':'左';
    pad.display('凪の翼　'+index+' / 8　'+time.toFixed(1)+' 秒　高度 '+round(y)+' m',
      won?'完走！　おかえりなさい':(index<8?'金の輪':'灯台')+'　'+direction+round(abs(bearing))+'°　距離 '+round(hypot(a,b,d-10))+' m　高低差 '+(b>0?'+':'')+round(b)+' m',
      flying,won,canLand(),index===8);
  }
  let last=performance.now();
  function frame(now){
    let dt=Math.min(.1,(now-last)/1000);
    last=now;
    while(dt>0){
      const tick=Math.min(dt,1/60);
      step(tick);dt-=tick;
    }
    render(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

