// Home and Beats on wide windows: three columns, newest first, each post in the highest open spot.
// On Home, wide videos take two columns and switch sides. The page arrives with two columns,
// so it still works without this file, and smaller windows keep those two.
(() => {
  const pair = document.querySelector(".pair");
  if (!pair) return;
  const halves = [...pair.children].map((half) => [half, [...half.children]]);
  const posts = halves.flatMap(([, list]) => list).sort((a, b) => a.style.order - b.style.order);
  const wide = matchMedia("(min-width: 1100px)"); // Same width as the grid in style.css.
  const gap = 48; // Space under each post.
  const span = (post) => {
    const video = post.querySelector(":scope > .video");
    return video && !video.closest(".tall") ? 2 : 1;
  };

  // Works out where everything goes. sides: 0 (left) or 1 (right) for each wide video in turn.
  // slack: how much lower a spot may be and still win because it is further right.
  function plan(items, sides, slack = 0) {
    const placed = [];
    let video = 0;
    for (const { width, height } of items) {
      const columns = width === 2 ? [sides[video++]] : [0, 1, 2];
      let best = { top: Infinity };
      for (const column of columns) {
        const above = placed.filter((p) => p.column < column + width && p.column + p.width > column);
        // Try the top of the page, then just under each post already there.
        for (const top of [0, ...above.map((p) => p.end)]) {
          const free = above.every((p) => p.end <= top || p.top >= top + height);
          if (free && (top < best.top || (slack && top > 0 && column > best.column && top <= best.top + slack))) best = { top, column, width, height, end: top + height };
        }
      }
      placed.push(best);
    }
    return placed;
  }

  function place() {
    const items = posts.map((post) => ({ width: span(post), height: Math.ceil(post.getBoundingClientRect().height) + gap }));
    const videos = items.filter((item) => item.width === 2).length;
    const length = (placed) => Math.max(...placed.map((p) => p.end));
    // Videos switch sides, starting on the left. If that leaves holes, try nudging posts to the right
    // and putting two videos in a row on one side, and keep whatever makes the page clearly shorter.
    const alternate = Array.from({ length: videos }, (_, i) => i % 2);
    const repeats = alternate.slice(1).map((_, i) => alternate.map((side, j) => (j > i ? 1 - side : side)));
    let best = plan(items, alternate);
    const others = videos ? [[alternate, 40], ...repeats.flatMap((sides) => [[sides, 40], [sides, 0]])] : [];
    for (const [sides, slack] of others) {
      const next = plan(items, sides, slack);
      if (length(next) < length(best) - 80) best = next;
    }
    best.forEach((p, i) => {
      posts[i].style.gridArea = `${p.top + 1} / ${p.column + 1} / span ${p.height} / span ${p.width}`;
    });
  }

  const sizes = new ResizeObserver(place); // Again when a picture loads or the window changes.
  function arrange() {
    sizes.disconnect();
    pair.classList.toggle("placed", wide.matches);
    if (wide.matches) {
      pair.replaceChildren(...posts);
      for (const post of posts) post.style.gridColumn = `span ${span(post)}`; // Right width before measuring.
      place();
      for (const post of posts) sizes.observe(post);
    } else {
      for (const post of posts) post.style.gridArea = "";
      for (const [half, list] of halves) half.replaceChildren(...list);
      pair.replaceChildren(...halves.map(([half]) => half));
    }
  }

  if (wide.matches) arrange();
  wide.addEventListener("change", arrange);
})();
