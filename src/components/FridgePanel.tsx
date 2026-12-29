import { useMemo, useState } from 'react';
import { assetUrl } from '../utils/assetUrl';
import { FOOD_CATEGORIES, FOODS, type FoodCategoryId, type FoodItem } from '../data/gameAssets';
import {
  evaluateMealDish,
  getFullnessZone,
  type MealEvaluation,
} from '../data/gameWorld';
import { MinecraftTooltip } from './MinecraftTooltip';
import { PackedFoodCluster } from './PackedFoodCluster';

interface FridgePanelProps {
  currentFullness: number;
  onEatDish: (foods: FoodItem[], evaluation: MealEvaluation) => void;
  onAddFoodSfx: () => void;
  onGoHome: () => void;
}

const MAX_DISH_ITEMS = 6;
const MIN_DISH_ITEMS = 2;
const PYRAMID_GUIDE_SRC = '/game-assets/references/Food_pyramid.jpeg';
const PLATE_GUIDE_SRC = '/game-assets/references/Malaysian_Healthy_Plate.jpeg';

type PlateSectionId = 'protein' | 'grains' | 'produce' | 'water' | 'treats';

const SECTION_CAPS: Record<PlateSectionId, number> = {
  produce: 3,
  grains: 2,
  protein: 2,
  water: 2,
  treats: 4,
};

interface DishEntry {
  food: FoodItem;
  index: number;
}

function plateSectionForFood(food: FoodItem): PlateSectionId {
  if (food.category === 'drinks') return 'water';
  if (food.category === 'snacks') return 'treats';
  if (food.category === 'protein') return 'protein';
  if (food.category === 'grains') return 'grains';
  return 'produce';
}

function countsTowardMealLimit(food: FoodItem): boolean {
  return food.category !== 'drinks';
}

