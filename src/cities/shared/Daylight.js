import * as THREE from 'three';
import { quality } from '../../render/Quality.js';
import { approach, clamp, fair } from './EnvironmentData.js';
import { cloudTransmission, weatherNoise } from './WeatherNoise.js';
import { moonlight } from './Moon.js';

const ramp = (value, a, b) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Build the light and sky together so the shader uses the direction of
// the shadow caster. Keep the shadow camera aligned as we walk.
export function createDaylight(haze, direction, size = quality.name === 'high' ? 4096 : 2048, live = false, lunarDisc = false) {
  const hemi = new THREE.HemisphereLight('#d8e6f8', '#c4b5a6', 1.23);
  const sun = new THREE.DirectionalLight('#ffead4', 3.15);
  const sunDir = new THREE.Vector3(...direction).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.set(size, size);
  sun.shadow.bias = -0.0004;
  // Snap the shadow square to whole texels to keep its edges stable.
  let at;
  function aim(x, z, span, force = false) {
    const dot = (span * 2) / sun.shadow.mapSize.x;
    if (!force && at && at.span === span && Math.abs(at.x - x) < 6 && Math.abs(at.z - z) < 6) return;
    const fx = Math.round(x / dot) * dot;
    const fz = Math.round(z / dot) * dot;
    at = { x: fx, z: fz, span };
    sun.target.position.set(fx, 0, fz);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 900);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 100, far: 1900 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = dot * 1.7;
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun); // make the new shadow frustum available before the next draw
  }

  function point(direction) {
    sunDir.copy(direction);
    if (at) aim(at.x, at.z, at.span, true);
  }
  return { hemi, sun, aim, point, sky: lunarDisc ? lunarDome(haze) : skyDome(sunDir, haze, live) };
}

