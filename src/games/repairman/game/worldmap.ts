export type MapTuning = {
  stone: number;
  stepY: number;
  sway: number;
  swayFrequency: number;
  topPadding: number;
  bottomPadding: number;
};

export const MAP_TUNING: MapTuning = {
  stone: 100,
  stepY: 128,
  sway: 68,
  swayFrequency: 1.15,
  topPadding: 160,
  bottomPadding: 380
};

export type MapPoint = {
  x: number;
  y: number;
};

export type MapNode = {
  id: number;
  x: number;
  y: number;
  scale: number;
};

export function mapContentHeight(count: number, tuning: MapTuning = MAP_TUNING) {
  return tuning.topPadding + tuning.bottomPadding + Math.max(0, count - 1) * tuning.stepY;
}

export function stoneSize(node: MapNode, tuning: MapTuning = MAP_TUNING) {
  return Math.round(tuning.stone * node.scale);
}

export function buildMapNodes(count: number, width: number, tuning: MapTuning = MAP_TUNING): MapNode[] {
  const height = mapContentHeight(count, tuning);
  const edge = tuning.stone / 2 + 12;
  const nodes: MapNode[] = [];

  for (let index = 0; index < count; index += 1) {
    const depth = count <= 1 ? 0 : index / (count - 1);
    const offset = Math.sin(index * tuning.swayFrequency) * tuning.sway;
    const x = Math.max(edge, Math.min(width - edge, width / 2 + offset));

    nodes.push({
      id: index + 1,
      x,
      y: height - tuning.bottomPadding - index * tuning.stepY,
      scale: 1 - depth * 0.14
    });
  }

  return nodes;
}

export function buildTrail(nodes: MapNode[]) {
  if (nodes.length === 0) {
    return '';
  }

  return nodes.map((node, index) => `${index === 0 ? 'M' : 'L'}${Math.round(node.x)},${Math.round(node.y)}`).join(' ');
}
