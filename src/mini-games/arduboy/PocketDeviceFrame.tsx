import type { ReactNode } from 'react';
import './arduboyDevice.css';

type Props = {
 lcd: ReactNode;
 directions: ReactNode;
 actions?: ReactNode;
 menu?: ReactNode;
 state?: string;
 controlsLabel?: string;
 /** Use a plain LCD slot, not the existing simulator's iframe layout. */
 native?: boolean;
 compact?: boolean;
};

/** Shared, presentation-only GAKURO POCKET housing. Inputs and engines are supplied by the caller. */
export function PocketDeviceFrame({lcd,directions,actions,menu,state,controlsLabel='ゲーム操作',native=false,compact=false}:Props) {
 return <div className="arduboy-case-well" data-pocket-native={native||compact||undefined} data-pocket-compact={compact||undefined}><div className="arduboy-console">
  {menu}
  <div className="arduboy-display" data-arduboy-state={state}>{lcd}</div>
  <div className="arduboy-controls-row" aria-label={controlsLabel}>
   <div className="arduboy-dpad">{directions}</div><div className="arduboy-ab">{actions}</div>
  </div>
 </div></div>;
}
