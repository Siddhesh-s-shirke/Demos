// Tile compositor: selects the locally sharpest valid source sample. No pixels are invented.
self.onmessage = async ({data}) => {
  const {id, inputs, width, height} = data;
  try {
    const samples=[];
    for (const item of inputs) {
      const c=new OffscreenCanvas(width,height),ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(item.bitmap,0,0); item.bitmap.close();
      samples.push({data:ctx.getImageData(0,0,width,height).data,sharpness:item.sharpness,source:item.source});
    }
    const rgba=new Uint8ClampedArray(width*height*4), contribution=new Uint8Array(width*height);
    // Sharpness score uses a 4-neighbour luminance Laplacian on each source tile.
    for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
      const p=y*width+x;let best=-1,bestScore=-1,bestSource=0,bestSample=null;
      for(const s of samples){const d=s.data,i=p*4;if(d[i+3]<128)continue;
        const lum=q=>.299*s.data[q*4]+.587*s.data[q*4+1]+.114*s.data[q*4+2];
        const lap=Math.abs(lum(p-1)+lum(p+1)+lum(p-width)+lum(p+width)-4*lum(p));
        const score=(lap+0.01)*Math.sqrt(s.sharpness);
        if(score>bestScore){bestScore=score;best=i;bestSource=s.source;bestSample=s;}
      }
      if(best>=0){const o=p*4;rgba[o]=bestSample.data[best];rgba[o+1]=bestSample.data[best+1];rgba[o+2]=bestSample.data[best+2];rgba[o+3]=255;contribution[p]=bestSource;}
    }
    // Copy border pixels from the first valid source to avoid an artificial transparent one-pixel frame.
    for(let p=0;p<width*height;p++)if(!contribution[p])for(const s of samples){const i=p*4;if(s.data[i+3]>=128){rgba.set(s.data.subarray(i,i+4),i);contribution[p]=s.source;break;}}
    self.postMessage({id,rgba,contribution},[rgba.buffer,contribution.buffer]);
  } catch(e) { self.postMessage({id,error:e.message}); }
};
