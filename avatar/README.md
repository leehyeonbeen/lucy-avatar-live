# How she is built

`avatar/` is a 3D character in a transparent, always-on-top window. It knows nothing about OpenCode: it reads states as JSON lines and can be used by anything else. `plugin/` is the part OpenCode loads; it starts the window and tells it what the session does.

```bash
./install.sh --build    # builds into local/build, where the plugin runs it; also after every change
```

How much she draws is chosen in the right-click menu under **Quality** (`QUALITY` in `main.js`): Best is everything at 60 pictures a second; Medium, the usual, has coarser shadows, three quarters of the points and 30 pictures a second; Low has no shadows of her parts on each other, no light from screens and embers, half the points and 20 pictures a second. What costs is the processor, not the graphics card: at work about 57%, 37% and 27% of one core, standing 25%, 12% and 7% (measured on an M5 Max). Hidden, she draws nothing.

A running avatar takes over a changed page by itself. A changed `Overlay.swift`, `init.js`, `voice.py` or `speak.py` needs `./install.sh` and **Reload** in the plugin settings.

| File | What it does |
| --- | --- |
| `plugin/init.js` | the Read and Talk buttons, what the session does, what she says |
| `plugin/voice.py`, `speak.py` | listening, speaking, lip levels; `voice.wav` is the sample of her voice, in Japanese, which gives her English its accent; `voice-ko.wav` is the one for Korean |
| `avatar/Overlay.swift` | the window: dragging, size, menu, clicks beside the character; and the chat window. Its messages are listed at the top |
| `avatar/page/chat.html` | what the chat window shows |
| `avatar/page/src/main.js` | states, clicks, camera |
| `avatar/page/src/motions.js` | every pose and motion, as data. Change or add motions here; the right-click menu is made from them |
| `avatar/page/src/body.js` | springs, joints, hands that stay out of the body, face |
| `avatar/page/src/finish.js` | how hair, skin, suit, cloth and leather take light. Which part is what stands in `character.json` under `finish` |
| `avatar/page/src/rig.js` | fits any VRM model to the body |
| `avatar/page/src/shared.js` | small helpers the body and the effects have in common |
| `avatar/page/src/effects/` | all that appears around her: screens, cable, smoke, bubbles, the monowire, the moon and more |
| `characters/` | who she is: settings, model, personality |
| `tools/` | only for making things again: her model, two pictures, and the GIFs of the README |
| `local/` | all that is built or downloaded, and her chat; not in git |

Try the window by hand:

```bash
cd local/build
(sleep 3; echo '{"type":"show","clip":"coding"}'; sleep 8; echo '{"type":"alarm"}'; sleep 12) | ./avatar-overlay 400 200 236 "$PWD"
```

## Characters

To add one you need a model in the VRM format, 0.x or 1.0, for example from [VRoid Hub](https://hub.vroid.com), [BOOTH](https://booth.pm) or VRoid Studio.

1. Put the model at `characters/<name>/<name>.vrm`.
2. Create `characters/<name>/character.json` with at least `{ "name": "Rebecca" }`.
3. Run `./install.sh --build`, then choose the character in the right-click menu.

All motions work with any model: it is scaled to one height, and hands keep out of the body as measured on the model. How the character talks is in `characters/<name>/personality.md`, as plain instructions in English: first how she talks, which always counts, and after a line of `---` who she is, which only counts in her own chat window. Without the file the voice and the chat are friendly and neutral. The rest is optional:

| Setting | Meaning |
| --- | --- |
| `credit` | who made the model, and its licence |
| `callers` | who calls: `[{ "name": "...", "picture": "file.jpg" }]`. The picture is square and lies next to the model |
| `motions` | `{ "skip": ["smoke"], "weight": { "phone call": 4 } }`: leave motions out, or make some more likely; by itself each is as likely as the others (1) |
| `says` | what she may say when she is clicked: for a reaction in `TOUCH` of `motions.js`, and for `thinking` and `working`, a list of `["English", "Korean"]`. The voice stays silent at Korean of two or three syllables. `./install.sh` makes the sound of new ones beforehand; until then a line is its first take, which is less even |
| `finish` | which parts are hair, skin, suit, tights, cloth and leather, as patterns of their names |
| `iris` | light in the eyes: the material of the irises, and where they are in its 1024 x 1024 texture, `[x, y, width / 2, height / 2]` |
| `eyeDepth` | metres from the eye bone to the front of the eye, for the glow around it; 0.03 if left out |
| `mouth` | where the lips are, seen from the head bone: `[left, up, ahead]` in metres, for cigarette and breath; `[0, 0, 0.11]` if left out |
| `lips` | where the mouth of a bottle is set on the lips; a little below and ahead of `mouth` if left out |
| `blush` | where a cheek is, in metres from the head bone, and how wide it blushes: `[left, up, ahead, width]`; no blush if left out |
| `sweat` | where sweat is on the face, in metres from the head bone: `runs`, the ways beads take as points on the skin, and `still`, beads that stay, each `[left, up, ahead, width]`; no sweat if left out |
| `tint` | pattern of the material names that take on the colour of the screens |
| `loose` | pattern of the parts that hang on the body and do not keep hands away, such as a bag |
| `tuck` | `[pattern, metres]`: skin under clothes that comes through them when she bends far is drawn in by that much |
| `cable` | the cable from the `deck` on the belt to the `port` in the neck; without it that scene is left out. See `lucy/character.json` |

## Making Lucy's model again

`characters/lucy/lucy.vrm` is ready to use. This is only needed after a change to `tools/build_rig.py`. The downloads stay out of the repository.

1. Download [LUCY (EDGERUNNER)](https://sketchfab.com/3d-models/lucy-edgerunner-1042ed786b0946b6b1aa910cfb37e96c) by Adwerd Jr. (needs a free account), original format, and unzip it into `local/lucy`, so that `source/` and `textures/` are in there.
2. Download `Lucy__VRoid___CyberPunk_.vrm` from [Lucy \[VRoid\] \[CyberPunk\]](https://booth.pm/en/items/4718874) by Kaoz and save it as `local/lucy/hands.vrm`. Only its hands are used.
3. `brew install uv; brew install --cask blender`, then `./install.sh --model`.

`tools/export_parts.py` reads the model with Blender and writes `parts.npz`; `tools/build_rig.py` adds bones, hands, a mouth, expressions and hair springs and writes `lucy.vrm`. The result is the same every time.
