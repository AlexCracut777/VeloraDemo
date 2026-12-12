const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  // Advect a low-resolution density field behind the product. Two turbulence
  // scales curl the plume and break up the edges as it drifts into the light.
  export function smokeRenderer(c) {
    const w=c.width,h=c.height,brush=c.getContext('2d');
    const ink=brush.createImageData(w,h),pixels=ink.data;
    const field=new Float32Array(256*256);
    let seed=341956;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5;};
    const fade=t=>t*t*(3-2*t);
    for(let k=4;k<=128;k*=2){
      const size=256/k;
      const n=Float32Array.from({length:k*k},random);
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const X=x/size,Y=y/size,i=X|0,j=Y|0,f=fade(X-i),g=fade(Y-j);
        const row=(j%k)*k,next=((j+1)%k)*k;
        const a=n[row+i]*(1-f)+n[row+(i+1)%k]*f;
        const b=n[next+i]*(1-f)+n[next+(i+1)%k]*f;
        field[y*256+x]+=(a+(b-a)*g)*Math.pow(4/k,.81);
      }
    }
    function noise(x,y) {
      x+=4096;y+=4096;
      const i=x|0,j=y|0,f=x-i,g=y-j;
      const a=i&255,b=(i+1)&255,r=(j&255)*256,s=((j+1)&255)*256;
      const u=field[r+a]+(field[r+b]-field[r+a])*f;
      const v=field[s+a]+(field[s+b]-field[s+a])*f;
      return u+(v-u)*g;
    }
    const bell=x=>1/(1+x*x);
    // Sample the ingredients' actual flight paths at two points across each
    // horizontal slice of smoke. Store a little momentum in each slice so a
    // new selection can steer an existing curl without restarting the plume.
    const left=new Float32Array(h),right=new Float32Array(h);
    const forceL=new Float32Array(h),forceR=new Float32Array(h);
    // Cache horizontal weights for the current layout. On a narrow screen
    // decelerate near the left edge and concentrate the compressed wisp.
    const blend=new Float32Array(w),travel=new Float32Array(w),pile=new Float32Array(w);
    let last=0,moving=false,layout;
    function columns(mobile,mx,extent){
      for(let x=0;x<w;x++){
        blend[x]=fade(clamp(.5+(x/w-mx)/extent*1.36,0,1));
        travel[x]=mobile?Math.min(1,2*x/w):1;
        pile[x]=mobile?1.8*clamp(1.3-2.6*x/w,0,1):0;
      }
      layout=mobile;
    }
    function flow(gust,now,mobile,mx,extent){
      const elapsed=(now-last)/1000;
      last=now;
      if(elapsed>.8||!gust){
        if(moving){left.fill(0);right.fill(0);moving=false}
        if(!gust)return;
      }
      const age=(now-gust.start)/1000;
      if(age>=gust.end&&!moving)return;
      forceL.fill(0);forceR.fill(0);
      const reach=mobile?.26:.15;
      for(const {path,delay,period,weight} of gust.flights){
        const p=(age-delay)/period;
        if(p<0||p>=1)continue;
        const steps=path.length/3-1,f=p*steps,i=Math.floor(f)*3,a=f%1;
        const dx=path[i+3]-path[i];
        const x=path[i]+dx*a,y=path[i+1]+(path[i+4]-path[i+1])*a;
        const opacity=path[i+2]+(path[i+5]-path[i+2])*a;
        // Faster petals carry a stronger gust. The pressure reaches the
        // rising strands just ahead of the visible ingredients.
        const push=weight*opacity*clamp(-dx*steps/period*(mobile?3.8:7),0,1.5);
        const offset=(x-mx)/reach-.24;
        const l=push*bell(offset+.27*extent/reach),r=push*bell(offset-.25*extent/reach);
        const radius=mobile?.119:.164;
        for(let j=0;j<h;j++){
          const local=bell((j/h-y)/radius);
          forceL[j]+=l*local;forceR[j]+=r*local;
        }
      }
      const dt=clamp(elapsed,0,.15);
      const attack=1-Math.exp(-dt/.29),release=1-Math.exp(-dt/.76);
      moving=false;
      for(let j=0;j<h;j++){
        const l=forceL[j]/(1.34+forceL[j]),r=forceR[j]/(1.34+forceR[j]);
        left[j]+=(l-left[j])*(l>left[j]?attack:release);
        right[j]+=(r-right[j])*(r>right[j]?attack:release);
        if(left[j]+right[j]>.001)moving=true;
      }
      if(!moving){left.fill(0);right.fill(0)}
    }
    return function drawSmoke(t,mobile=false,gust=null,now=0) {
      t%=2400;
      const mx=mobile?.5:.694;
      const extent=mobile?.88:.51;
      const bottom=mobile?.824:.80;
      if(layout!==mobile)columns(mobile,mx,extent);
      flow(gust,now,mobile,mx,extent);
      for(let y=0;y<h;y++){
        const alt=(bottom-y/h)/(mobile?.59:.70);
        if(alt<0||alt>1){pixels.fill(0,y*w*4,(y+1)*w*4);continue;}
        const strength=Math.min(1,alt*13)*Math.pow(1-alt,.83);
        const crossWind=alt*.105+.021*Math.sin(6*alt-t*.47);
        // Keep the source at the plinth. The free ends travel further and
        // roll back in small waves as the pressure drops.
        const lift=moving?fade(Math.min(1,alt*1.72)):0;
        const bend=lift*((mobile?.26:.41)+.057*Math.sin(13*alt-2.8*t));
        const curl=lift*6*Math.sin(16*alt-t*3.1);
        for(let x=0;x<w;x++){
          const idx=4*(y*w+x);
          const base=(x/w-mx)/extent;
          const wind=moving?left[y]+(right[y]-left[y])*blend[x]:0;
          // Backtrace through the gust before sampling the turbulence so
          // fine detail advects with the smoke instead of sliding across it.
          const u=base+bend*wind*travel[x];
          if(Math.abs(u)>.77){pixels[idx+3]=0;continue;}
          const a=u*174-t*3,b=alt*165-t*14+wind*curl;
          const nx=noise(a+24,b+10);
          const ny=noise(a+136,b+76);
          const d=noise(a*1.52+28*nx+t*4,b*1.37+32*ny);
          const e=noise(a*2.7+35*ny-22*d,b*2.5+30*nx-t*3);
          const warp=(nx*.21+d*.098+e*.028)*(.56+alt);
          const lane=u+warp+crossWind;
          const v=lane+.276+.065*Math.sin(10*alt-t*.68+1.5*ny);
          const z=lane-.253-.092*Math.sin(alt*8.6-t*.51+1.9*nx);
          const width=.018+.108*alt;
          const stream=(bell(v/width)+.66*bell(z/width))*.67
              +.56*bell((v+.04+nx*.053)/(.007+alt*.026))
              +.44*bell((z-.024+ny*.079)/(.008+alt*.028));
          const floor=bell((alt-.104-.119*(d+ny))/.1)*bell(u/.48)*.24;
          const density=(stream+floor)*clamp(.65+d*.98+e*.38+ny*.45,.09,1.3);
          const edgeFade=clamp((.77-Math.abs(u))*5,0,1);
          pixels[idx]=254;pixels[idx+1]=227;pixels[idx+2]=197;
          const light=moving?(1+.64*wind*lift)*(1+pile[x]*bend*wind):1;
          pixels[idx+3]=Math.min(96*light,density*strength*edgeFade*103*light);
        }
      }
      brush.putImageData(ink,0,0);
    };
  }

// Importing this module on the main thread only exposes the renderer.
if(typeof document==='undefined'){
  let draw, timer, start, active=false, compact=false, gust=null;
  function paint(){
    timer=0;
    if(!draw||!active)return;
    const now=performance.now();
    draw((now-start)/1000+3.1,compact,gust,performance.timeOrigin+now);
    timer=setTimeout(paint,Math.max(12,(compact?65:50)-(performance.now()-now)));
  }
  self.onmessage=({data})=>{
    if(data.canvas){
      draw=smokeRenderer(data.canvas);
      start=performance.now();
    }
    active=data.active;compact=data.compact;gust=data.gust;
    if(!active){clearTimeout(timer);timer=0}
    else if(!timer)paint();
  };
  self.postMessage('ready');
}
