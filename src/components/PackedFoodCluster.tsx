import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { assetUrl } from '../utils/assetUrl';
import type { FoodItem } from '../data/gameAssets';
import { packFoodsInRect, type PackShape } from '../utils/platePacking';

export interface PackedFoodEntry {
  food: FoodItem;
  index: number;
}

interface PackedFoodClusterProps {
  items: PackedFoodEntry[];
  shape: PackShape;
  empty?: ReactNode;
  inset?: number;
  onRemove: (index: number) => void;
}

export function PackedFoodCluster({ items, shape, empty, inset = 7, onRemove }: PackedFoodClusterProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [aspects, setAspects] = useState<Record<string, number>>({});

  useLayoutEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const ratios = items.map((entry) => aspects[`${entry.food.id}-${entry.index}`] ?? 1);
  const placements = packFoodsInRect(items.length, box.w, box.h, shape, inset, ratios);

  return (
    <div ref={hostRef} className="packed-food-cluster">
      {items.length === 0
        ? empty
        : items.map((entry, i) => {
            const place = placements[i];
            const key = `${entry.food.id}-${entry.index}`;
            if (!place) return null;
            return (
              <button
                key={key}
                type="button"
                className={`plate-food rarity-${entry.food.rarity}`}
                style={{
                  left: place.left,
                  top: place.top,
                  width: place.width,
                  height: place.height,
                }}
                onClick={() => onRemove(entry.index)}
                title={`Tap to remove ${entry.food.name}`}
                aria-label={`Remove ${entry.food.name}`}
              >
                <img
                  src={assetUrl(entry.food.image)}
                  alt=""
                  onLoad={(event) => {
                    const img = event.currentTarget;
                    if (!img.naturalHeight) return;
                    const next = img.naturalWidth / img.naturalHeight;
                    setAspects((prev) => (prev[key] === next ? prev : { ...prev, [key]: next }));
                  }}
                />
              </button>
            );
          })}
    </div>
  );
}
