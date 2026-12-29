# Room blueprint / 部屋の複製

Select a roofed rectangular room on level dry land, capture its structural
blueprint, then choose a new empty northwest plot for the same footprint.
Mixed floor materials, walls, windows, doors (material and facing/open state)
and roof finish are faithfully translated using stable coordinate IDs.
Furniture, contents, ownership, terrain, room purpose and names are not copied.
Elevated structures/stairs and nonrectangular/unsupported rooms are not valid
sources.

Preview uses cyan edges and cells for a valid destination, red for conflicting
cells/edges, amber for other invalid conditions, and shows exact timber,
ore and relic requirements including door/window fittings. The complete
destination must fit within the yard, be dry, level, empty and not touch
existing walls. All costs are charged once for the entire confirmed room.
The original and neighboring rooms, furniture and settings remain unchanged.
The same source can be stamped again at another legal position for another
full payment. No copy is possible without an existing source.

A single undo/redo restores the whole confirmed room and exact materials.
A game reload keeps the new construction but not session-only tool state.
No new save schema or new building-part ID is required.

Four real screen sizes with three languages, exact mixed-material amounts,
real copied room/roof and open door/window, occupied/water/height rejection,
undo/redo and saved restoration, plus 9×9 annex model validation.
[PC preview](views/blueprint-preview-1200.jpg) ·
[PC built](views/blueprint-confirmed-1200.jpg) ·
[Portrait preview](views/blueprint-preview-390.jpg) ·
[Portrait built](views/blueprint-confirmed-390.jpg).
