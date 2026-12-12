const PI=Math.PI;
function makeLabel(id,config,print,plate){
  const {w,h}=config,green=id===2,S=4;
  const c=plate((w+10)*S,(h+10)*S),p=c.getContext('2d',{willReadFrequently:true});
  p.translate(c.width/2,c.height/2);p.scale(S,S);
  function ramp(x,y,X,Y,stops){
    const g=p.createLinearGradient(x,y,X,Y);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
  }
  const foil=ramp(-w/2,-h/2,w/2,h/2,green?
    ['#b17530','#f4c679','#ffeaac','#ca9543','#ffefbc','#d99c44','#f4cc83']:
    ['#823c24','#cc8661','#f5c29d','#b7764e','#ffdab5','#a35735','#d08a60']);
  const stock=ramp(0,-h/2,0,h/2,green?['#0b342c','#05241e','#041e1a']:['#fff2dc','#fff0d9','#f7dfc7']);
  function shape(d,fill,line,lw){
    const a=w/2-d,b=h/2-d;
    p.beginPath();
    if(green){
      const cut=15-.46*d;
      p.moveTo(-a+cut,-b);p.lineTo(a-cut,-b);p.lineTo(a,-b+cut);p.lineTo(a,b-cut);
      p.lineTo(a-cut,b);p.lineTo(cut-a,b);p.lineTo(-a,b-cut);p.lineTo(-a,cut-b);p.closePath();
    }else p.ellipse(0,0,a,b,0,0,Math.PI*2);
    if(fill){p.fillStyle=fill;p.fill()}
    if(line){p.lineWidth=lw;p.strokeStyle=line;p.stroke()}
  }
  p.save();p.shadowColor='#210a0190';p.shadowOffsetY=1.5*S;p.shadowBlur=1.5*S;
  shape(0,'#4e290c');p.restore();
  shape(.35,foil,'#4c250c',.48);
  shape(1.05,null,'#fff2c6',.55);
  shape(3.2,stock,'#72431e',.5);
  shape(6.6,null,foil,.85);
  shape(9,null,foil,.32);
  if(green){
    p.strokeStyle=foil;p.lineWidth=.6;
    for(const side of [-1,1]){
      p.beginPath();p.moveTo(side*116,-24);p.lineTo(side*116,24);p.stroke();
      p.save();p.translate(side*116,0);p.rotate(PI/4);p.fillStyle=foil;p.fillRect(-2,-2,4,4);p.restore();
    }
  }
  const ink=green?'#ffe9b0':'#3e1316';
  function stamp(mask,width,height,centerY,color){
    const layer=plate(c.width,c.height),l=layer.getContext('2d');
    l.translate(c.width/2,c.height/2);l.scale(S,S);
    l.drawImage(mask,-width/2,centerY-height/2,width,height);
    l.globalCompositeOperation='source-in';l.fillStyle=color;l.fillRect(-w/2,-h/2,w,h);
    p.save();p.setTransform(1,0,0,1,0,0);
    p.shadowColor=green?'#000a':'#88481a55';p.shadowOffsetY=.42*S;p.shadowBlur=.25*S;
    p.drawImage(layer,0,0);p.restore();
  }
  stamp(print.crest,green?35:36,green?38:40,green?-36:-40,foil);
  stamp(print.name,green?207:195,green?35.6:34,0,green?foil:ink);
  p.fillStyle=ink;p.textAlign='center';p.font='bold 10px sans-serif';p.letterSpacing='2.3px';
  p.fillText('N° 0'+id,1.15,33);
  stamp(print.perfume,green?113:109,green?12:11.5,green?48:49,ink);
  p.strokeStyle=foil;p.lineWidth=.72;
  for(const d of [-1,1]){p.beginPath();p.moveTo(26*d,29);p.lineTo((green?55:48)*d,29);p.stroke()}
  const img=p.getImageData(0,0,c.width,c.height);
  let seed=3391;
  for(let i=0;i<img.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*8;
    for(let d=0;d<3;d++)img.data[i+d]+=grain;
  }
  p.putImageData(img,0,0);
  // Mip level for the 2x product canvas.
  const mip=plate(c.width/2,c.height/2),q=mip.getContext('2d',{willReadFrequently:true});
  q.imageSmoothingQuality='high';q.drawImage(c,0,0,mip.width,mip.height);
  return q.getImageData(0,0,mip.width,mip.height);
}
// Inverse projection of the curved print. A lookup table records the
// longitude, height, paper shading and highlight of each visible sample.
export function project(id,config,print,plate){
  const pitch=5.5*PI/180, ca=Math.cos(pitch), sa=Math.sin(pitch);
  const {r,cy}=config,tex=makeLabel(id,config,print,plate);
  const W=Math.ceil(4*r),H=tex.height+56,startY=cy-tex.height/4-3;
  const U=new Float32Array(W*H),V=new Float32Array(W*H),shade=new Float32Array(W*H),gloss=new Float32Array(W*H);
  const bell=x=>Math.exp(-x*x);
  for(let j=0;j<H;j++)for(let i=0;i<W/2;i++){
    const n=j*W+i,x=(i+.5-W/2)/2,y=startY+(j+.5)/2;
    let radius=r,v=y-cy;
    for(let k=0;k<3;k++){
      v=(y-cy-sa*Math.sqrt(Math.max(0,radius*radius-x*x)))/ca;
      if(id===3){
        const z=(717.12-cy-v*ca)/(54*ca);
        radius=197.2-5.06*(z-3.38)**2;
      }
    }
    const col=x/radius,mirror=j*W+W-1-i;
    if(Math.abs(col)>=1||Math.abs(v)>tex.height/4-1){U[n]=U[mirror]=1e6;continue}
    const angle=Math.asin(col),f=Math.cos(angle);
    U[n]=angle*r*2+tex.width*.5-.5;V[n]=v*2+tex.height*.5-.5;
    shade[n]=(.43+.56*Math.pow(f,.68))*(1-.095*bell((v-79)/38));
    U[mirror]=-angle*r*2+tex.width*.5-.5;
    V[mirror]=V[n];shade[mirror]=shade[n];
    gloss[n]=(.095*bell((angle+.54)/.211)+.051*bell((angle-.47)/.161)+.028*bell((angle+.78)/.037))*f;
    gloss[mirror]=(.095*bell((.54-angle)/.211)+.051*bell((angle+.47)/.161)+.028*bell((.78-angle)/.037))*f;
  }
  return {r,tex,W,H,startY,U,V,shade,gloss};
}
if(typeof document==='undefined'){
  self.onmessage=({data:{editions,masks}})=>{
    for(const id of [2,3]){
      const map=project(id,editions[id],masks,(w,h)=>new OffscreenCanvas(w,h));
      const {U,V,shade,gloss,tex}=map;
      self.postMessage({id,map},[U.buffer,V.buffer,shade.buffer,gloss.buffer,tex.data.buffer]);
    }
    Object.values(masks).forEach(mask=>mask.close());
  };
}
