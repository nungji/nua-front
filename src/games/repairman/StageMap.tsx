import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Path, Polygon, Svg } from 'react-native-svg';

import { ClearBadge, FeatureIcon, LockIcon, SeabedBackdrop, StageRock } from '@/games/repairman/art/Sea';
import { buildPuzzle, STAGES, stageFeatures, stageHint, type StageFeature } from '@/games/repairman/game/stages';
import { StageConfig } from '@/games/repairman/game/types';
import { buildMapNodes, buildTrail, mapContentHeight, MAP_TUNING, stoneSize } from '@/games/repairman/game/worldmap';
import { isStageUnlocked, useRepairmanProgress } from '@/store/useRepairmanProgress';

const PREVIEW_BOARD = { width: 400, height: 288 };
const SHEET_HEIGHT = 312;

const TINT = {
  sand: '#CBD3C6',
  rotate: '#8CBDEA',
  flip: '#F3A08F',
  both: '#B49BE4',
  locked: '#71767E'
};

const INK = {
  sand: '#2F3A32',
  rotate: '#123A5C',
  flip: '#5E1F14',
  both: '#2E1A57',
  locked: '#E7EAEF'
};

type Preview = {
  path: string;
  viewBox: string;
};

type StageMapProps = {
  accent: string;
  onStart: (stageId: number) => void;
  onExit: () => void;
};

type RockSkin = {
  tint: string;
  ink: string;
};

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

function rockSkin(stage: StageConfig, locked: boolean): RockSkin {
  if (locked) {
    return { tint: TINT.locked, ink: INK.locked };
  }

  const features = stageFeatures(stage);
  const rotate = features.includes('rotate');
  const flip = features.includes('flip');

  if (rotate && flip) {
    return { tint: TINT.both, ink: INK.both };
  }

  if (rotate) {
    return { tint: TINT.rotate, ink: INK.rotate };
  }

  if (flip) {
    return { tint: TINT.flip, ink: INK.flip };
  }

  return { tint: TINT.sand, ink: INK.sand };
}

function Pebbles() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 4 }}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={{
            width: 7,
            height: 7,
            marginLeft: index === 0 ? 0 : -2,
            marginTop: index === 1 ? -4 : 0,
            borderRadius: 4,
            backgroundColor: '#A98F63'
          }}
        />
      ))}
    </View>
  );
}

