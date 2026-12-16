# Arduboy FX simulator (debug)

The simulator is a development mini-game only. Run Vite with
VITE_ENABLE_DEBUG_FEATURES=true, then use the existing debug mode or
?adminDebug=1. The standard mini-game menu, recent mini-games and assignments
do not list this entry. The app and the mini-game router both enforce the
existing debug-mode flag.

* The first column is the Cart Builder snapshot. Browse the list or search
  FX. Choosing a title does not fetch its files. Play retrieves just that
  title's publicly linked Intel HEX and the selected FX data/save components.
* Save .bin creates a **one-title Arduboy FX flashcart locally**. It does not
  save the current play progress or redistribute the original collection.
* Open files accepts a compatible flashcart BIN, an Arduboy package, or a
  program .hex plus its matching optional FX .bin (and optional -save.bin).
  An FX-data-only BIN is not a standalone game. In the flashcart menu, Right
  selects the category, Down selects a title, and A starts it.
* Arrow keys and A/Z, B/X/S are keyboard controls. On touch devices the
  official Ardens controls are shown underneath the LCD inside the original
  学ロ POCKET enclosure. For the flashcart menu, hold a direction or A
  briefly if a quick tap does not register. The engine does not use an Arduboy hardware
  port, and does not write a cartridge or the user's device.
* The application does not include game ROMs, games' FX binary data, or a
  persistent emulator save. Selecting a local file transfers it to the
  page's isolated emulator frame, never to an external server. Internet
  access is needed to fetch the engine, and catalog games also need their
  original hosting to work. The file reader validates the format and size;
  hardware-specific or custom formats may still be unsupported.

## Engine and attribution

[Ardens](https://github.com/tiberiusbrown/Ardens) is tiberiusbrown's MIT-licensed
simulator ([LICENSE.txt](https://github.com/tiberiusbrown/Ardens/blob/master/LICENSE.txt)).
The app does not redistribute its assets. It loads the official minimal
ArdensPlayer JS (167,628 bytes) and WASM (1,174,751 bytes) from an [immutable
upstream revision](https://github.com/tiberiusbrown/Ardens/tree/8c9613852ce503f6ddcc181a3c9f777faf275268),
with SHA-384 integrity checks and exact byte limits. The frame is isolated
and only permits two fixed asset fetches at the protocol layer; no upstream
player HTML, analytics or arbitrary ROM-provided web code is included.
For upstream dependency credits and the bootloader's separate license, see
[Ardens dependencies](https://github.com/tiberiusbrown/Ardens#dependencies) and
[the upstream bootloader license](https://github.com/tiberiusbrown/Ardens/blob/master/src/boot/cathy3k_LICENSE).
Individual game authors, sources and rights are separate from the simulator.

For the exact source list, see [the debug catalog verification](arduboy-debug-catalog.md).
