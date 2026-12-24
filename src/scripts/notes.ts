export function placeNotes() {
  const width = document.documentElement.clientWidth;
  document.querySelectorAll<HTMLElement>("[data-note]").forEach((note) => {
    const line = note.parentElement!;
    const target = note.previousElementSibling as HTMLElement;
    line.style.paddingBottom = "";
    if (!line.offsetWidth) return;

    const l = line.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const w = note.offsetWidth;
    const put = (x: number, y: number, flipped = false) => {
      note.toggleAttribute("data-flipped", flipped);
      note.style.left = `${x - l.left}px`;
      note.style.top = `${y - l.top}px`;
    };

    if (t.right + 12 + w < width - 14)
      return put(t.right + 12, t.top + t.height / 2 - 8);

    line.style.paddingBottom = `${note.offsetHeight + 4}px`;
    const picture =
      "stack" in target.dataset ? target.lastElementChild! : target;
    const p = picture.getBoundingClientRect();
    const middle = p.left + p.width / 2;
    if (middle + w < width - 8 || middle + 4 - w < 8)
      put(Math.min(middle - 4, width - w - 6), t.bottom + 5);
    else put(middle + 4 - w, t.bottom + 5, true);
  });
}

export function startNotes() {
  placeNotes();
  addEventListener("resize", placeNotes);
  addEventListener("load", placeNotes);
  document.fonts.ready.then(placeNotes);
  document.fonts.addEventListener("loadingdone", placeNotes);
}
