# Eight construction finishes / 建築材8種類

Four original finishes remain byte-for-byte identified by the old indices
(0 timber, 1 stone, 2 brick, 3 celadon). Four original procedural finishes
are added: lime plaster (4, ore), blue slate (5, ore with one-unit premium),
bamboo (6, timber), and terracotta mosaic (7, ore with one-unit premium).
All use deterministic repeating projected SVG patterns: plaster trowel
marks and mottling, chipped slate layers, bamboo grain and raised reed
nodes, patterned octagonal mosaic tiles. Floors, walls, raised decks,
stairs, edge fixtures and roofs display the corresponding finish. Art is
code-native: no new texture bitmap or image request, no added raster size.

The 0–31 normal/mirrored legacy structural IDs and 1000–1007 additional
stair-direction IDs have their original semantics and costs. 1100–1139
are reserved (10 per added material) for four shapes, mirrors, and two
additional stair directions. Furniture IDs, footprints, terrain and
stable 5/7/9 plot and edge IDs remain unchanged. Refinish changes the paid
material without changing facing or opening; walls/windows/doors, room
roof, floor-area brush, perimeter, blueprint cost, reclaimed goods and
undo/redo all use the same material decoder.

The final model test enumerated every shape, mirror and stair facing for
all eight finishes, tested actual placement/refund, ascent and sideways
collision, legacy/new stack alignment and material refinish, and four new
floor/edge/door/window/roof/blueprint/save cases. Existing save IDs do not
require migration. The new unallocated material sentinel is 8 and the
next unallocated structural ID is 1140; older negative validator tests
retain their original meaning using the new sentinel.

Four real UI viewport tests, three display languages, actual new floors,
slate enclosed room, open door/window, selected mosaic roof, bamboo stair,
plaster wall, exact undo/redo and save/reopen passed. These are real
in-game board screenshots, not illustrative mockups.

[568×320](views/building-materials-568.jpg) ·
[390×844](views/building-materials-390.jpg) ·
[844×390](views/building-materials-844.jpg) ·
[1200×850](views/building-materials-1200.jpg) ·
[Roof](views/building-materials-roof.jpg).
