# opencode-lucy-avatar

<p align="center"><img src="docs/demo.gif" width="100%" alt="Lucy appears smoking, takes a call from David, thinks about a request, plugs in and works, and turns red at an error"></p>

<p align="center">
  <a href="https://www.youtube.com/shorts/33iqJHb8ZFc"><img src="docs/shorts-en.jpg" width="36%" alt="Watch the short in English on YouTube"></a>
  <a href="https://www.youtube.com/shorts/Nv6D92iJFVQ"><img src="docs/shorts-kr.jpg" width="36%" alt="Watch the short in Korean on YouTube"></a>
  <br>Watch with sound: <a href="https://www.youtube.com/shorts/33iqJHb8ZFc">English</a> · <a href="https://www.youtube.com/shorts/Nv6D92iJFVQ">한국어</a>
</p>

An OpenCode Desktop plugin. Lucy stands on your screen and shows what the session is doing. Can run locally.

- **Lucy** is amber while the session thinks, teal while it works, red when something fails. On a long wait she gets bored.
- **Voice mode** (optional) says the point of each reply aloud. Choose it with the buttons beside her legs; a click on what she says stops it.
- **Talk** (optional) is a hands-free conversation with the session. Its button is beside her legs and in the chat box. What you said is also in the history of Hex.
- She speaks **English**, **Korean**, or the language of the reply (**Adaptive**).

## Controls

<p align="center"><img src="docs/controls.gif" width="70%" alt="Buttons come beside her legs: voice mode, volume, Talk. Then Talk: she listens, thinks and answers, and a sign over her head shows which"></p>


| You             | She                                                                                    |
| --------------- | -------------------------------------------------------------------------------------- |
| Drag            | moves                                                                                  |
| Right-drag      | turns around                                                                           |
| Scroll or pinch | grows or shrinks                                                                       |
| Click           | reacts, angrier each time, and sometimes talks back: aloud with voice mode             |
| Rest the mouse on her | small buttons come beside her legs: Talk, private chat, voice mode, volume, speed, frames per second, quality, size, face front, hide |
| Right-click     | opens the menu of all her motions                                                      |
| `/lucy-avatar`  | hides or shows                                                                         |

**Private chat** opens a small chat window with her, with no tools. She speaks with the model of the session; another can be chosen there. How she talks is in [`personality.md`](characters/lucy/personality.md).

## What she does

**109 motions** and **98 touch reactions**, all in her right-click menu.


|              |                                                                                        |
| ------------ | -------------------------------------------------------------------------------------- |
| **Thinking** | ![Plans, notes, a cube, a pen, a duck, a crouch, hands on her hips, a closer look](docs/think.gif) |
| **Working**  | ![A web search, an edit, a breach, her double, the monowire, a deep dive, agents, a large screen](docs/work.gif) |
| **Waiting**  | ![A cigarette, a lighter, a spinner, a braindance, a heart, water, the moon, a bubble](docs/breaks.gif) |
| **Speaking** | ![A slide, a secret, a snap, a thumbs up, first and second, brushed aside, underlined, who knows](docs/talk.gif) |
| **Touched**  | ![Clicks: a sore head, the wire drawn, a poke back, a start, a smack, a kick, an elbow, a heel](docs/touch.gif) |

## System requirements

Made for one machine and tested only there.


|                  | Tested with                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| Computer         | Apple Silicon Mac: M5 Max, 128 GB, macOS 27.2                                                                |
| OpenCode Desktop | 2.6.6                                                                                                        |
| Disk             | 0.1 GB; 6 GB more with voice mode and Talk                                                                     |
| Tools            | Node 24, Xcode command line tools; for voice mode and Talk also uv 0.11, ffmpeg 9,[Hex](https://anoma.ly/hex/) 3.9 |

## Install

```bash
brew install node
xcode-select --install
./install.sh
```

- The avatar alone installs nothing outside this folder and OpenCode's config folder.
- It asks whether to add **voice mode** and **Talk**; `./install.sh --voice` adds them later. They install:
  - with Homebrew, if missing: [uv](https://docs.astral.sh/uv/), [ffmpeg](https://ffmpeg.org/) and [Hex](https://anoma.ly/hex/), which hears you in Talk. Give Hex a speech model once.
  - into this folder: Python packages (mlx-audio, sounddevice) and about 6 GB of voice models (Qwen3-TTS, Silero VAD) from Hugging Face.
- Then allow **Lucy Avatar** in **Settings > Extensions > Plugins**. After an update, press **Reload** there.

## Model sources

Lucy is a character of *Cyberpunk: Edgerunners*. This is fan work, for personal, non-commercial use only: [CC BY-NC 4.0](LICENSE), except the work of the others named here, which keeps their terms.

[`lucy.vrm`](characters/lucy/lucy.vrm) is made from two models by other people. Their files are not in this repository; [`avatar/README.md`](avatar/README.md#making-lucys-model-again) says how to get them.


| Part                      | Original                                                                                                                     | By         | Licence                                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| Body, face, hair, clothes | [LUCY (EDGERUNNER)](https://sketchfab.com/3d-models/lucy-edgerunner-1042ed786b0946b6b1aa910cfb37e96c), Sketchfab, 7 Jan 2023 | Adwerd Jr. | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)                                                   |
| Hands                     | [Lucy \[VRoid\] \[CyberPunk\]](https://booth.pm/en/items/4718874), BOOTH                                                     | Kaoz       | Written in the file: anyone may use it; no commercial, violent or sexual use. Nothing is said about passing it on |

Changed: bones, expressions, a mouth, the hands and hair springs were added, and the page shades her anew.

Also used: NASA's [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) for the moon and a photograph by NASA's [EPIC camera](https://epic.gsfc.nasa.gov/) for the earth, and icons from [Lucide](https://lucide.dev/license) (ISC, in part MIT) for the buttons.

## More

- [`avatar/`](avatar/README.md): Lucy model
- [`characters/`](avatar/README.md#characters): other characters (Future work)
- [`tools/record.py`](tools/record.py): makes the GIFs on this page, except the first

## Support

<a href="https://buymeacoffee.com/leehyeonbeen"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="50"></a>

This supports work on the plugin's code, not the character or her model. The plugin is free, and nothing is given in return.
