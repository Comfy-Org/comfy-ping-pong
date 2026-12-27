/**
 * "3D objects in the scene", for the stream's World stats: every mesh drawn, instances counted one
 * by one.
 *
 * A city built in pieces (cities/shared/CityChunks.js) hides pieces that are out of reach or out of
 * view, hides batches whose draw range is empty, and trims InstancedMesh.count to the instances
 * near the camera. Counting what's drawn would then rise and fall as the walker moves. So for a
 * chunk's full-detail group, each mesh counts as it was built (CityChunks records that in
 * userData.built), whether or not it's shown now, and a chunk's mid and far stand-ins and its
 * proxy aren't counted at all: they're the same things at less detail, or a placeholder.
 *
 * A vehicle drawn at several levels of detail (vehicles/VehicleLOD.js) hides its near meshes and
 * shows lighter stand-ins as it gets further from the camera. Its near meshes count as they are
 * when it's near, and its mid and far stand-ins aren't counted.
 *
 * A city's geometry is there even while the city itself isn't shown (the street hides its group
 * when you leave it), so only each object's own visibility counts, as it always has.
 *
 * The crowd (cities/shared/npcs/Figures.js, the group named "pedestrians") rewrites its instanced
 * meshes every frame: people near the camera are drawn in full, farther ones as lighter stand-ins,
 * and people out of range aren't drawn at all. Those drawn counts rise and fall as the walker moves.
 * The near meshes are sized for the most people there can be, so the crowd counts as that full
 * near-detail set (the allocated instances of "pedestrian limbs" and "pedestrian heads"), and the
 * distant stand-ins aren't counted.
 */
const skyOf = (o) => o.geometry?.type === 'SphereGeometry' && o.material?.side === 1;

/** vehicles/VehicleLOD.js: an Object3D whose levels are lists of the objects drawn at each level. */
const isVehicleDetail = (o) => o.isLOD === true && Array.isArray(o.levels) && o.levels.length > 1 && o.levels.every(Array.isArray);

export function countSceneObjects(scene) {
  let meshes = 0;
  const visit = (o, built) => {
    const role = o.userData.cityChunkRole;
    if (role === 'detail' || role === 'proxy') return;
    if (role === 'full') built = true;
    if (o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) {
      const was = built ? o.userData.built : null;
      const shown = was ? was.visible : o.visible !== false;
      const sky = skyOf(o);
      if (shown && !sky) meshes += was ? was.instances : o.isInstancedMesh ? o.count : 1;
    }
    if (o.name === 'pedestrians') {
      // Near meshes are the full-detail crowd; distant meshes are lighter stand-ins for the same people.
      for (const child of o.children) {
        if (!child.isInstancedMesh || child.visible === false) continue;
        if (child.name !== 'pedestrian limbs' && child.name !== 'pedestrian heads') continue;
        meshes += child.instanceMatrix?.count ?? child.count;
      }
      return;
    }
    if (isVehicleDetail(o)) {
      // levels[0] is what's drawn near; the other levels are lighter stand-ins for the same vehicle.
      const near = new Set(o.levels[0]);
      const standIns = new Set(o.levels.slice(1).flat().filter((m) => !near.has(m)));
      if (o.level === 0) for (const m of near) m.userData.nearVisible = m.visible !== false;
      for (const child of o.children) {
        if (standIns.has(child)) continue;
        if (near.has(child) && o.level !== 0 && !built) {
          if (!skyOf(child) && (child.userData.nearVisible ?? true)) meshes += child.isInstancedMesh ? child.count : 1;
          for (const grand of child.children) visit(grand, built);
          continue;
        }
        visit(child, built);
      }
      return;
    }
    for (const child of o.children) visit(child, built);
  };
  if (scene) visit(scene, false);
  return meshes;
}
