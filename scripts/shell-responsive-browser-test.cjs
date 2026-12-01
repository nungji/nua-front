const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {session}=require('./shell-browser-helpers.cjs');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});try{
 for(const mobile of [false,true]){
  const {page,errors,button,press,spot,floor,basket,stock,drag,start,take,deliver}=await session(browser,mobile);
  await start(['shell','coral','pearl']);await press(button('주문서 다시 보기'));await press(button('조개 2개, 산호 3개, 진주 1개 주문 확인'));
  // Different kinds cannot share a floor slot, either as a whole bundle or one item.
  await drag(stock('shell').first(),spot(0));const original=await floor(0).getAttribute('aria-label');
  await drag(stock('coral').first(),spot(0));assert.equal(await floor(0).getAttribute('aria-label'),original);assert.equal(await stock('coral').count(),2);
  await drag(stock('coral').first(),spot(1));await drag(floor(1),spot(0),true);assert.equal(await floor(0).getAttribute('aria-label'),original);
  await drag(page.getByRole('button',{name:/^산호 한 개 꺼내기 /}).first(),spot(0));assert.equal(await floor(0).getAttribute('aria-label'),original);
  for(const slot of [0,1])await drag(floor(slot),page.getByTestId('shell-stock-shelf'),true);
  // Same total, wrong composition -> retain items -> correct with individual drags.
  await take('shell',3);await take('coral',2);await take('pearl',1);await deliver();
  await page.getByTestId('order-feedback-excess').waitFor();assert.match(await page.getByTestId('order-feedback-excess').getAttribute('aria-label'),/조개 1개 빼 주세요, 산호 1개 더 담아 주세요/);
  await basket().waitFor();await drag(basket(),spot(0));
  for(const slot of [0,1,2])await floor(slot).waitFor();
  await drag(page.getByRole('button',{name:/^조개 한 개 꺼내기 /}).first(),page.getByTestId('shell-stock-shelf'));
  await take('coral',1,3);
  for(const slot of [0,1,2])await drag(floor(slot),basket(),true);
  await button('바구니 조개 2개, 산호 3개, 진주 1개 꺼내기').waitFor();
  if(!mobile){await page.setViewportSize({width:390,height:844});await page.getByTestId('shellstore-portrait').waitFor();await basket().waitFor();await page.setViewportSize({width:1440,height:900});await page.getByTestId('shellstore-wide').waitFor();}
  await deliver();await page.getByTestId('order-feedback-correct').waitFor();await page.getByTestId('fruitstore-screen-24').waitFor();
  await page.getByTestId('fruitstore-screen-5').waitFor();assert.match(await page.getByTestId('shell-order-contents').getAttribute('aria-label'),/조개 1개, 산호 2개, 진주 2개/);
  assert.deepEqual(errors,[]);console.log(`PASS ${mobile?'touch':'mouse'}: reject mixed stack, split large bundle, return stock, wrong order, correction, resize, reward and next order`);await page.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
