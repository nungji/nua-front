import { FONT } from '@/theme';
import { GameText as Text } from '@/components/GameText';
import { ITEM_KINDS, itemKind, type ItemKind, type Counts } from './game';
import { useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

export const ART = {
  logo: require('../../assets/shellstore/logo.png'),
  ocean: require('../../assets/shellstore/ocean.png'),
  cashier: require('../../assets/shellstore/cashier.png'),
  customer: require('../../assets/characters/shell.png'),
};

/** Independent, state-driven graphics recreated from the flattened Figma artwork. */
export function Shell({ size = 48 }: { size?: number }) {
  const id = useId();
  return <Svg width={size} height={size} viewBox="0 0 64 64">
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFA1AB" /><Stop offset="1" stopColor="#FF354F" /></LinearGradient></Defs>
    <Path d="M27 53C17 50 3 36 4 26Q4 15 15 19Q13 8 25 12Q31 1 39 11Q51 7 52 19Q63 17 61 29Q58 43 39 53L42 58Q32 62 22 58Z" stroke="white" strokeWidth="6" strokeLinejoin="round" fill="white" />
    <Path d="M27 53C17 50 3 36 4 26Q4 15 15 19Q13 8 25 12Q31 1 39 11Q51 7 52 19Q63 17 61 29Q58 43 39 53L42 58Q32 62 22 58Z" stroke="#E52E48" strokeWidth="2.4" strokeLinejoin="round" fill={`url(#${id})`} />
    <Path d="M28 51L15 22M31 50L25 15M34 50L39 15M37 51L52 23" stroke="#E73B50" strokeWidth="3" strokeLinecap="round" />
    <Ellipse cx="29" cy="15" rx="4" ry="3" fill="white" opacity=".85" /><Ellipse cx="13" cy="25" rx="3" ry="4" fill="white" opacity=".8" />
  </Svg>;
}

/** Distinct silhouettes as well as colors help children recognize each kind. */
export function SeaItem({ kind, size = 48 }: { kind: ItemKind; size?: number }) {
  const id = useId();
  if (kind === 'shell') return <Shell size={size} />;
  if (kind === 'fish') return <Svg width={size} height={size} viewBox="0 0 64 64">
    <Defs>
      <LinearGradient id={`${id}-body`} x1="0%" y1="0%" x2="30%" y2="100%"><Stop stopColor="#FFE995" /><Stop offset=".5" stopColor="#FFC447" /><Stop offset="1" stopColor="#F49A36" /></LinearGradient>
      <LinearGradient id={`${id}-fin`} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#FFD66E" /><Stop offset="1" stopColor="#F49A43" /></LinearGradient>
    </Defs>
    <Path d="M20 18Q25 6 36 10L41 23M22 44Q27 55 39 51L40 40" fill={`url(#${id}-fin)`} stroke="white" strokeWidth="4" strokeLinejoin="round" />
    <Path d="M42 29Q48 23 58 17Q54 32 58 47Q48 43 42 36Z" fill={`url(#${id}-fin)`} stroke="white" strokeWidth="4" strokeLinejoin="round" />
    <Path d="M46 31L55 23M46 33H54M46 35L55 41M25 18L29 12M30 19L34 13M27 45L31 50M33 44L36 49" stroke="#DA8236" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    <Path d="M5 31Q11 13 29 17Q41 18 47 32Q40 47 28 48Q11 49 5 34Q4 32 5 31Z" fill={`url(#${id}-body)`} stroke="white" strokeWidth="4" strokeLinejoin="round" />
    <Path d="M27 19Q21 32 27 45M37 22Q32 33 37 42" stroke="#FFF3CB" strokeWidth="4" fill="none" />
    <Path d="M16 25Q21 32 16 39" stroke="#D88A3B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <Path d="M28 28Q32 31 28 34M29 36Q33 39 29 42M38 29Q42 32 38 35" stroke="#E69B3F" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    <Path d="M21 34Q28 31 29 38Q25 40 21 34Z" fill="#FFB44D" stroke="#E9953D" strokeWidth="1" />
    <Path d="M12 26Q17 20 23 21M14 41Q20 45 25 44" stroke="#FFF8D9" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".85" />
  </Svg>;
  if (kind === 'seaweed') return <Svg width={size} height={size} viewBox="0 0 64 64"><Path d="M29 57Q6 50 13 37Q22 30 12 17Q8 6 18 7Q35 16 28 33Q23 42 31 46Q39 34 34 23Q27 10 39 6Q52 3 46 23Q42 34 47 39Q51 28 57 33Q62 51 38 57Z" fill="#62D99A" stroke="white" strokeWidth="5" strokeLinejoin="round" /><Path d="M31 53Q24 38 19 20M35 52Q43 38 40 16" fill="none" stroke="#26AF84" strokeWidth="3" strokeLinecap="round" /><Path d="M19 14Q23 20 22 26M39 11Q44 10 41 22M18 39Q16 44 24 49M49 45L54 38M31 48L27 39M37 42L43 35" fill="none" stroke="#B7F9CF" strokeWidth="2" strokeLinecap="round" /><Path d="M23 53Q33 58 43 51" fill="none" stroke="#27AC81" strokeWidth="2" strokeLinecap="round" /></Svg>;
  if (kind === 'coral') {
    const branches = 'M29 55V36Q14 37 14 25V17M29 37V10M30 26Q41 26 41 15V9M31 46Q49 45 49 32V23M15 27Q9 27 9 21M49 35Q55 34 55 28M24 56H36';
    return <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="70%" y2="100%"><Stop stopColor="#FFD394" /><Stop offset=".4" stopColor="#FFAB63" /><Stop offset="1" stopColor="#ED7744" /></LinearGradient></Defs>
      <Path d={branches} fill="none" stroke="white" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={branches} fill="none" stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M27 50V38M26 32V17M17 31Q12 29 12 23M34 24Q39 23 39 16M35 43Q46 41 47 33" fill="none" stroke="#FFE3AE" strokeWidth="1.6" strokeLinecap="round" />
      <Path d="M31 50V36M33 29Q43 27 44 20M33 48Q45 47 50 41" fill="none" stroke="#DB713F" strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
      {[[29,10],[14,17],[41,9],[49,23],[9,21],[55,28]].map(([x,y]) => <Ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.8" ry="1" fill="#D97945" opacity=".65" />)}
      {[[29,19],[15,23],[23,36],[38,25],[47,36],[31,44],[27,54]].map(([x,y]) => <G key={`${x}-${y}`}><Circle cx={x} cy={y} r=".9" fill="#D77943" opacity=".6" /><Path d={`M${x-1} ${y-1.5}h1.5`} stroke="#FFF0C3" strokeWidth=".8" strokeLinecap="round" /></G>)}
    </Svg>;
  }
  return <Svg width={size} height={size} viewBox="0 0 64 64">
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#FFFFFF" /><Stop offset="1" stopColor="#B8A4EF" /></LinearGradient></Defs>
    <Circle cx="32" cy="33" r="25" fill={`url(#${id})`} stroke="white" strokeWidth="5" /><Circle cx="32" cy="33" r="22" fill="none" stroke="#B6B9EF" strokeWidth="2" /><Ellipse cx="24" cy="22" rx="9" ry="6" fill="white" /><Path d="M42 41Q38 48 28 47" fill="none" stroke="#E6DEFF" strokeWidth="4" strokeLinecap="round" />
  </Svg>;
}

export function ItemCounts({ counts, size = 28 }: { counts: Counts; size?: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>{ITEM_KINDS.filter(kind => counts[kind] > 0).map(kind => <View key={kind} style={{ alignItems: 'center' }}><SeaItem kind={kind} size={size} /><Text style={{ color: '#143A9F', fontSize: size * .55, fontWeight: '900' }}>×{counts[kind]}</Text></View>)}</View>;
}

export function ShellPack({ count, items, width = 94, height = 58, badge = false, separated = false }: { count: number; items?: readonly number[]; width?: number; height?: number; badge?: boolean; separated?: boolean }) {
  const n = Math.max(0, count);
  if (separated) {
    const columns = Math.min(n, n > 9 ? 5 : 3);
    const rows = Math.ceil(n / Math.max(1, columns));
    const gap = 3;
    const size = Math.min(38, (width - (columns - 1) * gap) / Math.max(1, columns), (height - (rows - 1) * gap) / Math.max(1, rows));
    return <View pointerEvents="none" style={{ width, height }}>
      {Array.from({ length: n }, (_, i) => {
        const row = Math.floor(i / columns);
        const cells = Math.min(columns, n - row * columns);
        return <View key={i} style={{ position: 'absolute', left: (width - cells * size - (cells - 1) * gap) / 2 + (i % columns) * (size + gap), top: height - rows * size - (rows - 1) * gap + row * (size + gap) }}><SeaItem kind={items ? itemKind(items[i]) : 'shell'} size={size} /></View>;
      })}
    </View>;
  }
  const rows = Math.ceil(n / 5);
  const size = Math.min(48, width / (Math.min(Math.max(n, 1), 5) * .62 + .38), (height - (badge ? 15 : 0)) / (1 + .58 * Math.max(0, rows - 1)));
  return <View pointerEvents="none" style={{ width, height }}>
    {Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / 5);
      const rowCount = Math.min(5, n - row * 5);
      const step = Math.min(size * .62, (width - size) / Math.max(1, rowCount - 1));
      return <View key={i} style={{ position: 'absolute', left: (width - size - step * (rowCount - 1)) / 2 + (i % 5) * step, top: row * (size * .58), transform: [{ rotate: `${((i % 3) - 1) * 9}deg` }] }}><SeaItem kind={items ? itemKind(items[i]) : 'shell'} size={size} /></View>;
    })}
    {badge && <View style={{ position: 'absolute', bottom: 0, alignSelf: 'center' }}><OutlinedLabel text={`×${count}`} width={48} height={23} fontSize={19} pill /></View>}
  </View>;
}

export function OutlinedLabel({ text, width, height, fontSize = 28, fill = '#FFF', stroke = '#1440AE', pill = false }: { text: string; width: number; height: number; fontSize?: number; fill?: string; stroke?: string; pill?: boolean }) {
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    {pill && <Rect x="1" y="1" width={width - 2} height={height - 2} rx={height / 2} fill="#F4FEFF" stroke="#009EE8" strokeWidth="1.5" />}
    <SvgText x={width / 2} y={height / 2 + fontSize * .35} textAnchor="middle" fontFamily={FONT} fontWeight="normal" fontSize={fontSize} fill={pill ? '#132E88' : fill} stroke={pill ? 'none' : stroke} strokeWidth={pill ? 0 : 4} strokeLinejoin="round">{text}</SvgText>
    {!pill && <SvgText x={width / 2} y={height / 2 + fontSize * .35} textAnchor="middle" fontFamily={FONT} fontWeight="normal" fontSize={fontSize} fill={fill}>{text}</SvgText>}
  </Svg>;
}

export function GlossyButton({ width, height, yellow = false }: { width: number; height: number; yellow?: boolean }) {
  const id = useId();
  return <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor={yellow ? '#FFF244' : '#8CFFFF'} /><Stop offset=".4" stopColor={yellow ? '#FFE213' : '#03F2F0'} /><Stop offset="1" stopColor={yellow ? '#FFB500' : '#00A8F5'} /></LinearGradient></Defs>
    <Rect x="3" y="6" width={width - 6} height={height - 8} rx={height / 2} fill={yellow ? '#FF741B' : '#2260CB'} />
    <Rect x="3" y="2" width={width - 6} height={height - 9} rx={height / 2} fill={`url(#${id})`} stroke="white" strokeWidth="4" />
    <Rect x="9" y="8" width={width - 18} height={height - 21} rx={(height - 18) / 2} fill="none" stroke={yellow ? '#FFF790' : '#7CFAFF'} strokeWidth="2" />
    <Ellipse cx="25" cy="18" rx="9" ry="4" fill="white" transform="rotate(-30 25 18)" /><Circle cx="15" cy="30" r="3" fill="white" />
  </Svg>;
}

export function Coin({ size = 32 }: { size?: number }) {
  const id = useId();
  return <Svg width={size} height={size} viewBox="0 0 40 40"><Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFF074" /><Stop offset="1" stopColor="#FF9900" /></LinearGradient></Defs><Circle cx="20" cy="20" r="18" fill="#FFB600" stroke="#B65B09" strokeWidth="2.5" /><Circle cx="20" cy="20" r="14" fill={`url(#${id})`} stroke="#FFF192" strokeWidth="2" /><Path d="M20 9L24 16L31 17L26 23L27 30L20 27L13 30L14 23L9 17L16 16Z" fill="#FFBE23" stroke="#FFF58B" strokeWidth="1.5" /></Svg>;
}

export function ShelfArt({ rows = 3 }: { rows?: number }) {
  const id = useId();
  return <Svg testID="shell-stock-shelf" width={360} height={266} viewBox="0 0 360 266">
    <Defs><LinearGradient id={`${id}a`} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#C9A7FF" /><Stop offset="1" stopColor="#427FF7" /></LinearGradient><LinearGradient id={`${id}b`} x1="0%" y1="0%" x2="100%" y2="100%"><Stop stopColor="#00BDF3" /><Stop offset="1" stopColor="#0066D4" /></LinearGradient><LinearGradient id={`${id}c`} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#FFF6B1" /><Stop offset="1" stopColor="#FFD46A" /></LinearGradient></Defs>
    <Path d="M20 65Q20 18 70 26Q105 -3 145 14Q180 -9 216 12Q258 -1 288 28Q339 18 340 65Z" fill={`url(#${id}a)`} stroke="white" strokeWidth="5" />
    <Rect x="12" y="48" width="336" height="208" rx="30" fill={`url(#${id}b)`} stroke="#81F2FF" strokeWidth="8" />
    {Array.from({ length: rows }, (_, i) => 40 + (i + 1) * 192 / rows).map(y => <G key={y}><Path d={`M24 ${y}Q25 ${y - 15} 42 ${y - 15}H318Q337 ${y - 15} 338 ${y}V${y + 9}H24Z`} fill={`url(#${id}c)`} /><Rect x="24" y={y + 7} width="314" height="7" rx="3" fill="#6BEAFF" /></G>)}
    <Path d="M16 249V75Q16 47 33 48M345 249V75Q345 47 328 48" stroke="#A4F6FF" strokeWidth="12" fill="none" strokeLinecap="round" />
    <Path d="M74 20L79 31L92 30L83 40L88 53L74 47L63 55L65 41L55 33L69 31Z" fill="#FF91D4" stroke="#FFBBE7" strokeWidth="3" />
    <Circle cx="280" cy="44" r="6" fill="#D9EEFF" opacity=".5" /><Circle cx="295" cy="33" r="4" fill="white" opacity=".6" />
  </Svg>;
}

export function CounterArt({ width = 300, height = 112 }: { width?: number; height?: number }) {
  const id = useId();
  return <Svg width={width} height={height} viewBox="0 0 300 112">
    <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><Stop stopColor="#A491FF" /><Stop offset="1" stopColor="#7146F5" /></LinearGradient></Defs>
    <Rect x="5" y="12" width="290" height="94" rx="22" fill={`url(#${id})`} stroke="#FFF6DA" strokeWidth="4" />
    <Path d="M8 77Q40 55 73 77T143 77T213 77T292 76" fill="none" stroke="#C1A4FF" strokeWidth="9" opacity=".8" />
    <Rect x="3" y="4" width="294" height="23" rx="12" fill="#32C8F1" stroke="#DDFFFF" strokeWidth="4" /><Path d="M20 9H280" stroke="white" strokeWidth="4" strokeLinecap="round" />
    <Ellipse cx="149" cy="64" rx="22" ry="15" fill="#DCD4FF" /><Path d="M166 64L185 48V80Z" fill="#DCD4FF" /><Circle cx="140" cy="61" r="3" fill="#8D79E9" />
    {[80,101,209,229].map((x,i)=><Circle key={x} cx={x} cy={49 + (i % 2) * 27} r="5" fill="#DCD4FF" />)}
  </Svg>;
}

export function Register() {
  return <Svg width={66} height={63} viewBox="0 0 66 63"><Rect x="28" y="38" width="10" height="18" rx="3" fill="#4585CE" /><Rect x="12" y="52" width="44" height="7" rx="3" fill="#66ACED" /><Rect x="3" y="3" width="60" height="42" rx="8" fill="#8BB6FF" stroke="#E7FFFF" strokeWidth="3" /><Rect x="8" y="8" width="50" height="30" rx="5" fill="#3262B0" /><Ellipse cx="30" cy="23" rx="12" ry="8" fill="#66A7FF" /><Path d="M39 23L50 14V32Z" fill="#66A7FF" /></Svg>;
}

export function BasketArt({ count, items, width = 130, height = 94, showCount = true }: { count: number; items?: readonly number[]; width?: number; height?: number; showCount?: boolean }) {
  return <View style={{ width, height }} pointerEvents="none">
    <Svg width={width} height={height} viewBox="0 0 130 94" style={StyleSheet.absoluteFill}><Path d="M31 28L39 6H95L103 28" stroke="#009E98" strokeWidth="6" fill="none" /><Path d="M7 31L20 85Q65 100 112 85L125 31Z" fill="#00C8B5" stroke="#75FFF0" strokeWidth="4" /></Svg>
    <View style={{ position: 'absolute', top: items ? -12 : 2, left: 14 }}><ShellPack count={count} items={items} width={width - 28} height={46} separated={!!items} badge={false} /></View>
    <Svg width={width} height={height} viewBox="0 0 130 94" style={StyleSheet.absoluteFill}><Path d="M12 46L20 85Q65 100 112 85L120 46Z" fill="#07C8B8" stroke="#73FFEE" strokeWidth="3" /><Rect x="5" y="37" width="120" height="13" rx="6" fill="#61F5DB" stroke="#C8FFEF" strokeWidth="3" />{[26,43,86,103].map(x=><Path key={x} d={`M${x} 58L${x + 1} 73`} stroke="#009D99" strokeWidth="6" strokeLinecap="round" />)}<Ellipse cx="64" cy="70" rx="13" ry="9" fill="#D8FFFF" /><Path d="M75 70L85 63V77Z" fill="#D8FFFF" /></Svg>
    {showCount && <View style={{ position: 'absolute', left: (width - 44) / 2, top: 34 }}><OutlinedLabel text={String(count)} width={44} height={26} fontSize={22} pill /></View>}
  </View>;
}

export function Character({ kind, width, height }: { kind: 'cashier' | 'customer'; width: number; height: number }) {
  return <Image source={ART[kind]} resizeMode="contain" style={{ width, height }} />;
}

export function Logo() {
  return <Image source={ART.logo} resizeMode="contain" style={{ width: 310, height: 140 }} />;
}

export function GroundShadow({ width, height }: { width: number; height: number }) {
  return <Svg width={width} height={height}><Ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} fill="#9C743B" opacity={.22} /></Svg>;
}
