export interface Body {
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  spin: number;
}

interface Circle {
  body: Solid;
  ox: number;
  oy: number;
  dx: number;
  dy: number;
  next: Circle | null;
}

interface Solid extends Body {
  invMass: number;
  invInertia: number;
  radius: number;
  circles: Circle[];
  startX: number;
  startY: number;
  startAngle: number;
  impact: number;
  supported: boolean;
  still: number;
  asleep: boolean;
  woken: boolean;
}

const GRAVITY = 1000;
const SUBSTEPS = 3;
const FRICTION = 0.4;
const BOUNCE = 0.3;
const MAX_PUSH = 1.5;
const REST_SPEED = 70;
const REST_SPIN = 3;
const REST_FRAMES = 6;
const WAKE_SPEED = 260;
const MAX_FRAMES = 60 * 6;

// A word is a row of circles and a logo is four in a square: far simpler to collide than boxes.
function circlesFor(w: number, h: number) {
  const short = Math.min(w, h);
  const long = Math.max(w, h);
  if (long < short * 1.5) {
    const q = short / 4;
    return {
      radius: q,
      offsets: [
        [-q, -q],
        [q, -q],
        [-q, q],
        [q, q],
      ] as [number, number][],
    };
  }
  const radius = short / 2;
  const span = long - short;
  const count = Math.ceil(span / (radius * 2.2)) + 1;
  const offsets = Array.from({ length: count }, (_, i): [number, number] => {
    const at = -span / 2 + (span * i) / (count - 1);
    return w > h ? [at, 0] : [0, at];
  });
  return { radius, offsets };
}

