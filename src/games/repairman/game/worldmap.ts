/**
 * Layout for the repairman stage map.
 *
 * The map is a top-down sandbank: stage 1 sits at the bottom of the scroll and the numbers
 * climb upwards. Every size below is authored against DESIGN_FRAME (1280 x 832); StageMap
 * multiplies them by stageScale and hands the results back through `MapLayout`, so the same
 * numbers work on a phone and on a tablet.
 */
export const MAP = {
  /** Rock diameter. Big enough for a five year old finger. */
  stone: 100,
  /** Vertical distance between rock centres. Must stay above `stone` so the name label fits. */
  stepY: 122,
  /** Horizontal amplitude of the wave the rocks follow. */
  sway: 66,
  /** Radians per node. A dense wave reads as a hand-drawn trail instead of a grid. */
  swayFrequency: 1.15,
  /** Room above the highest rock for the map to breathe. */
  topPadding: 150,
  /** Room below rock 1 so the rock clears the preview sheet. */
  bottomPadding: 360
} as const;

export type MapPoint = {
  x: number;
  y: number;
};

export type MapNode = {
  id: number;
  x: number;
  y: number;
};

/** Every layout knob that StageMap scales before asking for nodes. */
export type MapLayout = {
  stepY?: number;
  stone?: number;
  sway?: number;
  topPadding?: number;
  bottomPadding?: number;
};

function resolve(layout: MapLayout) {
  return {
    stepY: layout.stepY ?? MAP.stepY,
    stone: layout.stone ?? MAP.stone,
    sway: layout.sway ?? MAP.sway,
    topPadding: layout.topPadding ?? MAP.topPadding,
    bottomPadding: layout.bottomPadding ?? MAP.bottomPadding
  };
}

export function mapContentHeight(count: number, layout: MapLayout = {}) {
  const { stepY, topPadding, bottomPadding } = resolve(layout);

  return Math.round(topPadding + bottomPadding + Math.max(0, count - 1) * stepY);
}

/**
 * Rocks climb from the bottom (stage 1) to the top (last stage). The sway is clamped so a rock
 * never pushes past the panel edge, whatever the screen width is.
 */
export function buildMapNodes(count: number, width: number, layout: MapLayout = {}): MapNode[] {
  const { stepY, stone, sway, bottomPadding } = resolve(layout);
  const height = mapContentHeight(count, layout);
  const swing = Math.max(0, Math.min(sway, width / 2 - stone / 2 - 12));
  const nodes: MapNode[] = [];

  for (let index = 0; index < count; index += 1) {
    nodes.push({
      id: index + 1,
      x: Math.round(width / 2 + Math.sin(index * MAP.swayFrequency) * swing),
      y: Math.round(height - bottomPadding - index * stepY)
    });
  }

  return nodes;
}

/** Dashed footpath that joins the rocks, drawn on the sand behind them. */
export function trailPath(nodes: MapNode[]) {
  return nodes.map((node, index) => `${index === 0 ? 'M' : 'L'}${node.x},${node.y}`).join(' ');
}
