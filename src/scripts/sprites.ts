export interface Sprite {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  isWord: boolean;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const px = (v: string) => parseFloat(v) || 0;
const tilt = (el: Element) => (px(getComputedStyle(el).rotate) * Math.PI) / 180;
const onScreen = (r: DOMRect) =>
  r.width > 0 && r.bottom > 0 && r.top < innerHeight;

function textPainter(text: string, el: Element, lineAt?: Element | null) {
  const s = getComputedStyle(el);
  const line = lineAt && getComputedStyle(lineAt);
  return (ctx: CanvasRenderingContext2D) => {
    ctx.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    ctx.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText(text);
    const base = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    ctx.fillStyle = s.color;
    ctx.fillText(text, -m.width / 2, base);
    if (line) {
      const thick = px(line.textDecorationThickness) || 1;
      ctx.fillStyle = line.textDecorationColor;
      ctx.fillRect(
        -m.width / 2,
        base - px(s.fontSize) * 0.3 - thick / 2,
        m.width,
        thick,
      );
    }
  };
}

function words(root: HTMLElement): Sprite[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const out: Sprite[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const el = node.parentElement!;
    if (
      !node.data.trim() ||
      el.closest("svg,script,[data-note],[data-stack],[hidden]")
    )
      continue;
    if (getComputedStyle(el).visibility === "hidden") continue;
    const angle = tilt(el);
    for (const match of node.data.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const r = range.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const box = angle ? el : null;
      out.push({
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        w: box ? box.offsetWidth : r.width,
        h: box ? box.offsetHeight : r.height,
        angle,
        isWord: true,
        draw: textPainter(match[0], el, el.closest("s")),
      });
    }
  }
  return out;
}

function logos(root: HTMLElement): Sprite[] {
  return [
    ...root.querySelectorAll<HTMLElement>("[data-stack]>*,[data-photo]"),
  ].flatMap((el) => {
    const r = el.getBoundingClientRect();
    const img = el.querySelector("img")!;
    if (!onScreen(r)) return [];
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const radius = px(getComputedStyle(el).borderTopLeftRadius);
    const css = getComputedStyle(el);
    const edge = css.getPropertyValue("--edge");
    const ring = el.ariaExpanded === "true" && css.getPropertyValue("--link");
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      w,
      h,
      angle: tilt(el),
      isWord: false,
      draw: (ctx) => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, radius);
        ctx.clip();
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
        ctx.beginPath();
        ctx.roundRect(-w / 2 - 0.5, -h / 2 - 0.5, w + 1, h + 1, radius + 0.5);
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        if (!ring) return ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(-w / 2 - 3.5, -h / 2 - 3.5, w + 7, h + 7, radius + 3.5);
        ctx.strokeStyle = ring;
        ctx.lineWidth = 3;
        ctx.stroke();
      },
    };
  });
}

function notes(root: HTMLElement): Sprite[] {
  return [...root.querySelectorAll<HTMLElement>("[data-note]")].flatMap(
    (el) => {
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) return [];
      const text = el.querySelector("span")!;
      const arrow = new Path2D(el.querySelector("path")!.getAttribute("d")!);
      const flipped = "flipped" in el.dataset;
      const color = getComputedStyle(el).color;
      const pad = px(getComputedStyle(text).paddingTop);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const paint = textPainter(text.textContent!.trim(), text);
      return {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        w,
        h,
        angle: tilt(el),
        isWord: false,
        draw: (ctx) => {
          ctx.save();
          ctx.translate(flipped ? w / 2 : -w / 2, -h / 2);
          ctx.scale(flipped ? -0.9 : 0.9, 0.9); // 36px wide, drawn on a 40 unit grid
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.lineCap = ctx.lineJoin = "round";
          ctx.stroke(arrow);
          ctx.restore();
          ctx.save();
          ctx.translate(
            text.offsetLeft + text.offsetWidth / 2 - w / 2,
            text.offsetTop + (text.offsetHeight + pad) / 2 - h / 2,
          );
          paint(ctx);
          ctx.restore();
        },
      };
    },
  );
}

export const takeSprites = (root: HTMLElement) => [
  ...words(root),
  ...logos(root),
  ...notes(root),
];

export function makeSheet(sprites: Sprite[], scale: number) {
  const pad = 6;
  const width = 1024;
  let x = 0;
  let y = 0;
  let row = 0;
  const cells = sprites.map(({ w, h }) => {
    const cw = Math.ceil(w) + pad * 2;
    const ch = Math.ceil(h) + pad * 2;
    if (x + cw > width) {
      x = 0;
      y += row;
      row = 0;
    }
    const cell = { x, y, w: cw, h: ch };
    x += cw;
    row = Math.max(row, ch);
    return cell;
  });

  const sheet = document.createElement("canvas");
  sheet.width = width * scale;
  sheet.height = Math.ceil((y + row) * scale);
  const ctx = sheet.getContext("2d")!;
  sprites.forEach((sprite, i) => {
    const c = cells[i];
    ctx.setTransform(
      scale,
      0,
      0,
      scale,
      (c.x + c.w / 2) * scale,
      (c.y + c.h / 2) * scale,
    );
    sprite.draw(ctx);
  });

  return (
    to: CanvasRenderingContext2D,
    i: number,
    px: number,
    py: number,
    angle: number,
  ) => {
    const c = cells[i];
    const cos = Math.cos(angle) * scale;
    const sin = Math.sin(angle) * scale;
    to.setTransform(cos, sin, -sin, cos, px * scale, py * scale);
    to.drawImage(
      sheet,
      c.x * scale,
      c.y * scale,
      c.w * scale,
      c.h * scale,
      -c.w / 2,
      -c.h / 2,
      c.w,
      c.h,
    );
  };
}
