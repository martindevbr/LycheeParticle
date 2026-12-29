# Where the sounds come from

`web/sounds.mp3` and `web/ambience.mp3` are cut from recordings in the public domain (CC0) on opengameart.org. Nothing has to be named, but here they are:

- wood, doors, stone, glass, metal, splashes: "100 CC0 metal and wood SFX", "100 CC0 SFX", "100 CC0 SFX #2", "75 CC0 breaking / falling / hit SFX", "80 CC0 RPG SFX", "40 CC0 water / splash / slime SFX" (rubberduck); "Door open, door close set" and "Impact" (qubodup); "35 wooden cracks/hits/destructions" (Independent.nu); "Tree chop, fall, thud"
- steps, cloth, leather: "50 RPG sound effects" (Kenney); "Fantozzi's footsteps"; "42 snow and gravel footsteps" (Corsica_S); "Different steps on wood, stone, leaves, gravel and mud"
- swimming and falling into water: "Skippy Fish water sound collection"; "Water splash and sand footsteps"
- zombies: "Zombies sound pack"
- wind, night, caves, rain, river, fire, under water: "CC0 nature, rain, water ambiences" (AustralWaves)

Made by a model of sound (EzAudio, MIT) and then softened: drink, hurt, die, bow, sneeze, boom, birds, lava.

`tools/sounds/make.py OLD_WEB OUT` cuts them. It wants the packs unpacked in `x/` and single files in `dl/` of the folder it runs in. Each sound gets
a round attack, a low-pass that fits what it is (wood 1.9 kHz), a short end and the loudness of the others; a peak is rounded and never cut.
One blow of a tool gives one sound, when it is seen to land (`_lands` in `src/play/hand.lych`).