export function createWorld(width: number, height: number) {
  const bodies: Solid[] = [];
  let cells: (Circle | null)[] = [];
  let cell = 0;
  let columns = 0;
  let frames = 0;

  const add = (w: number, h: number, start: Body): Body => {
    const mass = w * h;
    const { radius, offsets } = circlesFor(w, h);
    const body: Solid = {
      ...start,
      radius,
      circles: [],
      invMass: 1 / mass,
      invInertia: 12 / (mass * (w * w + h * h)),
      startX: start.x,
      startY: start.y,
      startAngle: start.angle,
      impact: 0,
      supported: false,
      still: 0,
      asleep: false,
      woken: false,
    };
    body.circles = offsets.map(([ox, oy]) => ({
      body,
      ox,
      oy,
      dx: ox,
      dy: oy,
      next: null,
    }));
    bodies.push(body);
    return body;
  };

  const give = (b: Solid, dx: number, dy: number, nx: number, ny: number) => {
    if (b.asleep) return 0;
    const turn = dx * ny - dy * nx;
    return b.invMass + turn * turn * b.invInertia;
  };

  const shift = (b: Solid, dx: number, dy: number, px: number, py: number) => {
    if (b.asleep) return;
    b.x += px * b.invMass;
    b.y += py * b.invMass;
    b.angle += (dx * py - dy * px) * b.invInertia;
  };

  const slid = (b: Solid, dx: number, dy: number, tx: number, ty: number) => {
    const turned = b.angle - b.startAngle;
    return (
      (b.x - b.startX - turned * dy) * tx + (b.y - b.startY + turned * dx) * ty
    );
  };

  const contact = (
    a: Solid,
    ax: number,
    ay: number,
    b: Solid | null,
    bx: number,
    by: number,
    nx: number,
    ny: number,
    depth: number,
  ) => {
    const push =
      Math.min(depth, MAX_PUSH) /
      (give(a, ax, ay, nx, ny) + (b ? give(b, bx, by, nx, ny) : 0));
    shift(a, ax, ay, nx * push, ny * push);
    if (b) shift(b, bx, by, -nx * push, -ny * push);

    const tx = -ny;
    const ty = nx;
    const slip =
      slid(a, ax, ay, tx, ty) - (b && !b.asleep ? slid(b, bx, by, tx, ty) : 0);
    const grip = give(a, ax, ay, tx, ty) + (b ? give(b, bx, by, tx, ty) : 0);
    const drag = Math.max(
      -FRICTION * push,
      Math.min(FRICTION * push, -slip / grip),
    );
    shift(a, ax, ay, tx * drag, ty * drag);
    if (b) shift(b, bx, by, -tx * drag, -ty * drag);

    if (ny < -0.2 && (!b || b.asleep)) a.supported = true;
  };

  const collide = (c: Circle, d: Circle) => {
    const a = c.body;
    const b = d.body;
    const x = a.x + c.dx - b.x - d.dx;
    const y = a.y + c.dy - b.y - d.dy;
    const reach = a.radius + b.radius;
    const gap = x * x + y * y;
    if (gap >= reach * reach || gap === 0) return;
    if (b.asleep && Math.hypot(a.vx, a.vy) > WAKE_SPEED) b.woken = true;
    const length = Math.sqrt(gap);
    const nx = x / length;
    const ny = y / length;
    contact(
      a,
      c.dx - nx * a.radius,
      c.dy - ny * a.radius,
      b,
      d.dx + nx * b.radius,
      d.dy + ny * b.radius,
      nx,
      ny,
      reach - length,
    );
  };

  const cellOf = (c: Circle) => {
    const column = Math.floor((c.body.x + c.dx) / cell) + 1;
    const row = Math.max(0, Math.floor((c.body.y + c.dy) / cell) + 1);
    return row * columns + Math.max(1, Math.min(columns - 2, column));
  };

  const substep = (dt: number) => {
    cells.fill(null);
    for (const b of bodies) {
      if (!b.asleep) {
        b.vy += GRAVITY * dt;
        b.startX = b.x;
        b.startY = b.y;
        b.startAngle = b.angle;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.spin * dt;
        const cos = Math.cos(b.angle);
        const sin = Math.sin(b.angle);
        for (const c of b.circles) {
          c.dx = c.ox * cos - c.oy * sin;
          c.dy = c.ox * sin + c.oy * cos;
        }
      }
    }

    for (const b of bodies) {
      if (!b.asleep) continue;
      for (const c of b.circles) {
        const at = cellOf(c);
        c.next = cells[at] ?? null;
        cells[at] = c;
      }
    }
    for (const b of bodies) {
      if (b.asleep) continue;
      for (const c of b.circles) {
        const at = cellOf(c);
        for (let row = at - columns; row <= at + columns; row += columns)
          for (let i = row - 1; i <= row + 1; i++)
            for (let d = cells[i]; d; d = d.next)
              if (d.body !== b) collide(c, d);
        c.next = cells[at] ?? null;
        cells[at] = c;
      }
    }

    for (const b of bodies) {
      if (b.asleep) continue;
      for (const { dx, dy } of b.circles) {
        const under = b.y + dy + b.radius - height;
        if (under > 0) {
          b.impact = b.vy;
          contact(b, dx, dy + b.radius, null, 0, 0, 0, -1, under);
        }
        const left = b.radius - b.x - dx;
        if (left > 0) contact(b, dx - b.radius, dy, null, 0, 0, 1, 0, left);
        const right = b.x + dx + b.radius - width;
        if (right > 0) contact(b, dx + b.radius, dy, null, 0, 0, -1, 0, right);
      }
      b.vx = (b.x - b.startX) / dt;
      b.vy = (b.y - b.startY) / dt;
      b.spin = (b.angle - b.startAngle) / dt;
      if (b.impact > 150) b.vy = Math.min(b.vy, -b.impact * BOUNCE);
      b.impact = 0;
    }
  };

  /**
   * Moves everything one 60th of a second on. Returns false once it has all
   * settled.
   */
  const step = () => {
    if (!frames) {
      cell = Math.max(...bodies.map((b) => b.radius)) * 2;
      columns = Math.ceil(width / cell) + 3;
      cells = new Array(columns * (Math.ceil(height / cell) + 4)).fill(null);
    }
    for (const b of bodies) b.supported = false;
    for (let i = 0; i < SUBSTEPS; i++) substep(1 / 60 / SUBSTEPS);

    const patience = 1 + frames / 90;
    let awake = false;
    for (const b of bodies) {
      if (b.woken) {
        b.asleep = b.woken = false;
        b.still = 0;
        b.vx = b.vy = b.spin = 0;
      }
      if (b.asleep) continue;
      const slow =
        b.supported &&
        Math.hypot(b.vx, b.vy) < REST_SPEED * patience &&
        Math.abs(b.spin) < REST_SPIN * patience;
      b.still = slow ? b.still + 1 : 0;
      if (slow) {
        b.vx *= 0.8;
        b.vy *= 0.8;
        b.spin *= 0.8;
      }
      if (b.still > REST_FRAMES) b.asleep = true;
      else awake = true;
    }
    return awake && ++frames < MAX_FRAMES;
  };

  return { add, step };
}
