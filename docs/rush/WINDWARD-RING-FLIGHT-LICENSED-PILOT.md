# かざみの輪くぐり / Windward Ring Flight
An original noncombat glider game for the Learning Rogue Pocket cabinet. The Rush trial gives 25 seconds and two rings, and discovery requires the first physically traversed ring with the matching nose orientation and altitude. Takeoff, turning, flying through the wrong altitude, or approaching a correctly aimed ring without crossing do not qualify. The full version offers eight independently authored untimed routes, with separate progression and best score. Only an actual full-route clear saves the next route.
 
## Controls
- D-pad Left/Right changes the heading in fine 22.5° steps. A queues 90° counterclockwise turns.
- D-pad Up/Down trims altitude; B boosts in the heading direction.
- Ring openings and their arrows identify where and how to pass without relying on color. The LCD has Japanese and English glyphs and a monochrome option. The compact trial's terminal captions name only the result; the full cabinet describes its own A/B actions.
- Sound cues are newly synthesized on the native cabinet's SFX bus; there is no ambient soundtrack or imported sound material.
 
## Licensed scope
The creator's published Arduboy FX source [Escape From Earth @ f9ef1ff](https://github.com/jaychugstein/Escape-From-Earth/blob/f9ef1ff465702cd3f73607b8a1fac4ec128669b2/EscapeFromEarth/EscapeFromEarth.ino#L372-L407) includes rotation queuing, facing thrust and gravity/drag. The fixed-point implementation uses only these scoped rules under MIT. All scoring, stunt systems, characters, art, audio, maps, hardware libraries and ROMs are excluded. See the paired public source and MIT notices.
 
This standalone proof does not register the title in the normal app, change any shared catalog or existing save, or trigger a site deployment.
