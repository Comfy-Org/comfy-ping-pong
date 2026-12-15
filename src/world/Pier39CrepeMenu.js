import * as THREE from 'three';

export function buildCrepeMenu(parent,f,{iron,wood,cream,steel},counterEnv){
  // Redrawn from the café photographs. Prices represent the photographed menu.
  const menuWidth=3.30, menuHeight=1.485, menuX=5.04, menuY=2.48;
  f.box(iron,menuX-menuWidth/2-.024,menuX+menuWidth/2+.024,
    menuY-menuHeight/2-.024,menuY+menuHeight/2+.024,-4.98,-4.88);
  const menuMap=new THREE.TextureLoader().load(new URL('./textures/pier-39-crepe-menu.svg',import.meta.url).href);
  menuMap.colorSpace=THREE.SRGBColorSpace;menuMap.anisotropy=4;
  const menu=new THREE.Mesh(new THREE.PlaneGeometry(menuWidth*1312/1280,menuHeight*606/576),
    new THREE.MeshStandardMaterial({map:menuMap,emissiveMap:menuMap,emissive:0xffffff,emissiveIntensity:.28,roughness:.42,alphaTest:.32}));
  menu.name='Crêpe Café ordering menu';
  menu.position.fromArray(f.point(menuX,menuY+9*menuHeight/576,-4.868));
  menu.rotation.y=-Math.atan2(f.tz,f.tx);
  parent.add(menu);

  // A mirror above the photographed board catches its reversed image. Project
  // the view ray onto the actual menu, so the image follows a moving player.
  const mirrorMaterial=new THREE.MeshStandardMaterial({
    color:'#c7c1aa',envMap:counterEnv,metalness:.90,roughness:.15,envMapIntensity:1.12
  });
  mirrorMaterial.onBeforeCompile=shader=>{
    shader.uniforms.boardMap={value:menuMap};
    shader.uniforms.boardOrigin={value:menu.position};
    shader.uniforms.boardAxis={value:new THREE.Vector2(f.tx,f.tz)};
    shader.uniforms.boardSize={value:new THREE.Vector2(menu.geometry.parameters.width,menu.geometry.parameters.height)};
    shader.vertexShader='varying vec3 mirrorWorld;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nmirrorWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`varying vec3 mirrorWorld;
      uniform sampler2D boardMap;
      uniform vec3 boardOrigin;
      uniform vec2 boardAxis;
      uniform vec2 boardSize;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 direction=reflect(normalize(mirrorWorld-cameraPosition),vec3(0.,1.,0.));
        vec2 boardNormal=vec2(-boardAxis.y,boardAxis.x);
        float facing=dot(direction.xz,boardNormal);
        if(facing < -.001){
          float distanceToBoard=dot(boardOrigin.xz-mirrorWorld.xz,boardNormal)/facing;
          vec3 hit=mirrorWorld+distanceToBoard*direction-boardOrigin;
          vec2 boardUv=.5+vec2(dot(hit.xz,boardAxis),hit.y)/boardSize;
          if(distanceToBoard>0. && all(greaterThanEqual(boardUv,vec2(0.))) && all(lessThanEqual(boardUv,vec2(1.)))){
            vec4 boardColor=texture2D(boardMap,boardUv);
            outgoingLight=mix(outgoingLight,boardColor.rgb*vec3(.86,.83,.76),.87*boardColor.a);
          }
        }
        #include <opaque_fragment>`);
  };
  const left=menuX-menuWidth/2-.28,right=menuX+menuWidth/2+.28,back=-4.98,front=-3.26;
  const mirror=new THREE.Mesh(new THREE.PlaneGeometry(right-left,front-back),mirrorMaterial);
  mirror.name='Crêpe Café mirror above menu';
  mirror.position.fromArray(f.point(menuX,3.374,(front+back)/2));
  mirror.rotation.y=menu.rotation.y;mirror.rotateX(Math.PI/2);
  parent.add(mirror);
  f.box(wood,left,right,3.342,3.389,front,front+.043);
  f.box(wood,left,right,3.342,3.389,back-.01,back+.028);
  for(const x of [left,right])f.box(wood,x-.019,x+.019,3.345,3.389,back,front);

  // Cream return grille inset into the near left side of the mirror.
  const x=menuX-.98,z=front-.48;
  f.box(cream,x-.28,x+.28,3.306,3.372,z-.35,z+.35);
  f.box(iron,x-.248,x+.248,3.300,3.308,z-.316,z+.316);
  for(let i=0;i<23;i++){
    const q=z-.298+i*.027;
    f.box(cream,x-.242,x+.242,3.293,3.303,q-.007,q+.007);
  }
  f.box(steel,x-.009,x+.009,3.287,3.299,z-.317,z+.317);
}
