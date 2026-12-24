import { placeNotes } from "@/scripts/notes";
import { createWorld, type Body } from "@/scripts/physics";
import { makeSheet, takeSprites, type Sprite } from "@/scripts/sprites";

interface Piece extends Sprite {
  body: Body;
  lastX: number;
  lastY: number;
  lastAngle: number;
}

const TICK = 1000 / 60;

export function startBreaking() {
  const root = document.documentElement;
  const main = document.querySelector<HTMLElement>("main")!;
  const boom = document.querySelector<HTMLButtonElement>("#boom")!;
  const fix = document.querySelector<HTMLButtonElement>("#fixit")!;
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let mend: ((now?: boolean) => void) | null = null;
  let busy = false;

  const smash = () => {
    if (busy) return;
    busy = true;

    const W = innerWidth;
    const H = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const from = boom.getBoundingClientRect();
    const cx = from.left + from.width / 2;
    const cy = from.top;
    const world = createWorld(W, H);

    const pieces: Piece[] = takeSprites(main).map((s) => {
      const d = Math.hypot(s.x - cx, s.y - cy) + 70;
      const push = 90000 / d + 120;
      const body = world.add(
        s.w,
        Math.max(10, s.h * (s.isWord ? 0.62 : 0.95)),
        {
          x: s.x,
          y: s.y,
          angle: s.angle,
          vx: ((s.x - cx) / d) * push + (Math.random() - 0.5) * 300,
          vy: ((s.y - cy) / d) * push - Math.random() * 300,
          spin: (Math.random() - 0.5) * 12,
        },
      );
      return { ...s, body, lastX: s.x, lastY: s.y, lastAngle: s.angle };
    });

    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.className = "pointer-events-none fixed inset-0 z-30 h-full w-full";
    const ctx = canvas.getContext("2d")!;
    const stamp = makeSheet(pieces, scale);
    const paint = (at: (p: Piece) => [number, number, number]) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p, i) => stamp(ctx, i, ...at(p)));
    };

    paint((p) => [p.x, p.y, p.angle]);
    document.body.append(canvas);
    main.toggleAttribute("data-broken", true);
    root.style.overflow = "hidden";
    fix.hidden = false;
    fix.focus({ preventScroll: true });

    let frame = 0;
    let moving = true;
    const tick = () => {
      for (const p of pieces) {
        p.lastX = p.body.x;
        p.lastY = p.body.y;
        p.lastAngle = p.body.angle;
      }
      moving = world.step();
    };
    const fall = (t: number) =>
      paint(({ body: b, lastX, lastY, lastAngle }) => [
        lastX + (b.x - lastX) * t,
        lastY + (b.y - lastY) * t,
        lastAngle + (b.angle - lastAngle) * t,
      ]);

    if (still) {
      while (moving) tick();
      fall(1);
    } else {
      let last = performance.now();
      let owed = 0;
      const step = (now: number) => {
        owed = Math.min(owed + now - last, TICK * 3);
        last = now;
        while (moving && owed >= TICK) {
          tick();
          owed -= TICK;
        }
        fall(moving ? owed / TICK : 1);
        if (moving) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    const done = () => {
      canvas.remove();
      main.removeAttribute("data-broken");
      root.style.overflow = "";
      busy = false;
      placeNotes();
    };
    mend = (now = still) => {
      mend = null;
      cancelAnimationFrame(frame);
      fix.hidden = true;
      if (now) return done();

      const routes = new Map(
        pieces.map((p) => {
          const { x, y, angle } = p.body;
          const turns =
            Math.round((angle - p.angle) / (Math.PI * 2)) * Math.PI * 2;
          return [
            p,
            { x, y, angle: angle - turns, ms: 500 + Math.random() * 400 },
          ];
        }),
      );
      const start = performance.now();
      const step = (now: number) => {
        paint((p) => {
          const r = routes.get(p)!;
          const t = Math.min(1, Math.max(0, (now - start) / r.ms)) - 1;
          const e = 1 + t * t * (2.1 * t + 1.1);
          return [
            r.x + (p.x - r.x) * e,
            r.y + (p.y - r.y) * e,
            r.angle + (p.angle - r.angle) * e,
          ];
        });
        if (now - start < 900) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    };
  };

  let width = innerWidth;
  boom.addEventListener("click", smash);
  fix.addEventListener("click", () => mend?.());
  addEventListener("keydown", (e) => e.key === "Escape" && mend?.());
  addEventListener("resize", () => {
    if (innerWidth === width) return; // phones resize when the address bar hides
    width = innerWidth;
    mend?.(true);
  });
  new MutationObserver(() => mend?.(true)).observe(root, {
    attributes: true,
    attributeFilter: ["data-look"],
  });
}