export function FridgePanel({
  currentFullness,
  onEatDish,
  onAddFoodSfx,
  onGoHome,
}: FridgePanelProps) {
  const [activeCat, setActiveCat] = useState<FoodCategoryId>('vegetables');
  const [dish, setDish] = useState<FoodItem[]>([]);
  const [guideZoom, setGuideZoom] = useState(false);
  const [lastReport, setLastReport] = useState<{ foods: FoodItem[]; evalResult: MealEvaluation } | null>(null);
  const [hovered, setHovered] = useState<{ food: FoodItem; x: number; y: number } | null>(null);

  const visibleFoods = useMemo(() => FOODS.filter((f) => f.category === activeCat), [activeCat]);

  const dishBySection = useMemo(() => {
    const groups: Record<PlateSectionId, DishEntry[]> = {
      protein: [],
      grains: [],
      produce: [],
      water: [],
      treats: [],
    };
    dish.forEach((food, index) => {
      groups[plateSectionForFood(food)].push({ food, index });
    });
    return groups;
  }, [dish]);

  const mealFoodCount = useMemo(
    () => dish.filter(countsTowardMealLimit).length,
    [dish]
  );

  const previewEval = useMemo(
    () => (mealFoodCount >= MIN_DISH_ITEMS ? evaluateMealDish(dish, currentFullness) : null),
    [dish, currentFullness, mealFoodCount]
  );

  const sectionIsFull = (sectionId: PlateSectionId) =>
    dishBySection[sectionId].length >= SECTION_CAPS[sectionId];

  const addToDish = (food: FoodItem) => {
    if (countsTowardMealLimit(food) && mealFoodCount >= MAX_DISH_ITEMS) return;
    if (sectionIsFull(plateSectionForFood(food))) return;
    onAddFoodSfx();
    setDish((prev) => [...prev, food]);
  };

  const removeFromDish = (index: number) => {
    onAddFoodSfx();
    setDish((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEatTogether = () => {
    if (mealFoodCount < MIN_DISH_ITEMS) return;
    const evaluation = evaluateMealDish(dish, currentFullness);
    const eatenFoods = [...dish];
    setDish([]);
    setLastReport({ foods: eatenFoods, evalResult: evaluation });
    onEatDish(eatenFoods, evaluation);
  };

  const zoneInfo = getFullnessZone(currentFullness);

  const renderAddHere = (extraClass = '') => (
    <div className={`add-here-slot ${extraClass}`.trim()}>
      <span>+</span>
      <small>Add here</small>
    </div>
  );

  const snackCompartments = [
    dishBySection.treats.filter((_, i) => i % 2 === 0),
    dishBySection.treats.filter((_, i) => i % 2 === 1),
  ];

  return (
    <section className="feature-page fridge-page">
      <div className="page-header-card teal-theme">
        <div className="page-header-title">
          <img src={assetUrl('/game-assets/icons/icon-fridge.png')} alt="" className="page-header-icon" />
          <div>
            <h2>🧊 My Healthy Refrigerator</h2>
            <p>
              Pick 2 to 6 tasty foods onto your Malaysian Healthy Plate, add a drink, and eat together! Water does not count toward the 6.
            </p>
          </div>
        </div>
        <button type="button" className="candy-btn back-room-btn" onClick={onGoHome}>
          🏠 Back to My Room
        </button>
      </div>

      <div className="fridge-page-grid">
        <div className="fridge-top-row">
          <div className="kids-card pyramid-poster-card plate-guide-card">
            <div className="card-heading-row">
              <h3>📐 Healthy Eating Guides</h3>
              <button type="button" className="mini-candy-btn" onClick={() => setGuideZoom(true)}>
                🔍 Big View
              </button>
            </div>
            <div className="guide-pair">
              <button
                type="button"
                className="pyramid-big-preview"
                onClick={() => setGuideZoom(true)}
                title="Tap to zoom Food Pyramid"
              >
                <span className="guide-caption">Food Pyramid</span>
                <img src={assetUrl(PYRAMID_GUIDE_SRC)} alt="Food Pyramid Chart for Kids" />
              </button>
              <button
                type="button"
                className="pyramid-big-preview"
                onClick={() => setGuideZoom(true)}
                title="Tap to zoom Malaysian Healthy Plate"
              >
                <span className="guide-caption">Malaysian Healthy Plate</span>
                <img
                  src={assetUrl(PLATE_GUIDE_SRC)}
                  alt="Malaysian Healthy Plate for Kids"
                />
              </button>
            </div>
            <div className="pyramid-live-badges">
              <span className={`p-chip ${dishBySection.produce.length > 0 ? 'lit-green' : ''}`}>
                🥦 Fruits & Veggies: {dishBySection.produce.length}
              </span>
              <span className={`p-chip ${dishBySection.grains.length > 0 ? 'lit-amber' : ''}`}>
                🌾 Grains: {dishBySection.grains.length}
              </span>
              <span className={`p-chip ${dishBySection.protein.length > 0 ? 'lit-orange' : ''}`}>
                🍗 Protein: {dishBySection.protein.length}
              </span>
              <span className={`p-chip ${dishBySection.water.length > 0 ? 'lit-blue' : ''}`}>
                💧 Water/Drink: {dishBySection.water.length}
              </span>
              <span className={`p-chip ${dishBySection.treats.length > 0 ? 'lit-red' : ''}`}>
                🍪 Snacks: {dishBySection.treats.length}
              </span>
            </div>
          </div>

          <div className="kids-card meal-dish-card">
            <div className="card-heading-row">
              <div>
                <h3>🍽️ My Meal Dish ({mealFoodCount}/{MAX_DISH_ITEMS})</h3>
                <span className="dish-sub">
                  {currentFullness > 75
                    ? '⚠️ Tummy is in the Red Overfull Zone! Exercise soon!'
                    : `Tummy Fullness: ${Math.round(currentFullness)}% (${zoneInfo.shortLabel})`}
                </span>
              </div>
              {dish.length > 0 && (
                <button type="button" className="clear-dish-btn" onClick={() => setDish([])}>
                  🗑️ Clear
                </button>
              )}
            </div>

            <div className="visual-plate-ring meal-mock-board">
              <div className={`water-bar ${sectionIsFull('water') ? 'is-full' : ''}`} data-plate-section="water">
                <div className="water-glass" aria-hidden="true">
                  <span className="water-glass-fill" />
                </div>
                <div className="water-bar-label">
                  <span aria-hidden="true">💧</span>
                  <strong>Water / Drink</strong>
                </div>
                <div className="water-bar-slot">
                  <PackedFoodCluster
                    items={dishBySection.water}
                    shape="bar"
                    inset={4}
                    empty={renderAddHere('water-add')}
                    onRemove={removeFromDish}
                  />
                </div>
              </div>

              <div className="meal-placemat">
                <svg className="meal-utensil meal-fork" viewBox="0 0 48 120" aria-hidden="true">
                  <rect x="8" y="8" width="6" height="38" rx="3" fill="#7dd3fc" />
                  <rect x="21" y="8" width="6" height="38" rx="3" fill="#7dd3fc" />
                  <rect x="34" y="8" width="6" height="38" rx="3" fill="#7dd3fc" />
                  <path d="M10 44h28c0 14-8 18-14 18s-14-4-14-18z" fill="#38bdf8" />
                  <rect x="18" y="60" width="12" height="50" rx="6" fill="#38bdf8" />
                </svg>

                <div className="meal-plate" aria-label="Meal plate with produce, grains, and protein sections">
                  <div
                    className={`plate-section plate-produce ${sectionIsFull('produce') ? 'is-full' : ''}`}
                    data-plate-section="produce"
                  >
                    <PackedFoodCluster
                      items={dishBySection.produce}
                      shape="tall"
                      empty={renderAddHere('plate-add')}
                      onRemove={removeFromDish}
                    />
                  </div>
                  <div className="meal-plate-right">
                    <div
                      className={`plate-section plate-grains ${sectionIsFull('grains') ? 'is-full' : ''}`}
                      data-plate-section="grains"
                    >
                      <PackedFoodCluster
                        items={dishBySection.grains}
                        shape="wide"
                        empty={renderAddHere('plate-add')}
                        onRemove={removeFromDish}
                      />
                    </div>
                    <div
                      className={`plate-section plate-protein ${sectionIsFull('protein') ? 'is-full' : ''}`}
                      data-plate-section="protein"
                    >
                      <PackedFoodCluster
                        items={dishBySection.protein}
                        shape="wide"
                        empty={renderAddHere('plate-add')}
                        onRemove={removeFromDish}
                      />
                    </div>
                  </div>
                </div>

                <svg className="meal-utensil meal-spoon" viewBox="0 0 48 120" aria-hidden="true">
                  <ellipse cx="24" cy="28" rx="16" ry="22" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="4" />
                  <rect x="18" y="48" width="12" height="62" rx="6" fill="#38bdf8" />
                </svg>
              </div>

              <div className={`snack-tray ${sectionIsFull('treats') ? 'is-full' : ''}`} data-plate-section="treats">
                <div className="snack-tray-copy">
                  <div className="snack-toast-art" aria-hidden="true">
                    <span className="snack-toast-slice back" />
                    <span className="snack-toast-slice front" />
                  </div>
                  <strong>Snack Box</strong>
                  <small>Choose snacks wisely!</small>
                </div>
                <div className="snack-bento">
                  {snackCompartments.map((items, compartmentIdx) => (
                    <div
                      key={`snack-compartment-${compartmentIdx}`}
                      className={`snack-compartment ${items.length >= 2 ? 'is-full' : ''}`}
                    >
                      <PackedFoodCluster
                        items={items}
                        shape="box"
                        inset={4}
                        empty={
                          <div className="add-here-slot snack-add">
                            <span>+</span>
                          </div>
                        }
                        onRemove={removeFromDish}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              className={`candy-btn eat-together-btn ${mealFoodCount >= MIN_DISH_ITEMS ? 'green' : 'disabled'}`}
              disabled={mealFoodCount < MIN_DISH_ITEMS}
              onClick={handleEatTogether}
            >
              {mealFoodCount < MIN_DISH_ITEMS
                ? `🍽️ Add ${MIN_DISH_ITEMS - mealFoodCount} more food${MIN_DISH_ITEMS - mealFoodCount > 1 ? 's' : ''} to eat together!`
                : `🍴 Eat Meal Together & Rate Diet! (${previewEval ? `${previewEval.totalCalories} kcal` : ''})`}
            </button>
          </div>
        </div>

        <div className="kids-card fridge-shelves-card">
          <div className="fridge-cat-tabs">
            {FOOD_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`fridge-cat-btn ${activeCat === cat.id ? 'active' : ''}`}
                style={{ '--cat-col': cat.accent } as React.CSSProperties}
                onClick={() => setActiveCat(cat.id)}
              >
                <span className="cat-big-emoji">{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="fridge-shelf-grid">
            {visibleFoods.map((food) => {
              const dishFull = countsTowardMealLimit(food) && mealFoodCount >= MAX_DISH_ITEMS;
              const sectionFull = sectionIsFull(plateSectionForFood(food));
              const countInDish = dish.filter((d) => d.id === food.id).length;
              return (
                <button
                  key={food.id}
                  type="button"
                  disabled={dishFull || sectionFull}
                  className={`fridge-food-btn rarity-${food.rarity} ${sectionFull ? 'section-full' : ''}`}
                  title={
                    sectionFull
                      ? 'This plate section is full'
                      : dishFull
                      ? 'Meal dish already has 6 foods'
                      : undefined
                  }
                  onClick={() => addToDish(food)}
                  onMouseEnter={(e) => setHovered({ food, x: e.clientX, y: e.clientY })}
                  onMouseMove={(e) => setHovered({ food, x: e.clientX, y: e.clientY })}
                  onMouseLeave={() => setHovered(null)}
                >
                  {countInDish > 0 && <span className="in-dish-count">×{countInDish}</span>}
                  <img src={assetUrl(food.image)} alt={food.name} />
                  <div className="fridge-food-info">
                    <span className="fridge-food-title">{food.name}</span>
                    <span className={`fridge-food-tag tag-${food.rarity}`}>
                      {food.rarity === 'treat'
                        ? '🍭 Sugar Treat'
                        : food.rarity === 'super'
                        ? '🌟 Super Food'
                        : '✅ Healthy Fuel'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <MinecraftTooltip food={hovered?.food ?? null} x={hovered?.x ?? 0} y={hovered?.y ?? 0} />

      {guideZoom && (
        <div className="overlay-modal" onClick={() => setGuideZoom(false)}>
          <div className="pyramid-lightbox" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-top">
              <h3>📐 Healthy Eating Guides</h3>
              <button type="button" className="close-pill" onClick={() => setGuideZoom(false)}>
                ✕ Close
              </button>
            </div>
            <div className="pyramid-lightbox-body">
              <p className="lightbox-caption">Food Pyramid</p>
              <img src={assetUrl(PYRAMID_GUIDE_SRC)} alt="Food Pyramid Chart" />
              <p className="lightbox-tip">
                Eat MORE from the bottom green & yellow rows (Fruits, Vegetables, Whole Grains), moderate Protein &
                Dairy, and the LEAST from the pink Sugars top!
              </p>
              <p className="lightbox-caption">Malaysian Healthy Plate</p>
              <img src={assetUrl(PLATE_GUIDE_SRC)} alt="Malaysian Healthy Plate" />
              <p className="lightbox-tip">
                Fill ¼ plate with protein, ¼ with grains, and ½ with fruits & vegetables. Drink water with your meal,
                and keep snacks small!
              </p>
            </div>
          </div>
        </div>
      )}

      {lastReport && (
        <div className="overlay-modal" onClick={() => setLastReport(null)}>
          <div className="diet-report-card" onClick={(e) => e.stopPropagation()}>
            <div className="diet-report-body">
              <div className={`grade-medal grade-${lastReport.evalResult.grade}`}>
                <span>Grade {lastReport.evalResult.grade}</span>
              </div>
              <h3>{lastReport.evalResult.title}</h3>
              <div className="stars-row" aria-label={`${lastReport.evalResult.stars} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={i < lastReport.evalResult.stars ? 'star-lit' : 'star-dim'}>
                    ★
                  </span>
                ))}
              </div>
              <p className="report-summary">{lastReport.evalResult.summary}</p>

              <div className="eaten-plate-strip">
                {lastReport.foods.map((f, idx) => (
                  <div key={`${f.id}-${idx}`} className="eaten-mini">
                    <img src={assetUrl(f.image)} alt={f.name} />
                    <span>{f.name}</span>
                  </div>
                ))}
              </div>

              <div className="report-deltas-grid">
                <div className={`delta-pill ${lastReport.evalResult.heartDelta >= 0 ? 'pos' : 'neg'}`}>
                  <span>Hearts</span>
                  <strong>
                    {lastReport.evalResult.heartDelta >= 0 ? '+' : ''}
                    {lastReport.evalResult.heartDelta} ❤️
                  </strong>
                </div>
                <div className={`delta-pill ${lastReport.evalResult.newZone === 'healthy' ? 'pos' : 'neg'}`}>
                  <span>Fullness</span>
                  <strong>
                    +{lastReport.evalResult.fullnessDelta}% ({lastReport.evalResult.newFullness}%)
                  </strong>
                </div>
                <div className="delta-pill coin">
                  <span>Coins</span>
                  <strong>+{lastReport.evalResult.coinsEarned} 🪙</strong>
                </div>
              </div>

              <ul className="report-highlights">
                {lastReport.evalResult.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>

              <div className="report-modal-btns">
                <button type="button" className="candy-btn blue" onClick={() => setLastReport(null)}>
                  🍽️ Make Another Dish
                </button>
                <button
                  type="button"
                  className="candy-btn green"
                  onClick={() => {
                    setLastReport(null);
                    onGoHome();
                  }}
                >
                  🏠 Back to My Room
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
