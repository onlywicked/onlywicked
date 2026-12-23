import { placeNotes } from "@/scripts/notes";

export function startStories() {
  document.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel, i) => {
    const line = panel.previousElementSibling!;
    const stack = line.querySelector("[data-stack]");
    const buttons = [
      ...line.querySelectorAll<HTMLButtonElement>("[data-story]"),
    ];
    const box = panel.firstElementChild as HTMLElement;
    const texts = [...box.querySelectorAll<HTMLElement>("[data-story-text]")];
    let open = "";
    let timer = 0;
    panel.id = `panel-${i}`;

    const show = (id: string) => {
      texts.forEach((t) => (t.hidden = t.dataset.storyText !== id));
      panel.style.height = `${box.offsetHeight}px`;
    };

    panel.addEventListener("transitionend", (e) => {
      if (e.target === panel && e.propertyName === "height" && open)
        panel.style.height = "auto";
    });

    buttons.forEach((button) => {
      button.setAttribute("aria-controls", panel.id);
      button.addEventListener("click", () => {
        const id = button.dataset.story!;
        const was = open;
        open = id === was ? "" : id;
        clearTimeout(timer);
        buttons.forEach((b) =>
          b.setAttribute("aria-expanded", String(b.dataset.story === open)),
        );
        stack?.toggleAttribute("data-open", !!open);
        setTimeout(placeNotes, 260);

        panel.style.height = `${panel.offsetHeight}px`;
        void panel.offsetHeight; // start the transition from the current height
        panel.toggleAttribute("data-open", !!open);
        panel.toggleAttribute("data-swapping", !!open && !!was);
        if (!open) panel.style.height = "0px";
        else if (!was) show(id);
        else {
          timer = window.setTimeout(() => {
            show(id);
            panel.removeAttribute("data-swapping");
          }, 120);
        }
      });
    });
  });
}
