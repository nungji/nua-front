import { Fragment, useEffect, type JSX } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { COLORS } from '@/theme';

export type FeatureKind = 'rotate' | 'flip' | 'connectors' | 'silhouette' | 'dependency';

type Rgb = { r: number; g: number; b: number };

function parseHex(hex: string): Rgb {
  const raw = hex.replace('#', '').trim();
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const value = Number.parseInt(full.slice(0, 6), 16);

  if (Number.isNaN(value)) {
    return { r: 200, g: 205, b: 210 };
  }

  return {
    r: Math.floor(value / 65536) % 256,
    g: Math.floor(value / 256) % 256,
    b: value % 256
  };
}

/** Blend two hex colours; t = 0 keeps a, t = 1 returns b. */
function mix(a: string, b: string, t: number): string {
  const from = parseHex(a);
  const to = parseHex(b);
  const channel = (u: number, v: number) =>
    Math.max(0, Math.min(255, Math.round(u + (v - u) * t)))
      .toString(16)
      .padStart(2, '0');

  return `#${channel(from.r, to.r)}${channel(from.g, to.g)}${channel(from.b, to.b)}`;
}

/** Stable pseudo random so the sand never reshuffles between renders. */
function noisy(index: number, salt: number): number {
  const raw = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}

function count(limit: number, step: number, cap: number): number {
  if (!Number.isFinite(limit) || limit <= 0) {
    return 0;
  }

  return Math.min(cap, Math.ceil(limit / step));
}

/* palette derived from the main design tokens; only tonal steps are mixed here */
const SAND = COLORS.sand;
const SAND_LIGHT = COLORS.sandLight;
const SAND_DARK = mix(COLORS.sand, COLORS.orangeDeep, 0.2);
const WATER_TINT = COLORS.cyan;
const WEED = COLORS.mint;
const WEED_LIGHT = mix(COLORS.mint, COLORS.white, 0.45);
const CORAL = COLORS.coral;
const CORAL_LIGHT = mix(COLORS.coral, COLORS.white, 0.42);
const PEBBLE = mix(COLORS.sandLight, COLORS.white, 0.3);
const PEBBLE_DARK = mix(COLORS.sand, COLORS.shadow, 0.16);
const ROCK_SHADE = COLORS.shadow;
const LOCKED_TINT = mix(COLORS.shadow, COLORS.white, 0.56);
const LOCK_INK = mix(COLORS.shadow, COLORS.white, 0.4);
const CLEAR_FILL = mix(COLORS.ocean, COLORS.mint, 0.3);

