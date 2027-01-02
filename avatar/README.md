# How the avatar is built

`avatar/` is a 3D character in a transparent, always-on-top window. It knows no app: it reads states as JSON lines and can be used by anything. `apps/` starts the window and tells it what a session does: `common/` is what every app shares, and each app has a folder of its own beside it.

```bash
./install.sh --build    # builds into local/build and puts it into LucyAvatarLive.app; also after every change
```

The drawing quality is chosen with the button **Rendering** beside the avatar (`QUALITY` in `main.js`): Best, the usual, is everything; Medium has three quarters of the points; Low has half of them, no shadows of body parts on each other and no light from screens and embers. **Frames per second** is Auto unless chosen otherwise: it draws 30 when there is little movement, 60, and 120 in fast motions. A hidden avatar draws nothing.

A running avatar starts again by itself. A change in `apps/` needs `./install.sh` and **Reload** in the plugin settings.

| File | What it does |
| --- | --- |
| `apps/common/lucy.js` | what the avatar shows, says and reads aloud, and Talk, beside any app. What an app must give it is listed at the top |
| `apps/common/prompts.js` | what the models are asked to write for the voice |
| `apps/common/box.js` | how what was said gets into the box of an app and is sent |
| `apps/opencode-desktop/` | the part OpenCode Desktop loads: its box, the Talk button |
| `apps/opencode/` | what OpenCode Desktop and the CLI share: the events of the server |
| `apps/opencode-cli/` | the part the OpenCode CLI loads |
| `apps/common/voice.py`, `speak.py` | listening, speaking, lip levels; `voice-en.wav`, `voice-ja.wav` and `voice-ko.wav` are the voice samples |
| `avatar/Overlay.swift` | the window: dragging, size, menu, clicks beside the character; the chat window; and the one voice for all apps (`Voice`). Its messages are listed at the top |
| `avatar/page/chat.html` | what the chat window shows |
| `avatar/page/src/main.js` | states, clicks, camera |
| `avatar/page/src/motions.js` | every pose and motion, as data. Change or add motions here; the right-click menu is made from them |
| `avatar/page/src/body.js` | springs, joints, hands that stay out of the body, face |
| `avatar/page/src/finish.js` | how hair, skin, suit, cloth and leather take light. Which part is what stands in `character.json` under `finish` |
| `avatar/page/src/rig.js` | fits any VRM model to the body |
| `avatar/page/src/shared.js` | small helpers the body and the effects have in common |
| `avatar/page/src/effects/` | all that appears around the character: screens, cable, smoke, bubbles, the monowire, the moon and more |
| `characters/` | each character: settings, model, personality |
| `tools/` | only for making things again: Lucy's model and two pictures |
| `local/` | all that is built; not in git. What is downloaded and the private chat are in `~/Library/Application Support/LucyAvatarLive` |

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

All motions work with any model: it is scaled to one height, and hands keep out of the body as measured on the model. How the character talks is in `characters/<name>/personality.md`, as plain instructions in English: manner of speaking and background. Its first paragraph, how the character talks, goes with everything the character says except the fixed lines for clicks; the rest only with the private chat. Without the file the voice and the chat are friendly and neutral. A square `face.webp` beside it is the picture in the chat window. The rest is optional:

| Setting | Meaning |
| --- | --- |
| `credit` | who made the model, and its licence |
| `callers` | who calls: `[{ "name": "...", "picture": "file.jpg" }]`. The picture is square and lies next to the model |
| `motions` | `{ "skip": ["smoke"], "weight": { "phone call": 4 } }`: leave motions out, or make some more likely; by itself each is as likely as the others (1) |
| `says` | lines the character may say when clicked: for a reaction in `TOUCH` of `motions.js`, and for `thinking` and `working`, a list of `["English", "Korean"]`. The voice stays silent at Korean of two or three syllables. Each is made when it is said |
| `finish` | which parts are hair, skin, suit, tights, cloth and leather, as patterns of their names |
| `iris` | light in the eyes: the material of the irises, and where they are in its 1024 x 1024 texture, `[x, y, width / 2, height / 2]` |
| `eyeDepth` | metres from the eye bone to the front of the eye, for the glow around it; 0.03 if left out |
| `mouth` | where the lips are, seen from the head bone: `[left, up, ahead]` in metres, for cigarette and breath; `[0, 0, 0.11]` if left out |
| `lips` | where the mouth of a bottle is set on the lips; a little below and ahead of `mouth` if left out |
| `blush` | where a cheek is, in metres from the head bone, and how wide it blushes: `[left, up, ahead, width]`; no blush if left out |
| `sweat` | where sweat is on the face, in metres from the head bone: `runs`, the ways beads take as points on the skin, and `still`, beads that stay, each `[left, up, ahead, width]`; no sweat if left out |
| `tint` | pattern of the material names that take on the colour of the screens |
| `loose` | pattern of the parts that hang on the body and do not keep hands away, such as a bag |
| `tuck` | `[pattern, metres]`: skin under clothes that comes through them when the body bends far is drawn in by that much |
| `cable` | the cable from the `deck` on the belt to the `port` in the neck; without it that scene is left out. See `lucy/character.json` |

## Making Lucy's model again

`characters/lucy/lucy.vrm` is ready to use. This is only needed after a change to `tools/build_rig.py`. The downloads stay out of the repository.

1. Download [LUCY (EDGERUNNER)](https://sketchfab.com/3d-models/lucy-edgerunner-1042ed786b0946b6b1aa910cfb37e96c) by Adwerd Jr. (needs a free account), original format, and unzip it into `local/lucy`, so that `source/` and `textures/` are in there.
2. Download `Lucy__VRoid___CyberPunk_.vrm` from [Lucy \[VRoid\] \[CyberPunk\]](https://booth.pm/en/items/4718874) by Kaoz and save it as `local/lucy/hands.vrm`. Only its hands are used.
3. `brew install uv; brew install --cask blender`, then `./install.sh --model`.

`tools/export_parts.py` reads the model with Blender and writes `parts.npz`; `tools/build_rig.py` adds bones, hands, a mouth, expressions and hair springs and writes `lucy.vrm`. The result is the same every time.

The pictures of the moon and the earth are from NASA: [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), [EPIC](https://epic.gsfc.nasa.gov/).