export function StageMap({ accent, onStart, onExit }: StageMapProps) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const cleared = useRepairmanProgress((state) => state.cleared);
  const [selected, setSelected] = useState<number | null>(null);

  const contentHeight = mapContentHeight(STAGES.length, MAP_TUNING);
  const nodes = useMemo(() => buildMapNodes(STAGES.length, width, MAP_TUNING), [width]);
  const trail = useMemo(() => buildTrail(nodes), [nodes]);
  const previews = useMemo(() => {
    const map: Record<number, Preview> = {};

    for (const stage of STAGES) {
      map[stage.id] = buildPreview(stage);
    }

    return map;
  }, []);

  const stage = selected === null ? null : STAGES.find((item) => item.id === selected) ?? null;
  const sheetStage = stage && isStageUnlocked(stage.id, cleared) ? stage : null;

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: false });
  }, [contentHeight]);

  useEffect(() => {
    if (selected !== null && !isStageUnlocked(selected, cleared)) {
      setSelected(null);
    }
  }, [cleared, selected]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FBEFD3' }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 4 }}>
        <Pressable onPress={onExit} hitSlop={20} accessibilityRole="button" accessibilityLabel="나가기" style={{ paddingVertical: 8, paddingRight: 12 }}>
          <Text style={{ fontSize: 17, color: '#8B7350' }}>나가기</Text>
        </Pressable>
        <Text style={{ fontSize: 30, fontWeight: '800', color: '#3E2F1A' }}>수리공</Text>
        <View style={{ width: 56 }} />
      </View>
      <Text style={{ paddingHorizontal: 24, paddingBottom: 10, fontSize: 17, color: '#7C6541' }}>
        고칠 물건을 골라 주세요
      </Text>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ height: contentHeight }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
          <SeabedBackdrop width={width} height={contentHeight} />
        </View>

        <Svg width={width} height={contentHeight} style={{ position: 'absolute' }} pointerEvents="none">
          <Path
            d={trail}
            stroke="#C7AE81"
            strokeWidth={5}
            strokeDasharray="1 18"
            strokeLinecap="round"
            strokeOpacity={0.55}
            fill="none"
          />
        </Svg>

        {nodes.map((node) => {
          const stageItem = STAGES[node.id - 1];
          const locked = !isStageUnlocked(node.id, cleared);
          const isCleared = cleared.includes(node.id);
          const active = node.id === selected;
          const size = stoneSize(node, MAP_TUNING);
          const skin = rockSkin(stageItem, locked);
          const features = stageFeatures(stageItem);
          const hasDependency = features.includes('dependency');

          return (
            <Pressable
              key={node.id}
              onPress={() => setSelected(node.id)}
              disabled={locked}
              accessibilityRole="button"
              accessibilityLabel={`${node.id}번 스테이지 ${stageItem.name}${locked ? ' 잠김' : ''}`}
              accessibilityState={{ disabled: locked, selected: active }}
              style={{
                position: 'absolute',
                left: node.x - (size + 60) / 2,
                top: node.y - size / 2,
                width: size + 60,
                height: size + 48,
                alignItems: 'center'
              }}
            >
              <View style={{ width: size, height: size }}>
                <StageRock size={size} tint={skin.tint} locked={locked} selected={active} cleared={isCleared} />

                {locked ? (
                  <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
                    <LockIcon size={Math.round(size * 0.4)} color={skin.ink} />
                  </View>
                ) : (
                  <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: Math.round(size * 0.36), fontWeight: '800', color: skin.ink }}>{node.id}</Text>
                  </View>
                )}

                {isCleared ? (
                  <View style={{ position: 'absolute', left: size - 30, top: -4 }}>
                    <ClearBadge size={26} />
                  </View>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, maxWidth: size + 60 }}>
                {hasDependency ? <Pebbles /> : null}
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 15, fontWeight: '700', color: locked ? '#8C8A86' : '#5B4730' }}
                >
                  {stageItem.name}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {sheetStage ? (
        <Animated.View
          key={sheetStage.id}
          entering={SlideInDown.duration(220)}
          exiting={SlideOutDown.duration(160)}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            minHeight: SHEET_HEIGHT,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            backgroundColor: '#FFFCF2',
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 24,
            shadowColor: '#6D5227',
            shadowOpacity: 0.18,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: -6 },
            elevation: 14
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View
              style={{ width: 148, height: 168, borderRadius: 26, backgroundColor: '#F6EEDC', alignItems: 'center', justifyContent: 'center' }}
            >
              <Svg width={132} height={152} viewBox={previews[sheetStage.id].viewBox}>
                <Path d={previews[sheetStage.id].path} fill="#E6D9BF" stroke="#A08A63" strokeWidth={2} />
              </Svg>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: '#3E2F1A' }} numberOfLines={2}>
                {sheetStage.id}. {sheetStage.name}
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                {stageFeatures(sheetStage).map((feature: StageFeature) => (
                  <FeatureIcon key={feature} feature={feature} size={34} color="#6C5636" />
                ))}
              </View>

              <Text style={{ marginTop: 10, fontSize: 15, color: '#8A7551' }} numberOfLines={2}>
                {stageHint(sheetStage)}
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 12 }}>
                {STAGES.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      flex: 1,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: cleared.includes(item.id) ? '#F2A03D' : '#E1D4B7'
                    }}
                  />
                ))}
              </View>

              <Text style={{ marginTop: 8, fontSize: 15, color: '#9A8562' }}>
                난이도 {sheetStage.id} / {STAGES.length}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => onStart(sheetStage.id)}
            accessibilityRole="button"
            accessibilityLabel={`${sheetStage.id}번 스테이지 시작`}
            style={{
              marginTop: 18,
              height: 84,
              borderRadius: 26,
              backgroundColor: accent,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10
            }}
          >
            <Svg width={26} height={26} viewBox="0 0 26 26">
              <Polygon points="7,4 22,13 7,22" fill="#FFFFFF" />
            </Svg>
            <Text style={{ fontSize: 27, fontWeight: '800', color: '#FFFFFF' }}>시작</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}
