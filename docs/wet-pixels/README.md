# Wet Pixels pilot — Learning Rogue
Upstream: https://github.com/DeadInternetStudios/wet-pixels @ 828d3289dfdaca91c031db447ecd8a18aa298773, CLI version 0.3.0. MIT software and procedural Sprite Fusion effects (see included licenses). No demonstration artwork, videos or music are used. Existing Learning Rogue character artwork stays unchanged.
The 3 runtime strips here contain 8 128×128 RGBA frames (1024×128) drawn by the verified Python CLI. Source 420 ms 24fps 10 cels are sampled evenly; the original game CSS cue clips the transient overlay to its existing 295 ms impact window. The animation is decorative only; old static art, damage text, accessibility, audio, positioning, timing, turn logic and saves are unchanged. In reduced motion or on asset failure, the original art must remain.
The exact generation script and proof are in the pilot archive. The player preview uses an existing Frontier walking sprite separately; the 3 strips are standalone, without baked character art. The non-runtime Fireflies and long effects are trial outputs only; not shipped.

## Runtime
The school-adventure quarter battle landing uses the three 8-cel sheets,
played with CSS steps in the established 295ms landing window. The existing
art is always underneath. The effect is omitted for miss/push/move, for
unrelated attack arts, for the non-quarter view, for disabled battle motion
and for OS reduced-motion; failed or malformed image loading never replaces
the original art. No new cue, gameplay state, sound or timing is introduced.
Public assets ship with both upstream license notices and an attribution file.

To regenerate in a fresh independent directory with the same pinned upstream
Python scripts and Pillow 13.0.0, set `WET_PIXELS_SCRIPTS` to the trusted
checkout's `skills/pixel/scripts`, then run `sh /path/to/generate.sh`.
The output strips can be compared with the three shipped WebP assets.
