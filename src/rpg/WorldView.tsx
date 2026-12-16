import LandscapeCompass from './LandscapeCompass';
import {legacyRegion} from './worldLandscape';
import React, { lazy, Suspense, useState } from "react";
import WorldCanvas from "./WorldCanvas";
import MachineLayerView from "./MachineLayerView";
import TransportDock from './TransportDock';
import EarthCrossingNotice from './earthWorld/EarthCrossingNotice';
import CavernDock from './CavernDock';
import ClimbingControls from './ClimbingControls';
import { RealmDock } from './RealmDock';
import "./machinery.css";
import { useRpgPreferences, updateRpgPreferences } from "./preferences";
import "./world3d.css";
const Scene = lazy(() => import("./WorldScene3D"));
type BoundaryProps = { children: React.ReactNode; onFailure: () => void };
class Boundary extends React.Component<BoundaryProps, { failed: boolean }> {
  declare readonly props: Readonly<BoundaryProps>;
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function WorldView(
  props: React.ComponentProps<typeof WorldCanvas> & {
    onEnergyRequest?:()=>void;
    onVoxelAction?: (a:import("./voxel").VoxelAction)=>void;
    paused?: boolean;
    inputBlocked?: boolean;
    presentation?: 'codeLab';
    facing: number;
    onFacing: (n: number) => void;
  },
) {
  const prefs = useRpgPreferences(),
    [failed, setFailed] = useState(false);
  const cinematic = !!props.courseCinematic;
  const unavailable = () => {
    setFailed(true);
    if (!cinematic) updateRpgPreferences({ mapView: "2D" });
  };
  if (props.paused) return null;
  return (
    <>
      {!failed && (cinematic || prefs.mapView === "3D") && !props.overview ? (
        <Boundary onFailure={unavailable}>
          <Suspense fallback={<WorldCanvas {...props} />}>
            <Scene {...props} onUnavailable={unavailable} />
          </Suspense>
        </Boundary>
      ) : (
        cinematic ? <WorldCanvas {...props} /> : <MachineLayerView {...props} />
      )}{" "}
      {!cinematic&&prefs.mapView==='2D'&&props.world.players[props.selfId]?.position3D&&(()=>{const pos=props.world.players[props.selfId].position3D!;return !legacyRegion(pos.x,pos.z)?<LandscapeCompass x={pos.x} z={pos.z} languageMode={props.languageMode}/>:null;})()}
      {!props.overview&&!props.inputBlocked&&props.world.earthProject&&<EarthCrossingNotice world={props.world} selfId={props.selfId} languageMode={props.languageMode}/>}
      {!props.overview && props.onVoxelAction && <TransportDock world={props.world} selfId={props.selfId}
        languageMode={props.languageMode} facing={props.facing} disabled={props.inputBlocked} send={props.onVoxelAction}/>}
      {!props.overview && props.onVoxelAction && <CavernDock world={props.world} selfId={props.selfId}
        languageMode={props.languageMode} disabled={props.inputBlocked} send={props.onVoxelAction}/>}
      {!props.overview && props.onVoxelAction && <ClimbingControls world={props.world} selfId={props.selfId}
        languageMode={props.languageMode} disabled={props.inputBlocked} send={props.onVoxelAction} twoD={prefs.mapView==='2D'}/>}
      {props.world.dimensionId&&props.onVoxelAction&&!props.inputBlocked&&<RealmDock world={props.world}
        player={props.world.players[props.selfId]} languageMode={props.languageMode} send={props.onVoxelAction}/>}
      {failed && (
        <button className="rpg-3d-fallback" onClick={() => setFailed(false)}>
          WebGL · 2D ✓
        </button>
      )}
    </>
  );
}
