import * as THREE from 'three';

// The three little reflector lips project below the dark slot in IMG_0215.
// Profile coordinates are fractions of the slot depth. The brighter annulus
// turns under the rim, so it remains visible when looking along the hall.
export class RecessedDownlights {
  constructor() {
    this.slot = new THREE.PlaneGeometry().rotateX(Math.PI / 2);
    this.black = new THREE.MeshBasicMaterial({ color: '#252525' });
    const profile = [[.142,-.043],[.200,-.064],[.268,-.116],[.301,-.160],
      [.332,-.162],[.342,-.146],[.339,-.083],[.315,-.036],[.300,0]];
    this.cup = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)),24);
    this.polish = new THREE.MeshStandardMaterial({ color: '#e1e0db', emissive: '#333433', metalness: .76, roughness: .22 });
    // The room capture contains the distant ceiling. The small diffuser
    // inside each cup also appears in its own polished wall at grazing angles.
    this.polish.onBeforeCompile = shader => {
      shader.vertexShader='varying vec4 cupEmitter;\n'+shader.vertexShader.replace(
        '#include <project_vertex>', `#include <project_vertex>
        cupEmitter.xyz=(modelViewMatrix*instanceMatrix*vec4(0.,-.044,0.,1.)).xyz;
        cupEmitter.w=length(instanceMatrix[0].xyz);`);
      shader.fragmentShader='varying vec4 cupEmitter;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
        vec3 bounce=reflect(-normalize(vViewPosition),normal);
        vec3 axis=viewMatrix[1].xyz;
        float approach=dot(bounce,axis);
        if(approach>.001){
          vec3 toLight=cupEmitter.xyz+vViewPosition;
          float travel=dot(toLight,axis)/approach;
          float offset=length(bounce*travel-toLight)/cupEmitter.w;
          float glint=step(0.,travel)*(1.-smoothstep(.105,.255,offset));
          outgoingLight+=vec3(1.,.97,.88)*glint*1.35;
        }
        #include <opaque_fragment>`);
    };
    this.disc = new THREE.CircleGeometry(.145,24).rotateX(Math.PI / 2);
    this.diffuser = new THREE.MeshBasicMaterial({color:'#fff9e9'});
  }

  place(parent, points, y, width, depth) {
    const slots = new THREE.InstancedMesh(this.slot,this.black,points.length);
    const cups = new THREE.InstancedMesh(this.cup,this.polish,points.length*3);
    const lenses = new THREE.InstancedMesh(this.disc,this.diffuser,points.length*3);
    const matrix = new THREE.Matrix4();
    slots.name='Recessed downlight slots';
    cups.name='Recessed reflector cups';
    lenses.name='Recessed downlight lenses';
    points.forEach(([x,z],i) => {
      slots.setMatrixAt(i,matrix.makeScale(width,1,depth).setPosition(x,y-.001,z));
      for(let j=0;j<3;j++){
        const cx=x+(j-1)*width*.318;
        cups.setMatrixAt(i*3+j,matrix.makeScale(depth,depth,depth).setPosition(cx,y-.002,z));
        lenses.setMatrixAt(i*3+j,matrix.setPosition(cx,y-.002-depth*.044,z));
      }
    });
    parent.add(slots,cups,lenses);
  }
}
