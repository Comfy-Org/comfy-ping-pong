// Paired brushed-steel pedal bins at the island pier, from 0:50 and 1:00.
import { prop, span, column } from './kit.mjs';

const output=process.argv[2] ?? 'public/assets/office';
const bin=prop('kitchen_pedal_bin',{steel:{roughness:.32,metalness:.39}});
const outline=[];
for(const [cx,cz,start] of [[.112,.080,0],[-.112,.080,90],[-.112,-.080,180],[.112,-.080,270]]){
  for(let i=0;i<=8;i++){
    const a=(start+i*90/8)*Math.PI/180;
    outline.push([cx+.068*Math.cos(a),cz+.068*Math.sin(a)]);
  }
}
bin.add('satin','#393b3b',column(outline,.0,.040,.002,2));
bin.add('steel','#c8c8bf',column(outline,.033,.658,.004,2),{crease:53});
bin.add('satin','#434443',column(outline,.649,.666,.002,2));
bin.add('steel','#cecec5',column(outline,.666,.682,.005,2),{crease:53});
bin.add('satin','#3d3e3c',span([-.102,.679,-.147],[.102,.694,-.125],.004));
bin.add('steel','#aeafa8',span([-.052,.023,.116],[.052,.041,.181],.007));
await bin.save(output+'/kitchen_pedal_bin.glb');
