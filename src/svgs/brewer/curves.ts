export type Point = [x: number, y: number];
/** A drawing at moment `t` of its loop: 0 and 1 are the same moment. */
export type Moving = (t: number) => string;

const FRAMES = 12;

const round = (n: number) => Math.round(n * 10) / 10;

/** A smooth curve through all the points (Catmull-Rom, written as Béziers). */
export function smooth(points: Point[]): string {
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i];
    const to = points[i + 1];
    const before = points[i - 1] ?? from;
    const after = points[i + 2] ?? to;
    d +=
      `C${round(from[0] + (to[0] - before[0]) / 6)} ${round(from[1] + (to[1] - before[1]) / 6)}` +
      ` ${round(to[0] - (after[0] - from[0]) / 6)} ${round(to[1] - (after[1] - from[1]) / 6)}` +
      ` ${round(to[0])} ${round(to[1])}`;
  }
  return d;
}

/** Straight lines from point to point. */
export function straight(points: Point[]): string {
  return "M" + points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L");
}

/** Separate strokes, for shading: each is a start and an end point. */
export function hatch(strokes: [Point, Point][]): string {
  return strokes.map(straight).join("");
}

/** The value at `t` on a line through the stops, easing from one stop to the next. */
export function ease(stops: Point[], t: number): number {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [start, from] = stops[i];
  const [end, to] = stops[i + 1];
  const k = (t - start) / (end - start);
  return from + (to - from) * k * k * (3 - 2 * k);
}

/** The frames of one loop, for the `values` of an <animate>. */
export function frames(at: Moving): string {
  return Array.from({ length: FRAMES + 1 }, (_, i) => at(i / FRAMES)).join(";");
}