export function createLiveDaylight(haze, { toward, sunPosition, moonAt, size, lunarDisc = false, layeredSky = false, fogRange = [230, 1650] }) {
  if (lunarDisc && !moonAt) throw Error('The lunar disc requires a moon sampler');
  const rig = createDaylight(haze, [0, 1, 0], size, true, lunarDisc && !layeredSky);
  const moonDir = new THREE.Vector3();
  let lunarGain, discGain;
  const { hemi, sun, sky } = rig;
  const sunDir = new THREE.Vector3();
  const blue = hemi.color.clone(), bounce = hemi.groundColor.clone();
  const baseHaze = new THREE.Color(haze), noon = new THREE.Color('#fff2de');
  const u = sky.material.uniforms;
  const horizon = new THREE.Color(), overcast = new THREE.Color('#a7b5bf');
  const moon = new THREE.Color('#a3caff'), warm = new THREE.Color('#ffae67');
  const twilight = new THREE.Color('#e99976'), mist = new THREE.Color('#263957');
  if (layeredSky) {
    if (lunarDisc) {
      sky.material.defines.PHASE_DISC = 1;
      u.uLimb = { value: new THREE.Vector3() };
      u.uRadius = { value: 0 };
      u.uMoonlight = { value: 0 };
      u.uVisible = u.uDisc;
    }
    sky.material.defines.LAYERED_SKY = 1;
    u.uGrain = { value: weatherNoise() };
    u.uTravel = { value: new THREE.Vector2() };
    u.uDeck = { value: 0 };
    u.uMist = { value: 0 };
    u.uRain = { value: 0 };
  }
  let last = -Infinity, solar, lunar, transmission = 1, sunshine = 0;
  function update(now, weather, scene, dt = 0, shadow) {
    // The visible sun goes below the horizon. Fade the directional
    // source into a cool fill from above instead of lighting from below.
    if (Math.abs(now - last) >= 5000) {
      last = now;
      solar = sunPosition(now);
      if (lunarDisc) {
        lunar = moonAt(now);
        const sunlight = u.uSun.value.set(...toward(solar.bearing, solar.elevation));
        const disc = u.uMoon.value.set(...toward(lunar.azimuth, lunar.altitude));
        u.uRadius.value = lunar.radius;
        u.uLit.value = lunar.illumination;
        // The Sun's projection onto the disc gives the bright side and
        // its tilt. Scale the tangent to complement the facing component.
        u.uLimb.value.copy(sunlight).addScaledVector(disc, -sunlight.dot(disc))
          .normalize().multiplyScalar(2 * Math.sqrt(lunar.illumination * (1 - lunar.illumination)));
        // The full Moon is much brighter than twice a quarter moon.
        // Fade through the last few degrees of sky without a horizon pop.
        const night = 1 - ramp(solar.elevation, -12, -7);
        lunarGain = night * lunar.illumination ** 2.5 * ramp(lunar.altitude, 0, 7) * Math.sqrt(Math.max(0, disc.y));
        discGain = ramp(lunar.altitude, 0, 3);
        // Transfer the shadow caster while both beams are dark. Keep
        // its usual minimum pitch for stable near-horizon shadow maps.
        // Only the caster is clamped; both sky positions are geometric.
        const blend = 1 - ramp(solar.elevation, -7, -3);
        sunDir.set(...toward(solar.bearing, Math.max(7, solar.elevation)));
        moonDir.set(...toward(lunar.azimuth, Math.max(7, lunar.altitude)));
        sunDir.lerp(moonDir, blend);
        sunDir.y += blend * (1 - blend);
        sunDir.normalize();
      } else {
        u.uSun.value.set(...toward(solar.bearing, solar.elevation));
        const angle = Math.max(7, solar.elevation, -solar.elevation * 0.76);
        sunDir.set(...toward(solar.bearing, angle));
        if (moonAt) {
          lunar = moonAt(now);
          u.uMoon.value.set(...toward(lunar.azimuth, lunar.altitude));
          u.uLit.value = lunar.illumination;
          if (solar.elevation < -3 && lunar.altitude > 0) sunDir.copy(u.uMoon.value);
        }
      }
      rig.point(sunDir);
    }
    const day = ramp(solar.elevation, -7, 8), dusk = 1 - ramp(Math.abs(solar.elevation), 0, 14);
    const fog = 1 - ramp(weather.visibility, 150, 6000);
    const cloud = Math.max(weather.cloud, weather.rain ** 0.5, fog);
    if (layeredSky) {
      // An angular displacement d / height. Integrate it so changes in
      // bearing or ceiling don't reposition the entire sky in one frame.
      const base = weather.cloudBase ?? 1800;
      if (weather.wind?.isVector2) u.uTravel.value.addScaledVector(weather.wind, Math.min(.25, dt) / (3.6 * Math.max(350, base)));
      u.uDeck.value = 1 - ramp(base, 300, 3000);
      u.uMist.value = fog;
      u.uRain.value = weather.rain;
      // The same cloud bank that masks the disc softens the street shadows.
      // A short penumbra keeps the light steady at ragged cloud edges.
      const source = solar.elevation < -3 && lunar ? u.uMoon.value : u.uSun.value;
      const echo = shadow?.(source, weather, dt);
      const beam = cloudTransmission(source, u.uTravel.value, cloud, u.uDeck.value, echo);
      transmission = approach(transmission, beam, dt, 1.25);
    }
    const direct = (1 - 0.92 * cloud) * (1 - 0.91 * fog);
    hemi.color.copy(blue).lerp(moon, 1 - day);
    hemi.groundColor.copy(bounce).lerp(mist, 1 - day);
    hemi.intensity = 0.53 + day * (0.67 + 0.56 * cloud);
    sun.color.copy(noon).lerp(warm, dusk).lerp(moon, 1 - day);
    sun.intensity = direct * (0.52 * (1 - day) + 3.08 * ramp(solar.elevation, -3, 19));
    if (lunarDisc) {
      const visible = (1 - cloud) * (1 - weather.rain);
      const light = lunarGain * visible;
      hemi.intensity = 0.48 + day * (0.72 + 0.56 * cloud) + 0.17 * light;
      sun.intensity = direct * 3.08 * ramp(solar.elevation, -3, 19) + 0.64 * light;
      u.uMoonlight.value = light;
      u.uVisible.value = visible * discGain * (1 - 0.82 * day);
    } else if (lunar) {
      // Swap the single shadow caster only when both sources have faded.
      const light = moonlight(lunar, cloud, weather.rain) * ramp(-solar.elevation, 3, 9);
      sun.intensity = 3.08 * direct * ramp(solar.elevation, -3, 19) + .56 * light;
      hemi.intensity += (1 - day) * (.14 * light - .18);
      u.uDisc.value = ramp(lunar.altitude, 0, 2) * (1 - cloud) ** 1.6 * (1 - weather.rain) * (1 - .84 * day);
    }
    horizon.copy(baseHaze).lerp(overcast, cloud).lerp(mist, 1 - day).lerp(twilight, dusk * 0.56 * direct);
    if (layeredSky) {
      // Saturated warm horizon and cooler ground fill during civil
      // twilight. Light the underside of cloud banks until dusk ends.
      const afterglow = ramp(solar.elevation, -9, -2) * (1 - ramp(solar.elevation, 2, 13));
      horizon.lerp(warm, afterglow * .38 * direct);
      hemi.color.lerp(twilight, afterglow * .27 * direct);
      const shade = (1 - transmission) * .87;
      sun.intensity *= 1 - shade;
      sunshine = clamp(sun.intensity / 3.08) * Math.max(0, u.uSun.value.y);
      hemi.intensity += .18 * shade * day * direct;
      hemi.intensity *= 1 - .14 * weather.rain;
      if (lunarDisc) hemi.intensity = Math.max(.48, hemi.intensity);
      sun.color.lerp(warm, day * dusk * .56);
    } else if (lunar) horizon.lerp(warm, dusk * .23 * direct);
    u.uHaze.value.copy(horizon).convertLinearToSRGB();
    u.uCloud.value = cloud;
    u.uDay.value = day;
    u.uDusk.value = dusk;
    if (scene) {
      scene.fog.color.copy(horizon);
      scene.background.copy(horizon);
      scene.fog.near = 3 + (fogRange[0] - 3) * (1 - fog);
      scene.fog.far = 74 + (fogRange[1] - 74) * (1 - fog) ** 1.6;
    }
    return 1 - day;
  }
  update(Date.now(), fair);
  return { ...rig, update, get sunshine() { return sunshine; } };
}

