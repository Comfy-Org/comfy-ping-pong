import { createEnvironment as environment } from '../shared/Environment.js';
import { toward } from './frame.js';
import { waterAt } from './EnvironmentData.js';
import { environmentEffects } from './EnvironmentEffects.js';

export function createEnvironment(street) {
  return environment(street, { toward, waterAt, effects: environmentEffects(street) });
}
