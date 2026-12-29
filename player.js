// One audio element shared by every player, so only one beat plays at a time.
(() => {
  const players = [...document.querySelectorAll(".player")].map((el) => ({
    el, src: el.dataset.src, peaks: [], at: 0, length: 0,
    canvas: el.querySelector("canvas"), button: el.querySelector("button"),
    range: el.querySelector("input"), time: el.querySelector(".time"),
  }));
  if (!players.length) return;
  const audio = new Audio();
  let current = null;
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  function draw(p) {
    const { canvas } = p, w = canvas.clientWidth, h = canvas.clientHeight, dpr = devicePixelRatio || 1;
    if (!w) return;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d"), css = getComputedStyle(p.el);
    const ink = css.getPropertyValue("color"), rest = getComputedStyle(p.time).color;
    ctx.scale(dpr, dpr);
    const step = 5, n = Math.floor(w / step), done = p.length ? p.at / p.length : 0;
    for (let i = 0; i < n; i++) {
      const a = Math.floor((i / n) * p.peaks.length), b = Math.max(a + 1, Math.floor(((i + 1) / n) * p.peaks.length));
      const peak = p.peaks.length ? Math.max(...p.peaks.slice(a, b)) : 0, bar = Math.max(2, peak * h);
      const played = i / n < done;
      ctx.fillStyle = played ? ink : rest;
      ctx.globalAlpha = played ? 1 : 0.45;
      ctx.fillRect(i * step, (h - bar) / 2, 2, bar);
    }
  }
  function show(p) {
    p.time.textContent = clock(p.at || p.length);
    p.range.value = p.length ? (p.at / p.length) * 1000 : 0;
    p.range.setAttribute("aria-valuetext", `${clock(p.at)} of ${clock(p.length)}`);
    draw(p);
  }
  // The waveform comes from the MP3 itself, so there is nothing extra to export.
  async function load(p) {
    try {
      const data = await (await fetch(p.src)).arrayBuffer();
      const buf = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(data);
      const ch = buf.getChannelData(0), size = Math.ceil(ch.length / 600);
      for (let i = 0; i < ch.length; i += size) {
        let m = 0;
        for (let j = i; j < i + size && j < ch.length; j += 4) m = Math.max(m, Math.abs(ch[j]));
        p.peaks.push(m);
      }
      const top = Math.max(...p.peaks) || 1;
      p.peaks = p.peaks.map((v) => v / top);
      p.length = buf.duration;
    } catch {} // Without a waveform the player still works.
    show(p);
  }
  function setPlaying(p, on) {
    p.el.classList.toggle("playing", on);
    p.button.setAttribute("aria-label", p.button.getAttribute("aria-label").replace(/^\w+/, on ? "Pause" : "Play"));
  }
  function choose(p) {
    if (current === p) return;
    if (current) setPlaying(current, false);
    current = p;
    audio.src = p.src;
    audio.currentTime = p.at;
  }
  for (const p of players) {
    p.button.addEventListener("click", () => {
      if (current === p && !audio.paused) return audio.pause();
      choose(p);
      audio.play().catch(() => setPlaying(p, false));
    });
    p.range.addEventListener("input", () => {
      p.at = (p.range.value / 1000) * p.length;
      if (current === p) audio.currentTime = p.at;
      show(p);
    });
  }
  audio.addEventListener("play", () => setPlaying(current, true));
  audio.addEventListener("pause", () => setPlaying(current, false));
  audio.addEventListener("loadedmetadata", () => { current.length = audio.duration; });
  audio.addEventListener("timeupdate", () => { current.at = audio.currentTime; show(current); });
  audio.addEventListener("ended", () => { current.at = 0; show(current); });

  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { seen.unobserve(e.target); load(players.find((p) => p.el === e.target)); }
  }, { rootMargin: "300px" });
  players.forEach((p) => { draw(p); seen.observe(p.el); });
  const redraw = () => players.forEach(draw);
  addEventListener("resize", redraw);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw);
})();
