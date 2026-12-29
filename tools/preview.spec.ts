// Run in a disposable SR checkout. See CONTRIBUTING.md.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect, it} from 'vitest';
import {browser} from '../fixtures/browser.js';
import {card, choice} from '../fixtures/world.js';
import {textConfig} from '../fixtures/model-credentials.js';

const root = process.env.THEME_ROOT!;
const catalog = JSON.parse(readFileSync(resolve(root,'dist/themes.json'), 'utf8'));
const opening = `## 雾港来信

凌晨四点，雨停了。你推开灯塔的门，值夜人正坐在炉边烘一封沾满海盐的信。

“这封信在海上漂了七年，”她说，“今天早上才有人写下你的名字。”`;
const reply = `封蜡上压着一枚**倒转的北斗星**。你把信纸凑近火光，纸背慢慢浮出一行淡蓝色的小字。

> 潮水退到第三块石阶时，请把灯熄灭一分钟。

“别急。”值夜人把一把铜钥匙推到你面前，“先听听海那边的声音。”

窗外，浓雾深处传来一长两短的汽笛声。`;

it('imports each published ZIP and renders the same story', async () => {
  const {page, frame, call, enter, webOrigin, errors} = await browser([async emit => emit(reply)]);
  await call('/api-model-configs','POST',{...textConfig,name:'叙事'});
  const world = card('demo','潮汐档案');
  world.data.openings[0]!.content = opening;
  world.data.characters[0]!.name = '林舟';
  await call('/worlds/import','POST',world);
  for (const title of ['沉船上的天文钟','没有名字的岛','潮汐观测手记']) {
    await call('/world-sessions','POST',{...choice,title});
  }
  const {sessionId} = await call('/world-sessions','POST',{...choice,title:'雾港来信'});
  await call('/sessions/'+sessionId+'/threads/main/runs','POST',{input:'我接过信，仔细看了看封蜡上的图案。'});
  for (const {id, asset} of catalog.themes) {
    if (process.env.ONLY && process.env.ONLY !== id) continue;
    await page.setViewportSize({width:1216, height:816});
    await page.goto(webOrigin+'/#/settings');
    const response = page.waitForResponse(r => r.url().endsWith('/themes/import') && r.request().method()==='POST');
    await page.locator('input[type=file][aria-label="导入界面主题"]').setInputFiles(resolve(root,'dist',asset));
    expect((await response).status()).toBe(201);
    await page.locator('html[data-theme-id="'+id+'"]').waitFor();
    await enter(sessionId);
    await frame.getByText(/浓雾深处/).waitFor();
    const nav = page.getByLabel('打开导航',{exact:true});
    if (await nav.isVisible()) await nav.click();
    await page.mouse.move(1,1);
    await page.locator('#sr-sidebar a[aria-current="page"]').waitFor();
    const css = readFileSync(resolve(root,'themes',id,'theme.css'),'utf8');
    const token = (key: string) => css.match(new RegExp('--' + key + ': (#[a-f0-9]+);'))![1]!;
    const speech = token('reading-speech').slice(1).match(/../g)!.map(v => parseInt(v,16));
    const color = () => frame.locator('[data-md-part="quote-text"]').first().evaluate(el => getComputedStyle(el).color);
    await expect.poll(color).toBe('rgb(' + speech.join(', ') + ')');
    expect(await page.locator('html').evaluate(el => el.style.getPropertyValue('--canvas'))).toBe(token('canvas'));
    await page.waitForTimeout(400);
    await page.screenshot({path:resolve(process.env.SHOTS!,id+'.png'),animations:'disabled'});
    await page.setViewportSize({width:390, height:844});
    await page.waitForTimeout(150);
    for (const doc of [page,frame]) {
      expect(await doc.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.screenshot({path:resolve(process.env.SHOTS!,id+'-mobile.png'),animations:'disabled'});
    expect(await color()).toBe('rgb(' + speech.join(', ') + ')');
  }
  const first = process.env.ONLY ?? catalog.themes[0].id;
  await page.goto(webOrigin+'/#/settings');
  const updated = page.waitForResponse(r => r.url().endsWith('/themes/import') && r.request().method()==='POST');
  await page.locator('input[type=file][aria-label="导入界面主题"]').setInputFiles(resolve(root,'dist',first+'.zip'));
  expect((await updated).status()).toBe(201);
  await page.locator('html[data-theme-id="'+first+'"]').waitFor();
  expect(errors).toEqual([]);
}, 180000);
