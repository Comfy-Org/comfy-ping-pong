import { Figures } from './Figures.js';

// A street-only visitor uses the same anonymous figure as a passer-by.
// Character moves and turns the root. The figure supplies the stride in local space.
const visitor = { name: 'Visitor', color: 0x3b82f6, rubberColor: 0xd32f2f, height: 1.78, handedness: 'right', model: null };
export const lineup = { side: 0, characters: [{ ...visitor, id: 'visitor' }, { ...visitor, id: 'guest' }] };

export function dressVisitor(player, seed) {
  player.placeholder.visible = false;
  player.label.visible = false;
  const body = new Figures(player.root, { max: 1 });
  const figure = { id: 1, seed, active: true, tier: 0, heading: 0, x: 0, y: 0, z: 0, phase: 0, speed: 0 };
  let time = 0;
  return dt => {
    time += dt;
    figure.phase = player.walk?.phase ?? 0;
    figure.speed = player.walk?.speed ?? 0;
    body.draw([figure], time);
  };
}
