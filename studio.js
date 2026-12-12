/* VELORA No 01 | original fluted flacon · 24-fold crystal, 72-fold crown. */
(() => {
  'use strict';
  const FRAMES=288,STEP=360/FRAMES;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const wrap=n=>(Math.round(n)%FRAMES+FRAMES)%FRAMES;
  // Load the collection as the visitor leaves the studio or follows an anchor.
  function showGallery(){
    document.documentElement.classList.remove('wait-collection','wait-scenes');
    window.removeEventListener('scroll',watchScroll);
  }
  function watchScroll(){if(scrollY>0)showGallery()}
  if((location.hash&&location.hash!=='#home')||scrollY>0)showGallery();
  else{
    window.addEventListener('scroll',watchScroll,{passive:true});
    document.addEventListener('click',e=>{
      if(e.target.closest('a[href^="#"]'))showGallery();
    },{capture:true});
    window.addEventListener('hashchange',showGallery,{once:true});
  }
  // Warm the transparent ingredient sheet only on interest in the switcher.
  function warmWind(e){
    if(reduced.matches||navigator.connection?.saveData)return;
    const button=e.target.closest('.hero .flacon,.hero [data-select]');
    if(!button)return;
    const id=+(button.dataset.id||button.dataset.select);
    if(id>1)load('./assets/'+(id===2?'juniper':'rose')+'.webp').catch(()=>{});
    load('./assets/petals.webp').catch(()=>{});
  }
  document.addEventListener('pointerover',warmWind,{passive:true});
  document.addEventListener('focusin',warmWind);
  const warmed=new Set();
  const cache=new Map();
  function load(url) {
    if(cache.has(url))return cache.get(url);
    const job=new Promise((resolve,reject)=>{
      const im=new Image();
      im.onload=()=>resolve(im);
      im.onerror=()=>reject(new Error('Unavailable view '+url));
      im.decoding='async';
      im.src=url;
    });
    cache.set(url,job);
    job.catch(()=>cache.delete(url));
    return job;
  }
  // 12 x 1.25° covers one scallop. Four phases cover one stopper reed.
  function stillFrame(n){
    const step=wrap(n-4);
    return Promise.all([load('./assets/b'+step%12+'.webp'),
      load('./assets/cap'+step%4+'.webp'),load('./assets/paper.png')]);
  }
  function nearby(n,direction=1){
    if(navigator.connection?.saveData)return;
    for(let i=1;i<12;i++)stillFrame(n+i*direction).catch(()=>{});
  }
  // Cylindrical chamber in centimetres. Use the first free-surface modes of
  // a circular vessel and a quadratic radial term for sustained rotation.
  const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const G=981;
  class Perfume {
    constructor(R=2.48,depth=5.1){
      this.radius=R;
      this.modes=[1.841,3.832,3.054,5.331].map((root,i)=>{
        const k=root/R;
        return {q:0,v:0,w2:G*k*Math.tanh(depth*k),d:[4.8,5.4,6.8,7.1][i]};
      });
      this.reset();
    }
    reset(){
      for(const m of this.modes)m.q=m.v=0;
      this.omega=this.reservoir=this.bulk=this.phase=0;
      this.live=false;
    }
    push(a){if(a){this.live=true;this.reservoir=clamp(this.reservoir+a,-1.2,1.2);}}
    advance(seconds){
      if(!this.live||seconds<=0)return;
      if(seconds>.5){this.reset();return;}
      const n=Math.ceil(seconds*240),dt=seconds/n;
      for(let j=0;j<n;j++){
        const step=this.reservoir*(1-Math.exp(-dt/.041));
        this.reservoir-=step;
        const old=this.omega;
        this.omega+=(clamp(step/dt,-13.7,13.7)-this.omega)*(1-Math.exp(-dt/.051));
        const accel=clamp((this.omega-old)/dt,-118,118);
        this.bulk+=(this.omega-this.bulk)*(1-Math.exp(-dt/.135));
        this.phase+=(this.omega-this.bulk)*dt;
        const target=[-.00214*accel,Math.min(.55,this.bulk**2*this.radius**2/(2*G)),
          .00045*accel+.005*(this.omega-this.bulk),.00029*accel];
        this.modes.forEach((m,i)=>{
          m.v+=dt*(m.w2*(target[i]-m.q)-2*m.d*m.v);
          m.q+=m.v*dt;
        });
      }
      if(Math.abs(this.omega)+Math.abs(this.bulk)+Math.abs(this.reservoir)<.004 &&
        this.modes.every(m=>Math.abs(m.q)+Math.abs(m.v)*.05<.0004))this.reset();
    }
    coefficients(){
      const v=this.modes.map(m=>m.q);
      const peak=Math.abs(v[0])+.5*Math.abs(v[1])+Math.abs(v[2])+Math.abs(v[3]);
      const gain=1/Math.sqrt(1+(peak/.365)**2);
      return v.map(t=>t*gain);
    }
  }
  function projectSurface(index,state){
    const [tilt,spin,twist,ripple]=state.coefficients();
    const arr=new Float32Array(288);
    const phase=Math.sin(state.phase);
    for(let i=0;i<288;i++){
      const u=(i+.5)/144-1, r=Math.sqrt(1-u*u);
      const fade=Math.min(1,r*2.35);
      // The visible rim is refracted through the flutes. Compress the
      // deflection at its two ends to keep the highlights on the wall fixed.
      const crest=tilt*Math.sin(u*1.57)+spin*(u*u-1/3)+twist*u*r*phase+ripple*Math.sin(4.712*u);
      arr[i]=clamp(-53.75*crest*fade,-18.6,18.6);
    }
    return arr;
  }
  function water(ctx,img,index,state) {
    // Deform just the two optical boundaries of the rendered meniscus.
    const delta=projectSurface(index,state);
    for(let i=0;i<288;i++){
      const x=144+i, sx=(x-116)*2, d=delta[i];
      const y1=368+d*.71, y2=409+d;
      ctx.drawImage(img,sx,334,2,42,x,347,1,y1-347);
      ctx.drawImage(img,sx,376,2,82,x,y1,1,y2-y1);
      ctx.drawImage(img,sx,458,2,46,x,y2,1,432-y2);
    }
  }
  const pitch=5.5*PI/180, ca=Math.cos(pitch), sa=Math.sin(pitch);
  const radius=54*2.979, arc=4.96/(2*2.979);
  // Orthographic wrap of the original print artwork. One pass projects
  // the reverse through the amber. A second projects the foiled front.
  function imprint(ctx,label,theta){
    const a=Math.atan2(Math.sin(theta),Math.cos(theta)), back=PI-Math.abs(a);
    if(back<1.82){
      const offset=a>0?1:-1;
      const x=288+offset*Math.sin(back)*103;
      const strength=clamp((1.82-back)/.85,0,1);
      ctx.save();
      ctx.globalCompositeOperation='multiply';
      const translucent=ctx.createLinearGradient(x-162,0,x+162,0);
      for(const [u,c] of [[0,'#5a200000'],[.065,'#65240065'],[.145,'#632205e2'],[.47,'#481001'],[.85,'#632205e2'],[.945,'#65240065'],[1,'#5a200000']])translucent.addColorStop(u,c);
      ctx.fillStyle=translucent;
      ctx.beginPath();
      for(let xx=-140;xx<=140;xx++){
        const u=xx/144,ray=Math.asin(u);
        const ridge=Math.cos(24*(ray-theta));
        const refract=(1-ridge)*1.25+u*u*5;
        ctx.lineTo(288+xx,438+refract);
      }
      for(let xx=140;xx>=-140;xx--){
        const u=xx/144,ray=Math.asin(u);
        ctx.lineTo(288+xx,609+u*u*8-2.8*Math.cos(24*(ray-theta)));
      }
      ctx.closePath();ctx.clip();
      ctx.globalAlpha=strength*.46;ctx.fillRect(144,433,288,190);
      ctx.globalAlpha=strength*.14;ctx.fillRect(144,438,288,168);
      ctx.restore();
    }
    const l=Math.max(-PI/2,a-arc),r=Math.min(PI/2,a+arc);
    if(l>=r)return;
    const minX=Math.round(2*radius*Math.sin(l)),maxX=Math.round(2*radius*Math.sin(r));
    const h=54*ca*4.96*(1032/1560), base=717-54*ca*3.64-h/2;
    const top=x=>base+sa*Math.sqrt(Math.max(0,radius*radius-x*x/4));
    const path=(dx,dy)=>{
      ctx.beginPath();
      for(let i=minX;i<=maxX;i++)ctx.lineTo(288+i*.5+dx,top(i)+dy);
      for(let i=maxX;i>=minX;i--)ctx.lineTo(288+i*.5+dx,top(i)+dy+h);
      ctx.closePath();
    };
    ctx.save();path(0,1.14);ctx.fillStyle='rgba(46,17,0,.7)';ctx.fill();
    const w=label.naturalWidth;
    const U=x=>clamp((Math.asin(clamp(.5*x/radius,-1,1))-a+arc)/(2*arc)*w,0,w);
    let u=U(minX);
    for(let i=minX;i<maxX;i++){
      const v=U(i+1);
      ctx.drawImage(label,Math.min(w-1,u),0,Math.max(1,v-u),label.naturalHeight,288+i*.5,top(i),.5,h);
      u=v;
    }
    path(0,0);ctx.clip();
    const shade=ctx.createLinearGradient(288-radius,0,288+radius,0);
    for(const [p,opacity] of [[0,.61],[.06,.29],[.23,.17],[.4,.09],[.7,.105],[.87,.22],[.98,.44],[1,.65]])
      shade.addColorStop(p,'rgba(39,23,10,'+opacity+')');
    ctx.fillStyle=shade;ctx.fillRect(115,425,346,212);
    const bevel=ctx.createLinearGradient(0,base,0,base+h+14);
    bevel.addColorStop(0,'rgba(60,40,25,0)');bevel.addColorStop(.8,'rgba(60,40,25,.052)');
    bevel.addColorStop(1,'rgba(60,40,25,.16)');ctx.fillStyle=bevel;ctx.fillRect(115,425,346,212);
    ctx.restore();
  }
  function jetPosition(theta){
    const z=Math.cos(theta);
    return {x:288+36.5*Math.sin(theta),y:717-54*ca*9.14+36.5*sa*z,z};
  }
  function jet(ctx,theta,id=1){
    const {x,y,z}=jetPosition(theta);
    if(z<=.018)return;
    ctx.save();ctx.translate(x,y);ctx.scale(z,1);
    const g=ctx.createLinearGradient(-7,-8,6,9);
    for(const [k,c] of id===3?[[0,'#7d3929'],[.4,'#ffe9d6'],[.62,'#bb705c'],[1,'#ffded3']]:[[0,'#7c4c1a'],[.4,'#ffecbb'],[.62,'#ab682b'],[1,'#fff0c8']])g.addColorStop(k,c);
    for(const [r,c] of [[9.55,'#764415'],[8.64,g],[6.68,'#28180b'],[5.48,'#493928'],[1.9,'#0c0907']]){
      ctx.beginPath();ctx.arc(0,0,r,0,PI*2);ctx.fillStyle=c;ctx.fill();
    }
    ctx.restore();
  }
  function atmosphere(){
    let plume=document.getElementById('mist');
    const toggle=document.getElementById('mistToggle');
    if(!plume||!toggle)return ()=>{};
    const compact=matchMedia('(max-width: 800px)');
    let enabled=!reduced.matches,visible=!('IntersectionObserver' in window);
    let worker,started=false,transferred=false,draw,timer=0,start;
    const active=()=>enabled&&visible&&!document.hidden;
    let gust=null;
    const state=()=>({active:active(),compact:compact.matches,gust});
    // Browsers without transferable canvas get the same plume at a lower cost.
    function paint(){
      timer=0;
      if(!active()||!draw)return;
      const now=performance.now();
      draw((now-start)/1000+3.1,compact.matches,gust,performance.timeOrigin+now);
      timer=setTimeout(paint,72);
    }
    async function fallback(){
      worker?.terminate();worker=null;
      if(transferred){
        const replacement=plume.cloneNode(false);
        plume.replaceWith(replacement);plume=replacement;
        transferred=false;
      }
      try{
        const {smokeRenderer}=await import('./mist.js');
        plume.width=352;plume.height=204;
        draw=smokeRenderer(plume);
        start=performance.now();
        update();
      }catch{plume.hidden=true;toggle.hidden=true}
    }
    function startSmoke(){
      started=true;
      if(!window.Worker||!plume.transferControlToOffscreen)return fallback();
      try{
        worker=new Worker('./mist.js',{type:'module'});
        worker.onerror=e=>{e.preventDefault();if(worker)fallback()};
        worker.onmessage=({data})=>{
          if(data!=='ready'||!worker)return;
          try{
            if(compact.matches){plume.width=352;plume.height=204}
            const canvas=plume.transferControlToOffscreen();
            transferred=true;
            worker.postMessage({...state(),canvas},[canvas]);
          }catch{fallback()}
        };
      }catch{fallback()}
    }
    function update(){
      if(document.hidden||reduced.matches)gust=null;
      plume.hidden=!enabled;
      toggle.setAttribute('aria-pressed',String(enabled));
      toggle.setAttribute('aria-label',enabled?'Turn off smoke':'Turn on smoke');
      toggle.querySelector('span').textContent=enabled?'Smoke on':'Smoke off';
      if(!started&&active())startSmoke();
      else if(worker&&transferred)worker.postMessage(state());
      else if(draw&&!timer&&active())paint();
      if(!active()&&timer){clearTimeout(timer);timer=0}
    }
    toggle.addEventListener('click',()=>{enabled=!enabled;update()});
    compact.addEventListener?.('change',update);
    reduced.addEventListener?.('change',()=>{enabled=!reduced.matches;update()});
    document.addEventListener('visibilitychange',update);
    if('IntersectionObserver' in window)new IntersectionObserver(items=>{visible=items[0].isIntersecting;update()}).observe(plume.parentElement);
    update();
    // Retain the current flight time even if smoke is switched off mid-gust.
    // The worker and window use different time origins, so share absolute time.
    return flights=>{
      if(reduced.matches||document.hidden)flights=null;
      if(!flights&&!gust)return;
      gust=flights?{
        start:performance.timeOrigin+performance.now(),
        end:Math.max(...flights.map(f=>f.delay+f.period)),
        flights
      }:null;
      if(worker&&transferred&&active())worker.postMessage(state());
    };
  }
  const steerSmoke=atmosphere();
  const editions = {
    1:{story:'Turn the bottle to catch the light in each of the 24 glass flutes. Let go and watch the amber perfume settle.'},
    2:{r:136.5,cy:522,w:258,h:141,left:140,water:397,span:117,period:12,capPeriod:4,chamber:2.196,depth:4.98,
      story:'Turn Nº 02 to follow the cuts from its emerald-green base to the sloping shoulders. Lift the gold cap to reveal the atomiser.'},
    3:{r:197,cy:524,w:243,h:164,left:80,water:434,span:157,period:8,capPeriod:1,chamber:2.90,depth:3.83,
      story:'Turn Nº 03 to see the light travel around its curved glass. A rose-gold band circles the pearl-like stopper.'}
  };
  function plate(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  // Recover the three original printing plates from the house artwork.
  // This keeps the crest and lettering identical on every device.
  function printingPlate(art,x,y,w,h,range){
    const c=plate(w,h),p=c.getContext('2d',{willReadFrequently:true});
    p.drawImage(art,x,y,w,h,0,0,w,h);
    const img=p.getImageData(0,0,w,h),v=img.data;
    for(let i=0;i<v.length;i+=4){
      const cover=clamp((236-v[i+1])/range,0,1);
      v[i+3]=255*cover;v[i]=v[i+1]=v[i+2]=255;
    }
    p.putImageData(img,0,0);return c;
  }
  const house=load('./assets/paper.png').then(art=>({
    crest:printingPlate(art,644,115,272,298,92),
    name:printingPlate(art,137,419,1286,216,221),
    perfume:printingPlate(art,434,836,692,82,221)
  }));
  function surfaceMap({r,tex,W,H,startY,U,V,shade,gloss}){
    const layer=plate(W,H),q=layer.getContext('2d'),out=q.createImageData(W,H);
    let lastAngle;
    const stamp=ctx=>ctx.drawImage(layer,288-W/4,Math.round(startY*2)/2,W/2,H/2);
    return function draw(ctx,a){
      if(a===lastAngle){stamp(ctx);return}
      if(Math.abs(a)>PI/2+tex.width/(4*r))return;
      const px=out.data,src=tex.data,stride=tex.width*4,shift=a*r*2;
      px.fill(0);
      for(let n=0;n<U.length;n++){
        const u=U[n]-shift;
        if(u<0||u>=tex.width-1)continue;
        const v=V[n],l=u|0,t=v|0,du=u-l,dv=v-t,off=t*stride+l*4,dst=n*4;
        const w0=(1-du)*(1-dv),w1=du*(1-dv),w2=(1-du)*dv,w3=du*dv;
        if(!src[off+3]&&!src[off+stride+3]&&!src[off+7]&&!src[off+stride+7])continue;
        for(let k=0;k<4;k++){
          const b=off+k;
          const val=src[b]*w0+src[b+4]*w1+src[b+stride]*w2+src[b+stride+4]*w3;
          px[dst+k]=k===3?val:val*shade[n]+gloss[n]*(243-val*.6);
        }
      }
      q.putImageData(out,0,0);
      lastAngle=a;stamp(ctx);
    }
  }
  // Pass the masks once to a short-lived worker. The lookup tables come
  // back as transferred ArrayBuffers, with no second copy on the UI thread.
  const maps={};
  function prepareLabels(){
    let worker,failed=false;
    const finish={},reject={};
    for(const id of [2,3]){
      maps[id]=new Promise((yes,no)=>{finish[id]=yes;reject[id]=no}).then(surfaceMap);
    }
    const pending=new Set([2,3]);
    function accept(id,data){
      if(!pending.delete(id))return;
      finish[id](data);
      if(!pending.size)worker?.terminate();
    }
    async function fallbackLabels(){
      if(failed)return;
      failed=true;worker?.terminate();
      try{
        const [{project},print]=await Promise.all([import('./labels.js'),house]);
        for(const id of pending){
          // Give Amber and page input a turn between the two print jobs.
          await new Promise(resolve=>setTimeout(resolve,0));
          accept(id,project(id,editions[id],print,plate));
        }
      }catch(error){for(const id of pending)reject[id](error)}
    }
    if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return fallbackLabels();
    try{
      worker=new Worker('./labels.js',{type:'module'});
      worker.onerror=e=>{e.preventDefault();fallbackLabels()};
      worker.onmessage=({data})=>accept(data.id,data.map);
      house.then(async print=>{
        if(failed)return;
        const entries=await Promise.all(Object.entries(print).map(async ([name,mask])=>[name,await createImageBitmap(mask)]));
        const masks=Object.fromEntries(entries);
        if(failed){Object.values(masks).forEach(mask=>mask.close());return}
        worker.postMessage({editions,masks},Object.values(masks));
      }).catch(fallbackLabels);
    }catch{fallbackLabels()}
  }
  prepareLabels();
  function editionFrame(id,n){
    const {period,capPeriod}=editions[id],index=wrap(n);
    const get=i=>load('./assets/v'+id+'_'+i+'.webp');
    return Promise.all([get(index%period),get('c'+index%capPeriod),maps[id]]);
  }
  // Rotate about the centre of the physical stopper, excluding crop margins.
  const capCentre=[0,222,213.5,202];
  const capLift=[0,134.4,120,120];
  function drawCap(ctx,id,cap,pose){
    ctx.save();
    if(pose){
      const cy=capCentre[id];
      ctx.translate(288+pose.x,cy-pose.rise);
      ctx.rotate(pose.angle);
      ctx.translate(-288,-cy);
    }
    if(id===1)ctx.drawImage(cap,194,146,188,152);
    else ctx.drawImage(cap,188,110,200,180);
    ctx.restore();
  }
  // The bottle and cap are 2x, with a transparent border around each crop.
  // While the perfume is settling only the optical surface needs repainting.
  function paintEdition(ctx,id,art,frame,pose,perfume,waterOnly=false){
    const [bottle,cap,print]=art,theta=frame*STEP*PI/180;
    const {water:y,span,left}=editions[id],bw=bottle.width/2;
    const a=y-32,b=y+25,srcY=(a-180)*2;
    if(!waterOnly){
      ctx.clearRect(0,0,576,944);
      ctx.save();
      ctx.translate(0,1440);ctx.scale(1,-1);ctx.globalAlpha=.235;
      ctx.drawImage(bottle,0,706,bottle.width,398,left,533,bw,199);
      ctx.restore();ctx.save();
      ctx.globalCompositeOperation='destination-in';
      const fade=ctx.createLinearGradient(0,719,0,839);
      fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
      ctx.fillStyle=fade;ctx.fillRect(0,0,576,944);ctx.restore();
      ctx.save();ctx.translate(288,723);ctx.scale(175,22);
      const sh=ctx.createRadialGradient(0,0,0,0,0,1);
      sh.addColorStop(0,'#0b0402');sh.addColorStop(.66,'#0f0604e8');sh.addColorStop(1,'#10050100');
      ctx.fillStyle=sh;ctx.fillRect(-1,-1,2,2);ctx.restore();
      ctx.drawImage(bottle,left,180,bw,552);
      if(id===2){
        // A faint, warm bounce from the plinth along the bottom bevel.
        ctx.save();ctx.globalCompositeOperation='source-atop';
        const tint=ctx.createLinearGradient(0,649,0,736);
        tint.addColorStop(0,'#a7815900');tint.addColorStop(.62,'#ccad842f');tint.addColorStop(1,'#7545200d');
        ctx.fillStyle=tint;ctx.fillRect(150,649,276,87);ctx.restore();
      }
    }else{
      ctx.drawImage(bottle,(288-span-left)*2,srcY,span*4,114,288-span,a,2*span,57);
    }
    if(perfume?.live){
      const delta=projectSurface(frame,perfume);
      for(let i=-span;i<span;i++){
        const d=delta[Math.floor(144*(i/span+1))]*(id===2?.8:.96);
        const x=288+i,srcX=(x-left)*2;
        ctx.drawImage(bottle,srcX,srcY,2,64,x,a,1,32+d);
        ctx.drawImage(bottle,srcX,srcY+64,2,50,x,y+d,1,25-d);
      }
    }
    if(waterOnly)return;
    const angle=Math.atan2(Math.sin(theta),Math.cos(theta)),back=PI-Math.abs(angle);
    // Soft transfer of the patch on the far side through the coloured glass.
    if(back<1.79){
      ctx.save();
      const f=clamp((1.79-back)/.94,0,1);
      ctx.globalAlpha=f*(id===2?.46:.32);
      ctx.globalCompositeOperation='multiply';
      const r=id===2?112:145,x=288+Math.sign(angle)*Math.sin(back)*r*.65;
      ctx.beginPath();ctx.rect(288-r,460,2*r,153);ctx.clip();
      const g=ctx.createRadialGradient(x,534,20,x,534,r);
      g.addColorStop(0,id===2?'#002412':'#9e1927');g.addColorStop(.69,id===2?'#113d26ca':'#8c1317b8');g.addColorStop(1,'#0000');
      ctx.fillStyle=g;ctx.translate(x,535);ctx.scale(1,id===2?.7:.56);
      ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
    }
    print(ctx,angle);
    jet(ctx,theta,id);
    drawCap(ctx,id,cap,pose);
  }
  const viewers=[];
  const scenes={
    1:['<span class="amber-word">Amber</span>','Saffron and jasmine by candlelight.<br>Amber warms against the skin.','A study <br>in <em>light.</em>'],
    2:['<span class="scent-word">Emerald <em>Dawn</em></span>','Lime zest on your fingertips.<br>Juniper and cedar in the morning air.','Cuts in <br><em>crystal.</em>'],
    3:['<span class="scent-word">Rose <em>Twilight</em></span>','White peach and Damask rose.<br>Soft musk lingers close to the skin.','A curve <br>in <em>rose.</em>']
  };
  function applyScent(id){
    document.documentElement.classList.remove('wait-scenes');
    showOccasion(document.querySelector('.hero-occasion'),id);
    document.querySelector('.bottle-name').textContent=names[id];
    // Retain the previous landscape under the incoming photograph.
    const current=document.body.dataset.scent||'1';
    if(current!==String(id))document.body.dataset.last=current;
    if(id===1)delete document.body.dataset.scent;
    else document.body.dataset.scent=id;
    ['.hero h1','.hero-desc','#experience-title'].forEach((selector,i)=>{
      document.querySelector(selector).innerHTML=scenes[id][i];
    });
  }
  // Each neighbouring bottle is a front view of the same rendered artwork
  // used by the inspector. Only the centre needs a live turntable.
  const stage=document.querySelector('.hero-stage');
  const trio=[null],coffretGlass={};
  let coffret;
  let centre=1,changeTimer,waiting;

  // The guide describes scent impressions, including accords such as amber.
  const guide=document.getElementById('scent-guide');
  const previews=Array.from(document.querySelectorAll('.scent-preview'));
  const names=['',...previews.map(b=>b.dataset.name)];
  const hashes=['',...previews.map(b=>'#'+b.dataset.fragrance)];
  const hero=document.getElementById('home');
  function showOccasion(target,id){
    const copy=previews[id-1].closest('.edition-copy');
    target.replaceChildren(copy.querySelector('.occasion').cloneNode(true));
  }
  // Creative estimates for the three layers, in the order of the five
  // dimensions below. Playback illustrates their sequence, not wear time.
  const dimensions=['Sweetness','Freshness','Warmth','Floral intensity','Woody depth'];
  const accords={
    amber:          [[34,82,52,15,12],[55,38,69,87,26],[63,12,95,24,80]],
    'emerald-dawn': [[15,96,12, 8,40],[26,80,30,18,65],[14,42,64, 8,95]],
    'rose-twilight':[[76,66,23,35, 7],[61,40,44,97,11],[43,23,63,59,25]]
  };
  const phases=['First spray','Heart','Dry-down'];
  const guideTitle=guide.querySelector('#guide-title');
  const guideButtons=guide.querySelectorAll('[data-compare]');
  const journey=guide.querySelector('.journey');
  const range=journey.querySelector('input');
  const playNote=journey.querySelector('.journey-play');
  const stops=journey.querySelectorAll('[data-phase]');
  const caption=guide.querySelector('.profile-caption');
  const description=guide.querySelector('.profile-story');
  const plates=guide.querySelector('.profile-plates');
  const gauges=dimensions.map(label=>{
    const row=document.createElement('div');
    row.className='profile-trait';
    const name=document.createElement('span'),strength=document.createElement('span');
    const track=document.createElement('span'),fill=document.createElement('span');
    name.textContent=label;
    track.className='profile-bar';track.setAttribute('aria-hidden','true');
    track.append(fill);row.append(name,track,strength);
    guide.querySelector('.profile-meters').append(row);
    return {fill,strength};
  });
  const sequenceLength=18000;
  let activeGuide=0,layer=-1,position=0,frameId=0,playing=false,baseTime=0;
  let pairs=[],levels,captionIn,storyIn;
  function paintProfile(value){
    const index=value<25?0:value<75?1:2;
    const change=layer!==index;
    position=value;
    if(change){
      layer=index;
      const pair=pairs[index];
      const title=pair.querySelector('.scent-ingredients').textContent;
      caption.querySelector('.scent-phase').textContent=pair.querySelector('.scent-phase').textContent;
      caption.querySelector('h3').textContent=title;
      description.textContent=pair.dataset.description;
      plates.setAttribute('aria-label',pair.dataset.picture);
      range.setAttribute('aria-valuetext',phases[index]+' · '+title);
      stops.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      Array.from(plates.children).forEach((el,i)=>el.classList.toggle('show',i===index));
      captionIn?.cancel();storyIn?.cancel();
      if(!reduced.matches && caption.animate){
        const entrance=[{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}];
        captionIn=caption.animate(entrance,{duration:460,easing:'ease-out'});
        storyIn=description.animate(entrance,{duration:370,easing:'ease-out'});
      }
    }
    const progress=Math.round(value);
    if(range.valueAsNumber!==progress)range.value=progress;
    journey.style.setProperty('--along',value+'%');
    // Keep distinct plateaus at the three labelled positions. Blend the
    // five sensory impressions between them as the scrubber moves.
    const a=value<50?0:1;
    const t=Math.max(0,Math.min(1,(value-a*50-7)/36));
    const k=t*t*(3-2*t);
    gauges.forEach(({fill,strength},i)=>{
      const level=Math.round(levels[a][i]*(1-k)+levels[a+1][i]*k);
      if(fill.dataset.level===String(level))return;
      fill.dataset.level=level;
      fill.style.transform='scaleX('+(level/100)+')';
      const word=level<20?'Faint':level<40?'Light':level<60?'Moderate':level<80?'Strong':'Intense';
      if(strength.textContent!==word)strength.textContent=word;
    });
  }
  function showPlayState(){
    const state=playing?'Pause':position>=100?'Replay':position>0?'Resume':'Play';
    if(playNote.dataset.state===state)return;
    playNote.dataset.state=state;
    playNote.setAttribute('aria-label',state+' scent journey');
    playNote.querySelector('span').textContent=state;
  }
  function pauseJourney(){
    cancelAnimationFrame(frameId);
    frameId=0;playing=false;
    showPlayState();
  }
  function seekJourney(value){
    paintProfile(value);
    pauseJourney();
  }
  // Each stage has equal reading time. The central stage spans half the rail.
  function advanceJourney(now){
    if(!guide.open||!playing||document.hidden){pauseJourney();return}
    const elapsed=Math.max(0,Math.min(3,(now-baseTime)*3/sequenceLength));
    paintProfile(elapsed<1?25*elapsed:elapsed<2?25+(elapsed-1)*50:75+(elapsed-2)*25);
    if(elapsed>=3)pauseJourney();
    else frameId=requestAnimationFrame(advanceJourney);
  }
  playNote.addEventListener('click',()=>{
    if(playing){pauseJourney();return}
    if(position>=100)paintProfile(0);
    const start=position<25?position/25:position<75?1+(position-25)/50:2+(position-75)/25;
    baseTime=performance.now()-start*sequenceLength/3;
    playing=true;showPlayState();
    frameId=requestAnimationFrame(advanceJourney);
  });
  range.addEventListener('pointerdown',pauseJourney);
  range.addEventListener('input',()=>seekJourney(range.valueAsNumber));
  range.addEventListener('change',()=>{
    const nearest=layer*50;
    if(Math.abs(position-nearest)<4)seekJourney(nearest);
  });
  range.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
    seekJourney(Math.max(0,Math.min(2,layer+dir))*50);
  });
  stops.forEach((b,i)=>b.addEventListener('click',()=>seekJourney(i*50)));
  function showNotes(id,initial=0){
    const preview=previews[id-1];
    if(guide.open && activeGuide===id)return;
    pauseJourney();
    activeGuide=id;layer=-1;
    guide.dataset.guide=String(id);
    const name=preview.closest('.edition-copy').querySelector('h2');
    guideTitle.replaceChildren(...name.cloneNode(true).childNodes);
    guide.querySelector('.guide-number').textContent='Nº 0'+id;
    showOccasion(guide.querySelector('.guide-occasion'),id);
    guide.querySelector('.guide-character').textContent=preview.dataset.character;
    guide.querySelector('.guide-family').textContent=preview.dataset.family;
    guideButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.compare===id)));
    pairs=Array.from(preview.querySelectorAll('.scent-pair'));
    levels=accords[preview.dataset.fragrance];
    plates.replaceChildren(...pairs.map(pair=>pair.querySelector('.note-plate').cloneNode()));
    if(!guide.open){
      gauges.forEach(({fill})=>{fill.style.transform='scaleX(0)';delete fill.dataset.level});
      guide.showModal();
      // Commit the closed bar position before the entrance transition.
      guide.getBoundingClientRect();
      guide.scrollTop=0;
    }
    paintProfile(initial);
    showPlayState();
  }
  // A comparison keeps the visitor at the same moment in the scent.
  guideButtons.forEach(btn=>btn.addEventListener('click',()=>showNotes(+btn.dataset.compare,position)));
  previews.forEach((preview,i)=>{
    preview.querySelectorAll('.scent-pair').forEach((el,n)=>el.addEventListener('click',()=>showNotes(i+1,n*50)));
    preview.querySelector('.scent-more').addEventListener('click',()=>showNotes(i+1));
  });
  hero.querySelector('.open-notes').addEventListener('click',()=>showNotes(centre));
  guide.querySelector('.guide-close').addEventListener('click',()=>guide.close());
  guide.addEventListener('click',e=>{if(e.target===guide)guide.close()});
  guide.addEventListener('close',pauseJourney);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseJourney()});
  reduced.addEventListener?.('change',()=>{captionIn?.cancel();storyIn?.cancel();pauseJourney()});

  // Sprite bounds in the transparent 1254 px botanical atlas. Local positions
  // are converted to display pixels once per gust, with no layout reads mid-flight.
  const botany=[
    [[26,88,263,266],[330,70,294,292],[654,60,254,321],[948,80,280,271]],
    [[16,481,295,288],[380,454,183,337],[635,434,286,361],[944,471,293,276]],
    [[17,859,289,307],[317,868,307,300],[629,857,298,321],[980,850,217,300]]
  ];
  const back=hero.querySelector('.wind-field'),front=hero.querySelector('.wind-field.foreground');
  const air=new Set();
  function clearWind(){
    steerSmoke(null);
    removeIngredients();
  }
  function removeIngredients(){
    for(const a of air)a.cancel();
    air.clear();back.replaceChildren();front.replaceChildren();
  }
  // [ingredient, distance from camera, start delay, altitude, width, time, lift]
  // Two depth planes carry a loose stream around the shoulders of the flacons.
  const tracks=[
    [0,0,0,.24,.051,5.85,.055],[1,1,.04,.32,.052,5.15,.095],
    [2,0,.27,.15,.046,5.5,.04],[0,1,.44,.60,.067,4.76,.10],
    [3,0,.66,.29,.039,5.0,.068],[1,0,.87,.42,.043,5.8,.11],
    [0,1,1.15,.16,.045,5.1,.053],[2,1,1.39,.51,.041,4.53,.1],
    [1,0,1.62,.28,.044,5.45,.07],[3,1,1.92,.37,.036,4.4,.076],
    [0,0,2.19,.24,.043,5.1,.061],[1,1,2.48,.46,.057,4.71,.109]
  ];
  function breeze(id){
    if(reduced.matches||!Element.prototype.animate||document.hidden){clearWind();return}
    removeIngredients();
    const flights=[],samples=48;
    const W=hero.clientWidth,H=hero.clientHeight,small=W<=800;
    const deck=small?.795:.765;
    const ceiling=small?Math.min(.48,(hero.querySelector('.hero-actions').getBoundingClientRect().bottom-hero.getBoundingClientRect().top)/H+.008):.115;
    const height=deck-ceiling;
    const light=id===2?[0,2,1,3]:[0,1,2,3];
    tracks.forEach(([kind,near,delay,alt,size,time,lift],i)=>{
      if(small&&(i===4||i===8||i===10))return;
      const n=light[kind],rect=botany[id-1][n];
      const [x,y,w,h]=rect,heavy=n===3&&id!==1;
      const width=Math.min(small?53:98,(small?Math.min(W*1.72,850):Math.min(W,1.77*H))*size)*(heavy?.83:1);
      const heightPx=width*h/w;
      const petal=document.createElement('span');
      petal.className='botanical';
      const z=near?1:-1;
      const blur=i===3?1.4:near?.16:.52;
      Object.assign(petal.style,{
        width:width+'px',height:heightPx+'px',
        backgroundSize:(1254/w*100)+'% '+(1254/h*100)+'%',
        backgroundPosition:(x/(1254-w)*100)+'% '+(y/(1254-h)*100)+'%',
        filter:'blur('+blur+'px) brightness('+(near?1.03:.91)+')'
      });
      (near?front:back).appendChild(petal);
      const seed=i*2.39+id*.43, wobble=heavy?.34:1, steps=[],path=new Float32Array((samples+1)*3);
      const edge=small?-.16:.35+.04*Math.cos(seed);
      const entrance=i%3===0?.97:1.067;
      const ease=t=>t*t*(3-2*t);
      const period=(time+(Math.random()-.5)*.24)*(heavy?.84:1);
      const startRoll=seed*70, spin=(i%2===0?1:-1)*(heavy?86:163+73*Math.sin(seed));
      for(let f=0;f<=samples;f++){
        const t=f/samples,run=t+.072*Math.sin(PI*t);
        const horizontal=entrance-(entrance-edge)*run+.015*Math.sin(PI*3*t+seed)*wobble;
        const fall=(heavy?.49:.27)*t*t;
        const arc=alt+fall-lift*Math.sin(2*PI*t)+.06*wobble*Math.sin(PI*3.1*t+seed);
        const vertical=ceiling+height*Math.min(1,arc);
        const yaw=wobble*58*Math.sin(PI*2.3*t+seed);
        const pitch=wobble*34*Math.cos(PI*3.35*t+seed);
        const roll=startRoll+spin*t+15*Math.sin(PI*2*t+seed);
        const depth=46*Math.sin(PI*2*t+seed)*wobble+z*28;
        const opacity=ease(Math.min(1,t/.145))*ease(Math.min(1,(1-t)/.32))*(near?.95:.82);
        // Reuse these exact keyframes for smoke without polling the DOM.
        path[3*f]=horizontal;path[3*f+1]=vertical;path[3*f+2]=opacity;
        steps.push({transform:'translate3d('+(horizontal*W-width/2)+'px,'+(vertical*H-heightPx/2)+'px,0) perspective(600px) translateZ('+depth+'px) rotateZ('+roll+'deg) rotateY('+yaw+'deg) rotateX('+pitch+'deg)',opacity});
      }
      flights.push({path,period,delay,weight:size/.05});
      const a=petal.animate(steps,{duration:period*1000,delay:delay*1000,easing:'linear',iterations:1});
      air.add(a);
      a.onfinish=()=>{air.delete(a);petal.remove()};
    });
    steerSmoke(flights);
  }
  reduced.addEventListener?.('change',clearWind);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearWind()});
  if('IntersectionObserver' in window)new IntersectionObserver(items=>{
    if(!items[0].isIntersecting)clearWind();
  }).observe(hero);
  function setSlot(btn,slot){
    btn.dataset.slot=slot;
    btn.disabled=slot==='centre';
    btn.setAttribute('aria-hidden',String(btn.disabled));
  }
  for(const id of [1,2,3]){
    const btn=document.createElement('button');
    btn.type='button';btn.className='flacon';btn.dataset.id=id;
    btn.setAttribute('aria-label','Bring Nº 0'+id+' '+names[id]+' to the centre');
    setSlot(btn,['','centre','left','right'][id]);
    btn.addEventListener('click',()=>{
      const keyboard=btn.matches(':focus-visible');
      selectEdition(id,true);
      if(keyboard)stage.querySelector('.bottle').focus({preventScroll:true});
    });
    stage.append(btn);trio.push(btn);
  }
  // The House of Velora. Playback is opt-in. The chapter strip, images
  // and fragrance links share one current page, independent of the studio.
  function mountHouse(){
    const area=document.getElementById('house');
    const pages=[...area.querySelectorAll('.house-page')];
    const plates=[...area.querySelectorAll('.house-scenes img')];
    const chapters=[...area.querySelectorAll('.house-chapters button')];
    const play=area.querySelector('.house-play');
    const ring=play.querySelector('.house-progress');
    const duration=12000;
    let index=0,elapsed=0,playing=false,ended=false,frame=0,last=0;
    function control(){
      const text=playing?'Pause story':ended?'Replay story':elapsed?'Resume story':'Play story';
      play.querySelector('span').textContent=text;
      play.setAttribute('aria-label',text);
      play.title=text;
      play.classList.toggle('is-playing',playing);
    }
    function progress(){
      ring.style.strokeDashoffset=1-elapsed/duration;
      plates[index].style.transform=reduced.matches?'':'scale('+(1+.055*elapsed/duration)+')';
    }
    function pause(){
      cancelAnimationFrame(frame);
      playing=false;
      control();
    }
    function display(i){
      index=i;elapsed=0;ended=false;
      pages.forEach((page,n)=>{
        const current=n===index;
        page.inert=!current;
        page.classList.toggle('is-current',current);
        plates[n].classList.toggle('is-current',current);
        chapters[n].setAttribute('aria-pressed',String(current));
      });
      progress();control();
    }
    function tick(now){
      if(!playing)return;
      elapsed=Math.min(duration,elapsed+Math.max(0,now-last));last=now;
      progress();
      if(elapsed>=duration){
        if(index===pages.length-1){ended=true;pause();return}
        display(index+1);
      }
      frame=requestAnimationFrame(tick);
    }
    play.addEventListener('click',()=>{
      if(playing){pause();return}
      if(ended)display(0);
      playing=true;control();last=performance.now();
      frame=requestAnimationFrame(tick);
    });
    function choose(i){
      pause();
      display((i+pages.length)%pages.length);
    }
    chapters.forEach((button,i)=>{
      button.addEventListener('click',()=>choose(i));
      button.addEventListener('keydown',event=>{
        const to={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:chapters.length-1}[event.key];
        if(to===undefined)return;
        event.preventDefault();
        choose(to);chapters[index].focus({preventScroll:true});
      });
      const link=pages[i].querySelector('.house-discover');
      link.addEventListener('focus',()=>{if(playing)pause()});
      link.addEventListener('click',()=>{
        if(playing)pause();
        showNotes(Number(pages[i].dataset.edition));
      });
    });
    let origin=null;
    area.addEventListener('touchstart',event=>{
      origin=event.touches.length===1 && !event.target.closest('button')?event.touches[0]:null;
    },{passive:true});
    area.addEventListener('touchend',event=>{
      if(!origin)return;
      const end=event.changedTouches[0], dx=end.clientX-origin.clientX, dy=end.clientY-origin.clientY;
      origin=null;
      if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6)choose(index+(dx<0?1:-1));
    },{passive:true});
    area.addEventListener('touchcancel',()=>{origin=null});
    document.addEventListener('visibilitychange',()=>{if(document.hidden && playing)pause()});
    reduced.addEventListener?.('change',()=>{pause();progress()});
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(rows=>{
        if(playing && rows[0].intersectionRatio<.2)pause();
      },{threshold:.2});
      observer.observe(area);
    }
    control();
  }
  mountHouse();

  // Each 5 ml spray has an independent 3D render. Fit the velvet to that
  // miniature's shape, even if the full-size studio has yet to load.
  function mountDiscovery(){
    const area=document.getElementById('discovery');
    const gift=area.querySelector('.discovery-gift');
    const minis=[...gift.querySelectorAll('.miniature')];
    const rows=[...area.querySelectorAll('.discovery-row')];
    const tip=area.querySelector('.discovery-tip');
    let selected=0;
    function recess(source,canvas){
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const w=canvas.width,h=canvas.height;
      ctx.drawImage(source,0,0,w,h);
      const alpha=ctx.getImageData(0,0,w,h).data;
      ctx.clearRect(0,0,w,h);
      // Smooth isolated edge pixels before cutting the lining.
      const widths=[];
      for(let y=0;y<h;y++){
        let edge=0;
        for(let x=0;x<w/2;x++){
          const a=(y*w+x)*4+3,b=(y*w+w-1-x)*4+3;
          if(alpha[a]>224 || alpha[b]>224){edge=w/2-x;break}
        }
        widths.push(edge);
      }
      const curve=[];
      for(let y=3;y<h-3;y+=2){
        const radius=widths.slice(y-3,y+4).sort((a,b)=>a-b)[3];
        if(radius>4)curve.push([radius,y]);
      }
      if(!curve.length)return;
      const shape=new Path2D();
      for(const [x,y] of curve)shape.lineTo(w/2-x,y);
      for(const [x,y] of curve.reverse())shape.lineTo(w/2+x,y);
      shape.closePath();ctx.lineJoin='round';
      ctx.save();
      ctx.translate(0,2);
      ctx.strokeStyle='#ffcb8282';ctx.lineWidth=11;
      ctx.shadowColor='#080201de';ctx.shadowBlur=14;ctx.shadowOffsetY=-4;
      ctx.stroke(shape);ctx.restore();
      ctx.strokeStyle='#160906';ctx.lineWidth=12;ctx.stroke(shape);
      ctx.strokeStyle='#060302';ctx.lineWidth=8;ctx.stroke(shape);
      const pile=ctx.createLinearGradient(0,0,28,h);
      pile.addColorStop(0,'#080301');pile.addColorStop(.7,'#120704e8');pile.addColorStop(1,'#29140bbc');
      ctx.fillStyle=pile;ctx.fill(shape);
    }
    minis.forEach(mini=>{
      const spray=mini.querySelector('.mini-glass');
      const fit=()=>{
        if(mini.dataset.ready || !spray.naturalWidth)return;
        recess(spray,mini.querySelector('.mini-recess'));
        mini.dataset.ready='true';
      };
      if(spray.complete)fit();
      else spray.addEventListener('load',fit,{once:true});
    });
    let alignTimer;
    function setMiniature(id,fromTray=false){
      selected=id;
      area.dataset.lift=String(id);
      tip.textContent=id?'Select '+names[id]+' again to return it.':'Lift a miniature to explore its notes.';
      clearTimeout(alignTimer);
      if(id && fromTray){
        const position=scrollY;
        // Reveal just the newly opened controls. A manual scroll takes priority.
        alignTimer=setTimeout(()=>{
          if(Math.abs(position-scrollY)>3||guide.open)return;
          const active=rows[id-1].getBoundingClientRect();
          const cap=minis[id-1].getBoundingClientRect().top-50;
          const up=active.bottom+16-innerHeight;
          if(up>0 && active.top<innerHeight*1.4 && cap>0)
            window.scrollBy({top:Math.min(up,cap),behavior:reduced.matches?'instant':'smooth'});
        },reduced.matches?0:500);
      }
      rows.forEach((row,i)=>{
        const active=id===i+1, mini=minis[i], description=row.querySelector('.discovery-more');
        mini.setAttribute('aria-pressed',String(active));
        row.querySelector('.discovery-select').setAttribute('aria-expanded',String(active));
        row.classList.toggle('is-open',active);
        description.inert=!active;
      });
    }
    rows.forEach((row,i)=>{
      const id=i+1,mini=minis[i],trigger=row.querySelector('.discovery-select');
      const toggle=()=>setMiniature(selected===id?0:id,true);
      mini.addEventListener('click',toggle);
      trigger.addEventListener('click',toggle);
      row.querySelector('.discovery-profile').addEventListener('click',()=>showNotes(id));
      row.querySelector('a').addEventListener('click',()=>selectEdition(id));
      [mini,trigger].forEach((el,k)=>el.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        e.preventDefault();
        const n=e.key==='Home'?0:e.key==='End'?rows.length-1:
          (i+rows.length+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1))%rows.length;
        const target=k?rows[n].querySelector('.discovery-select'):minis[n];
        target.focus({preventScroll:true});setMiniature(n+1,true);
      }));
    });
    area.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!selected||guide.open)return;
      const row=rows[selected-1];
      if(row.contains(document.activeElement))row.querySelector('button').focus({preventScroll:true});
      setMiniature(0);
    });
    return {setMiniature};
  }
  const discovery=mountDiscovery();


  const mobileMenu=document.getElementById('trio-menu');
  mobileMenu.addEventListener('click',e=>{
    if(e.target.closest('a'))mobileMenu.hidePopover?.();
  });
  const wideHeader=matchMedia('(min-width:621px)');
  wideHeader.addEventListener?.('change',()=>{if(wideHeader.matches)mobileMenu.hidePopover?.()});

  // Entries use edition IDs. The display order changes so a position on
  // the screen never stands for a particular perfume.
  const finderQuestions=[
    {lead:'When will you',accent:'wear it?',weight:2,options:[
      [2,'Every day','Workdays and weekends'],
      [1,'After dark','Dinner and late nights'],
      [3,'Special occasions','Weddings and celebrations']
    ]},
    {lead:'Which opening',accent:'draws you in?',weight:3,options:[
      [1,'Bright spice'],[3,'Juicy fruit'],[2,'Cool citrus']
    ]},
    {lead:'What feels most',accent:'like you?',weight:2,options:[
      [3,'Soft romance'],[2,'Quiet confidence'],[1,'A little mystery']
    ]},
    {lead:'What should',accent:'linger on your skin?',weight:3,options:[
      [1,'Creamy warmth'],[2,'Smoky woods'],[3,'Powdery softness']
    ]}
  ];
  // Only describe choices the visitor actually made for their winning scent.
  const finderReasons={
    1:[
      'For evenings out, Amber opens with a flash of citrus and grows warmer as the night goes on.',
      'The bright spice you chose comes from saffron against the bitter edge of bergamot.',
      'Jasmine and crushed rose petals give it the hint of mystery you liked.',
      'Sandalwood leaves the creamy warmth you wanted, with soft amber underneath.'
    ],
    2:[
      'For everyday wear, Emerald Dawn moves from crisp citrus to a quieter woody finish.',
      'Your preference for cool citrus comes through in the first burst of lime and juniper.',
      'Cypress and green fig leaf give it the understated confidence you chose.',
      'Cedar and earthy vetiver bring the smoky finish you like.'
    ],
    3:[
      'For special occasions, Rose Twilight opens with bright fruit and settles close to the skin.',
      'The juicy opening you picked pairs white peach with tart redcurrant.',
      'Damask rose and dewy peony bring out the soft romance you chose.',
      'Iris and clean musk leave the powdery softness you wanted.'
    ]
  };
  function matchFragrance(answers){
    const score=[0,0,0,0];
    answers.forEach((id,index)=>score[id]+=finderQuestions[index].weight);
    const best=Math.max(...score);
    // Favour the finish in an even split, then the opening.
    const id=[3,1,2,0].map(i=>answers[i]).find(id=>score[id]===best);
    const matching=answers.map((value,i)=>value===id?i:-1).filter(i=>i>=0);
    const selected=matching.length===2?matching:[matching.includes(1)?1:0,matching.includes(3)?3:2];
    return {id,why:selected.map(i=>finderReasons[id][i]).join(' ')};
  }
  function mountFinder(){
    const area=document.getElementById('finder');
    const get=selector=>area.querySelector(selector);
    const round=get('.finder-round'),choices=get('.finder-choices');
    const prompt=get('#finder-prompt'),step=get('#finder-step');
    const back=get('.finder-back'),again=get('.finder-again');
    const result=get('.finder-result'),title=get('.finder-copy h3');
    const glass=get('.finder-flask canvas'),brush=glass.getContext('2d');
    const dots=area.querySelectorAll('.finder-stops i');
    const answers=[];
    let index=0,match=0,busy=false,timer;
    const anims=[];
    function animate(el,delay=0){
      if(reduced.matches||!el.animate)return;
      anims.push(el.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],
        {duration:485,delay,fill:'backwards',easing:'cubic-bezier(.16,.68,.22,1)'}));
    }
    function refresh(){
      if(!match||!coffretGlass[match])return;
      brush.clearRect(0,0,glass.width,glass.height);
      brush.drawImage(coffretGlass[match],0,-138);
    }
    function reveal(){
      const answer=matchFragrance(answers);
      match=answer.id;
      const preview=previews[match-1];
      area.dataset.match=String(match);
      get('.finder-setting').className='finder-setting view-'+match;
      get('#finder-match').textContent='Your match · Nº 0'+match+' · '+preview.dataset.family;
      title.replaceChildren(...preview.closest('.edition-copy').querySelector('h2').cloneNode(true).childNodes);
      get('#finder-why').textContent=answer.why;
      brush.clearRect(0,0,glass.width,glass.height);
      refresh();
      // Keep the result, bottle inspector and presentation case together.
      if(centre!==match)selectEdition(match);
      animate(get('.finder-portrait'));
      animate(get('.finder-copy'),100);
    }
    function answerButton([id,label,subtitle],order){
      const option=document.createElement('button');
      option.type='button';option.className='finder-option';
      const view=document.createElement('span'),art=document.createElement('span');
      view.className='finder-window';view.setAttribute('aria-hidden','true');
      art.className='finder-art view-'+id;
      if(index){
        const note=previews[id-1].querySelectorAll('.scent-pair')[index-1];
        art.append(note.querySelector('.note-plate').cloneNode());
        subtitle=note.querySelector('.scent-ingredients').textContent;
      }
      view.append(art);
      const copy=document.createElement('span'),heading=document.createElement('span'),small=document.createElement('span');
      heading.textContent=label;small.textContent=subtitle;
      copy.className='finder-choice';copy.append(heading,small);
      option.append(view,copy);
      option.setAttribute('aria-pressed',String(answers[index]===id));
      option.addEventListener('click',event=>{
        if(busy||event.detail>1)return;
        busy=true;
        answers[index]=id;
        for(const sibling of choices.children)sibling.setAttribute('aria-pressed',String(sibling===option));
        choices.classList.add('decided');
        timer=setTimeout(()=>{index++;render()},reduced.matches?0:260);
      });
      choices.append(option);
      animate(option,55+62*order);
    }
    function render(initial=false){
      clearTimeout(timer);busy=false;
      for(const a of anims.splice(0))a.cancel();
      const last=index===finderQuestions.length;
      match=0;
      delete area.dataset.match;
      round.hidden=last;result.hidden=!last;
      choices.replaceChildren();choices.classList.remove('decided');
      back.hidden=!index;again.hidden=!answers.length;
      again.textContent=last?'Retake quiz':'Start over';
      step.textContent=last?'Your result':'Question '+(index+1)+' of '+finderQuestions.length;
      dots.forEach((d,i)=>d.classList.toggle('filled',i<=index));
      if(last)reveal();
      else{
        const q=finderQuestions[index];
        const em=document.createElement('em');em.textContent=q.accent;
        prompt.replaceChildren(q.lead+' ',em);
        if(!initial)animate(prompt);
        q.options.forEach(answerButton);
      }
      if(initial)return;
      const heading=last?title:prompt;
      heading.focus({preventScroll:true});
      const rect=area.getBoundingClientRect();
      if(rect.top< -18||rect.top>innerHeight*.14||rect.bottom>innerHeight+30){
        area.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
      }
    }
    back.addEventListener('click',()=>{if(index){index--;render()}});
    again.addEventListener('click',()=>{index=0;answers.length=0;render()});
    get('.finder-notes').addEventListener('click',()=>showNotes(match));
    get('.finder-links a[href="#experience"]').addEventListener('click',()=>selectEdition(match));
    get('.finder-links a[href="#discovery"]').addEventListener('click',()=>discovery.setMiniature(match));
    render(true);
    return {refresh};
  }
  const finder=mountFinder();

  function displayFront(id,image){
    const btn=trio[id];
    if(btn.firstChild)return;
    // A single antialiased elevation serves the studio, quiz and unboxing.
    // The case and quiz crop off the top margin and bottom reflection.
    const c=plate(864,1416),brush=c.getContext('2d');
    brush.imageSmoothingQuality='medium';
    brush.drawImage(image,0,0,c.width,c.height);btn.append(c);
    coffretGlass[id]=c;
    coffret?.refresh();finder.refresh();
    if(waiting&&trio[1].firstChild&&trio[waiting[0]].firstChild)selectEdition(...waiting);
  }
  function present(id){
    if(id===centre)return;
    clearTimeout(changeTimer);
    const animate=!reduced.matches&&trio[id].firstChild&&trio[centre].firstChild;
    stage.classList.toggle('changing',Boolean(animate));
    setSlot(trio[centre],trio[id].dataset.slot);
    setSlot(trio[id],'centre');
    centre=id;
    if(animate)changeTimer=setTimeout(()=>stage.classList.remove('changing'),980);
  }
  // Camera movement is independent of the bottle turntable and its controls.
  const bloom=document.createElement('div'), shots=new Set();
  bloom.className='scent-light';
  bloom.setAttribute('aria-hidden','true');
  hero.querySelector('.landscape').append(bloom);
  function stopShot(){
    for(const a of shots)a.cancel();
    shots.clear();
  }
  reduced.addEventListener?.('change',stopShot);
  function dissolve(id,slot,studio){
    stopShot();
    if(reduced.matches||!Element.prototype.animate||document.hidden)return;
    const root=studio?hero:document.querySelector('.atelier');
    const bounds=root.getBoundingClientRect();
    if(bounds.top>=innerHeight||bounds.bottom<=0)return;
    function play(el,frames,duration,delay=0,easing='cubic-bezier(.2,.68,.23,1)'){
      if(!el)return;
      const a=el.animate(frames,{duration,delay,easing,fill:'backwards'});
      shots.add(a);a.onfinish=()=>shots.delete(a);
    }
    const sign=slot==='left'?-1:1;
    const [,tone,drift,zoom]=[null,[1,'255,179,93',1,1.14],[2,'173,240,219',-2,1.19],[3,'255,147,164',2,1.16]][id];
    play(root.querySelector('.landscape .view-'+id),[
      {transform:'translate('+sign*4+'%,'+drift+'%) scale('+zoom+')'},
      {transform:'translate(0,0) scale(1)'}],2050);
    const reveal=[{opacity:0,translate:'0 14px',filter:'blur(5px)'},{opacity:1,translate:'0 0',filter:'blur(0px)'}];
    play(root.querySelector(studio?'h1':'#experience-title'),reveal,730,105);
    play(root.querySelector(studio?'.hero-desc':'.prose'),reveal,700,210);
    if(!studio)return;
    play(hero.querySelector('.hero-occasion'),reveal,660,165);
    bloom.style.setProperty('--beam',tone);
    play(bloom,[{opacity:0,transform:'translateX('+sign*33+'%)'},
      {offset:.35,opacity:.94},{opacity:0,transform:'translateX('+(-sign*31)+'%)'}],1580,0,'cubic-bezier(.32,.08,.23,1)');
    if(!stage.classList.contains('changing'))return;
    const focus=trio[id].firstElementChild;
    play(focus,[{translate:'0 0',scale:'1'},{offset:.55,translate:'0 -2%',scale:'1.045'},{translate:'0 0',scale:'1'}],960,0,'ease-in-out');
    play(focus,[{filter:'brightness(.92)'},{offset:.6,filter:'brightness(1.15)'},{filter:'brightness(1)'}],960,0,'ease-in-out');
  }
  // A copied studio link opens the named fragrance. Keep section anchors
  // intact while the visitor is inspecting a bottle or opening a box.
  function rememberStudio(id){
    if(location.hash===hashes[id])return;
    try{history.replaceState(history.state,'',hashes[id])}catch{}
  }
  function followPortrait(){
    const id=hashes.indexOf(location.hash);
    if(id<1)return;
    if(id!==centre)selectEdition(id,true);
    hero.scrollIntoView({block:'start',behavior:'instant'});
  }
  function selectEdition(id,fromStudio=false,keepDetail=false){
    // An early tap can precede the very first decode on a slow connection.
    // Keep only the most recent request until its front and Amber are ready.
    if(!trio[1].firstChild||!trio[id].firstChild){
      waiting=[id,fromStudio,keepDetail];return;
    }
    waiting=null;
    const changed=id!==centre,slot=trio[id].dataset.slot;
    if(fromStudio || hashes.indexOf(location.hash)>0)rememberStudio(id);
    present(id);
    applyScent(id);
    if(changed)dissolve(id,slot,fromStudio);
    coffret?.select(id);
    if(fromStudio)breeze(id);else clearWind();
    document.querySelectorAll('[data-select]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.select===id)));
    document.querySelector('.atelier .prose').textContent=editions[id].story;
    document.querySelectorAll('.turntable').forEach(p=>p.dataset.number=id);
    viewers.forEach(select=>select(id,keepDetail));
  }
  document.querySelectorAll('[data-select]').forEach(btn=>btn.addEventListener('click',()=>selectEdition(+btn.dataset.select,hero.contains(btn),!!btn.closest('.atelier'))));
  document.querySelectorAll('.edition').forEach((el,i)=>{
    const id=i+1;
    el.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>selectEdition(id)));
    if(i>0)editionFrame(id,0).then(art=>{
      const c=el.querySelector('canvas'),ctx=c.getContext('2d');
      const original=plate(1152,1888),studio=original.getContext('2d');
      studio.scale(2,2);paintEdition(studio,id,art,0);
      displayFront(id,original);
      // Resample from the original glass only on a real size change.
      // The large temporary buffer is released between resizes.
      function sample(){
        const width=Math.min(1152,Math.max(1,Math.round(c.getBoundingClientRect().width*window.devicePixelRatio)));
        const height=Math.round(width*944/576);
        if(c.width===width&&c.height===height&&c.dataset.painted)return;
        if(original.width===0){
          original.width=1152;original.height=1888;studio.scale(2,2);
          paintEdition(studio,id,art,0);
        }
        c.width=width;c.height=height;ctx.imageSmoothingQuality='high';
        ctx.drawImage(original,0,0,width,height);c.dataset.painted='true';
        original.width=0;original.height=0;
      }
      sample();
      if(window.ResizeObserver)new ResizeObserver(sample).observe(el);
    });
  });
  function attach(panel){
    const $=s=>panel.querySelector(s);
    const canvas=$('.bottle'),ctx=canvas.getContext('2d');
    if(!ctx)return;
    const controls=$('.bottle-controls'), help=$('.turn-help'), button=$('.lift');
    const card=panel.closest('.experience-layout');
    const inspect=card ? Array.from(card.querySelectorAll('[data-detail]')) : [];
    const homeOpen=panel.dataset.open==='true';
    let displayed=0,requested=0,opened=homeOpen;
    const pose={rise:opened?capLift[1]:0,x:0,angle:0};
    let hovering=false,visible=true,phase=0,lastHover=0;
    let art=null,capAnimation=0,glideAnimation=0,pointer=null;
    let requestId=0,focus=panel.dataset.focus||'all',direction=1;
    let edition=1;
    let perfume=new Perfume();
    // The atomiser spans 73 logical pixels of the 576 × 944 flacon.
    // Redraw just the moving head over its stem. The glass, collar and cap
    // are separate, so the pump can travel while the cap continues to hover.
    const sprayer=$('.sprayer');
    let press=0,sprayRAF=0,sprayedAt=-Infinity;
    const clouds=[];
    let film,brush,grain;
    const angleOfHead=()=> (displayed-(edition===1?4:0))*STEP*PI/180;
    function paintPump(drop){
      if(!art)return;
      const body=art[0],sx=body.width/2-84,neck=edition===1?266:264;
      ctx.clearRect(246,190,84,82);
      ctx.drawImage(body,sx,(neck-180)*2,168,(272-neck)*2,246,neck,84,272-neck);
      ctx.drawImage(body,sx,20,168,(neck-190)*2,246,190+drop,84,neck-190);
      ctx.save();ctx.translate(0,drop);jet(ctx,angleOfHead(),edition);ctx.restore();
    }
    function syncPump(){
      if(!sprayer)return;
      sprayer.hidden=!(art&&opened&&(focus==='atomiser'||focus==='all')&&pose.rise>=capLift[edition]-17);
    }
    function stopSpray(){
      if(!sprayer)return;
      cancelAnimationFrame(sprayRAF);sprayRAF=0;
      clouds.length=0;sprayedAt=-Infinity;
      if(film)film.hidden=true;
      if(press){press=0;paintPump(0);}
    }
    // A soft patch for the suspended vapour and a focussed glint for
    // individual droplets. These are made once, on the first press.
    function prepareSpray(){
      film=plate(1612,944);film.className='aerosol';
      film.setAttribute('aria-hidden','true');
      canvas.after(film);
      brush=film.getContext('2d');
      brush.setTransform(1612/806.4,0,0,2,806,0);
      grain=[null];
      for(const hue of ['255,226,183','201,247,233','255,206,214']){
        const sheet=plate(128,96),p=sheet.getContext('2d');
        const halo=p.createRadialGradient(48,48,0,48,48,48);
        halo.addColorStop(0,'rgba(255,255,255,.92)');
        halo.addColorStop(.33,'rgba('+hue+',.62)');
        halo.addColorStop(.72,'rgba('+hue+',.105)');
        halo.addColorStop(1,'rgba('+hue+',0)');
        p.fillStyle=halo;p.fillRect(0,0,96,96);
        const point=p.createRadialGradient(112,16,0,112,16,16);
        point.addColorStop(0,'white');point.addColorStop(.43,'#fffdf3');
        point.addColorStop(.7,'rgba('+hue+',.66)');point.addColorStop(1,'rgba('+hue+',0)');
        p.fillStyle=point;p.fillRect(96,0,32,32);grain.push(sheet);
      }
    }
    function stroke(t){
      const smooth=x=>x*x*(3-2*x);
      if(t<0||t>=.405)return 0;
      return (edition===1?7:5.7)*(t<.12?smooth(t/.12):t<.225?1:1-smooth((t-.225)/.18));
    }
    function makeSpray(theta,time){
      const emitter=jetPosition(theta);
      const side=Math.sin(theta),forward=Math.cos(theta);
      const motes=[],rand=Math.random;
      const amount=matchMedia('(max-width: 700px)').matches?1320:2050;
      for(let i=0;i<amount;i++){
        const soft=i<180,azimuth=2*PI*rand(),spread=.405*Math.sqrt(rand())*(.63+.5*rand());
        const lateral=spread*Math.cos(azimuth),vertical=spread*Math.sin(azimuth);
        // Emit in a cone in bottle space. Project through the same slightly
        // elevated camera as the glass, including foreshortening at the sides.
        const vx=side+forward*lateral,vz=forward-side*lateral;
        const vy=sa*vz+ca*(vertical-.228);
        const delay=.035+.198*rand(),heavy=rand();
        const length=104+126*heavy+84*rand();
        motes.push({
          soft,vx,vy,vz,delay,drop:stroke(delay),
          length,k:3.85+1.85*rand(),life:.74+rand()*.83,
          size:soft?.14+.20*rand():.29+heavy*heavy*.56,
          light:soft?.022+.024*rand():.24+.52*rand(),
          seed:2*PI*rand(),fall:10+heavy*25
        });
      }
      return {time,x:emitter.x-288,y:emitter.y,motes,behind:forward<0};
    }
    function drawSpray(cloud,t){
      const sheet=grain[edition];
      for(const d of cloud.motes){
        const age=t-d.delay;
        if(age<0||age>=d.life)continue;
        // Air drag rapidly slows the jet, then the remaining droplets
        // swirl, settle and lose their highlights as the cloud disperses.
        const decay=Math.exp(-d.k*age),r=d.length*(1-decay),u=age/d.life;
        const drift=age*(3+11*age),phase=d.seed+age*4.8;
        const x=cloud.x+d.vx*r+drift*Math.cos(phase);
        const y=cloud.y+d.drop+d.vy*r+d.fall*age*age+drift*Math.sin(phase*.89);
        const light=d.light*(1-u)*(1-u*u);
        if(d.soft){
          const rad=2+r*d.size+22*age;
          brush.globalAlpha=light*Math.min(1,r/42);
          brush.drawImage(sheet,0,0,96,96,x-rad,y-rad,2*rad,2*rad);
        }else{
          const glint=.78+.22*Math.sin(phase*3.2);
          const rad=d.size*(1+.38*d.vz)*(1+.5*u);
          brush.globalAlpha=light*glint*(1-.46*decay);
          if(decay>.29){
            const dx=d.vx*r,dy=d.vy*r;
            brush.lineWidth=rad*.84;
            brush.beginPath();brush.moveTo(x,y);
            const tail=Math.min(.91,decay*d.k*.0036/Math.max(.001,1-decay));
            brush.lineTo(x-dx*tail,y-dy*tail);brush.stroke();
          }else{
            brush.drawImage(sheet,96,0,32,32,x-rad,y-rad,2*rad,2*rad);
          }
        }
      }
    }
    function sprayFrame(now){
      sprayRAF=0;
      if(document.hidden||!visible||!opened||!art){stopSpray();return;}
      const still=reduced.matches;
      const drop=still?0:stroke((now-sprayedAt)/1000);
      if(press!==drop){press=drop;paintPump(press);}
      brush.clearRect(-404,0,808,472);
      brush.globalCompositeOperation='source-over';
      brush.strokeStyle=['','#fff2da','#e8fff9','#fff1ef'][edition];
      for(let i=clouds.length-1;i>=0;i--){
        const age=(now-clouds[i].time)/1000;
        if(age>=(still?.44:1.82)){clouds.splice(i,1);continue;}
        drawSpray(clouds[i],still?.29:age);
      }
      if(clouds.length)sprayRAF=requestAnimationFrame(sprayFrame);
      else film.hidden=true;
    }
    function spray(){
      if(!sprayer||sprayer.hidden||!art||!opened)return;
      const now=performance.now();
      if(now-sprayedAt<350)return;
      stopGlide();
      if(!film)prepareSpray();
      const puff=makeSpray(angleOfHead(),now);
      if(reduced.matches||clouds[0]?.behind!==puff.behind)clouds.length=0;
      if(clouds.length===3)clouds.shift();
      clouds.push(puff);
      film.classList.toggle('behind',puff.behind);
      film.hidden=false;sprayedAt=now;
      if(!sprayRAF)sprayRAF=requestAnimationFrame(sprayFrame);
    }
    function prefetchViews(n,d=1){
      // A single cycle contains every distinct optical pass for this edition.
      if(warmed.has(edition)||navigator.connection?.saveData)return;
      warmed.add(edition);
      if(edition===1)return nearby(n,d);
      if(!navigator.connection?.saveData)for(let k=1;k<editions[edition].period;k++)editionFrame(edition,n+k*d).catch(()=>{});
    }
    let near=!card||!('IntersectionObserver' in window)||location.hash==='#experience';
    let needsView=!near;
    if(card&&'IntersectionObserver' in window){
      new IntersectionObserver(([entry])=>{
        near=entry.isIntersecting;
        if(near&&needsView){needsView=false;reset()}
      },{rootMargin:'650px 0px'}).observe(panel);
    }
    viewers.push((id,keepDetail)=>{
      const showPump=Boolean(keepDetail&&sprayer&&focus==='atomiser'&&opened);
      stopSpray();edition=id;art=null;pointer=null;
      perfume=new Perfume(editions[id].chamber,editions[id].depth);
      canvas.setAttribute('aria-label','Rotate '+names[id]+', Nº 0'+id);
      if(!near&&!showPump){
        stopGlide();stopCap();cancelAnimationFrame(waveFrame);waveFrame=0;
        ++requestId;needsView=true;return;
      }
      needsView=false;reset(showPump);
    });
    let waveFrame=0,lastWaveTime=0;
    function stepWaves(now){
      waveFrame=0;
      if(reduced.matches)perfume.reset();
      else perfume.advance((now-lastWaveTime)/1000);
      lastWaveTime=now;draw(true);
      if(perfume.live)waveFrame=requestAnimationFrame(stepWaves);
    }
    function moveLiquid(turn){
      if(reduced.matches||!turn)return;
      perfume.push(turn*STEP*PI/180);
      if(!waveFrame){lastWaveTime=performance.now();waveFrame=requestAnimationFrame(stepWaves);}
    }
    ctx.scale(2,2);
    ctx.imageSmoothingQuality='high';
    function draw(waterOnly=false){
      if(!art)return;
      if(edition!==1){paintEdition(ctx,edition,art,displayed,pose,perfume,waterOnly);return}
      const [bottle,cap,print]=art;
      const theta=(displayed-4)*STEP*PI/180;
      if(waterOnly){
        // Update the small unlabelled region below the shoulder.
        ctx.drawImage(bottle,56,334,576,170,144,347,288,85);
        if(perfume.live)water(ctx,bottle,displayed,perfume);
        return;
      }
      ctx.clearRect(0,0,576,944);
      ctx.save();
      ctx.translate(0,1438);ctx.scale(1,-1);ctx.globalAlpha=.235;
      ctx.drawImage(bottle,0,702,688,410,116,531,344,205);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation='destination-in';
      const mask=ctx.createLinearGradient(0,717,0,868);
      mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');
      ctx.fillStyle=mask;ctx.fillRect(0,0,576,944);ctx.restore();
      ctx.save();ctx.translate(288,719);ctx.scale(183,22);
      const shadow=ctx.createRadialGradient(0,0,.03,0,0,1.08);
      shadow.addColorStop(0,'rgba(4,3,2,.98)');
      shadow.addColorStop(.71,'rgba(10,4,0,.89)');
      shadow.addColorStop(1,'rgba(4,3,2,0)');
      ctx.fillStyle=shadow;ctx.fillRect(-1.1,-1.1,2.2,2.2);
      ctx.restore();
      ctx.drawImage(bottle,116,180,344,556);
      if(perfume.live)water(ctx,bottle,displayed,perfume);
      imprint(ctx,print,theta);
      jet(ctx,theta);
      drawCap(ctx,1,cap,pose);
    }
    function describe(){
      panel.dataset.open=String(opened);
      button.textContent=opened?'Replace the cap':'Lift the cap';
      button.setAttribute('aria-pressed',String(opened));
      canvas.setAttribute('aria-valuenow',String(displayed*STEP));
      canvas.setAttribute('aria-valuetext',(displayed===0?'Front view':displayed*STEP+' degrees')+(opened?', cap raised':', cap on'));
      syncPump();
      const label=card && opened && (focus==='atomiser'||focus==='all')?'Press the atomiser to spray  ·  Drag to rotate':card?'Drag to rotate  ·  Tap the cap to '+(opened?'close':'lift'):'Select a bottle  ·  Drag to rotate';
      if(help.textContent!==label) help.textContent=label;
    }
    function stopGlide(){cancelAnimationFrame(glideAnimation);glideAnimation=0;}
    function stopCap(){
      cancelAnimationFrame(capAnimation);
      capAnimation=0;hovering=false;lastHover=0;
    }
    function settleCap(){
      stopCap();
      pose.rise=opened?capLift[edition]:0;
      pose.x=pose.angle=phase=0;
    }
    function syncHover(){
      if(!hovering)return;
      if(!visible||document.hidden){
        cancelAnimationFrame(capAnimation);capAnimation=0;lastHover=0;
      }else if(!capAnimation)capAnimation=requestAnimationFrame(floatCap);
    }
    function floatCap(now){
      capAnimation=0;
      if(!hovering||!art)return;
      if(lastHover)phase+=Math.min(64,now-lastHover)*2*PI/3300;
      lastHover=now;
      // The top of the lift is also the high point of the first cycle.
      // The pearl has just 2 px of clearance there, so all travel is below it.
      pose.rise=capLift[edition]-7.5*(1-Math.cos(phase));
      pose.x=2.6*Math.sin(.63*phase);
      pose.angle=.024*Math.sin(.78*phase);
      // The raised cap stays above the atomiser, even at its lowest point.
      ctx.clearRect(184,0,208,190);
      drawCap(ctx,edition,art[1],pose);
      syncHover();
    }
    function startHover(){
      syncPump();
      if(!opened||reduced.matches)return;
      hovering=true;phase=lastHover=0;syncHover();
    }
    if('IntersectionObserver' in window)new IntersectionObserver(items=>{
      visible=items[0].isIntersecting;syncHover();if(!visible)stopSpray();
    }).observe(panel);
    document.addEventListener('visibilitychange',()=>{syncHover();if(document.hidden)stopSpray();});
    reduced.addEventListener?.('change',()=>{
      stopSpray();settleCap();draw();startHover();
    });
    let redraw=0;
    function rotate(to,prefetch=true){
      const target=wrap(to);
      const delta=wrap(target-requested);
      if(delta)direction=delta>FRAMES/2?-1:1;
      requested=target;
      const id=++requestId;
      const loading=edition===1?stillFrame(target):editionFrame(edition,target);
      if(redraw){cancelAnimationFrame(redraw);redraw=0}
      function presentFrame(){
        redraw=0;
        if(id!==requestId||!art)return;
        if(prefetch&&target!==displayed){
          const shift=wrap(target-displayed);
          moveLiquid(shift>FRAMES/2?shift-FRAMES:shift);
        }
        displayed=target;
        draw();if(press)paintPump(press);describe();
      }
      if(prefetch){
        prefetchViews(target,direction);
        if(art)redraw=requestAnimationFrame(presentFrame);
      }
      return loading.then(images=>{
        if(id!==requestId)return false;
        art=images;
        if(prefetch){
          if(!redraw)redraw=requestAnimationFrame(presentFrame);
        }else presentFrame();
        if(!card&&edition===1&&target===0&&!opened)displayFront(1,canvas);
        $('.still').hidden=true;canvas.hidden=false;controls.hidden=false;
        if(opened&&!capAnimation&&!hovering)startHover();
        return true;
      }).catch(()=>{
        if(id===requestId){
          requested=displayed;
          help.textContent='View unavailable. Check the website assets.';
        }
        return false;
      });
    }
    function repaintNeck(){
      if(!art)return;
      // The glass is sampled at 2x and starts at y=180 in every edition.
      // Keep the label, moving liquid and reflection in the existing buffer.
      const body=art[0],left=edition===1?116:editions[edition].left;
      ctx.clearRect(160,0,256,312);
      ctx.drawImage(body,(160-left)*2,0,512,264,160,180,256,132);
      jet(ctx,angleOfHead(),edition);
      drawCap(ctx,edition,art[1],pose);
    }
    function setCap(value){
      stopGlide();stopCap();stopSpray();
      opened=value;
      const start={...pose},end=value?capLift[edition]:0;
      describe();
      if(reduced.matches||start.rise===end){
        settleCap();draw();startHover();return;
      }
      const t0=performance.now(),duration=528*Math.abs(end-start.rise)/capLift[edition];
      function tick(now){
        const t=clamp((now-t0)/duration,0,1),ease=t*t*(3-2*t);
        pose.rise=start.rise+(end-start.rise)*ease;
        // Bring the stopper upright before it reaches the nozzle.
        const align=1-clamp(t*2,0,1);
        pose.x=start.x*align*align;
        pose.angle=start.angle*align*align;
        repaintNeck();
        if(t<1)capAnimation=requestAnimationFrame(tick);
        else{capAnimation=0;startHover();}
      }
      capAnimation=requestAnimationFrame(tick);
    }
    function choose(which){
      stopSpray();focus=which;
      panel.dataset.focus=focus;
      inspect.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.detail===which)));
      describe();
    }
    const pumpView=()=>edition===1?36:32;
    function reset(showPump=false){
      stopGlide();cancelAnimationFrame(waveFrame);waveFrame=0;perfume.reset();
      opened=showPump||homeOpen;settleCap();
      choose(showPump?'atomiser':'all');
      rotate(showPump?pumpView():0,false);
    }
    inspect.forEach(b=>b.addEventListener('click',()=>{
      stopGlide();
      const target=b.dataset.detail;
      if(target===focus || target==='all'){ choose('all');return; }
      // A three-quarter view exposes the outlet and gives the plume room.
      const view=target==='atomiser' ? pumpView() : 0;
      rotate(view,false).then(ok=>{
        if(!ok)return;
        choose(target);
        setCap(target==='atomiser');
      });
    }));
    button.addEventListener('click',()=>{
      if(focus==='label'||focus==='glass'||focus==='perfume'){choose('atomiser');rotate(pumpView(),false);}
      setCap(!opened);
    });
    $('.reset').addEventListener('click',()=>reset());
    function nudge(step){stopGlide();rotate(requested+step);}
    $('.prev').addEventListener('click',()=>nudge(-1));
    $('.next').addEventListener('click',()=>nudge(1));
    // Short, damped travel after a quick horizontal flick. Slow drags stop precisely.
    function glide(velocity) {
      if(reduced.matches||Math.abs(velocity)<.046)return;
      const speed=Math.max(-.26,Math.min(.26,velocity));
      const from=requested,t0=performance.now();
      function tick(now){
        const dt=Math.max(0,now-t0);
        const next=wrap(from+speed*155*(1-Math.exp(-dt/155)));
        if(next!==requested)rotate(next);
        if(dt<610)glideAnimation=requestAnimationFrame(tick);
      }
      glideAnimation=requestAnimationFrame(tick);
    }
    let blockSpray=false;
    const onSurface=(name,fn)=>{
      canvas.addEventListener(name,fn);
      sprayer?.addEventListener(name,fn);
    };
    sprayer?.addEventListener('click',e=>{
      if(!e.detail||!blockSpray)spray();
    });
    onSurface('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0)return;
      stopGlide();
      const box=canvas.getBoundingClientRect();
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,start:requested,
        step:Math.max(1.5,box.width/208),moved:false,velocity:0};
      blockSpray=false;
      e.currentTarget.setPointerCapture(e.pointerId);
    });
    onSurface('pointermove',e=>{
      if(!pointer||e.pointerId!==pointer.id)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(!pointer.moved && Math.abs(dx)<5)return;
      if(!pointer.moved && e.pointerType==='touch' && Math.abs(dx)<Math.abs(dy))return;
      pointer.moved=true;
      const dt=e.timeStamp-pointer.time;
      if(dt>0){
        const speed=(e.clientX-pointer.last)/pointer.step/Math.max(8,dt);
        pointer.velocity=dt>90?0:.47*pointer.velocity+.53*speed;
        pointer.time=e.timeStamp;pointer.last=e.clientX;
      }
      const next=wrap(pointer.start+dx/pointer.step);
      if(next!==requested)rotate(next);
    });
    onSurface('pointerup',e=>{
      if(!pointer||e.pointerId!==pointer.id)return;
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)/box.width*576,y=(e.clientY-box.top)/box.height*944;
      blockSpray=pointer.moved||Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>=9;
      if(e.currentTarget===canvas && !blockSpray && Math.abs(x-288-pose.x)<94 && Math.abs(y-capCentre[edition]+pose.rise)<(edition===3?85:76))setCap(!opened);
      if(pointer.moved&&e.timeStamp-pointer.time<65)glide(pointer.velocity);
      pointer=null;
    });
    for(const ev of ['pointercancel','lostpointercapture'])onSurface(ev,e=>{
      if(pointer?.id===e.pointerId)pointer=null;
    });
    canvas.addEventListener('keydown',e=>{
      switch(e.key){
        case 'ArrowLeft':case 'ArrowDown':nudge(-1);break;
        case 'ArrowRight':case 'ArrowUp':nudge(1);break;
        case 'Home':case 'Escape':reset();break;
        case 'End':stopGlide();rotate(FRAMES-1);break;
        case 'Enter':case ' ':
          if(sprayer&&!sprayer.hidden){if(!e.repeat)spray();}
          else if(!e.repeat)button.click();
          break;
        default:return;
      }
      e.preventDefault();
    });
    if(near)return rotate(0,false);
  }
  // Save the initial amber elevation before opening a direct link.
  const fronts=Array.from(document.querySelectorAll('.turntable'),attach);
  function mountCoffret(){
    const area=document.getElementById('unbox');
    const find=s=>area.querySelector(s);
    const stage=find('.box-stage'),pin=find('.box-pin'),rig=find('.box-art');
    const table=find('.box-table'),door=find('.book'),interior=find('.case-body'),base=find('.box-shadow');
    const outer=find('.front-board'),inner=find('.inner-board'),gloss=find('.face-gleam');
    const flask=find('.case-flacon'),glass=flask.querySelector('canvas'),ink=glass.getContext('2d');
    const scrub=find('.box-scrub'),control=find('.box-toggle'),hint=find('.box-hint');
    const info=[
      ['Amber','Nº 01','Gold jasmine blossoms line the lid of an espresso case. The fluted bottle rests in amber velvet.'],
      ['Emerald','Dawn','A sprig of juniper glints in gold against the forest-green lining. Emerald velvet surrounds the cut crystal.'],
      ['Rose','Twilight','A Damask rose unfolds in rose gold inside the garnet case. Wine-red velvet cradles the curved glass.']
    ];
    let current=0,painted=0,loaded=false,marks,progress=-1,playing=0,desired=0,frame=0,lastReadout='';
    let distance=0,start=0,compact=0;
    const ease=(v,lo,hi)=>{const u=clamp((v-lo)/(hi-lo),0,1);return u*u*(3-2*u)};
    // All dimensions below are in the 300 by 430 local space of the door.
    // Paper, pile, embossing and the metal transfer are drawn on separate
    // planes. Only the specular sweep is animated while the case is in use.
    function decorate(id, marks){
      const stock=[
        ['#1e120c','#563222','#331e15','#6e422b','#20100c'],
        ['#031511','#174c3e','#082f29','#205647','#031c16'],
        ['#240912','#682039','#3d0c20','#81314a','#230915']
      ][id-1];
      const gold=id===3?['#8e4a36','#ffd8bd','#de9474','#ffeece','#a95039','#ffceb3','#bf7a5a']:
        ['#946236','#ffe5ab','#c89753','#fff1c5','#a87538','#f5d399','#ad783e'];
      const source=el=>{el.width=900;el.height=1290;const g=el.getContext('2d',{willReadFrequently:true});g.scale(3,3);return g};
      const cover=source(find('.front-board canvas')),inside=source(find('.inner-board canvas')),bed=source(find('.pad-material'));
      const foil=source(plate(1,1));
      let state=241428;
      const random=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296};
      function tint(p,x,y,x2,y2,colors){
        const g=p.createLinearGradient(x,y,x2,y2);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        return g;
      }
      function line(p,x,y,u,v){
        p.beginPath();p.moveTo(x,y);p.lineTo(u,v);p.stroke();
      }
      function circle(p,x,y,r){
        p.beginPath();p.arc(x,y,r,0,2*PI);p.stroke();
      }
      function paper(p,pile){
        p.fillStyle=tint(p,-25,0,304,374,stock);p.fillRect(0,0,300,430);
        const pool=p.createRadialGradient(127,115,8,172,226,250);
        pool.addColorStop(0,pile?'#ffe9c315':'#fbdaaf0e');pool.addColorStop(.58,'#13060505');pool.addColorStop(1,pile?'#0c0305ad':'#06010261');
        p.fillStyle=pool;p.fillRect(0,0,300,430);
        if(pile){
          // The nap changes direction in subtle folds near the cradled glass.
          for(const [x,y,a,s] of [[10,90,.12,1],[68,33,.6,.7],[269,150,-.16,.65],[36,356,-.46,.8],[262,354,.43,.7]]){
            p.save();p.translate(x,y);p.rotate(a);p.scale(44*s,215*s);
            const v=p.createRadialGradient(0,0,.03,0,0,1);
            v.addColorStop(0,'#00000076');v.addColorStop(.48,'#15000420');v.addColorStop(.72,'#ffe9be0c');v.addColorStop(1,'#ffffff00');
            p.fillStyle=v;p.fillRect(-1,-1,2,2);p.restore();
          }
        }
        const img=p.getImageData(0,0,900,1290),pixels=img.data;
        for(let y=0;y<1290;y++){
          const row=pile?0:1.75*Math.sin(y*1.52);
          let last=0;
          for(let x=0;x<900;x++){
            const i=4*(900*y+x);
            const n=(random()+random()-1)*(pile?19:17);
            const k=n+.43*last+row+(pile?0:2.55*Math.cos(x*1.56+y*.058));
            last=n;
            for(let c=0;c<3;c++)pixels[i+c]+=k*(.35+pixels[i+c]/104);
          }
        }
        p.putImageData(img,0,0);
        p.strokeStyle='#ffddb838';p.lineWidth=1.6;p.strokeRect(1,1,298,428);
        p.strokeStyle='#0007';p.lineWidth=.85;p.strokeRect(2.2,2.2,295.6,425.6);
      }
      function frame(p,d,weight,cut){
        p.beginPath();p.moveTo(d+cut,d);p.lineTo(300-d-cut,d);
        p.quadraticCurveTo(300-d-cut,d+cut,300-d,d+cut);
        p.lineTo(300-d,430-d-cut);p.quadraticCurveTo(300-d-cut,430-d-cut,300-d-cut,430-d);
        p.lineTo(d+cut,430-d);p.quadraticCurveTo(d+cut,430-d-cut,d,430-d-cut);
        p.lineTo(d,d+cut);p.quadraticCurveTo(d+cut,d+cut,d+cut,d);
        p.closePath();p.lineWidth=weight;p.stroke();
      }
      function typed(p,words,size,space,y,italic=false){
        p.save();p.font=(italic?'italic 400 ':'500 ')+size+'px "'+(italic?'Cormorant Garamond':'DM Sans')+'"';
        p.textAlign='center';p.letterSpacing=space+'px';p.fillText(words,150+space/2,y);p.restore();
      }
      function gild(p){
        const c=foil.canvas;
        foil.save();foil.globalCompositeOperation='source-in';foil.fillStyle=tint(foil,-20,222,286,154,gold);
        foil.fillRect(0,0,300,430);foil.restore();
        p.save();p.shadowColor='#080000ec';p.shadowOffsetY=3.1;p.shadowOffsetX=1;p.shadowBlur=2.1;
        p.drawImage(c,0,0,300,430);p.restore();
        p.globalAlpha=.27;p.drawImage(c,0,-.52,300,430);p.globalAlpha=1;
      }
      function diamond(p,x,y,r){
        p.beginPath();p.moveTo(x-r,y);p.lineTo(x,y-r*1.53);p.lineTo(x+r,y);p.lineTo(x,y+r*1.53);p.closePath();p.fill();
      }
      // Copperplate-style botanical vignettes. Draw the vein and hatch
      // lines in local leaf coordinates so each follows the growing stem.
      function botanical(p){
        p.save();p.translate(150,185);
        function leaf(x,y,angle,h,w){
          p.save();p.translate(x,y);p.rotate(angle);
          p.lineWidth=1.04;
          p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-w*.86,-.25*h,-w*.94,-.57*h,0,-h);p.bezierCurveTo(w,-.6*h,w*.58,-.16*h,0,0);p.stroke();
          p.lineWidth=.6;p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(-w*.15,-.4*h,0,-h);p.stroke();
          p.lineWidth=.35;
          for(let j=1;j<18;j++){
            const t=j/20,off=Math.sin(t*PI)*w;
            for(const sign of [-1,1]){
              const x=-off*.07,y=-t*h;
              p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+sign*.29*off,y-2,x+sign*.50*off,y-(.08+.07*t)*h);p.stroke();
            }
          }
          p.restore();
        }
        function bloom(x,y,r,n,angle){
          p.save();p.translate(x,y);p.rotate(angle);
          for(let i=0;i<n;i++){
            p.rotate(2*PI/n);p.lineWidth=.96;
            p.beginPath();p.moveTo(-2,-4);
            p.bezierCurveTo(-.12*r,-r*.55,-r*.68,-.68*r,-.14*r,-r*.98);
            p.bezierCurveTo(.36*r,-r*.86,.31*r,-.48*r,2,-4);p.stroke();
            p.lineWidth=.32;
            for(let j=-4;j<=4;j++){p.beginPath();p.moveTo(j*.53,-4);p.quadraticCurveTo(j*1.05,-r*.42,j*.047*r-.07*r,-r*(.58+random()*.29));p.stroke()}
          }
          p.lineWidth=.7;circle(p,0,0,4.2);
          for(let j=0;j<12;j++){p.rotate(PI/6);line(p,0,-3,0,-9);circle(p,0,-9,.7)}
          p.restore();
        }
        function rose(x,y,r){
          p.save();p.translate(x,y);
          for(let i=0;i<6;i++){
            p.rotate(1.7);const n=i+3,rad=(.085+.15*i)*r;
            for(let j=0;j<n;j++){
              p.rotate(2*PI/n);
              const w=rad*Math.sin(PI/n);
              p.lineWidth=.95;
              p.beginPath();p.moveTo(-w,-rad*.85);p.bezierCurveTo(-1.5*w,-rad*1.05,-.4*w,-rad-9,0,-rad-7);p.bezierCurveTo(.8*w,-rad-11,1.26*w,-rad,.82*w,-rad*.83);p.stroke();
              p.lineWidth=.34;
              for(let k=-4;k<5;k++)line(p,w*k/6,-rad-3+random()*2,w*(k-1)/7,-rad+2);
            }
          }
          p.restore();
        }
        p.lineCap='round';p.lineJoin='round';p.lineWidth=1.15;
        if(id===1){
          p.stroke(new Path2D('M-29 91 Q6 45 -1 1 Q-6 -26 23 -56 M-9 59 Q21 17 51 18 M0 20 Q-10 -4 -42 -20 M9 -39 Q-9 -44 -18 -60'));
          leaf(-12,63,-1.06,72,19);leaf(-6,49,1.39,58,18);leaf(21,27,.73,71,16);leaf(-12,2,-1.37,63,18);
          leaf(7,-35,.04,52,13);leaf(10,-36,1.36,62,15);leaf(-28,-13,-.45,47,10);
          bloom(35,-62,32,6,.45);bloom(-15,-70,16,5,-.4);bloom(-49,-24,31,6,.25);bloom(57,18,24,5,.3);
        }else if(id===2){
          p.stroke(new Path2D('M-18 97 Q2 41 -3 8 Q-9 -39 7 -85 M-5 60 Q-40 20 -65 23 M-5 44 Q36 1 61 -37 M-3 15 Q-41 -9 -43 -52 M-2 0 Q28 -19 29 -52'));
          for(const [x,y,angle,h] of [[-3,8,.08,84],[-4,53,-1.09,65],[-39,33,-.74,46],[-4,44,.68,96],[-2,5,-.68,65],[18,21,1.17,64],[19,-13,.48,64]]){
            for(let i=1;i<=13;i++){
              const u=i/14,a=x+Math.sin(angle)*h*u,b=y-Math.cos(angle)*h*u;
              for(const dir of [-1,1]){const k=(1-u*.6)*(19+10*random());p.lineWidth=.6;
                for(let j=0;j<4;j++){const v=angle+dir*(.2+.22*j);line(p,a,b,a+k*Math.sin(v),b-k*Math.cos(v))}
              }
            }
          }
          for(const [x,y] of [[14,35],[35,19],[-21,30],[-30,-20],[10,-20],[24,-38],[-10,56]]){
            p.lineWidth=1.2;circle(p,x,y,6);p.lineWidth=.4;circle(p,x,y,4.9);diamond(p,x-2,y-2,1.2);
          }
        }else{
          p.stroke(new Path2D('M-26 96 Q-28 43 2 7 L13 -5 M-19 57 Q15 23 48 30 M-7 21 Q-22 0 -43 4 M-23 74 Q-44 54 -63 49'));
          leaf(-37,5,-.89,60,21);leaf(-17,11,-1.74,59,15);
          leaf(-20,63,1.67,55,17);leaf(-42,57,-1.18,49,16);leaf(19,33,.74,60,22);leaf(37,30,1.78,44,16);
          rose(12,-45,56);rose(-54,-53,18);
        }
        p.restore();
      }
      paper(cover,false);paper(inside,false);paper(bed,true);
      // A subtle blind-stamped fan, beneath the foil frame.
      for(let j=0;j<46;j++){
        cover.lineWidth=1.05;cover.strokeStyle='#08030143';
        cover.beginPath();cover.ellipse(150,451,58+j*5.2,62+j*5.8,0,3.55,5.87);cover.stroke();
        cover.strokeStyle='#ffdbab10';cover.beginPath();cover.ellipse(150,450,58+j*5.2,62+j*5.8,0,3.55,5.87);cover.stroke();
      }
      const p=foil;p.strokeStyle=p.fillStyle='#fff';
      frame(p,13,.75,0);frame(p,17,1.05,15);
      for(const x of [24,276])for(const y of [24,406])diamond(p,x,y,1.85);
      p.save();p.translate(150,118);
      for(let i=0;i<88;i++){
        p.rotate(PI/44);p.lineWidth=i%4?.44:.87;
        line(p,0,35,0,39+(i%4?2:6)+5*Math.cos(i*PI/11));
      }
      p.lineWidth=.86;circle(p,0,0,32);p.lineWidth=.44;circle(p,0,0,29.8);p.restore();
      p.drawImage(marks.crest,129,95,42,46);
      p.drawImage(marks.name,43,192,214,36);
      typed(p,'Nº 0'+id,13,3,259);
      p.lineWidth=.61;line(p,84,254,112,254);line(p,188,254,216,254);
      diamond(p,150,313,2.4);
      p.drawImage(marks.perfume,91,359,118,14);
      gild(cover);
      const shine=find('.face-gleam');
      shine.style.maskImage='url("'+foil.canvas.toDataURL('image/png')+'")';
      foil.clearRect(0,0,300,430);
      frame(p,15,.8,0);frame(p,20,.48,16);
      p.lineWidth=.96;
      p.beginPath();p.ellipse(150,185,101,132,0,0,2*PI);p.stroke();
      p.beginPath();p.ellipse(150,185,98,129,0,0,2*PI);p.stroke();
      botanical(p);
      typed(p,['Jasmine','Juniper','Damask rose'][id-1],28,.25,359,true);
      diamond(p,150,383,2.4);
      gild(inside);
    }

    let nearBox=!('IntersectionObserver'in window)||location.hash==='#unbox';
    function renderGlass(){
      const still=coffretGlass[current];
      if(!still)return;
      ink.clearRect(0,0,864,960);
      ink.drawImage(still,0,-138);
    }
    function refresh(){
      if(!nearBox||!loaded||!marks)return;
      if(painted!==current){decorate(current,marks);painted=current;rig.classList.add('finished')}
      renderGlass();
    }
    function select(id){
      if(id===current)return;
      current=id;
      const [name,subtitle,description]=info[id-1];
      find('#box-title').innerHTML=name+' <em>'+subtitle+'</em>';
      find('#box-story').textContent=description;
      lastReadout='';refresh();show(Math.max(0,progress),true);
    }
    function activate(){
      if(loaded)return;
      loaded=true;
      Promise.all([house,document.fonts.ready]).then(([print])=>{marks=print;refresh()});
    }
    // Rotate the rigid cover about the left-hand hinge. The bottle first
    // clears the recess along Z, then rises. Its base never clips the step.
    function show(t,force=false){
      const p=clamp(t,0,1);
      if(!force&&Math.abs(progress-p)<.00015)return;
      progress=p;
      const turn=ease(p,.02,.57),swing=ease(p,.12,.665),shift=ease(p,.315,.68);
      const forward=ease(p,.59,.9),lift=ease(p,.705,1),reveal=ease(p,.16,.53);
      const yaw=-25+22*turn+3*lift;
      const zoom=1.085-.14*shift+compact*(1-shift);
      const center=-32+33*turn+118*shift;
      rig.style.setProperty('--view','translate3d('+center+'px,'+(-3+4*turn)+'px,0) scale3d('+zoom+','+zoom+','+zoom+') rotateX(-7deg) rotateY('+yaw+'deg)');
      door.style.transform='rotateY('+(-147*swing)+'deg) translateZ(2.4px)';
      const opening=147*swing+yaw*-1;
      outer.style.filter='brightness('+(1-.46*Math.pow(Math.sin(opening*PI/180),4))+')';
      inner.style.filter='brightness('+(.55+.55*ease(swing,.45,.95))+')';
      gloss.style.setProperty('--shine',(105-110*ease(p,0,.37))+'%');
      gloss.style.opacity=String(1-ease(p,.32,.5));
      interior.style.setProperty('--weight',String(1-lift*.89));
      interior.style.setProperty('--contact',String(1+lift*.28));
      flask.style.transform='translate3d(0,'+(-88*lift)+'px,'+(-65+202*forward)+'px) scale('+(1+.118*lift)+')';
      const shadow=(6+13*forward),cast=(5+24*forward);
      glass.style.filter='brightness('+(.2+.67*reveal+.16*forward)+') drop-shadow('+cast+'px '+(3+17*forward)+'px '+shadow+'px #090300b5)';
      for(const surface of shades)surface.style.filter='brightness('+(.11+.91*reveal)+')';
      base.style.transform='translate('+(5+25*shift)+'px,'+(17-6*shift)+'px) scale('+(1+shift*.16)+',1)';
      const val=Math.round(100*p);
      scrub.value=String(val);scrub.style.setProperty('--travel',val+'%');
      scrub.setAttribute('aria-valuetext',p<.01?'Closed':p>.99?'Bottle raised':val+'% open');
      const action=playing?'Pause':p>=.99?'Close the box':'Open the box';
      if(action!==lastReadout){
        lastReadout=action;
        control.querySelector('span').textContent=action;
        control.querySelector('path').setAttribute('d',playing?'M6 4v12M14 4v12':p>=.99?'M4 10a6.5 6.5 0 1 0 2-4.8L4 7m0-4v4h4':'M5 3.5 16 10 5 16.5Z');
        stage.setAttribute('aria-label',(playing?'Pause':p>=.99?'Close':'Open')+' the '+names[current]+' presentation box');
        hint.style.opacity=String(p>=.99||playing?0:1);
      }
    }
    const shades=interior.querySelectorAll('.front-rim,.inside-left,.inside-right,.inside-crown,.back-pad,.inside-floor,.box-step');
    function readScroll(){
      frame=0;
      if(playing||!distance)return;
      show((scrollY-start)/distance);
    }
    function follow(){
      if(!playing&&distance&&!frame)frame=requestAnimationFrame(readScroll);
    }
    function measure(){
      const w=stage.clientWidth,h=stage.clientHeight;
      const fit=Math.min(w/698,h/577);
      compact=w<550?.13:0;
      stage.style.setProperty('--fit',String(fit));
      const rect=pin.getBoundingClientRect();
      const bounds=stage.getBoundingClientRect();
      const floor=bounds.top-rect.top+h*.5+fit*150;
      table.style.top=floor+'px';table.style.bottom='auto';
      table.style.height=Math.max(h*.31,rect.height-floor)+'px';
      const travel=area.offsetHeight-pin.offsetHeight;
      distance=travel>40&&!reduced.matches?travel*.88:0;
      start=area.getBoundingClientRect().top+scrollY+travel*.025;
      if(distance)readScroll();
      show(progress,true);
    }
    function seek(value){
      if(distance)window.scrollTo({top:start+distance*value,behavior:'instant'});
      show(value);
    }
    function pause(){
      if(!playing)return;
      cancelAnimationFrame(playing);playing=0;show(progress,true);
    }
    function toggle(){
      activate();
      if(playing){pause();return}
      const from=progress,at=performance.now();
      desired=from>=.99?0:1;
      if(reduced.matches){seek(desired);return}
      const duration=Math.max(520,(desired?3250:2120)*Math.abs(desired-from));
      const initial=scrollY,align=distance?start+distance*from:initial;
      const settle=Math.abs(initial-align)>24?370:0;
      function animate(now){
        if(now-at<settle){
          window.scrollTo({top:initial+(align-initial)*ease(now-at,0,settle),behavior:'instant'});
        }else{
          const u=clamp((now-at-settle)/duration,0,1);
          seek(from+(desired-from)*u);
          if(u>=1){pause();return}
        }
        playing=requestAnimationFrame(animate);
      }
      playing=requestAnimationFrame(animate);show(progress,true);
    }
    stage.addEventListener('click',toggle);control.addEventListener('click',toggle);
    scrub.addEventListener('input',()=>{pause();activate();seek(+scrub.value/100)});
    scrub.addEventListener('pointerdown',pause);
    // Native wheel/touch navigation always takes priority over playback.
    window.addEventListener('wheel',pause,{passive:true});
    window.addEventListener('touchmove',pause,{passive:true});
    window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageDown','PageUp','Home','End','Escape'].includes(e.key))pause()});
    window.addEventListener('scroll',follow,{passive:true});
    window.addEventListener('resize',measure);
    reduced.addEventListener?.('change',()=>{pause();measure()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
    if('ResizeObserver'in window){const obs=new ResizeObserver(measure);obs.observe(stage);obs.observe(document.body)}
    select(centre);measure();
    if(location.hash==='#unbox')activate();
    if('IntersectionObserver'in window){
      const near=new IntersectionObserver(([entry])=>{
        nearBox=entry.isIntersecting;
        if(nearBox){activate();refresh()}
      },{rootMargin:'95% 0px'});
      near.observe(area);
    }else activate();
    document.fonts.ready.then(measure);
    return {select,refresh};
  }
  coffret=mountCoffret();
  Promise.all(fronts).then(()=>{
    window.addEventListener('hashchange',followPortrait);
    if(hashes.indexOf(location.hash)>0)followPortrait();
  });

})();
