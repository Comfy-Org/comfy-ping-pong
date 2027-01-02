import { crossing } from '../shared/RiverService.js';
import { outline } from './WaterfrontFloor.js';

// From the outside of the marina's boarding finger, southwest into
// the channel. Stop before the end of the surveyed river frontage.
// The distant water fill beyond it is background, never a new district.
export const riverPath = crossing(outline([[-402,1092], [-411,1113], [-430,1154], [-451,1190]]));
