const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const out=path.join(require('node:os').tmpdir(),'nua-shell-mixed');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));const cdp=await page.context().newCDPSession(page);
  const button=name=>page.getByRole('button',{name,exact:true});
  const center=async el=>{const r=await el.boundingBox();assert(r);return [r.x+r.width/2,r.y+r.height/2];};
  const drag=async(a,b)=>{const [x,y]=await center(a),[tx,ty]=await center(b);
   if(mobile){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=25;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/25,y:y+(ty-y)*i/25}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx,ty,{steps:25});await page.mouse.up();}
   await page.waitForTimeout(350);
  };
  const press=async el=>mobile?el.tap():el.click();
  const spot=n=>page.getByTestId((mobile?'shell-floor-':'shell-web-floor-')+n);
  const floor=n=>page.getByRole('button',{name:new RegExp(`^바닥 묶음 ${n+1},`)});
  const basket=()=>page.getByRole('button',{name:/^바구니 조개 .* 꺼내기$/});
  const pack=(kind,n,quantity)=>button(`${kind} 묶음 ${n}, ${quantity}개 바닥에 놓기`);
  await page.goto((process.env.BASE_URL||'http://localhost:8082')+'/games/fruitstore');
  await page.getByTestId(mobile?'shellstore-portrait':'shellstore-wide').waitFor();
  if(!mobile){const r=await page.getByTestId('shellstore-web-background').boundingBox();assert.equal(r.width,1440);assert.equal(r.height,900);}
  const confirm=button('조개 2개, 산호 3개, 진주 1개 주문 확인');await press(confirm);await button('주문서 다시 보기').waitFor();
  await press(button('주문서 다시 보기'));await press(confirm);await pack('조개',3,3).waitFor();
  await press(pack('조개',3,3));assert.equal(await floor(0).count(),0);
  // Equal total, deliberately wrong kinds: shell 3, coral 2, pearl 1.
  await drag(pack('조개',3,3),page.getByTestId('empty-shell-basket'));assert.equal(await basket().count(),0);
  await drag(pack('조개',3,3),spot(0));await drag(pack('산호',5,2),spot(1));await drag(floor(1),spot(0));await drag(pack('진주',7,1),spot(0));
  await drag(floor(0),page.getByTestId('empty-shell-basket'));await press(button('계산대로 이동'));await press(button('바구니 건네주기'));
  await page.getByTestId('order-feedback-excess').waitFor();assert.match(await page.getByTestId('order-feedback-excess').getAttribute('aria-label'),/조개 1개 빼 주세요, 산호 1개 더 담아 주세요/);
  await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-correction.png`)});
  await press(button('진열대에서 종류와 개수 다시 맞추기'));await drag(basket(),spot(0));
  // Return mixed stock to shelf; then split 3 shells into 2+1, keeping two.
  await drag(floor(0),pack('조개',1,1));await drag(pack('조개',3,3),spot(1));
  await press(button('선택한 바닥 묶음에서 하나 떼기'));await drag(floor(0),pack('조개',1,1));
  await drag(pack('산호',6,3),spot(2));await drag(floor(2),spot(1));await drag(pack('진주',7,1),spot(1));
  await drag(floor(1),page.getByTestId('empty-shell-basket'));await button('바구니 조개 2개, 산호 3개, 진주 1개 꺼내기').waitFor();
  await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-basket.png`)});
  if(!mobile){await page.setViewportSize({width:390,height:844});await page.getByTestId('shellstore-portrait').waitFor();await basket().waitFor();await page.setViewportSize({width:1280,height:720});await page.getByTestId('shellstore-wide').waitFor();}
  await press(button('계산대로 이동'));await press(button('바구니 건네주기'));await page.getByTestId('order-feedback-correct').waitFor();await button('다음 손님 맞이하기').waitFor();
  await page.screenshot({path:path.join(out,`${mobile?'mobile':'web'}-reward.png`)});
  await press(button('다음 손님 맞이하기'));await button('조개 1개, 산호 2개, 진주 2개 주문 확인').waitFor();assert.deepEqual(errors,[]);
  console.log(`PASS ${mobile?'mobile touch':'desktop mouse'}: mixed drag, split, equal-total wrong-kind correction, exact order, next customer`);await page.close();
 }
}finally{await browser.close()}})();
