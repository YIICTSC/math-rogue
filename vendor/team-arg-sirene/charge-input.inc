// SRN_AB/inputs.h:55–74, MIT © 2016 TEAM a.r.g.
// Numeric state/ordering adaptation. Original weapons, SFX calls and assets are not included.
static int advanceCharge(bool pressed, bool thirtieth) {
  if (pressed) {
    tide.charging = true;
    if (thirtieth && tide.charge < 4) ++tide.charge;
  }
  if (!pressed && tide.charging) {
    tide.charging = false;
    const int released = tide.charge; // Use the stored tier before reset.
    tide.charge = 0;
    return released;
  }
  return -1;
}
