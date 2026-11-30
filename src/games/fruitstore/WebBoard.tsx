import { orderFor, orderItems, describeCounts, describeItems, ITEM_NAMES, itemKind } from './game';
import { useState } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { availablePack, CUSTOMER_COUNT, isShelf, isSuccess, orderSize, type Action, type State } from './game';
import { Button, DraggablePack, Header } from './Scene';
import { BasketArt, Character, Coin, CounterArt, Register, ShelfArt, ShellPack, ItemCounts } from './PortraitArt';
import { OrderFeedback } from './OrderFeedback';
import { containsPoint } from './interaction';
import { WEB_STAGE, WEB_BASKET, WEB_FLOOR, WEB_FLOOR_SLOTS, WEB_PACKS, WEB_SHELF, webFloorSlotAt } from './webLayout';

const at = (x: number, y: number, width?: number, height?: number): ViewStyle => ({ position: 'absolute', left: x, top: y, width, height });
const panel: ViewStyle = { backgroundColor: '#EEFCFFF0', borderWidth: 3, borderColor: 'white', borderRadius: 28, alignItems: 'center', justifyContent: 'center' };
const label = { color: '#154E91', fontSize: 22, fontWeight: '800' as const };

type Props = { state: State; scale: number; preview: boolean; dispatch: (action: Action) => void; onExit: () => void; onOrder: () => void };

