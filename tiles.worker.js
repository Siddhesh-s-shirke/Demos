importScripts('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
self.onmessage = async ({data}) => {
 const {bitmap,tileSize=256,quality=.92}=data;
 try{
  const zip=new JSZip(),w=bitmap.width,h=bitmap.height,max=Math.max(w,h),levels=Math.ceil(Math.log2(max))+1;
  const dzi=`<?xml version="1.0" encoding="UTF-8"?><Image TileSize="${tileSize}" Overlap="0" Format="jpg" xmlns="http://schemas.microsoft.com/deepzoom/2008"><Size Width="${w}" Height="${h}"/></Image>`;
  zip.file('reconstruction.dzi',dzi); const root=zip.folder('reconstruction_files');
  for(let level=0;level<levels;level++){
   const factor=2**(levels-1-level),lw=Math.max(1,Math.ceil(w/factor)),lh=Math.max(1,Math.ceil(h/factor));
   const cols=Math.ceil(lw/tileSize),rows=Math.ceil(lh/tileSize),folder=root.folder(String(level));
   const c=new OffscreenCanvas(lw,lh),ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0,lw,lh);
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const tw=Math.min(tileSize,lw-x*tileSize),th=Math.min(tileSize,lh-y*tileSize);
    const tile=new OffscreenCanvas(tw,th);tile.getContext('2d').drawImage(c,x*tileSize,y*tileSize,tw,th,0,0,tw,th);
    const blob=await tile.convertToBlob({type:'image/jpeg',quality});folder.file(`${x}_${y}.jpg`,blob);
   }
   self.postMessage({type:'progress',percent:Math.round((level+1)/levels*85),level,total:levels});
  }
  const out=await zip.generateAsync({type:'blob',compression:'STORE'},m=>self.postMessage({type:'progress',percent:85+Math.round(m.percent*.15)}));
  self.postMessage({type:'done',blob:out,width:w,height:h,levels}); bitmap.close();
 }catch(e){self.postMessage({type:'error',error:e.message});try{bitmap.close()}catch{}}
};
