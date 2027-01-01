import { inflateSync, crc32 } from 'node:zlib';

// Watcher only. Decode a bounded non-interlaced IEM tile, including all
// five PNG scanline filters and packed palette indices with transparency.
export function radarPng(bytes) {
  const file = Buffer.from(bytes);
  const bad = (reason = 'png-structure') => {
    throw Object.assign(Error('Invalid radar PNG'), { reason });
  };
  if (file.subarray(0,8).toString('hex') !== '89504e470d0a1a0a') bad('png-signature');
  let header, palette, alpha, end = false;
  const packets = [];
  for (let i=8; i+12<=file.length;) {
    const n = file.readUInt32BE(i), type = file.toString('ascii',i+4,i+8);
    const part = file.subarray(i+8,i+8+n);
    if (i+12+n>file.length || crc32(file.subarray(i+4,i+8+n)) !== file.readUInt32BE(i+8+n)) bad();
    if (type==='IHDR') header=part;
    if (type==='PLTE') palette=part;
    if (type==='tRNS') alpha=part;
    if (type==='IDAT') packets.push(part);
    if (type==='IEND') { end=true; break; }
    i+=12+n;
  }
  if (!end || header?.length!==13 || header[10] || header[11]) bad();
  if (header[12]) bad('png-interlace');
  const width=header.readUInt32BE(), height=header.readUInt32BE(4), depth=header[8], type=header[9];
  if (!width || !height || width>512 || height>512) bad();
  if (type===3 ? !palette || ![1,2,4,8].includes(depth) : ![2,6].includes(type) || depth!==8) bad('png-format');
  const step=type===3 ? 1 : type===6 ? 4 : 3;
  const stride=Math.ceil(width*step*depth/8), length=height*(stride+1);
  const raw=inflateSync(Buffer.concat(packets),{ maxOutputLength:length });
  if (raw.length!==length) bad();
  const data=new Uint8Array(4*width*height);
  for(let y=0;y<height;y++) {
    const start=y*(stride+1)+1, filter=raw[start-1];
    if (filter>4) bad();
    for(let i=start;i<start+stride;i++) {
      const a=i>=start+step ? raw[i-step] : 0, b=y ? raw[i-stride-1] : 0;
      const c=y && i>=start+step ? raw[i-stride-1-step] : 0;
      const pa=Math.abs(b-c), pb=Math.abs(a-c), pc=Math.abs(a+b-2*c);
      const paeth=pa<=pb && pa<=pc ? a : pb<=pc ? b : c;
      raw[i] += filter===0 ? 0 : filter===1 ? a : filter===2 ? b : filter===3 ? (a+b)>>1 : paeth;
    }
    for(let x=0;x<width;x++) {
      const k=4*(y*width+x), bit=x*depth;
      const index=(raw[start+(bit>>3)] >> (8-depth-(bit%8))) & ((1<<depth)-1);
      const src=type===3 ? palette : raw, p=type===3 ? index*3 : start+x*step;
      if (p+2>=src.length) bad();
      data[k]=src[p]; data[k+1]=src[p+1]; data[k+2]=src[p+2];
      data[k+3]=type===3 ? alpha?.[index] ?? 255 : type===6 ? src[p+3] : 255;
    }
  }
  return {width,height,data};
}
