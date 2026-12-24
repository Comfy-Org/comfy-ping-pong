import * as THREE from 'three';

// The two square wells framing the Griffon canopy share the trunk centres.
export const griffonTrees = [[-131.1,-95.2,'ficus'], [-122.3,-95.0,'ficus']];

// The waterfront restaurant frontage in the 2024 E. Rosen photograph.
// Estimated centres inside the dining apron, behind OSM footway 669627685.
export const hotelTrees=[[-242,-154.2],[-253,-154.6],[-265,-154.8],[-273.8,-154.9]];

// SF Public Works street tree inventory (tkzw-k3nq), projected into game metres.
// Curb positions are surveyed. Crown dimensions are estimates from the SFMTA
// photograph looking southeast through the Steuart and Mission intersection.
export const steuartStreetTrees = [
  ...hotelTrees.map(([x,z])=>[x,z,'pohutukawa']),
  // 100 Steuart, trees 1–17, and the near corners at 70 and 99 Steuart.
  ...[[-193.6,-80.7],[-183.9,-80.9],[-174.3,-80.6],[-165.5,-80.5],
    [-155.3,-80.1],[-147.2,-80.5],[-138.5,-80.1],[-129.4,-79.8],
    [-118,-79.4],[-108.4,-80.6],[-101.3,-80.1],[-92.4,-79],[-83.6,-79],
    [-74.2,-78.7],[-65.5,-78.3],[-58.9,-78.1],[-50.5,-77.6],
    [-238.5,-82.2],[-231.4,-81.9],[-241.5,-100.8],[-235.2,-100.4],
    // The perpendicular row across Mission frames the right side of the view.
    [-206.4,-71.8],[-207.6,-63.5],[-207.4,-47],[-206.9,-38.5],
    [-207.5,-33.4],[-207.1,-24.9],[-208.4,-7.6],[-208.4,-1.3]]
    .map(([x,z])=>[x,z,'londonPlane']),
  // 1 Mission, trees 1–6, and the return at 113 Steuart.
  ...[[-207,-108.6],[-206.3,-113.5],[-206.4,-118.6],[-206.2,-124.5],
    [-206.5,-129.8],[-206.1,-135.6],[-195.1,-101.7]]
    .map(([x,z])=>[x,z,'pohutukawa']),
];

// Append to the street's shared branch and leaf instances. Planes have an open
// crown with rising leaders. Pohutukawa branch lower into a dense, wider skirt.
export function addSteuartStreetTree(x,z,kind,random,wood,leaves,colors,limb) {
  const plane=kind==='londonPlane';
  const height=plane ? 8.9+random()*2.4 : 5.9+random()*1.1;
  const spread=plane ? 2.6+random()*.95 : 2.35+random()*.55;
  const foot=new THREE.Vector3(x,0,z);
  const fork=new THREE.Vector3(x+(random()-.5)*.4,height*(plane?.36:.31),z+(random()-.5)*.38);
  limb(wood,foot,fork,plane?.22:.19);
  const phase=random()*Math.PI*2, arms=plane?6:7;
  for(let arm=0;arm<arms;arm++){
    const angle=phase+arm*2.4+(random()-.5)*.45;
    const rise=.55+random()*.15;
    const reach=spread*(.28+random()*.34);
    const elbow=new THREE.Vector3(fork.x+reach*Math.cos(angle),height*rise,fork.z+reach*Math.sin(angle));
    limb(wood,fork,elbow,plane?.115:.10);
    for(const side of [-1,1]){
      const yaw=angle+side*(.19+random()*.48);
      const radius=spread*(.60+random()*.50);
      const tip=new THREE.Vector3(x+radius*Math.cos(yaw),height*(.74+random()*.22),z+radius*Math.sin(yaw));
      const twig=elbow.clone().lerp(tip,.55);
      twig.x+=Math.sin(yaw)*(.18+random()*.23);
      twig.z-=Math.cos(yaw)*.25;
      limb(wood,elbow,twig,plane?.075:.061);
      limb(wood,twig,tip,plane?.049:.037);
      const lowTip=twig.clone().add(new THREE.Vector3(Math.cos(yaw+side)*1.3,
        plane?.68:.32,Math.sin(yaw+side)*1.3));
      limb(wood,twig,lowTip,.030);
      const sprays=plane?5:8;
      for(let i=0;i<sprays;i++){
        const t=.44+.69*random();
        const center=i===0 ? lowTip.clone() : elbow.clone().lerp(tip,t);
        center.x+=(random()-.5)*1.8;
        center.z+=(random()-.5)*1.8;
        center.y+=(random()-.42)*(plane?2.05:1.1);
        const size=(plane?1.65:2.18)+random()*.93;
        const orientation=new THREE.Quaternion().setFromEuler(
          new THREE.Euler(.25+random(),yaw+i*2.4,(random()-.5)*.9,'YXZ'));
        leaves.push(new THREE.Matrix4().compose(center,orientation,new THREE.Vector3(size,size*(plane?.91:.77),1)));
        const lightness=(plane?.36:.21)+.13*t+.12*random();
        colors.push(new THREE.Color().setHSL(plane?.225:.30,plane?.34:.24,lightness,THREE.SRGBColorSpace));
      }
    }
  }
}
