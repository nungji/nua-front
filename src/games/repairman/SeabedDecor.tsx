import { Fragment, useEffect, type JSX } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, FeGaussianBlur, Filter, G, Path, Rect } from 'react-native-svg';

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
/** Vertical period of the caustic rows; the flow animation moves exactly one period. */
const CAUSTIC_PERIOD = 132;

/** One hump every `seg` px, repeated until the path is wider than the panel. */
function wavePath(startX: number, y: number, seg: number, amp: number, width: number) {
  const repeats = Math.max(1, Math.ceil((width + 120) / seg));

  return `M${startX} ${y} q ${seg / 2} ${-amp} ${seg} 0${` t ${seg} 0`.repeat(repeats)}`;
}

/** Top-down seabed: warm sand, ripples, breathing caustics and a slowly swaying water sheet. */
export function SeabedBackdrop({ width, height }: { width: number; height: number }): JSX.Element {
  const sway = useSharedValue(0);
  const breathe = useSharedValue(0);
  const flow = useSharedValue(0);

  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }), -1, true);
    breathe.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true);
    // linear and exactly one period, so the caustic rows loop without a visible seam
    flow.value = withRepeat(withTiming(1, { duration: 6400, easing: Easing.linear }), -1, false);
  }, [breathe, flow, sway]);

  const waterStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sway.value * 22 - 11 }]
  }));

  const causticStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + breathe.value * 0.38,
    transform: [{ translateY: -flow.value * CAUSTIC_PERIOD }]
  }));

  const deepCausticStyle = useAnimatedStyle(() => ({
    opacity: 0.16 + breathe.value * 0.2,
    transform: [{ translateY: -flow.value * CAUSTIC_PERIOD * 1.5 }, { translateX: sway.value * 12 - 6 }]
  }));

  // caps stay above what a 2 400-3 000 px tall map needs, so the sand never ends in a blank strip
  const ripples = count(height, 62, 80);
  const patches = count(height, 240, 24);
  const edgeRows = count(height, 230, 18);
  const swells = count(height, 210, 18);
  const caustics = Math.max(1, Math.ceil((height + CAUSTIC_PERIOD * 2) / CAUSTIC_PERIOD));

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

      {/* water sheet and broad swells drifting sideways */}
      <Animated.View style={[{ position: 'absolute', left: -24, top: -24 }, waterStyle]}>
        <Svg width={width + 48} height={height + 48}>
          <Defs>
            <Filter id="swellBlur" x="-20%" y="-20%" width="140%" height="140%">
              <FeGaussianBlur stdDeviation={9} />
            </Filter>
          </Defs>
          <Rect x={0} y={0} width={width + 48} height={height + 48} fill={WATER_TINT} opacity={0.14} />
          <G filter="url(#swellBlur)">
            {Array.from({ length: swells }, (_, index) => (
              <Path
                key={`swell-${index}`}
                d={wavePath(-20 + noisy(index, 31) * 40, index * 210 + 80, 200 + noisy(index, 33) * 60, 24 + noisy(index, 35) * 12, width)}
                stroke={COLORS.white}
                strokeWidth={18 + noisy(index, 37) * 10}
                strokeLinecap="round"
                fill="none"
                opacity={0.14 + noisy(index, 39) * 0.08}
              />
            ))}
          </G>
        </Svg>
      </Animated.View>

      {/* caustic net — two offset rows of arrows that scroll downward like light on a floor */}
      <Animated.View style={[{ position: 'absolute', left: -30, top: -30 }, causticStyle]}>
        <Svg width={width + 60} height={height + 60}>
          <Defs>
            <Filter id="causticBlur" x="-15%" y="-15%" width="130%" height="130%">
              <FeGaussianBlur stdDeviation={3.4} />
            </Filter>
          </Defs>
          <G filter="url(#causticBlur)">
            {Array.from({ length: caustics }, (_, index) => (
              <Fragment key={`caustic-${index}`}>
                <Path
                  d={wavePath(-10 + noisy(index, 41) * 30, index * CAUSTIC_PERIOD + 46, 62 + noisy(index, 43) * 34, 20 + noisy(index, 45) * 12, width)}
                  stroke={COLORS.white}
                  strokeWidth={7 + noisy(index, 47) * 5}
                  strokeLinecap="round"
                  fill="none"
                  opacity={0.55 + noisy(index, 49) * 0.25}
                />
                <Path
                  d={wavePath(18 + noisy(index, 51) * 30, index * CAUSTIC_PERIOD + 118, 68 + noisy(index, 53) * 34, -18 - noisy(index, 55) * 12, width)}
                  stroke={COLORS.cyan}
                  strokeWidth={5 + noisy(index, 57) * 4}
                  strokeLinecap="round"
                  fill="none"
                  opacity={0.45 + noisy(index, 59) * 0.2}
                />
              </Fragment>
            ))}
          </G>
        </Svg>
      </Animated.View>

      {/* second, faster net a half period out of phase so the pattern never looks like a grid */}
      <Animated.View style={[{ position: 'absolute', left: -30, top: -30 }, deepCausticStyle]}>
        <Svg width={width + 60} height={height + 60}>
          <Defs>
            <Filter id="deepBlur" x="-15%" y="-15%" width="130%" height="130%">
              <FeGaussianBlur stdDeviation={5.5} />
            </Filter>
          </Defs>
          <G filter="url(#deepBlur)">
            {Array.from({ length: caustics }, (_, index) => (
              <Path
                key={`deep-${index}`}
                d={wavePath(-10 + noisy(index, 61) * 40, index * CAUSTIC_PERIOD + 110, 88 + noisy(index, 63) * 40, 16 + noisy(index, 65) * 10, width)}
                stroke={COLORS.white}
                strokeWidth={10 + noisy(index, 67) * 6}
                strokeLinecap="round"
                fill="none"
                opacity={0.7}
              />
            ))}
          </G>
        </Svg>
      </Animated.View>
    </View>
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
