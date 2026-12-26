import {visualsOrigin} from './tutorialVisualsOrigin';
import {visualsA} from './tutorialVisualsA';
import {visualsB} from './tutorialVisualDataB';
import {visualsC} from './tutorialVisualsC';
import type {VisualMap} from './tutorialVisualModel';
// Each non-example step of the recommended curriculum has its own visual definition.
// The example and quiz retain their original authored demonstration cards.
export const tutorialVisuals:VisualMap={...visualsOrigin,...visualsA,...visualsB,...visualsC};
