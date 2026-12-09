export interface IsoPoint {
  x: number;
  y: number;
}

/**
 * Standard 2:1 dimetric/isometric projection centered at (originX, originY).
 * +u goes right-down, +v goes left-down, +z goes straight up.
 */
export function projectIso(
  u: number,
  v: number,
  z = 0,
  originX = 360,
  originY = 120,
  scaleX = 28,
  scaleY = 14,
  scaleZ = 18,
): IsoPoint {
  return {
    x: originX + (u - v) * scaleX,
    y: originY + (u + v) * scaleY - z * scaleZ,
  };
}

export function pts(points: IsoPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export interface CubeFaces {
  top: string;
  left: string;
  right: string;
  centerTop: IsoPoint;
}

export function buildIsoBox(
  u: number,
  v: number,
  z: number,
  du: number,
  dv: number,
  dz: number,
  originX = 360,
  originY = 120,
  scaleX = 28,
  scaleY = 14,
  scaleZ = 18,
): CubeFaces {
  const p = (uu: number, vv: number, zz: number) =>
    projectIso(uu, vv, zz, originX, originY, scaleX, scaleY, scaleZ);

  const t0 = p(u, v, z + dz);
  const t1 = p(u + du, v, z + dz);
  const t2 = p(u + du, v + dv, z + dz);
  const t3 = p(u, v + dv, z + dz);

  const b1 = p(u + du, v, z);
  const b2 = p(u + du, v + dv, z);
  const b3 = p(u, v + dv, z);

  return {
    top: pts([t0, t1, t2, t3]),
    left: pts([t3, t2, b2, b3]),
    right: pts([t2, t1, b1, b2]),
    centerTop: p(u + du / 2, v + dv / 2, z + dz),
  };
}

export function clipLabel(text: string, max = 11): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
