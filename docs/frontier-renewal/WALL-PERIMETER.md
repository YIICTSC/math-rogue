# Wall perimeter brush / 囲い壁

Choose a plot, mark it as the first corner, select the opposite corner
and the wall material. Cyan lines show all missing edges, dashed grey
lines show retained construction, red marks unsupported edges, and amber
shows an invalid or unaffordable proposal. The price is the sum of the
individual missing walls only; existing walls, windows, their material,
doors and door open/closed state are retained. The ordinary wall editor
can add entrances after confirming the perimeter.

Nothing is changed until confirming. The same validator checks geometry
against existing walls, supporting height, water, furniture footprints,
material balance, dwelling and state revision; a blocked edge rejects
the whole operation. One undo / redo restores exact material balances,
walls and room settings, without changing old save schema or 5/7/9 estate
edge IDs. Finished room geometry controls actual door/window connectivity
and roof. The room settings for unaffected rooms stay attached to their
exact room footprints.

Four real viewport tests (568×320, 390×844, 844×390, 1200×850) passed
with three languages, exact preview price, open door and window retention,
complete enclosure, undo and redo, blocked water, save restoration and
no horizontal overflow. Model tests also checked stale/invalid requests,
height, water, multi-cell furnishing, 9×9 annex and unchanged old edges.
Scoped TypeScript passed.

[PC preview](views/perimeter-preview-1200.jpg) ·
[PC confirmed](views/perimeter-confirmed-1200.jpg) ·
[Portrait preview](views/perimeter-preview-390.jpg) ·
[Portrait confirmed](views/perimeter-confirmed-390.jpg).
