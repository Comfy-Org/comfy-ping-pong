// The pale counter rounds both ends in the 0:50 and 0:59 views.
// Keep the original footprint and surface height used by collision and serving.
import { prop, roundRect, column } from './kit.mjs';

const island=prop('kitchen_island',{oakSkin:{roughness:.59}});
function layer(length,depth,radius,z,lo,hi,finish,tint,bevel) {
  const outline=roundRect(-length/2,z-depth/2,length/2,z+depth/2,radius,14);
  island.add(finish,tint,column(outline,lo,hi,bevel,3));
}
layer(2.42,.74,.36,-.047,0,.072,'matte','#80745e',.005);
layer(2.50,.82,.40,-.047,.068,.879,'oakSkin','#fff5e3',.004);
layer(2.54,.89,.435,-.023,.872,.885,'matte','#a59882',.003);
layer(2.60,1,.49,0,.882,.92,'satin','#eeeae0',.011);
await island.save(process.argv[2] ?? 'public/assets/office/kitchen_island.glb',{size:[2.60,.92,1]});