const discShader = `
      // Shade the visible hemisphere in sky space. Only pixels near
      // the disc need the terminator and the mottled lunar surface.
      vec3 moonDisc(vec3 sky, vec3 d, float exposure) {
        vec3 p = (d - uMoon) / uRadius;
        float r = length(p);
        float aa = max(0.002, 0.55 * fwidth(r));
        float halo = (0.16 / (1.0 + 0.16*r*r) + 0.06 / (1.0 + 0.002*r*r));
        sky += vec3(0.65, 0.80, 1.0) * halo * uLit * exposure;
        if (r > 1.0 + aa) return sky;
        float z = sqrt(max(0.5*aa, 1.0 - r*r));
        float incidence = dot(p, uLimb) + z * (2.0*uLit - 1.0);
        float light = smoothstep(-aa, aa, incidence);
        float rim = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
        vec2 surface = vec2(p.x - p.z, p.y + 0.5*p.z);
        float maria = 0.14*noise2d(surface*3.6) + 0.07*noise2d(surface*12.0);
        vec3 rock = vec3(1.0, 0.98, 0.91) * (0.94 + 0.16*z - maria);
        return mix(sky, rock, exposure * rim * light);
      }
`;

function skyDome(sunDir, haze, live) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    defines: live ? { LIVE_SKY: 1 } : {},
    uniforms: { uMoon: { value: new THREE.Vector3() }, uLit: { value: 0 }, uDisc: { value: 0 },
      uCloud: { value: 0 }, uDay: { value: 1 }, uDusk: { value: 0 }, uSun: { value: sunDir.clone() }, uHaze: { value: new THREE.Color(haze).convertLinearToSRGB() } },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // Match the fog exactly at the horizon. The sky outputs display-space colour.
    fragmentShader: `
      varying vec3 vDir; uniform float uCloud, uDay, uDusk, uLit, uDisc; uniform vec3 uMoon; uniform vec3 uSun; uniform vec3 uHaze;
      #ifdef LAYERED_SKY
        uniform sampler2D uGrain;
        #ifdef LOCAL_SKY
          #ifdef LOCAL_OPTICS
            uniform vec2 uSlant;
            uniform float uBeam;
          #endif
          uniform vec3 uStation;
          uniform float uLight, uSmoke, uAir;
        #endif
        uniform vec2 uTravel;
        uniform float uDeck, uMist, uRain;
      #endif
      // Project cloud banks onto the sky. Value noise
      // in the horizontal plane keeps it continuous at the azimuth seam.
      float hash(vec2 p) {
        vec3 t = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
        t += dot(t, t.yzx + 33.33);
        return fract((t.x + t.y) * t.z);
      }
      float noise2d(vec2 p) {
        vec2 q = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(q), hash(q + vec2(1,0)), f.x),
                   mix(hash(q + vec2(0,1)), hash(q + vec2(1,1)), f.x), f.y);
      }
      #ifdef PHASE_DISC
      uniform vec3 uLimb;
      uniform float uRadius, uMoonlight;
      ${discShader}
      #endif
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        float toSun = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0);
        #ifdef LIVE_SKY
        float clear = (1.0 - uCloud) * smoothstep(-0.08, 0.08, uSun.y);
        float glow = pow(toSun, 4.0) * smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.06, 0.55, h));
        vec3 low = mix(uHaze, vec3(1.0, 0.73, 0.51), glow * (0.18 + uDusk * 0.71) * (1.0 - uCloud) * uDay);
        vec3 high = mix(vec3(0.028, 0.052, 0.13), vec3(0.13, 0.41, 0.76), uDay);
        vec3 c = mix(low, mix(high, uHaze * 0.77, uCloud), pow(h, 0.46));
        #else
        vec3 low = mix(uHaze, vec3(1.0, 0.86, 0.66), pow(toSun, 3.0) * (1.0 - smoothstep(0.0, 0.5, h)));
        vec3 c = mix(low, vec3(0.15, 0.43, 0.79), pow(h, 0.4));
        #endif
        #ifdef LAYERED_SKY
        // Split the field across two heights. The lower
        // bank drifts faster and shades the thin veil behind it.
        float eclipse = 0.;
        float amber = uDusk * (1. - uCloud * .86) * smoothstep(-.16, -.025, uSun.y);
        float sunward = pow(toSun, 2.4);
        float band = 1. - smoothstep(.02, .52, h);
        vec3 copper = mix(vec3(.81,.36,.32), vec3(1.,.65,.28), sunward);
        c = mix(c, copper, amber * band * (.24 + .55 * sunward));
        c = mix(c, vec3(.32,.22,.43), amber * .46 * smoothstep(.08,.34,h));
        if (h > .008) {
          vec2 plane = d.xz / (h + .075);
          vec2 p = (plane - uTravel) * vec2(1.35,1.75);
          // Keep in step with cloudTransmission() in WeatherNoise.js.
          vec2 q = (plane - uTravel * .31) * vec2(.21,.63) + vec2(.37,.71);
          float veil = texture2D(uGrain, q).r;
          float f = .7 * texture2D(uGrain, p*.12).r + .3 * texture2D(uGrain, p*.63).r;
          float rise = smoothstep(.008, .13, h);
          float thin = rise * smoothstep(.63, .94, veil + .25*uCloud) * smoothstep(.0, .15, uCloud);
          float density = f + uCloud * (.51 + .08*uDeck);
          #ifdef LOCAL_SKY
          // The same storm has a higher, lighter crown and a dark base.
          vec2 radarUv = radarUV(d,18.);
          vec2 column = radarColumn(radarUv);
          float crown = radarCrown(radarUv);
          float echo = max(column.r,.8*crown);
          density += .55 * echo;
          float bank = rise * smoothstep(.72,.89,density) * smoothstep(0.,.18,max(uCloud,echo));
          #else
          float bank = rise * smoothstep(.72, .89, density) * smoothstep(.0, .18, uCloud);
          #endif
          float top = smoothstep(.79, 1.09, density);
          float rim = (1. - top) * (.35 + .65 * sunward);
          vec3 shade = mix(vec3(.09,.12,.195), vec3(.53,.61,.70), uDay);
          vec3 lining = mix(vec3(.21,.26,.34), vec3(1.,.985,.95), uDay);
          lining = mix(lining, vec3(1.,.56,.26), amber * (.56 + .42 * sunward));
          vec3 body = mix(shade, lining, (.34 + rim*.66) * (1. - .75*uCloud));
          // Warm spill beneath low overcast at night, strongest near
          // the horizon. Direct moonlight is still attenuated separately.
          body += vec3(.21,.118,.055) * uDeck * (1. - uDay) * band;
          body *= (1.09 - .21*top) * (1. - uRain * .18);
          #ifdef LOCAL_SKY
          #ifdef LOCAL_OPTICS
          // Scud under the broad radar return. It stays inside the echo
          // and follows the same grain as the upper billows.
          float scud = echo * smoothstep(.27,.73,f+.19*veil) * rise;
          bank = max(bank,scud);
          body = mix(body,shade,scud*.52);
          #endif
          body *= 1. - .49 * column.r;
          body = mix(body,lining,.45*max(0.,crown-column.r)*(.55+veil));
          #endif
          c = mix(c, lining, thin * .48);
          c = mix(c, body, bank * .96);
          eclipse = clamp(bank * (.79 + .21 * top) + thin * .38, 0., 1.);
          #ifdef LOCAL_SKY
          // Distant rain beneath the observed deck. Stretch the existing
          // cloud grain along the fall line, keeping clear bearings clear.
          if (column.g > .002) {
            #ifdef LOCAL_OPTICS
            // Trace falling streaks back toward the deck. The radar
            // envelope stays fixed while wind shears the texture inside it.
            vec2 axis = normalize(d.xz + uSlant*h);
            vec2 fall = axis - uTravel*.045;
            float streak = texture2D(uGrain,fall*3.7+h*.44).r;
            float sheets = texture2D(uGrain,fall*1.28+vec2(.13,.57)*h).r;
            float veilRain = column.g * clamp(.16+.64*streak+.57*sheets,.0,1.) * smoothstep(.008,.035,h);
            #else
            float streak = texture2D(uGrain,normalize(d.xz) * 4.5 + h*.36 - uTravel*.23).r;
            float veilRain = column.g * (.4 + .72*streak) * smoothstep(.008,.035,h);
            #endif
            c = mix(c, mix(shade*.64,uHaze,.2 + .29*band),veilRain);
            eclipse = mix(eclipse,1.,veilRain);
          }
          #endif
          c = mix(c, uHaze, .75*uMist * band);
        }
        #else
        if (h > 0.015) {
          vec2 p = d.xz * vec2(1.7, 3.1) / (h + 0.04);
          float field = 0.51 * noise2d(p) + 0.26 * noise2d(2.1*p) + 0.13 * noise2d(4.4*p)
                      + 0.07 * noise2d(9.3*p) + 0.03 * noise2d(18.9*p);
          #ifdef LIVE_SKY
          float cloud = smoothstep(0.72, 0.97, field + uCloud * 0.59) * smoothstep(0.015, 0.14, h);
          c = mix(c, mix(uHaze * 0.68, vec3(1.0, 0.97, 0.94), uDay * (1.0 - uCloud * 0.8)), cloud * (0.56 + 0.32 * toSun));
          #else
          float cloud = smoothstep(0.5, 0.78, field) * smoothstep(0.015, 0.14, h);
          c = mix(c, vec3(1.0, 0.97, 0.94), cloud * (0.43 + 0.33 * toSun));
          #endif
        }
        #endif
        float s = max(dot(d, uSun), 0.0);
        #ifdef LIVE_SKY
        #ifdef LAYERED_SKY
        #ifdef LOCAL_SKY
        // Low smoke follows the valley, thinning above the ridgelines.
        float layer = 1. - smoothstep(.025,.36,h);
        #ifdef LOCAL_OPTICS
        // Broad wind-driven strata on low sightlines. Reuse the weather
        // grain without creating a second cloud layer or a new sky draw.
        if (uAir > .001 && h < .36) {
          vec2 az = normalize(d.xz);
          float strata = texture2D(uGrain,az*.33+vec2(.17,1.43)*h-uTravel*.016).r;
          float depth = (strata-.5)*.15*smoothstep(.0,.08,h);
          layer = 1. - smoothstep(.025,.36,h+depth);
        }
        clear *= uBeam;
        #endif
        c = mix(c,uHaze,uAir * layer * .32);
        vec3 amberMist = mix(vec3(.72,.49,.35),vec3(1.,.73,.43),sunward);
        c = mix(c,amberMist,uSmoke*uDay*(.32+.24*sunward)*layer);
        if (uLight > .001) {
          float dist = length(d-uStation);
          #ifdef LOCAL_OPTICS
          // Keep the steady light legible at phone resolution and wide FOV.
          float pixel = min(.0035,length(fwidth(d))*.65);
          dist *= .0034/max(.0034,pixel*1.65);
          #endif
          c += vec3(.92,.965,1.) * uLight * (1.-eclipse) *
            (1. - smoothstep(.0013,.0034,dist) + .35*exp(-dist*dist*40000.));
        }
        #endif
        // Separate the solar disc from its much wider aureole.
        float core = smoothstep(.999922, .999954, s);
        vec3 beam = mix(vec3(1.,.95,.79), vec3(1.,.47,.13), uDusk);
        c += clear * (1. - eclipse) * (beam * (.52*pow(s,220.) + .18*pow(s,12.))
          + vec3(1.,.94,.72) * core * 1.75);
        #else
        c += clear * vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 2.4 + pow(s, 14.0) * 0.26);
        #endif
        #ifdef PHASE_DISC
        c += uMoonlight * vec3(.042,.067,.1) * h;
        if (uDisc > .0) c = moonDisc(c,d,uDisc*(1.-eclipse));
        #else
        // Project a sphere into the sky. Its visible normal points toward
        // the eye at centre. Tilt the terminator toward the projected sun.
        if (uDisc > .001) {
          float radius = .012;
          vec3 tangent = (d - uMoon) / radius;
          float r2 = dot(tangent, tangent);
          float transmission = uDisc;
          #ifdef LAYERED_SKY
          transmission *= 1. - eclipse;
          #endif
          c += vec3(.20,.28,.37) * transmission * uLit * exp(-.095 * r2);
          if (r2 < 1.15) {
            vec3 limb = uSun - uMoon * dot(uMoon, uSun);
            float mu = 2. * uLit - 1.;
            float z = sqrt(max(0., 1. - r2));
            float light = z * mu + sqrt(max(0., 1. - mu * mu)) * dot(tangent, limb) / max(.0001, length(limb));
            float lit = smoothstep(-.045, .045, light);
            vec3 bright = vec3(1.,.984,.918);
            #ifdef LAYERED_SKY
            // Soft limb falloff and broad maria, evaluated only on the disc.
            float maria = smoothstep(.36, .69, noise2d(tangent.xy*2.8 + tangent.z*1.7));
            bright *= (.82 + .23 * sqrt(z)) * (1. - .19*maria);
            bright = mix(bright, vec3(1.,.68,.37), .74 * (1. - smoothstep(.0,.24,uMoon.y)));
            #endif
            c = mix(c, mix(c * .78, bright, lit), transmission * (1. - smoothstep(.88, 1.1, r2)));
          }
        }
        #endif
        #else
        c += vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 2.4 + pow(s, 14.0) * 0.26);
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  // It follows the camera (see update), inside the camera's far plane.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), mat);
  sky.name = 'sky';
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return sky;
}

function lunarDome(haze) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uCloud: { value: 0 }, uDay: { value: 1 }, uDusk: { value: 0 },
      uSun: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Color(haze).convertLinearToSRGB() },
      uMoon: { value: new THREE.Vector3() }, uLimb: { value: new THREE.Vector3() },
      uRadius: { value: 0 }, uLit: { value: 0 }, uVisible: { value: 0 }, uMoonlight: { value: 0 },
    },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // Match the fog exactly at the horizon. The sky outputs display-space colour.
    fragmentShader: `
      varying vec3 vDir; uniform float uCloud, uDay, uDusk; uniform vec3 uSun; uniform vec3 uHaze;
      uniform vec3 uMoon, uLimb;
      uniform float uRadius, uLit, uVisible, uMoonlight;
      // Project one fixed bank of high clouds onto the sky. Value noise
      // in the horizontal plane keeps it continuous at the azimuth seam.
      float hash(vec2 p) {
        vec3 t = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
        t += dot(t, t.yzx + 33.33);
        return fract((t.x + t.y) * t.z);
      }
      float noise2d(vec2 p) {
        vec2 q = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(q), hash(q + vec2(1,0)), f.x),
                   mix(hash(q + vec2(0,1)), hash(q + vec2(1,1)), f.x), f.y);
      }
