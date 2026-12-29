// Loads the real YouTube, Vimeo, SoundCloud and Bandcamp players. Without this file, links open on their own site.
function themed(src) {
  if (!src.includes("bandcamp.com/EmbeddedPlayer/")) return src;
  const dark = document.documentElement.dataset.theme === "dark" ||
    (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  const bg = dark ? "1f1f1f" : "f8f8f8";
  const link = dark ? "ffffff" : "3a3a3a";
  return src.replace(/bgcol=[0-9a-fA-F]+/, `bgcol=${bg}`).replace(/linkcol=[0-9a-fA-F]+/, `linkcol=${link}`);
}
function play(link, src) {
  const frame = document.createElement("iframe");
  frame.className = link.className;
  frame.loading = "lazy";
  frame.allow = "autoplay; fullscreen; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.title = link.dataset.title;
  frame.src = src;
  link.replaceWith(frame);
  return frame;
}
for (const link of document.querySelectorAll("a[data-embed]")) {
  if (!link.dataset.embed) continue;
  // Bandcamp can't start by itself, so its player loads straight away and one press is enough.
  // Videos with no still of their own do the same.
  if (link.hasAttribute("data-live")) {
    const cover = link.querySelector("img"), tracks = link.dataset.tracks;
    const src = link.dataset.embed.replace("?autoplay=1", "");
    // Track lists stay light: Bandcamp's dark player makes the track names too faint to read.
    const frame = play(link, tracks ? src : themed(src));
    if (cover) frame.style.background = `url("${cover.src}") top / 100% auto no-repeat`; // Shown while it loads.
    if (tracks) {
      frame.classList.add("full");
      frame.style.setProperty("--list", `${tracks * 33 + 12}px`);
    }
    continue;
  }
  // Everything else waits for someone to press play.
  link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    play(link, themed(link.dataset.embed)).focus();
  });
}
