// What happens in docs/controls.gif, for record.py: window.scene(name) sets it up, window.next(seconds) plays on.
{
  const all = () => document.getElementById("buttons"), one = (name) => all().querySelector(`[data-name=${name}]`), gaze = window.G; // as record.py keeps it
  const middle = (e, part = 0.5) => { const r = e.getBoundingClientRect(); return [r.left + r.width * part, r.top + r.height / 2]; };
  const choice = (name, word) => [...one(name).querySelectorAll(".grid span")].find((e) => e.firstChild.textContent === word);
  const now = { fps: 60, quality: "best", size: 1, sizes: [0.65, 1, 1.4], volume: 1, speed: 1.1, voice: "off" };
  const chosen = (name, value) => { if (name in now) avatar.settings(Object.assign(now, { [name]: value })); if (name === "talk") avatar.voicing("Listening", true); };

  const arrow = document.createElement("div");
  arrow.innerHTML = `<svg width="26" height="34" viewBox="-1 -1 18 24" style="position:absolute;left:-1px;top:-1px"><path d="M0 0V17.5L4 13.8L6.8 20.1L9.6 18.9L6.8 12.8L12.3 12.4Z" fill="#fff" stroke="#0a0a0e" stroke-width="1.3" stroke-linejoin="round"/></svg><i style="position:absolute;box-sizing:border-box;border:2.5px solid #ffd84d;border-radius:50%"></i>`;
  arrow.style.cssText = "position:fixed;left:0;top:0;z-index:9;pointer-events:none";
  let at = [0, 0], path = null, pressed = -9, time = 0, steps = [], hand = false, talks = 0;
  const go = (to, seconds = 0.7) => { path = { from: at, to, begun: time, seconds }; };
  const press = () => { pressed = time; avatar.click(at[0] / innerWidth, at[1] / innerHeight); };

  const SCENES = {
    buttons: [
      [0.2, () => go([innerWidth * 0.5, innerHeight * 0.5], 0.8)],
      [1.9, () => go(middle(one("voice")))], [2.8, press],
      [3.4, () => go(middle(choice("voice", "English")))], [4.3, press],
      [5.1, () => go(middle(one("volume")))], [6, press],
      [6.4, () => go(middle(one("volume").querySelector(".rail"), 0.5))], [7.2, () => { pressed = time; hand = true; go(middle(one("volume").querySelector(".rail"), 1), 0.8); }],
      [8.2, () => { hand = false; }], [8.5, () => go(middle(one("talk")), 0.8)], [9.5, press],
      [10.3, () => go([innerWidth * 0.97, innerHeight * 0.75], 0.8)],
    ],
    talk: [
      [0, () => { avatar.play("standby", "stand"); avatar.voicing("Listening"); }],
      [1.4, () => { avatar.play("listening", "hand on hip"); avatar.voicing("Hearing you"); }],
      [4, () => { avatar.play("thinking", "choose a plan"); avatar.voicing("Transcribing"); }],
      [4.9, () => avatar.voicing("Thinking")],
      [7.2, () => avatar.voicing("Making voice")],
      [8, () => { avatar.play("speaking", "thumbs up"); avatar.voicing("Speaking"); avatar.caption("Fixed. One line was off.", true); talks = 1; }],
      [10.4, () => { talks = 0; }],
      [10.9, () => { avatar.play("standby", "stand"); avatar.caption("", true); avatar.voicing("Listening"); }],
    ],
  };

  window.scene = (name) => {
    avatar.gaze = () => {}; avatar.pump = ((pump) => (mine) => mine === "mine" && pump(true))(avatar.pump);
    document.head.append(Object.assign(document.createElement("style"), { textContent: "#buttons, #caption, #voicing { transition: none !important; }" }));
    document.body.style.background = "linear-gradient(rgb(17 19 28), rgb(31 33 48))";
    steps = [...SCENES[name]]; at = [innerWidth * 0.97, innerHeight * 0.75];
    if (name === "buttons") { document.body.append(arrow); avatar.buttons().send = chosen; chosen("voice", "off"); }
  };

  window.next = (seconds) => {
    while (steps.length && time >= steps[0][0] - 1e-6) steps.shift()[1]();
    time += seconds;
    if (path) { const k = Math.min(1, (time - path.begun) / path.seconds), ease = k * k * (3 - 2 * k); at = path.from.map((v, n) => v + (path.to[n] - v) * ease); if (k === 1) path = null; }
    if (hand) avatar.slide(at[0] - innerWidth / 2, at[1] / innerHeight, !path);
    avatar.simulate(seconds, talks);
    if (arrow.isConnected) gaze(0, 0, true, at[0] / innerWidth, at[1] / innerHeight);
    avatar.pump("mine");
    const age = (time - pressed) / 0.45, ring = arrow.querySelector("i"), wide = 16 + 34 * Math.min(1, age);
    arrow.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    Object.assign(ring.style, { width: wide + "px", height: wide + "px", left: -wide / 2 + "px", top: -wide / 2 + "px", opacity: age < 1 ? 1 - age : 0 });
  };
}
