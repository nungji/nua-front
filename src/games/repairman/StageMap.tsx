import { WalletBadge } from '@/components/WalletBadge';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Path, Svg } from 'react-native-svg';

import { StageBackdrop } from '@/components/StageBackdrop';
import { TopBar } from '@/components/TopBar';
import { buildPuzzle, STAGES, stageFeatures, stageHint } from '@/games/repairman/game/stages';
import { StageConfig } from '@/games/repairman/game/types';
import { buildMapNodes, MAP, mapContentHeight, trailPath } from '@/games/repairman/game/worldmap';
import { DESIGN_FRAME, stageScale } from '@/stage';
import { isStageUnlocked, useRepairmanProgress } from '@/store/useRepairmanProgress';
import { COLORS, FONT, SHADOW, TOP_BAR_HEIGHT, withAlpha } from '@/theme';

import { ClearBadge, FeatureIcon, LockIcon, SeabedBackdrop } from './SeabedDecor';
import { PearlMarker } from './OceanDecor';

const PREVIEW_BOARD = { width: 400, height: 288 };

/** Rocks stay phone-sized; the factor only grows them on tablets. */
const MIN_MAP_FACTOR = 1;
const MAX_MAP_FACTOR = 1.4;

type Feature = ReturnType<typeof stageFeatures>[number];

/** Rock colours per mechanic. Locked rocks ignore the tint and go grey. */
type RockTint = { fill: string; stripe: string; core: string; ink: string };

/** Locked markers keep a washed-out version of their mechanic colour so traits stay readable. */
const LOCKED_INK = '#3F4A55';
const TINTS: Record<'plain' | 'rotate' | 'flip' | 'both', RockTint & { locked: RockTint }> = {
  plain: {
    fill: '#E9C481', stripe: '#B0854A', core: '#FFF4DC', ink: '#4A3418',
    locked: { fill: '#D9CDB4', stripe: '#A9977A', core: '#EFE9DA', ink: LOCKED_INK }
  },
  rotate: {
    fill: '#9FE6F2', stripe: '#4FA9BE', core: '#E8FBFF', ink: '#14525F',
    locked: { fill: '#C3D9E0', stripe: '#8FA6AE', core: '#E4EFF3', ink: LOCKED_INK }
  },
  flip: {
    fill: '#FFB1A4', stripe: '#D46C58', core: '#FFEDE8', ink: '#6E2A22',
    locked: { fill: '#E3C6C0', stripe: '#AC8A83', core: '#F4E5E1', ink: LOCKED_INK }
  },
  both: {
    fill: '#CBA6E8', stripe: '#8D6BB4', core: '#F3E9FF', ink: '#42265F',
    locked: { fill: '#CFC4DC', stripe: '#9A8EA8', core: '#EDE7F3', ink: LOCKED_INK }
  }
};

type TintKey = keyof typeof TINTS;

type Preview = {
  path: string;
  viewBox: string;
};

type StageMapProps = {
  accent: string;
  onStart: (stageId: number) => void;
  onExit: () => void;
};

function tintKey(features: Feature[]): TintKey {
  const rotate = features.includes('rotate');
  const flip = features.includes('flip');

  if (rotate && flip) {
    return 'both';
  }

  if (rotate) {
    return 'rotate';
  }

  if (flip) {
    return 'flip';
  }

  return 'plain';
}

function buildPreview(stage: StageConfig): Preview {
  const puzzle = buildPuzzle(stage, PREVIEW_BOARD);
  const minX = Math.min(...puzzle.pieces.map((piece) => piece.slot.x));
  const maxX = Math.max(...puzzle.pieces.map((piece) => piece.slot.x + piece.width));
  const minY = Math.min(...puzzle.pieces.map((piece) => piece.slot.y));
  const maxY = Math.max(...puzzle.pieces.map((piece) => piece.slot.y + piece.height));
  const padding = 8;

  return {
    path: puzzle.silhouette,
    viewBox: `${minX - padding} ${minY - padding} ${maxX - minX + padding * 2} ${maxY - minY + padding * 2}`
  };
}