/** Top-down seabed: warm sand, ripples, breathing caustics and a slowly swaying water sheet. */
export function SeabedBackdrop({ width, height }: { width: number; height: number }): JSX.Element {
  const sway = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 11000, easing: Easing.inOut(Easing.sin) }), -1, true);
    breathe.value = withRepeat(withTiming(1, { duration: 6200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [breathe, sway]);

  const waterStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sway.value * 16 - 8 }, { translateY: sway.value * 10 - 5 }]
  }));

  const causticStyle = useAnimatedStyle(() => ({
    opacity: 0.22 + breathe.value * 0.26,
    transform: [{ translateX: 10 - sway.value * 20 }]
  }));

  // caps stay above what a 2 400-3 000 px tall map needs, so the sand never ends in a blank strip
  const ripples = count(height, 62, 80);
  const patches = count(height, 240, 24);
  const caustics = count(height, 110, 44);
  const edgeRows = count(height, 230, 18);
  const swells = count(height, 190, 18);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      {/* sand, ripples and scattered pebbles */}
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Rect x={0} y={0} width={width} height={height} fill={SAND} />

        {Array.from({ length: patches }, (_, index) => (
          <Ellipse
            key={`patch-${index}`}
            cx={20 + noisy(index, 2) * Math.max(1, width - 40)}
            cy={index * 240 + 60 + noisy(index, 5) * 90}
            rx={44 + noisy(index, 7) * 58}
            ry={20 + noisy(index, 9) * 22}
            fill={SAND_LIGHT}
            opacity={0.5}
          />
        ))}

        {Array.from({ length: ripples }, (_, index) => (
          <Path
            key={`ripple-${index}`}
            d={`M0 ${index * 62 + 24} Q ${width * 0.24} ${index * 62 + 6} ${width * 0.48} ${index * 62 + 26} T ${width} ${index * 62 + 14}`}
            stroke={SAND_DARK}
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
            opacity={0.5}
          />
        ))}

        {Array.from({ length: patches + 4 }, (_, index) => (
          <Ellipse
            key={`pebble-${index}`}
            cx={16 + noisy(index, 11) * Math.max(1, width - 32)}
            cy={index * 190 + 120 + noisy(index, 13) * 60}
            rx={7 + noisy(index, 17) * 8}
            ry={5 + noisy(index, 19) * 6}
            fill={index % 2 === 0 ? PEBBLE : PEBBLE_DARK}
            opacity={0.7}
          />
        ))}

        {Array.from({ length: edgeRows }, (_, row) => {
          const left = row % 2 === 0;
          const y = row * 230 + 120;
          const edge = left ? 12 : width - 12;
          const dir = left ? 1 : -1;

          return (
            <Fragment key={`edge-${row}`}>
              <Path
                d={`M${edge} ${y + 46} q ${12 * dir} -30 ${4 * dir} -50 q ${-10 * dir} -22 ${8 * dir} -40`}
                stroke={WEED}
                strokeWidth={8}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M${edge + 10 * dir} ${y + 52} q ${14 * dir} -26 ${6 * dir} -44`}
                stroke={WEED_LIGHT}
                strokeWidth={5}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M${edge + 16 * dir} ${y + 44} q ${4 * dir} -24 ${14 * dir} -34`}
                stroke={CORAL}
                strokeWidth={9}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M${edge + 18 * dir} ${y + 32} q ${-9 * dir} -12 ${-5 * dir} -24`}
                stroke={CORAL}
                strokeWidth={7}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d={`M${edge + 26 * dir} ${y + 26} q ${11 * dir} -10 ${20 * dir} -8`}
                stroke={CORAL_LIGHT}
                strokeWidth={5.5}
                strokeLinecap="round"
                fill="none"
              />
              <Ellipse cx={edge + 30 * dir} cy={y + 66} rx={26} ry={16} fill={PEBBLE} />
              <Ellipse cx={edge + 40 * dir} cy={y + 74} rx={14} ry={9} fill={PEBBLE_DARK} opacity={0.8} />
            </Fragment>
          );
        })}
      </Svg>

      {/* drifting water sheet */}
      <Animated.View style={[{ position: 'absolute', left: -24, top: -24 }, waterStyle]}>
        <Svg width={width + 48} height={height + 48}>
          <Rect x={0} y={0} width={width + 48} height={height + 48} fill={WATER_TINT} opacity={0.1} />
          {Array.from({ length: swells }, (_, index) => (
            <Path
              key={`swell-${index}`}
              d={`M0 ${index * 190 + 70} q 90 -26 180 0 q 90 26 180 0 q 90 -26 180 0`}
              stroke={COLORS.white}
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
              opacity={0.09}
            />
          ))}
        </Svg>
      </Animated.View>

      {/* breathing caustics */}
      <Animated.View style={[{ position: 'absolute', left: -36, top: -36 }, causticStyle]}>
        <Svg width={width + 72} height={height + 72}>
          {Array.from({ length: caustics }, (_, index) => (
            <Path
              key={`caustic-${index}`}
              d={`M${14 + noisy(index, 23) * Math.max(1, width - 130)} ${index * 110 + 40} q 26 -20 52 0 q 26 20 52 0`}
              stroke={index % 5 === 0 ? COLORS.cyan : COLORS.white}
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

const ROCK_BODY = 'M50 9 L71 12 L86 27 L88 49 L79 70 L61 84 L41 86 L23 78 L11 57 L12 34 L27 16 Z';
const ROCK_LIT = 'M27 16 L50 9 L71 12 L77 24 L53 31 L31 27 Z';
const ROCK_DEEP = 'M79 26 L87 47 L78 69 L61 83 L43 85 L56 68 L75 55 L71 34 Z';
const ROCK_MID = 'M31 27 L53 31 L75 34 L75 55 L56 68 L43 85 L26 76 L14 56 L13 35 Z';

/** A single stage boulder seen from above. Locked / selected / cleared only change tone here. */
export function StageRock({
  size,
  tint,
  locked,
  selected,
  cleared
}: {
  size: number;
  tint: string;
  locked: boolean;
  selected: boolean;
  cleared: boolean;
}): JSX.Element {
  const base = locked ? mix(tint, LOCKED_TINT, 0.74) : cleared ? mix(tint, COLORS.white, 0.24) : tint;
  const lit = mix(base, COLORS.white, locked ? 0.3 : 0.46);
  const midTone = mix(base, ROCK_SHADE, locked ? 0.2 : 0.12);
  const deep = mix(base, ROCK_SHADE, locked ? 0.46 : 0.34);
  const rim = mix(base, ROCK_SHADE, locked ? 0.54 : 0.46);
  const glow = mix(base, COLORS.white, 0.62);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={50} cy={88} rx={36} ry={10} fill={ROCK_SHADE} opacity={locked ? 0.16 : 0.22} />

      {selected ? (
        <>
          <Circle cx={50} cy={50} r={45} fill="none" stroke={glow} strokeWidth={10} opacity={0.32} />
          <Circle cx={50} cy={50} r={44} fill="none" stroke={COLORS.white} strokeWidth={4.2} opacity={0.95} />
        </>
      ) : null}

      <Path d={ROCK_BODY} fill={base} stroke={rim} strokeWidth={2.6} strokeLinejoin="round" />
      <Path d={ROCK_MID} fill={midTone} opacity={0.55} />
      <Path d={ROCK_DEEP} fill={deep} opacity={0.7} />
      <Path d={ROCK_LIT} fill={lit} opacity={locked ? 0.65 : 0.92} />
      <Path d="M30 24 Q40 14 55 14" stroke={COLORS.white} strokeWidth={3.4} strokeLinecap="round" fill="none" opacity={locked ? 0.3 : 0.6} />
      <Ellipse cx={40} cy={52} rx={4.4} ry={3.4} fill={deep} opacity={0.45} />
      <Ellipse cx={60} cy={46} rx={3.4} ry={2.6} fill={deep} opacity={0.35} />
      <Ellipse cx={52} cy={66} rx={5} ry={3.4} fill={deep} opacity={0.3} />
    </Svg>
  );
}

const LINE = {
  strokeWidth: 2.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const
};

/** One glyph per special rule. Single colour, opacity only, chunky strokes for small sizes. */
export function FeatureIcon({
  feature,
  size,
  color
}: {
  feature: FeatureKind;
  size: number;
  color: string;
}): JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      {feature === 'rotate' ? (
        <>
          <Path d="M21.2 23.4 A9 9 0 1 1 21.2 8.6" stroke={color} {...LINE} strokeWidth={2.7} />
          <Path d="M25.8 11.8 L24.0 4.6 L18.3 12.7 Z" fill={color} />
        </>
      ) : null}

      {feature === 'flip' ? (
        <>
          <Path d="M6 10 L6 22 L12.4 16 Z" fill={color} opacity={0.95} />
          <Path d="M26 10 L26 22 L19.6 16 Z" fill={color} opacity={0.55} />
          <Path
            d="M16 4 V28"
            stroke={color}
            strokeWidth={1.8}
            strokeDasharray="2 4.2"
            strokeLinecap="round"
            fill="none"
            opacity={0.55}
          />
        </>
      ) : null}

      {feature === 'connectors' ? (
        <>
          <Path d="M5 3.5 H27 V11.5 H20.7 A4.7 4.7 0 0 1 11.3 11.5 H5 Z" fill={color} opacity={0.95} />
          <Path d="M5 27.5 V18 H11.3 A4.7 4.7 0 0 0 20.7 18 H27 V27.5 Z" fill={color} opacity={0.6} />
        </>
      ) : null}

      {feature === 'silhouette' ? (
        <>
          <Rect
            x={4.5}
            y={5.5}
            width={23}
            height={21}
            rx={3.4}
            stroke={color}
            strokeWidth={2.4}
            strokeDasharray="5 3.2"
            fill="none"
            opacity={0.85}
          />
          <Path
            d="M10.5 21.5 V13.5 A2 2 0 0 1 12.5 11.5 H14.5 A2.6 2.6 0 0 1 19.5 11.5 H20.5 A2 2 0 0 1 22.5 13.5 V21.5 Z"
            fill={color}
            fillOpacity={0.38}
            stroke={color}
            strokeWidth={2.2}
            strokeDasharray="4.6 2.8"
            opacity={0.72}
          />
        </>
      ) : null}

      {feature === 'dependency' ? (
        <>
          <Rect x={4} y={21} width={24} height={6.4} rx={2.2} fill={color} opacity={0.95} />
          <Rect x={8} y={13.6} width={16} height={6.4} rx={2.2} fill={color} opacity={0.66} />
          <Rect x={11.5} y={6.4} width={9} height={6.2} rx={2.2} fill={color} opacity={0.45} />
        </>
      ) : null}
    </Svg>
  );
}

export function LockIcon({ size, color = LOCK_INK }: { size: number; color?: string }): JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path
        d="M10.2 14.6 V11 A5.8 5.8 0 0 1 21.8 11 V14.6"
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={6} y={14} width={20} height={14.5} rx={4.2} fill={color} />
      <Circle cx={16} cy={20} r={2.3} fill={COLORS.white} opacity={0.95} />
      <Path d="M16 21.4 V24.6" stroke={COLORS.white} strokeWidth={2.4} strokeLinecap="round" opacity={0.95} />
    </Svg>
  );
}

export function ClearBadge({ size }: { size: number }): JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Circle cx={16} cy={16} r={14.2} fill={CLEAR_FILL} />
      <Circle cx={16} cy={16} r={14.2} fill="none" stroke={COLORS.white} strokeWidth={2.6} opacity={0.95} />
      <Circle cx={16} cy={16} r={11} fill={COLORS.mint} opacity={0.35} />
      <Path
        d="M9.4 16.4 L14.0 21.0 L22.9 11.6"
        stroke={COLORS.white}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
