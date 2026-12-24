// Asset loading. LEAD-OWNED. All loads go through here so progress and sandbox quirks are handled once.
export class Assets{
  constructor(base='./assets/'){ this.base=base; this.cache=new Map(); this.done=0; this.total=0; this.onProgress=null; }
  // -> ImageBitmap | HTMLImageElement (resized to size×size when given)
  image(name,size=0,flipY=false){ const k=name+'|'+size+flipY; if(this.cache.has(k))return this.cache.get(k);
    this.total++; const p=this._img(this.base+name,size,flipY).then(i=>{this.done++;this.onProgress?.(this.done,this.total);return i;}); this.cache.set(k,p); return p; }
  async _img(url,size,flipY){ const o={premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:flipY?'flipY':'from-image'}; if(size){o.resizeWidth=o.resizeHeight=size;o.resizeQuality='high';}
    try{ const r=await fetch(url); if(!r.ok)throw 0; return await createImageBitmap(await r.blob(),o); }
    catch{ const im=new Image(); im.src=url; await im.decode(); try{return await createImageBitmap(im,o);}catch{return im;} } }
  // raw RGBA bytes
  async pixels(name,size){ const im=await this.image(name,size); const w=size||im.width,h=size||im.height,c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,w,h); return x.getImageData(0,0,w,h); }
}
