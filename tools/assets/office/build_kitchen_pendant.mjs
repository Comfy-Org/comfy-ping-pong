// White cylindrical shades above the island in the 0:50 and 1:02 frames.
// Origin at the lens and cord up to the existing 3.20 m kitchen ceiling.
import { prop, lathe, cyl } from './kit.mjs';
const lamp=prop('pendant_cylinder',{satin:{roughness:.5,emissive:'#605d56',emissiveIntensity:.6},glow:{emissive:'#fff2da',emissiveIntensity:1.2}});
lamp.add('satin','#e1ded7',lathe([[.075,0],[.084,.004],[.085,.014],[.085,.236],
  [.082,.244],[.065,.247],[.008,.247]],32));
lamp.add('matte','#8b8980',lathe([[.068,.016],[.072,.008],[.075,0],[.076,.007]],32));
lamp.add('glow','#fff8e7',cyl(.071,.005,32).translate(0,.008,0));
lamp.add('satin','#b5b2a9',cyl(.007,.322,8).translate(0,.246,0));
lamp.add('satin','#d9d5cd',cyl(.061,.034,24).translate(0,.566,0));
await lamp.save(process.argv[2] ?? 'public/assets/office/pendant_cylinder.glb',{size:[.17,.60,.17]});
