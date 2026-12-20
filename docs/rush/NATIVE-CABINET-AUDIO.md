# Rush native cabinet audio

A real playable Rush cabinet and an opened full game in the Game Library own game audio. The Rush music scene stays registered but silent while the cabinet owns audio: existing Rush feedback/foley/voice tails are invalidated when ownership begins, and in-play count ticks are skipped. On return, the correct shell track is selected before its scene gain is restored. READY, feedback/results, and the library play their existing shell audio. Pausing a playable cabinet keeps the shell silent and silences the cabinet outputs until play resumes.

Current cabinet effects and opt-in original synthesized soundtracks stay local to each game. The mounted Rush-only output adapter can apply the player's global music and SFX preferences separately without resetting cabinet mute switches or delegating audio to another mode. The stand-alone simulator and direct cabinet embeds without that adapter retain their previous audio paths. Games without audio and embedded variants designed without their opt-in local music remain quiet; no ROMs or external/original media have been added.

The browser proof drives real keyboard input on the Rush and full Game Library paths and inspects actual started audio nodes and output buses, including stale shared audio, master levels, pause, and leaving. Physical-device output is not covered.