${discShader}
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        float toSun = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0);
        float clear = (1.0 - uCloud) * smoothstep(-0.08, 0.08, uSun.y);
        float glow = pow(toSun, 4.0) * smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.06, 0.55, h));
        vec3 low = mix(uHaze, vec3(1.0, 0.73, 0.51), glow * (0.18 + uDusk * 0.71) * (1.0 - uCloud) * uDay);
        vec3 high = mix(vec3(0.028, 0.052, 0.13), vec3(0.13, 0.41, 0.76), uDay);
        high += uMoonlight * vec3(0.042, 0.067, 0.10);
        vec3 c = mix(low, mix(high, uHaze * 0.77, uCloud), pow(h, 0.46));
        if (uVisible > 0.0) c = moonDisc(c, d, uVisible);
        if (h > 0.015) {
          vec2 p = d.xz * vec2(1.7, 3.1) / (h + 0.04);
          float field = 0.51 * noise2d(p) + 0.26 * noise2d(2.1*p) + 0.13 * noise2d(4.4*p)
                      + 0.07 * noise2d(9.3*p) + 0.03 * noise2d(18.9*p);
          float cloud = smoothstep(0.72, 0.97, field + uCloud * 0.59) * smoothstep(0.015, 0.14, h);
          c = mix(c, mix(uHaze * 0.68, vec3(1.0, 0.97, 0.94), uDay * (1.0 - uCloud * 0.8)), cloud * (0.56 + 0.32 * toSun));
        }
        float s = max(dot(d, uSun), 0.0);
        c += clear * vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 2.4 + pow(s, 14.0) * 0.26);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  // It follows the camera (see update), inside the camera's far plane.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), mat);
  sky.name = 'sky';
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return sky;
}
