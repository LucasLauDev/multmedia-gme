export type PackShape = 'tall' | 'wide' | 'bar' | 'box';

export interface PackedPlacement {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

interface BoxItem {
  left: number;
  top: number;
  width: number;
  height: number;
}

const SIZE_BY_COUNT = [0, 0.82, 0.66, 0.58, 0.50, 0.44];

function layoutPoints(count: number, shape: PackShape): Point[] {
  if (count <= 1) return [{ x: 0.5, y: 0.5 }];

  if (shape === 'bar') {
    return Array.from({ length: count }, (_, i) => ({
      x: (i + 1) / (count + 1),
      y: 0.5,
    }));
  }

  if (shape === 'tall') {
    if (count === 2) return [{ x: 0.44, y: 0.30 }, { x: 0.58, y: 0.70 }];
    if (count === 3) return [{ x: 0.38, y: 0.24 }, { x: 0.62, y: 0.50 }, { x: 0.40, y: 0.76 }];
    if (count === 4) {
      return [
        { x: 0.36, y: 0.22 },
        { x: 0.64, y: 0.38 },
        { x: 0.36, y: 0.60 },
        { x: 0.62, y: 0.78 },
      ];
    }
    return [
      { x: 0.36, y: 0.20 },
      { x: 0.64, y: 0.32 },
      { x: 0.50, y: 0.50 },
      { x: 0.36, y: 0.68 },
      { x: 0.64, y: 0.80 },
    ];
  }

  if (count === 2) return [{ x: 0.30, y: 0.42 }, { x: 0.70, y: 0.58 }];
  if (count === 3) return [{ x: 0.30, y: 0.34 }, { x: 0.70, y: 0.38 }, { x: 0.50, y: 0.70 }];
  if (count === 4) {
    return [
      { x: 0.30, y: 0.30 },
      { x: 0.70, y: 0.32 },
      { x: 0.32, y: 0.70 },
      { x: 0.68, y: 0.70 },
    ];
  }
  return [
    { x: 0.28, y: 0.28 },
    { x: 0.72, y: 0.30 },
    { x: 0.50, y: 0.50 },
    { x: 0.30, y: 0.72 },
    { x: 0.70, y: 0.72 },
  ];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function fitAspect(maxSize: number, aspect: number): { width: number; height: number } {
  const ratio = aspect > 0.15 && Number.isFinite(aspect) ? aspect : 1;
  if (ratio >= 1) {
    return { width: maxSize, height: maxSize / ratio };
  }
  return { width: maxSize * ratio, height: maxSize };
}

export function packFoodsInRect(
  count: number,
  width: number,
  height: number,
  shape: PackShape,
  inset = 7,
  aspects: number[] = []
): PackedPlacement[] {
  if (count <= 0 || width <= 8 || height <= 8) return [];

  const innerW = Math.max(1, width - inset * 2);
  const innerH = Math.max(1, height - inset * 2);
  const minSide = Math.min(innerW, innerH);
  const sizeRatio = SIZE_BY_COUNT[Math.min(count, SIZE_BY_COUNT.length - 1)] ?? 0.28;
  const areaSize = Math.sqrt((innerW * innerH) / count) * 0.92;
  let maxSize = Math.max(
    26,
    Math.min(
      minSide * sizeRatio,
      areaSize,
      shape === 'bar' ? innerH * 0.9 : minSide * 0.88,
      shape === 'box' ? Math.min(innerW, innerH) * 0.78 : minSide
    )
  );

  const points = layoutPoints(count, shape);
  let items: BoxItem[] = points.map((point, i) => {
    const fitted = fitAspect(maxSize, aspects[i] ?? 1);
    return {
      left: inset + point.x * innerW - fitted.width / 2,
      top: inset + point.y * innerH - fitted.height / 2,
      width: fitted.width,
      height: fitted.height,
    };
  });

  const clampAll = () => {
    items = items.map((item) => ({
      ...item,
      left: clamp(item.left, inset, Math.max(inset, width - inset - item.width)),
      top: clamp(item.top, inset, Math.max(inset, height - inset - item.height)),
    }));
  };

  const shrinkAll = (factor: number) => {
    maxSize *= factor;
    items = items.map((item, i) => {
      const cx = item.left + item.width / 2;
      const cy = item.top + item.height / 2;
      const fitted = fitAspect(maxSize, aspects[i] ?? 1);
      return {
        left: cx - fitted.width / 2,
        top: cy - fitted.height / 2,
        width: fitted.width,
        height: fitted.height,
      };
    });
    clampAll();
  };

  clampAll();

  for (let iter = 0; iter < 10; iter += 1) {
    let moved = false;
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        const ax = a.left + a.width / 2;
        const ay = a.top + a.height / 2;
        const bx = b.left + b.width / 2;
        const by = b.top + b.height / 2;
        const dx = bx - ax;
        const dy = by - ay;
        const minDx = ((a.width + b.width) / 2) * 0.78;
        const minDy = ((a.height + b.height) / 2) * 0.78;
        const overlapX = minDx - Math.abs(dx);
        const overlapY = minDy - Math.abs(dy);
        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            const dir = dx === 0 ? (i % 2 === 0 ? -1 : 1) : Math.sign(dx);
            const push = overlapX / 2;
            a.left -= dir * push;
            b.left += dir * push;
          } else {
            const dir = dy === 0 ? (i % 2 === 0 ? -1 : 1) : Math.sign(dy);
            const push = overlapY / 2;
            a.top -= dir * push;
            b.top += dir * push;
          }
          moved = true;
        }
      }
    }
    clampAll();
    const overflow = items.some(
      (item) =>
        item.left < inset - 0.5 ||
        item.top < inset - 0.5 ||
        item.left + item.width > width - inset + 0.5 ||
        item.top + item.height > height - inset + 0.5
    );
    if (overflow) {
      shrinkAll(0.94);
    }
    if (!moved && !overflow) break;
  }

  return items;
}
