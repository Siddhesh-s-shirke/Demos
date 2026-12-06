self.onmessage = async ({data}) => {
  const {id, bitmap} = data;
  try {
    const w = bitmap.width, h = bitmap.height;
    const scale = Math.min(1, 1200 / Math.max(w,h));
    const c = new OffscreenCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
    const ctx = c.getContext('2d',{willReadFrequently:true}); ctx.drawImage(bitmap,0,0,c.width,c.height);
    const d = ctx.getImageData(0,0,c.width,c.height).data;
    let sum=0,sum2=0,n=0;
    const gray = new Float32Array(c.width*c.height);
    for(let i=0,j=0;i<d.length;i+=4,j++){const g=.299*d[i]+.587*d[i+1]+.114*d[i+2];gray[j]=g;sum+=g;sum2+=g*g;n++;}
    let lap=0,lap2=0,count=0;
    for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){const i=y*c.width+x;const v=gray[i-1]+gray[i+1]+gray[i-c.width]+gray[i+c.width]-4*gray[i];lap+=v;lap2+=v*v;count++;}
    const sharpness=count?lap2/count-(lap/count)**2:0;
    self.postMessage({id,ok:true,width:w,height:h,sharpness,mean:sum/n,variance:sum2/n-(sum/n)**2});
    bitmap.close();
  } catch(e){ self.postMessage({id,ok:false,error:e.message}); try{bitmap.close()}catch{}}
};
