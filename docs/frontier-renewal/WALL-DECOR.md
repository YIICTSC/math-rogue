# Wall-mounted art / 壁面装飾

Six wall-only finishes reuse existing original Frontier artwork: woodland,
harbour and sky-city scenery in wood frames; the academy and woodland
crests, and the celestial chart on hanging plaques. They are not counted
as new art or as floor furniture; they reference the existing public
sprites and add no bitmap copies. Art is projected onto the actual wall
axis without mirroring its illustration. The art inherits the local
yard lighting and room/roof display. In cutaway view, the actual interior
face is visible; during edge editing, the selected plot side is displayed.

The wall editor exposes the decoration chooser when a real closed,
plain wall is selected. Each canonical edge has up to two independent
faces, provided that the selected side has a valid yard cell. Choose
a different adjacent cell to edit the opposite face. Pays the listed
timber/ore cost at mounting and returns exactly that amount when reclaimed.
Only one item per face; reclaim before replacement. Walls with art on
either face must have both faces reclaimed before removal or conversion
to a door/window. Repainting material retains the art. Decorative layers
do not occupy a floor cell or obstruct walking.

Build actions, including perimeter and room-blueprint stamping, preserve
original wall decorations. Blueprint duplicates the structural walls but
never art or belongings. Stable edge IDs on 5/7/9 estates retain placements.
A new optional validated wallDecor layer accepts old saves without it;
malformed records, absent walls, doors/windows, invalid IDs/faces and
overdrawn payments are rejected. Undo/redo restores exact material stock
and face-layer state, and reload retains the installed decorations.

Real browser tests exercised four plot-facing directions, opposite-face
selection and reclamation, physical wall removal/conversion disabled,
exact cost and undo/redo, night lighting with an actual installed lamp,
transparent roof, decoded image files and saved restoration across
568×320,390×844,844×390,1200×850 and three languages. These are real
yard screenshots; the day proof shows unobstructed artwork, while the
night proof includes the placed lantern.

[568](views/wall-decor-568.jpg) · [390](views/wall-decor-390.jpg) ·
[844](views/wall-decor-844.jpg) · [1200](views/wall-decor-1200.jpg) ·
[Night](views/wall-decor-night.jpg).