export function WebFruitStoreBoard({ state, scale, preview, dispatch, onExit, onOrder }: Props) {
  const [chosenSlot, setChosenSlot] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const chosen = chosenSlot !== null && state.floor[chosenSlot].length ? chosenSlot : null;
  const count = state.selected.length;
  const target = orderSize(state);
  const order = orderFor(state);
  const requestedItems = orderItems(order);
  const scene = state.screen;
  const correction = scene === 15 || scene === 19;
  const success = isSuccess(scene) || scene === 23;
  const advance = () => dispatch({ type: 'advance', fromScreen: scene });
  const drag = (quantity: number) => setDragging(quantity > 0);
  return <View testID={`fruitstore-screen-${scene + 1}`} style={{ ...WEB_STAGE, overflow: 'hidden' }}>
    <Header state={state} onExit={onExit} />
    <Text style={[at(420, 27, 280, 42), label, { color: 'white', textAlign: 'center', fontSize: 30 }]}>조개 상점</Text>
    {scene >= 7 && scene < 24 && <View pointerEvents="none" style={[at(280, 88, 550, 34), { flexDirection: 'row', justifyContent: 'space-between' }]}>{['물건 고르기', '모래 위에서 합치기', '바구니에 담기', '건네주기'].map((step, i) => <View key={step} style={[panel, { paddingHorizontal: 12, borderRadius: 18, opacity: (isShelf(scene) ? (count ? 2 : state.floor.some(group => group.length) ? 1 : 0) : 3) === i ? 1 : .55 }]}><Text style={[label, { fontSize: 13 }]}>{i + 1} {step}</Text></View>)}</View>}
    {isShelf(scene) ? <>
      <Pressable accessibilityRole="button" accessibilityLabel="주문서 다시 보기" onPress={onOrder} style={[at(885, 27, 180, 60), panel, { flexDirection: 'row', gap: 12 }]}><ItemCounts counts={order} size={30} /></Pressable>
      <Text style={[at(70, 150, 280, 32), label, { color: 'white', textAlign: 'center' }]}>물건을 골라요</Text>
      <View pointerEvents="none" style={at(WEB_SHELF.x, WEB_SHELF.y)}><ShelfArt /></View>
      <View pointerEvents="none" testID="shell-web-floor" style={[at(WEB_FLOOR.x, WEB_FLOOR.y, WEB_FLOOR.w, WEB_FLOOR.h), { borderRadius: 30, backgroundColor: dragging ? '#FFF0C3' : '#FFE7AE', borderWidth: 3, borderStyle: 'dashed', borderColor: 'white' }]} />
      <Text style={[at(445, 145, 260, 52), label, { color: 'white', textAlign: 'center', fontSize: 17 }]}>모래 위에서 합쳐서{'\n'}바구니로 옮겨 주세요</Text>
      {WEB_FLOOR_SLOTS.map((slot, i) => <View testID={`shell-web-floor-${i}`} key={i} pointerEvents="none" style={[at(slot.x, slot.y, slot.w, slot.h), { borderRadius: 18, backgroundColor: '#FFF8D677' }]} />)}
      <View pointerEvents="none" style={at(875, 145)}><Character kind="cashier" width={170} height={190} /></View>
      <View pointerEvents="none" style={at(755, 375)}><CounterArt width={300} height={112} /></View>
      <View pointerEvents="none" style={at(1000, 320)}><Register /></View>
      {count > 0 ? <DraggablePack rect={WEB_BASKET} label={`바구니 ${describeItems(state.selected)} 꺼내기`} count={count} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => { const slot = webFloorSlotAt(x, y); if (slot !== null) { dispatch({ type: 'unbasket', slot }); setChosenSlot(slot); } }}><BasketArt count={count} items={state.selected} width={160} height={116} /></DraggablePack> : <View testID="empty-shell-basket" style={at(WEB_BASKET.x, WEB_BASKET.y, WEB_BASKET.w, WEB_BASKET.h)}><BasketArt count={0} width={160} height={116} /></View>}
      {state.floor.map((group, index) => group.length > 0 && <DraggablePack key={`floor-${index}`} rect={WEB_FLOOR_SLOTS[index]} items={group} separated count={group.length} label={`바닥 묶음 ${index + 1}, ${describeItems(group)} 선택`} scale={scale} selected={chosen === index} onDrag={drag} onTap={() => setChosenSlot(chosen === index ? null : index)} onDrop={(x, y) => {
        if (containsPoint(WEB_BASKET, x, y)) { dispatch({ type: 'basket-floor', slot: index }); setChosenSlot(null); }
        else if (containsPoint(WEB_SHELF, x, y)) { dispatch({ type: 'return-floor', slot: index }); setChosenSlot(null); }
        else { const slot = webFloorSlotAt(x, y); if (slot !== null && slot !== index) { dispatch({ type: 'move-floor', from: index, to: slot }); setChosenSlot(slot); } }
      }} />)}
      {chosen !== null && <Pressable accessibilityRole="button" accessibilityLabel="선택한 바닥 묶음에서 하나 떼기" disabled={state.floor[chosen].length < 2 || !state.floor.some(group => group.length === 0)} onPress={() => dispatch({ type: 'split-floor', slot: chosen })} style={[at(465, 435, 220, 50), panel, { opacity: state.floor[chosen].length < 2 || !state.floor.some(group => !group.length) ? .4 : 1 }]}><Text style={label}>✂ 하나 떼기</Text></Pressable>}
      <Text style={[at(35, 500, 680, 40), label, { fontSize: 17, textAlign: 'center' }]}>진열대 → 모래 위에서 조합 → 바구니</Text>
      <Button label="계산대로 이동" text="계산대로 ❯" x={755} y={505} w={300} h={65} disabled={count === 0} onPress={() => dispatch({ type: 'counter' })} />
      {WEB_PACKS.map((slot, index) => { const remaining = availablePack(state, index).length; return remaining > 0 && <DraggablePack key={`pack-${index}`} rect={slot} items={availablePack(state, index)} label={`${ITEM_NAMES[itemKind(availablePack(state, index)[0])]} 묶음 ${index + 1}, ${remaining}개 바닥에 놓기`} count={remaining} scale={scale} onTap={() => {}} onDrag={drag} onDrop={(x, y) => { const floor = webFloorSlotAt(x, y); if (floor !== null) { dispatch({ type: 'stage-pack', pack: index, slot: floor }); setChosenSlot(floor); } }} />; })}
    </> : <>
      <View pointerEvents="none" style={at(scene < 7 ? 80 : success || correction ? 45 : 145, scene < 7 ? 155 : 235)}><Character kind="cashier" width={scene < 7 ? 260 : 185} height={scene < 7 ? 300 : 240} /></View>
      {scene < 7 && <><View pointerEvents="none" style={at(55, 405)}><CounterArt width={320} height={125} /></View><View pointerEvents="none" style={at(80, 352)}><Register /></View></>}
      <View pointerEvents="none" style={at(scene < 7 ? 390 : 855, scene < 7 ? 325 : 145)}><Character kind="customer" width={scene < 7 ? 145 : 175} height={scene < 7 ? 195 : 190} /></View>
      {scene >= 11 && scene < 24 && <View pointerEvents="none" style={at(745, 370)}><CounterArt width={310} height={115} /></View>}
      {scene >= 11 && scene <= 13 && <View pointerEvents="none" style={at(285, 355)}><BasketArt count={count} items={state.selected} width={210} height={150} /></View>}
      {scene < 3 && <Pressable accessibilityRole="button" accessibilityLabel="손님 주문 받기" onPress={advance} style={at(390, 325, 145, 195)} />}
      {(correction || success) && <View pointerEvents="none" style={at(475, -75)}><OrderFeedback items={state.selected} order={order} /></View>}
      {scene >= 7 && scene < 24 && <View style={[at(885, 27, 180, 60), panel, { flexDirection: 'row', gap: 12 }]}><ItemCounts counts={order} size={30} /></View>}
      {scene >= 11 && scene <= 13 && <View style={[at(635, 145, 205, 80), panel]}><ShellPack count={target} items={requestedItems} width={175} height={58} separated /></View>}
      {scene < 7 && <View style={[at(570, 145, 485, 385), panel, { gap: 26 }]}>
        <Text style={[label, { fontSize: 28 }]}>{scene < 4 ? '어서 오세요!' : '주문대로 준비해 주세요'}</Text>
        <ShellPack count={target} items={requestedItems} width={350} height={150} separated />
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}><ItemCounts counts={order} size={50} /></View>
      </View>}
      {(correction || success) && <View style={[at(230, 145, 390, 340), panel, { gap: 24 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><ShellPack count={target} items={requestedItems} width={145} height={110} separated /><Text style={[label, { fontSize: 34 }]}>{correction ? '≠' : '='}</Text><ShellPack count={count} items={state.selected} width={145} height={110} separated /></View>
        {scene === 23 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Coin size={44} /><Text style={label}>+3</Text></View>}
        <View style={{ flexDirection: 'row', gap: 12 }}>{Array.from({ length: CUSTOMER_COUNT }, (_, i) => <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i < state.completed ? '#00B9E8' : '#C8EAF4' }} />)}</View>
      </View>}
      {scene === 4 && <Button label={`${describeCounts(order)} 주문 확인`} text="확인 ✓" x={755} y={540} w={280} h={60} onPress={advance} />}
      {scene === 12 && <><Button label={`바구니 건네주기`} text="건네주기 ❯" x={745} y={505} w={310} h={65} onPress={advance} /><Button label="진열대로 돌아가 수량 바꾸기" text="⟳ 다시 담기" x={525} y={510} w={200} h={55} onPress={() => dispatch({ type: 'shelf' })} /></>}
      {correction && <Button label={'진열대에서 종류와 개수 다시 맞추기'} text="⟳" x={745} y={505} w={310} h={65} onPress={() => dispatch({ type: 'shelf' })} />}
      {scene === 23 && <Button label={state.completed === CUSTOMER_COUNT ? '오늘 장사 마치기' : '다음 손님 맞이하기'} text={state.completed === CUSTOMER_COUNT ? '오늘 장사 끝 ✓' : '다음 손님 ❯'} x={745} y={505} w={310} h={65} onPress={advance} />}
      {scene >= 24 && <View style={[at(290, 125, 520, 470), panel, { gap: 20 }]}><Text style={[label, { fontSize: 34 }]}>오늘 장사 끝!</Text><Character kind="cashier" width={150} height={150} /><Text style={label}>친구 {state.completed}명의 주문을 완성했어요</Text><View style={{ flexDirection: 'row', gap: 15, alignItems: 'center' }}><Coin size={48} /><Text testID="shellstore-total" style={[label, { fontSize: 40 }]}>{state.coins}</Text></View><Button label={scene === 24 ? '오늘 장사 결과 보기' : '가게로 돌아가 새로 시작'} text={scene === 24 ? '결과 보기 ❯' : '다시 놀기 ⟳'} x={130} y={365} yellow onPress={scene === 24 ? advance : () => dispatch({ type: 'restart' })} /></View>}
    </>}
  </View>;
}
