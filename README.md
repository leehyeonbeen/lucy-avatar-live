# LucyAvatarLive

<p align="center"><img src="docs/demo.gif" width="100%" alt="In the Claude Mac app, /lucy-avatar-toggle attaches Lucy to the session. Lucy reacts to a click, hears a request said with Talk and works on it. Then all four apps: Claude Mac app, Claude Code CLI, OpenCode Mac app and OpenCode CLI, where Lucy works, tells what was done, listens or is touched"></p>

<p align="center"><a href="https://www.youtube.com/shorts/KG90C70Mbuw">Watch with sound on YouTube</a></p>

Lucy stands on your Mac desktop and shows what your coding agent is doing.

With the voice, Lucy reads the replies aloud and talks with you, in English, Japanese or Korean.

<div align="center">


|         Works with         | Local sessions | Remote sessions (SSH) |
| :------------------------: | :------------: | :-------------------: |
|   ***OpenCode Mac app**   |       ✓       |          ✓          |
|        OpenCode CLI        |       ✓       |          –          |
| Claude Mac app (Code tab) |       ✓       |                      |
|      Claude Code CLI      |       ✓       |          –          |


</div>

**The OpenCode Mac app is recommended:** it works with both local and remote sessions.

## Install

```bash
curl -fsSL https://leehyeonbeen.github.io/lucy.sh | bash
```

It needs `xcode-select --install` and `brew install node` once. Choose your apps, and whether you want the voice:

<p align="center"><img src="docs/install.gif" width="70%" alt="The installer asks for the apps and the voice, and builds. Then LucyAvatarLive is opened with Spotlight, Lucy appears, and /lucy-avatar-toggle in Claude attaches Lucy to it"></p>

<div align="center">


|                            | Without voice |       With voice       |
| :-------------------------: | :-----------: | :---------------------: |
|             Mac             |   macOS 13   | macOS 15, Apple silicon |
|            Disk            |    0.1 GB    |         5.6 GB         |
| Memory, shared with the GPU |    1.5 GB    |         6.5 GB         |

</div>

The voice is optional. It runs on your Mac's local GPU, not in the cloud.

To speak to Lucy, open [Hex](https://anoma.ly/hex/) once, which comes with the voice, and choose a speech model.

## Use

Type this to your agent to attach Lucy to the session, and again to detach Lucy:

```
/lucy-avatar-toggle
```

Rest the mouse on Lucy for the buttons, with Talk among them:

<p align="center"><img src="docs/controls.gif" width="100%" alt="Buttons appear beside the avatar: voice language, volume, Talk. Then Talk: Lucy listens, and your words appear overhead as you speak; then Lucy thinks and answers, and a sign shows which. Then private talk: the sign turns purple, and a press on Talk brings Lucy back to the session"></p>

With the mouse on Lucy:

<p align="center"><img src="docs/hands.gif" width="100%" alt="Rest the mouse on Lucy: buttons. Drag: move. Scroll or pinch: resize. Swipe sideways: turn. Click: a reaction. Right-click: any motion"></p>

The rest is in the app **LucyAvatarLive**, which also tells you when there is an update and installs it:

<p align="center"><img src="docs/app.gif" width="55%" alt="The window of LucyAvatarLive: Talk is turned on, then Private talk, then Talk again, another language model is chosen, and Status shows what is installed"></p>

## Motions

183 in all, four of each here:

<div align="center">


|              | Motions |                                                                                          |
| :----------: | :-----: | :--------------------------------------------------------------------------------------: |
| **Thinking** |   17   |             ![A plan, a cube, a duck that listens, a crouch](docs/think.gif)             |
| **Working** |   17   |             ![A breach, a copy, the monowire, a deep dive](docs/work.gif)             |
|  **Tools**  |    2    | ![Web search: a globe. Subagents: small copies of Lucy fly out and work](docs/tools.gif) |
| **Waiting** |   44   |            ![A cigarette, a braindance, the moon, a lighter](docs/breaks.gif)            |
| **Speaking** |   24   |                ![A slide, a snap, a thumbs up, who knows](docs/talk.gif)                |
| **Touched** |   78   |           ![Clicks: the wire drawn, a kick, an elbow, a smack](docs/touch.gif)           |

</div>

## Credits

Lucy is a character of *Cyberpunk: Edgerunners*. This is fan work for personal, non-commercial use: [CC BY-NC 4.0](LICENSE). The works below keep their own terms.

<div align="center">


| Part                                | Original                                                                                              | By                            | Licence                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| Body, face, hair, clothes (changed) | [LUCY (EDGERUNNER)](https://sketchfab.com/3d-models/lucy-edgerunner-1042ed786b0946b6b1aa910cfb37e96c) | Adwerd Jr.                    | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| Hands (changed)                     | [Lucy \[VRoid\] \[CyberPunk\]](https://booth.pm/en/items/4718874)                                     | Kaoz                          | anyone may use it; no commercial, violent or sexual use         |
| Icons                               | [Lucide](https://lucide.dev/license)                                                                  | Lucide                        | ISC, in part MIT                                                |
| Voice samples, English and Japanese | [Lucy's lines in *Wuthering Waves*](https://wutheringwaves.fandom.com/wiki/Lucy/Voicelines)           | Emi Lo, Aoi Yuuki; Kuro Games | © Kuro Games; not under this project's licence                 |
| Voice sample, Korean                | made with[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) VoiceDesign                                 |                               |                                                                 |

</div>

How the model was made: [`avatar/README.md`](avatar/README.md).

## Support

<a href="https://buymeacoffee.com/leehyeonbeen"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="50"></a>

This supports work on the code, not the character or the 3D model. The app is free, and nothing is given in return.