export function StageMap({ accent, onStart, onExit }: StageMapProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = stageScale(width, height);
  const panelWidth = width - 32;
  const mapWidth = Math.min(panelWidth, DESIGN_FRAME.width);
  const mapOffset = (panelWidth - mapWidth) / 2;
  const mapFactor = Math.min(Math.max(scale, MIN_MAP_FACTOR), MAX_MAP_FACTOR);
  const sheetScale = Math.min(mapFactor, 1.3);
  const stone = Math.round(MAP.stone * mapFactor);
  const stepY = Math.round(MAP.stepY * mapFactor);
  const scrollRef = useRef<ScrollView>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const cleared = useRepairmanProgress((state) => state.cleared);
  const unlockAll = useRepairmanProgress((state) => state.unlockAll);
  const toggleUnlockAll = useRepairmanProgress((state) => state.toggleUnlockAll);

  const layout = useMemo(
    () => ({
      stepY,
      stone,
      sway: MAP.sway * mapFactor,
      topPadding: Math.round(MAP.topPadding * mapFactor),
      // a short panel (landscape) would scroll the first stage off the top without this clamp
      bottomPadding: Math.min(
        Math.round(MAP.bottomPadding * mapFactor),
        Math.round(Math.max(150, (height - TOP_BAR_HEIGHT * scale - 60) * 0.55))
      )
    }),
    [height, mapFactor, scale, stepY, stone]
  );

  const contentHeight = useMemo(() => mapContentHeight(STAGES.length, layout), [layout]);
  const nodes = useMemo(() => buildMapNodes(STAGES.length, mapWidth, layout), [layout, mapWidth]);
  const trail = useMemo(() => trailPath(nodes), [nodes]);
  const featuresById = useMemo(
    () => new Map(STAGES.map((item) => [item.id, stageFeatures(item)])),
    []
  );

  const stage = selected === null ? null : STAGES.find((item) => item.id === selected) ?? null;
  const stageLocked = stage ? !isStageUnlocked(stage.id, cleared, unlockAll) : false;
  // building a puzzle is not free, so only the stage that is actually open gets a preview
  const preview = useMemo(() => (stage && !stageLocked ? buildPreview(stage) : null), [stage, stageLocked]);
  const stageTraits = useMemo(() => (stage ? stageFeatures(stage) : []), [stage]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: false });
  }, [contentHeight]);

  // A stage can become locked again (progress reset), so never leave it selected.
  useEffect(() => {
    if (selected !== null && !isStageUnlocked(selected, cleared, unlockAll)) {
      setSelected(null);
    }
  }, [cleared, selected, unlockAll]);

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.oceanDeep }}>
      <StageBackdrop dim={0.06} />

      <SafeAreaView className="flex-1" edges={['top']}>
        <TopBar
          title="수리공"
          onBack={onExit}
          right={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Math.max(6, Math.round(10 * scale)) }}>
              <AdminCheck on={unlockAll} scale={scale} onToggle={toggleUnlockAll} />
              <WalletBadge game="repairman" />
            </View>
          }
        />

        <View style={styles.mapPanel}>
          <ScrollView
            ref={scrollRef}
            className="flex-1"
            contentContainerStyle={{ height: contentHeight }}
            showsVerticalScrollIndicator={false}
          >
            {/* 모래사장 — 지도 전체를 덮는 바닥. 바위는 이 위에 절대 배치된다. */}
            <View style={[styles.backdropLayer, { left: mapOffset, width: mapWidth, height: contentHeight }]}>
              <SeabedBackdrop width={mapWidth} height={contentHeight} />
            </View>

            <Svg
              width={mapWidth}
              height={contentHeight}
              style={{ position: 'absolute', left: mapOffset }}
              pointerEvents="none"
            >
              <Path
                d={trail}
                stroke={withAlpha('#A9743C', 0.5)}
                strokeWidth={Math.max(3, Math.round(5 * mapFactor))}
                strokeDasharray="0.5 15"
                strokeLinecap="round"
                fill="none"
              />
            </Svg>

            {nodes.map((node) => {
              const stageItem = STAGES[node.id - 1];
              const traits = featuresById.get(stageItem.id) ?? [];
              const locked = !isStageUnlocked(stageItem.id, cleared, unlockAll);
              const won = cleared.includes(stageItem.id);
              const active = node.id === selected;
              const base = TINTS[tintKey(traits)];
              const tint = locked ? base.locked : base;
              const dependent = traits.includes('dependency');

              return (
                <Pressable
                  key={node.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${stageItem.id}번 스테이지 ${stageItem.name}${locked ? ' 잠김' : ''}`}
                  accessibilityState={{ disabled: locked, selected: active }}
                  disabled={locked}
                  onPress={() => {
                    if (!locked) {
                      setSelected(node.id);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: node.x + mapOffset - stone / 2,
                    top: node.y - stone / 2,
                    width: stone,
                    height: stone,
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <View style={[styles.rockSlot, { width: stone, height: stone }]}>
                    <PearlMarker
                      size={stone}
                      active={active}
                      tint={{ shell: tint.fill, stripe: tint.stripe, core: tint.core }}
                    />
                  </View>

                  {/* 절대 배치해야 바위 위에 그려진다(정적 자식은 absolute 바위 아래로 깔린다). */}
                  <View style={[styles.rockFace, { width: stone, height: stone }]} pointerEvents="none">
                    {locked ? (
                      <LockIcon size={Math.round(stone * 0.42)} color={tint.ink} />
                    ) : (
                      <Text
                        style={{
                          fontFamily: FONT,
                          fontSize: Math.round(stone * 0.34),
                          lineHeight: Math.round(stone * 0.44),
                          color: tint.ink
                        }}
                      >
                        {node.id}
                      </Text>
                    )}
                  </View>

                  {active ? (
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: stone,
                        height: stone,
                        borderRadius: stone / 2,
                        borderWidth: 4,
                        borderColor: COLORS.white
                      }}
                    />
                  ) : null}

                  {won ? (
                    <View style={{ position: 'absolute', top: 0, right: Math.round(stone * 0.02) }}>
                      <ClearBadge size={Math.round(stone * 0.38)} />
                    </View>
                  ) : null}

                  <View
                    style={{
                      position: 'absolute',
                      top: Math.round(stone * 0.9),
                      left: -Math.round(stone * 0.6),
                      width: Math.round(stone * 2.2),
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: Math.max(2, Math.round(stone * 0.04))
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: FONT,
                        fontSize: Math.max(11, Math.round(stone * 0.17)),
                        color: locked ? '#8E959B' : '#4C3A20',
                        textShadowColor: '#FFF9EA',
                        textShadowRadius: 4
                      }}
                    >
                      {stageItem.name}
                    </Text>
                    {dependent ? (
                      <View style={{ flexDirection: 'row', gap: Math.max(2, Math.round(stone * 0.03)) }}>
                        {[0, 1, 2].map((pebble) => (
                          <View
                            key={pebble}
                            style={{
                              width: Math.max(5, Math.round(stone * 0.075)),
                              height: Math.max(4, Math.round(stone * 0.06)),
                              borderRadius: 999,
                              backgroundColor: '#A9855A'
                            }}
                          />
                        ))}
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {stage && preview && !stageLocked ? (
          <Animated.View
            key={stage.id}
            entering={SlideInDown.duration(220)}
            exiting={SlideOutDown.duration(160)}
            style={[
              styles.sheet,
              {
                paddingHorizontal: Math.round(22 * sheetScale),
                paddingTop: Math.round(14 * sheetScale),
                paddingBottom: Math.max(16, Math.round(18 * sheetScale)) + insets.bottom,
                minHeight: Math.round(168 * sheetScale)
              }
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(16 * sheetScale) }}>
              <View
                style={[
                  styles.preview,
                  {
                    width: Math.round(118 * sheetScale),
                    height: Math.round(132 * sheetScale),
                    borderRadius: Math.round(22 * sheetScale)
                  }
                ]}
              >
                <Svg
                  width={Math.round(104 * sheetScale)}
                  height={Math.round(118 * sheetScale)}
                  viewBox={preview.viewBox}
                >
                  <Path d={preview.path} fill="#E7D9BA" stroke="#A98C5F" strokeWidth={2} />
                </Svg>
              </View>

              <View style={{ flex: 1, gap: Math.round(4 * sheetScale) }}>
                <Text style={[styles.stageTitle, { fontSize: Math.max(20, Math.round(23 * sheetScale)) }]}>
                  {stage.id}. {stage.name}
                </Text>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(8 * sheetScale) }}>
                  {stageTraits.map((trait) => (
                    <FeatureIcon
                      key={trait}
                      feature={trait}
                      size={Math.max(30, Math.round(32 * sheetScale))}
                      color="#5C4526"
                    />
                  ))}
                </View>

                <Text style={[styles.stageHint, { fontSize: Math.max(14, Math.round(15 * sheetScale)) }]}>
                  {stageHint(stage)}
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Math.round(12 * sheetScale),
                marginTop: Math.round(12 * sheetScale)
              }}
            >
              <View style={{ flex: 1, gap: Math.round(4 * sheetScale) }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  {STAGES.map((item) => (
                    <View
                      key={item.id}
                      style={{
                        height: Math.max(9, Math.round(11 * sheetScale)),
                        flex: 1,
                        borderRadius: 999,
                        backgroundColor: cleared.includes(item.id) ? '#F2A03D' : '#DCC49A'
                      }}
                    />
                  ))}
                </View>
                <Text style={[styles.difficulty, { fontSize: Math.max(13, Math.round(14 * sheetScale)) }]}>
                  난이도 {stage.id} / {STAGES.length}
                </Text>
              </View>

              <Pressable
                onPress={() => onStart(stage.id)}
                accessibilityRole="button"
                accessibilityLabel="시작"
                style={[
                  styles.startButton,
                  SHADOW.card,
                  {
                    width: Math.max(72, Math.round(76 * sheetScale)),
                    height: Math.max(72, Math.round(76 * sheetScale)),
                    borderRadius: 999,
                    backgroundColor: accent
                  }
                ]}
              >
                <Svg
                  width={Math.round(26 * sheetScale)}
                  height={Math.round(30 * sheetScale)}
                  viewBox="0 0 24 28"
                >
                  <Path d="M4 2 L21 14 L4 26 Z" fill={COLORS.white} />
                </Svg>
              </Pressable>
            </View>
          </Animated.View>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const styles = {
  sheet: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFCF2',
    borderTopWidth: 3,
    borderTopColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28
  },
  preview: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: '#FBEFD3'
  },
  stageTitle: {
    fontFamily: FONT,
    color: '#5B4322'
  },
  stageHint: {
    fontFamily: FONT,
    color: '#8A6A3E'
  },
  difficulty: {
    fontFamily: FONT,
    color: '#A08355'
  },
  startButton: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const
  },
  rockSlot: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const
  },
  rockFace: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const
  },
  backdropLayer: {
    position: 'absolute' as const,
    top: 0
  },
  mapPanel: {
    flex: 1,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 28,
    overflow: 'hidden' as const,
    backgroundColor: '#F6DFB4'
  }
};

/** Admin switch next to the coin badge: opens every stage regardless of the clear chain. */
function AdminCheck({ on, scale, onToggle }: { on: boolean; scale: number; onToggle: () => void }) {
  const size = Math.max(28, Math.round(40 * scale));

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel="모든 스테이지 해금"
      hitSlop={10}
      onPress={onToggle}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        borderWidth: Math.max(2, Math.round(4 * scale)),
        borderColor: on ? COLORS.oceanMid : COLORS.white,
        backgroundColor: on ? COLORS.ocean : withAlpha(COLORS.white, 0.22),
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {on ? (
        <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 24 24">
          <Path d="M5 12.5 L10 17.5 L19 7" stroke={COLORS.white} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      ) : null}
    </Pressable>
  );
}
