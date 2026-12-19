import * as THREE from 'three';

// IMG_0215, looking through the rear doors. Plant sizes and wire spacing
// are estimated against the masonry courses. The court is scenery.
export function plantLiftCourt(group, center, wallZ, random) {
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const up = v(0, 1, 0);
  const pose = new THREE.Object3D();
  const stems = [], leaves = [], grass = [];
  function stem(a, b, radius, color) {
    const direction = b.clone().sub(a);
    pose.position.copy(a).lerp(b, .5);
    pose.scale.set(radius, direction.length(), radius);
    pose.quaternion.setFromUnitVectors(up, direction.normalize());
    pose.updateMatrix();
    stems.push([pose.matrix.clone(), color]);
  }
  function blade(batch, base, yaw, tilt, width, length, color) {
    pose.position.copy(base);
    pose.rotation.set(tilt, yaw, .12 * (random() - .5), 'YXZ');
    pose.scale.set(width, length, width);
    pose.updateMatrix();
    batch.push([pose.matrix.clone(), color]);
  }
  const foliage = ['#273e3c', '#314940', '#344f44', '#476051', '#54715f'];
  const choose = colors => colors[Math.floor(random() * colors.length)];
  const root = v(center - .25, .035, wallZ + .99);
  const crotch = root.clone().add(v(-.045, 1.51, .015));
  stem(root, crotch, .043, '#797873');
  // Short pendent sprays overlap around the narrow trunk; leave holes at
  // their edges where the light stone can be seen through the crown.
  const leader = crotch.clone().add(v(.055,1.04,-.035));
  stem(crotch, leader, .025, '#575b57');
  for (let i = 0; i < 23; i++) {
    const yaw = i * 2.4 + random() * .31;
    const height = i / 22;
    const reach = .21 + .34 * Math.sin(.36 + height * 2.67);
    const fork = crotch.clone().lerp(leader,.06+.84*height);
    const shoulder = fork.clone().add(v(.18 * Math.cos(yaw), .12 + .11 * random(), .18 * Math.sin(yaw)));
    const outer = shoulder.clone().add(v(reach * Math.cos(yaw), .27 + .23 * random(), reach * Math.sin(yaw)));
    stem(fork, shoulder, .012 + .004 * random(), '#535951');
    stem(shoulder, outer, .012, '#62665b');
    for (let j = 0; j < 13; j++) {
      const from = shoulder.clone().lerp(outer, .09 + .91 * random());
      const angle = yaw + 2.6 * (random() - .5);
      const radius = .08 + .17 * random();
      const tip = from.clone().add(v(Math.cos(angle) * radius, -.07 - .29 * random(), Math.sin(angle) * radius));
      stem(from, tip, .0035, '#47594c');
      for (let n = 0; n < 13; n++) {
        const base = from.clone().lerp(tip, (n + random()) / 13);
        blade(leaves, base, angle + (n % 2 ? .98 : -1.12), 1.52 + .87 * random(),
          .018 + .016 * random(), .063 + .049 * random(), choose(foliage));
      }
    }
  }

  // Slender wall-trained stems, isolated leaf pairs and two or three loose
  // tips per plant. Each follows its own wire for part of its height.
  for (const offset of [-3.65, -2.68, -1.53, .83, 1.85, 3.23]) {
    const wire = center + offset;
    const z = wallZ + .16;
    stem(v(wire, .42, z), v(wire, 2.91, z), .005, '#888e96');
    for (const y of [.49, 1.53, 2.89]) stem(v(wire, y, z-.06), v(wire, y, z+.012), .018, '#737b80');
    const phase = 5 * random();
    let a = v(wire + .11, .41, z + .05);
    for (let k = 1; k <= 12; k++) {
      const b = v(wire + .14*Math.sin(phase+k*.69), .41+k*.196, z+.046+.028*Math.sin(k));
      stem(a, b, .0065, '#675f50');
      if (k > 2 && k % 2 === 0) {
        const side = k % 4 ? -1 : 1;
        let twig = b;
        for (let j = 1; j <= 5; j++) {
          const bud = twig.clone().add(v(side*(.041+.033*random()), .025+.09*Math.sin(j*.75), .009*(random()-.35)));
          stem(twig, bud, .0036, '#626954');
          if (k > 5 || random() > .53) {
            for (const sign of [-1, 1]) blade(leaves, bud, sign*1.24, 1.1+random(), .014+.009*random(), .042+.03*random(), choose(foliage));
          }
          if (k >= 8 && j % 2) {
            const lateral=bud.clone().add(v(-side*.052, .07+.055*random(), .03));
            stem(bud,lateral,.0028,'#67705c');
            for (let n=1;n<=5;n++) {
              const base=bud.clone().lerp(lateral,n/5);
              blade(leaves,base,n*2.4,1.3+random(),.014+.008*random(),.046+.022*random(),choose(foliage));
            }
          }
          twig = bud;
        }
      }
      a = b;
    }
  }
  function tufts(x, y, z, height, width, colors) {
    for (let i=0; i<27; i++) {
      const angle = 6.283*random(), r = width*random();
      blade(grass, v(x+r*Math.cos(angle),y,z+r*Math.sin(angle)), Math.PI/2-angle,
        .05+.68*random(), .004+.007*random(), height*(.36+.64*random()), choose(colors));
    }
  }
  const sedge = ['#4d5758','#66736a','#54645d','#777c69'];
  for (const bed of [-4.0,-3.22,-2.9,-1.87,-.68,.43,1.82,2.77,3.92]) {
    for (let i=0;i<3;i++) {
      tufts(center+bed+(random()-.5)*.28,.425,wallZ+.42+.13*random(),.28+.26*random(),.065,sedge);
    }
  }
  for (let i=0; i<41; i++) {
    tufts(center-4.36+(i+.8*random())*.212, 3.285, wallZ-.09, .06+.18*random(), .10, ['#687a5b','#7a865e','#536b53']);
  }

  // Folded pointed silhouettes give each blade two faces to catch daylight.
  function pointed(grassBlade) {
    const geo = new THREE.BufferGeometry();
    const mid = grassBlade ? .56 : .43;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      0,0,0, -1,mid,0, 0,mid,.42, 1,mid,0, 0,1,grassBlade ? 4.8 : .65
    ],3));
    geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);
    geo.computeVertexNormals();
    return geo;
  }
  function batch(name, geometry, entries) {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
    const color = new THREE.Color();
    entries.forEach(([matrix, tint], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(tint));
    });
    mesh.name = name;
    group.add(mesh);
  }
  batch('Lift court branches and vine wires', new THREE.CylinderGeometry(.72,1,1,5), stems);
  batch('Lift court leaf sprays', pointed(false), leaves);
  batch('Lift court basal and parapet grasses', pointed(true), grass);
}
