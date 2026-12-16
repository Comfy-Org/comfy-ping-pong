import * as THREE from 'three';

/** Reproject one baked room panorama onto its walls so highlights follow a walking viewer.
 * The horizontal axis is the room's local +X in world XZ. Local +Z is its left normal.
 * Supply bounds and capture position in those local room coordinates, in metres. */
export class RoomReflectionProbe {
  constructor(url, { origin, axis, min, max, capture }) {
    const panorama = new THREE.TextureLoader().load(url);
    panorama.colorSpace = THREE.SRGBColorSpace;
    panorama.wrapS = THREE.RepeatWrapping;
    this.uniforms = {
      roomPanorama: { value: panorama },
      roomOrigin: { value: new THREE.Vector2(...origin) },
      roomAxis: { value: new THREE.Vector2(...axis).normalize() },
      roomMin: { value: new THREE.Vector3(...min) },
      roomMax: { value: new THREE.Vector3(...max) },
      roomCapture: { value: new THREE.Vector3(...capture) },
    };
  }

  apply(material, { strength, blur, normalWeight = .15, backOpacity = 1, westWindow = null }) {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms, {
        roomFinish: { value: new THREE.Vector4(strength, blur, normalWeight, backOpacity) },
      });
      if (westWindow) {
        shader.uniforms.westWindowMap = { value: westWindow.map };
        shader.uniforms.westWindowRect = { value: westWindow.rect };
        shader.uniforms.westWindowExposure = { value: westWindow.exposure ?? 1 };
        shader.uniforms.roomPortal = { value: westWindow.portal };
      }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRoomWorld;')
        .replace('#include <project_vertex>', `
          #include <project_vertex>
          vRoomWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `
          #include <common>
          varying vec3 vRoomWorld;
          uniform sampler2D roomPanorama;
          uniform vec2 roomOrigin, roomAxis;
          uniform vec4 roomFinish;
          uniform vec3 roomMin, roomMax, roomCapture;
          ${westWindow ? 'uniform sampler2D westWindowMap; uniform vec4 westWindowRect; uniform float westWindowExposure; uniform vec3 roomPortal;' : ''}
          vec3 roomVector(vec3 world) {
            return vec3(dot(world.xz, roomAxis), world.y, dot(world.xz, vec2(-roomAxis.y, roomAxis.x)));
          }
        `)
        .replace('#include <opaque_fragment>', `
          vec3 roomPos = roomVector(vRoomWorld - vec3(roomOrigin.x, 0.0, roomOrigin.y));
          vec3 eyeRay = normalize(vRoomWorld - cameraPosition);
          vec3 surfaceNormal = inverseTransformDirection(normal, viewMatrix);
          vec3 ray = roomVector(reflect(eyeRay, surfaceNormal));
          // The first forward box plane is the wall or ceiling seen in reflection.
          vec3 side = step(vec3(0.0), ray);
          vec3 distanceToWall = mix(roomMin - roomPos, roomMax - roomPos, side);
          vec3 times = distanceToWall * (2.0 * side - 1.0) / max(abs(ray), vec3(.00001));
          float travel = max(0.0, min(min(times.x, times.y), times.z));
          vec3 direction = normalize(roomPos + travel * ray - roomCapture);
          vec2 uv = vec2(atan(direction.z,direction.x) / (2.0 * PI) + .5, asin(clamp(direction.y,-1.0,1.0)) / PI + .5);
          vec3 reflected = textureLod(roomPanorama, uv, roomFinish.y).rgb;
          ${westWindow ? `
          // A small bright opening needs more angular detail than the room panorama.
          vec3 hit = roomPos + travel * ray;
          if (ray.x < 0. && hit.x < roomMin.x + .005) {
            vec2 windowUv = (hit.zy - westWindowRect.xy) / westWindowRect.zw;
            vec4 windowLight = texture2D(westWindowMap, windowUv);
            // Only rays passing between the two café jambs can see the street.
            float portalZ = roomPos.z + ray.z * (roomPortal.x-roomPos.x) / ray.x;
            float clear = smoothstep(roomPortal.y,roomPortal.y+.04,portalZ)
                        * (1.-smoothstep(roomPortal.z-.04,roomPortal.z,portalZ));
            reflected = mix(reflected, windowLight.rgb * westWindowExposure, windowLight.a * clear);
          }` : ''}
          float grazing = 1.0 - clamp(dot(-eyeRay, surfaceNormal), 0.0, 1.0);
          float weight = roomFinish.x * mix(roomFinish.z, 1.0, pow(grazing, 2.0));
          outgoingLight = mix(outgoingLight, reflected, weight);
          if (!gl_FrontFacing) diffuseColor.a *= roomFinish.w;
          #include <opaque_fragment>
        `);
    };
    material.customProgramCacheKey = () => westWindow ? 'room-panorama-window' : 'room-panorama';
    material.needsUpdate = true;
    return material;
  }
}
