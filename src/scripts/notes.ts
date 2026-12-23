export function placeNotes() {
  const width = document.documentElement.clientWidth;
  document.querySelectorAll<HTMLElement>("[data-note]").forEach((note) => {
    const line = note.parentElement!;
    const target = note.previousElementSibling as HTMLElement;
    const isStack = "stack" in target.dataset;
    line.style.paddingBottom = "";
    if (!line.offsetWidth) return;

    const picture = isStack ? target.lastElementChild! : target;
    const l = line.getBoundingClientRect();
    const p = picture.getBoundingClientRect();
    const w = note.offsetWidth;
    const put = (x: number, y: number, flipped = false) => {
      note.toggleAttribute("data-flipped", flipped);
      note.style.left = `${x - l.left}px`;
      note.style.top = `${y - l.top}px`;
    };

    // Overlapping logos fan out on hover, so leave them room.
    const gap =
      12 +
      (isStack && !("open" in target.dataset) && target.children.length > 1
        ? 22
        : 0);
    if (p.right + gap + w < width - 14)
      return put(p.right + gap, p.top + p.height / 2 - 8);

    line.style.paddingBottom = `${note.offsetHeight + 4}px`;
    const middle = p.left + p.width / 2;
    if (middle + w < width - 8 || middle + 4 - w < 8)
      put(Math.min(middle - 4, width - w - 6), p.bottom + 5);
    else put(middle + 4 - w, p.bottom + 5, true);
  });
}

export function startNotes() {
  placeNotes();
  addEventListener("resize", placeNotes);
  addEventListener("load", placeNotes);
  document.fonts.ready.then(placeNotes);
  document.fonts.addEventListener("loadingdone", placeNotes);
}
