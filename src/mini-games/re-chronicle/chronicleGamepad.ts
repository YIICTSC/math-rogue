/** RE:CHRONICLE-specific physical-button layout for the standard browser gamepad.
 * Menu/System navigation, D-pad and analog axes never move to a gameplay action.
 */
export const PAD_BINDINGS = {
  jump: 0, dash: 1, attack: 2, interact: 3, swap: 4, study: 5, equipment: 6, cast: 7, map: 8,
} as const;
export type PadAction = keyof typeof PAD_BINDINGS;
export const PAD_ACTIONS = Object.keys(PAD_BINDINGS) as PadAction[];
export const REMAPPABLE_PAD_BUTTONS = [0,1,2,3,4,5,6,7,8,10,11] as const;
export type PadButton = typeof REMAPPABLE_PAD_BUTTONS[number];
export type PadOverrides = Partial<Record<PadAction, PadButton>>;

const isPadButton = (value:unknown):value is PadButton =>
  typeof value === 'number' && REMAPPABLE_PAD_BUTTONS.some(button=>button===value);

export const padBindingFor = (overrides:PadOverrides, action:PadAction):PadButton =>
  overrides[action] ?? PAD_BINDINGS[action];

export function restorePadBindings(raw:unknown):PadOverrides {
  const overrides:PadOverrides = {};
  if (!raw || typeof raw !== 'object') return overrides;
  const stored = raw as Record<string,unknown>;
  for (const action of PAD_ACTIONS) {
    const candidate = stored[action];
    if (isPadButton(candidate) && candidate!==PAD_BINDINGS[action]) overrides[action]=candidate;
  }
  // Inconsistent saved values must not make one press perform two actions.
  return new Set(PAD_ACTIONS.map(action=>padBindingFor(overrides,action))).size===PAD_ACTIONS.length ? overrides : {};
}

export function changePadBinding(previous:PadOverrides, action:PadAction, button:unknown):PadOverrides|null {
  if (!PAD_ACTIONS.includes(action) || !isPadButton(button)) return null;
  const next=restorePadBindings(previous);
  const old=padBindingFor(next,action);
  const used=PAD_ACTIONS.find(other=>other!==action && padBindingFor(next,other)===button);
  const assign=(target:PadAction,physical:PadButton)=> {
    if (physical===PAD_BINDINGS[target]) delete next[target]; else next[target]=physical;
  };
  if (used) assign(used,old);
  assign(action,button);
  return next;
}

type PadFrame = { active:boolean; y:number; buttons:readonly boolean[]; pressed:readonly boolean[] };
export type ChroniclePadCommands = Record<PadAction,boolean> & { jumpHeld:boolean; diveHeld:boolean };
export function readChroniclePadCommands(overrides:PadOverrides,pad:PadFrame,swimming:boolean):ChroniclePadCommands {
  const pressed=(action:PadAction)=>pad.active && !!pad.pressed[padBindingFor(overrides,action)];
  const held=(action:PadAction)=>pad.active && !!pad.buttons[padBindingFor(overrides,action)];
  return {
    jump:pressed('jump'),jumpHeld:held('jump')||pad.active&&swimming&&pad.y<-.24,
    dash:!swimming&&pressed('dash'),diveHeld:pad.active&&swimming&&(pad.y>.24||held('dash')),
    attack:pressed('attack'),interact:pressed('interact'),swap:pressed('swap'),study:pressed('study'),
    equipment:pressed('equipment'),cast:pressed('cast'),map:pressed('map'),
  };
}
