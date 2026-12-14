import { greens, lessons } from '../minigames/MoonbeamCourse';
import { advance, ballAt, tick } from '../minigames/MoonbeamPhysics';
import { STARLIGHT_GOLF_HOLES } from '../world/StarlightArcadeMap';
import { paintGreen } from './MoonbeamGreen';

export function openGolf(first: number, onExit: () => void) {
  const dialog = document.createElement('dialog');
  dialog.style.cssText =
    'margin:auto;border:0;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:radial-gradient(ellipse at top,#523885,#181437 80%);color:white;overflow:auto';
  const host = document.createElement('div');
  host.style.height = '100%';
  dialog.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
*{box-sizing:border-box}
[hidden]{display:none!important}
main{--gold:#ffdf89;--mint:#83f6df;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:76px 0 14px;gap:clamp(6px,1.2vh,15px);font:700 clamp(14px,2vmin,19px) "Trebuchet MS",system-ui,sans-serif;text-align:center;background:radial-gradient(circle,#fff9 1px,transparent 1.6px) 4px 13px/131px 157px,radial-gradient(circle,#dabaff66 1.4px,transparent 2px) 72px 20px/177px 119px,radial-gradient(ellipse at 50% 85%,#71409988,transparent 72%)}
header,section,footer,nav,aside,article{display:flex;align-items:center;justify-content:center}
header{position:absolute;top:12px;left:0;right:0;height:48px;gap:10px;font-size:clamp(18px,3.4vmin,32px);letter-spacing:-.03em;text-shadow:0 3px #29153e}
svg{width:1.55em;height:1.55em;fill:var(--gold)}
button{font:inherit;color:white;padding:0 18px;min-height:44px;background:linear-gradient(#62478e,#422b6c);border:2px solid #bda4ed;border-radius:24px;box-shadow:0 3px #190f38;cursor:pointer;touch-action:manipulation}
button:active{transform:translateY(2px);box-shadow:none}
button:focus-visible{outline:3px solid white;outline-offset:3px}
button:disabled{opacity:.6}
#exit{position:absolute;left:max(14px,env(safe-area-inset-left));font-size:16px}
section,footer{width:min(95%,1060px);border:1px solid #bb9aea80;border-radius:23px;background:#211741e8;box-shadow:0 5px 18px #11092b44;padding:10px 16px;gap:14px;justify-content:space-between}
article{align-items:flex-start;flex-direction:column;text-align:left;gap:2px}
small{text-transform:uppercase;letter-spacing:.12em;color:var(--gold);font-size:.73em}
b{font-size:1.24em}
nav{gap:6px}
nav button{padding:0;min-width:43px;border-radius:16px}
nav [aria-current=true],#next{color:#382048;border-color:#fff0b6;background:linear-gradient(#fff0aa,#ffbc58);box-shadow:0 4px #ae5a45}
span{font-size:.88em;color:#e4dcff}
aside{gap:8px}
i{display:grid;place-items:center;border-radius:50%;width:36px;height:36px;font-style:normal;background:#34265d;color:#d8cbef;border:2px solid #8877b3}
i.active{background:var(--mint);border-color:white;color:#143645}
i.done{color:var(--mint);border-color:var(--mint)}
.training section{border-color:#89eddc;background:linear-gradient(110deg,#194253,#302458)}
.training small,.training span{color:var(--mint)}
.training small{font-size:.87em}
output{display:block;max-width:96%;background:#271c49ea;border-radius:16px;padding:8px 17px;line-height:1.3}
.training output{background:#fff3d4;color:#402758;border:2px solid #ffda83;box-shadow:0 3px #c18a57}
canvas{display:block;outline:none;width:min(100%,max(280px,calc((100dvh - 305px)*1.92)),1100px);height:auto;touch-action:none;cursor:crosshair}
footer{padding:10px 14px}
label{display:flex;align-items:center;justify-content:center;flex:1;gap:12px}
meter{appearance:none;width:min(100%,320px);height:18px;background:#100d2c;border-radius:20px;overflow:hidden;border:2px solid #8875b3}
meter::-webkit-meter-inner-element{display:block;height:100%}
meter::-webkit-meter-bar{background:#100d2c;border:none;height:100%}
meter::-webkit-meter-optimum-value{background:linear-gradient(90deg,#64dcca,#ddf794,#ffce69);border-radius:20px}
#next{min-width:145px;font-size:1.12em}
@media(max-width:970px){
section{flex-wrap:wrap;justify-content:center;gap:8px 18px}
main:not(.training) nav{order:4;width:100%}
canvas{width:min(100%,max(260px,calc((100dvh - 365px)*1.92)))}
}
@media(max-width:650px){
header{font-size:16px;justify-content:flex-start;padding-left:85px;gap:4px}
header svg{display:none}
#exit{font-size:14px;padding:0 12px}
main{gap:12px}
section,footer{padding:10px 7px;gap:9px}
article{align-items:center;width:100%}
nav button{min-width:38px}
button{padding:0 10px}
footer{flex-wrap:wrap;justify-content:space-around}
label{order:-1;flex-basis:100%}
meter{width:60%;max-width:65%}
#next{min-width:120px}
}
@media(max-width:440px){header strong{max-width:100px;line-height:1.05}}
@media(max-height:540px) and (orientation:landscape){
main{padding:66px 8px 5px;display:grid;grid-template-columns:1fr 32%;grid-template-rows:auto auto auto;gap:5px;align-content:center}
section,footer{width:100%;padding:5px;gap:5px;justify-content:center;flex-wrap:wrap}
article{align-items:center;text-align:center}
canvas{grid-row:1/4;grid-column:1;width:min(100%,calc((100dvh - 78px)*1.92));justify-self:center}
output{font-size:13px;padding:4px;max-width:100%}
nav{gap:2px;width:100%}nav button{min-width:14%;min-height:32px}
button{padding:0 7px;min-height:36px}label{flex-basis:100%;order:-1}meter{width:60%}
#next{min-width:80px}i{width:26px;height:26px}
}
@media(max-height:400px) and (orientation:landscape){
main{font-size:13px;grid-template-columns:1fr 36%}
section,footer{gap:3px;padding:3px}
article{width:auto}
header{top:8px}
button{min-height:33px}output{font-size:12px}
}
</style>
<slot></slot>
<main>
<header><button id="exit">Exit</button><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M27 3a21 21 0 1 0 17 29A19 19 0 0 1 27 3"/><path d="m35 6 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff7cf"/></svg><strong>Moonbeam Mini Golf</strong></header>
<section><article><small></small><b></b></article><nav aria-label="Choose a hole"></nav><aside aria-label="Tutorial progress"><i>1</i><i>2</i><i>3</i></aside><span></span><button id="lesson">Tutorial</button></section>
<output aria-live="polite"></output>
<canvas width="1920" height="1000" aria-label="Drag towards your target. Use arrows or WASD to aim and set power, Space to putt."></canvas>
<footer><button id="reset">Retry hole</button><label>Power <meter max="1"></meter></label><button id="next">Putt</button></footer></main>
`;
  document.body.append(dialog);
  // A modal makes siblings inert. Slot the existing controls above the course
  // so the game's audio settings and fullscreen listeners remain authoritative.
  const controls = document.querySelector<HTMLElement>('.global-game-controls');
  const anchor = document.createComment('golf controls');
  const position = controls?.style.position;
  if (controls) {
    controls.before(anchor);
    controls.style.position = 'fixed';
    host.append(controls);
  }
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.translate(30, 30);
  const output = root.querySelector('output')!,
    meter = root.querySelector('meter')!;
  const button = (id: string) => root.querySelector<HTMLButtonElement>('#' + id)!;
  let lesson = -1;
  let offered = false;
  const scores: number[] = [];
  let index = first,
    g = greens[first],
    b = ballAt(g.tee),
    start = g.tee,
    strokes = 0,
    rolling = false,
    won = false,
    angle = 0,
    power = 0.7,
    time = 0,
    frame = 0,
    last = performance.now(),
    carry = 0;
  let drag: number | null = null;
  const velocity = () => ({
    x: power * 1000 * Math.cos(angle),
    y: power * 1000 * Math.sin(angle),
  });
  const tabs = greens.map((_, i) => {
    const tab = document.createElement('button');
    tab.title = STARLIGHT_GOLF_HOLES[i].title;
    tab.onclick = () => load(i);
    root.querySelector('nav')!.append(tab);
    return tab;
  });
  function update() {
    const total = scores.reduce((a, v) => a + v, 0);
    const complete = scores.filter(Boolean).length === greens.length;
    tabs.forEach((tab, i) => {
      tab.textContent = String(i + 1) + (scores[i] ? ' ✓' : '');
      tab.setAttribute('aria-current', String(i === index));
      tab.disabled = rolling;
    });
    button('lesson').hidden = index !== 0;
    button('lesson').textContent = lesson >= 0 ? 'Skip tutorial' : 'Tutorial';
    button('reset').textContent = lesson >= 0 ? 'Retry step' : 'Retry hole';
    const teaching = lesson >= 0;
    root.querySelector('main')!.classList.toggle('training', teaching);
    root.querySelector('strong')!.textContent = teaching
      ? 'Mini Golf Tutorial'
      : 'Moonbeam Mini Golf';
    root.querySelector('nav')!.hidden = teaching;
    root.querySelector('aside')!.hidden = !teaching;
    root.querySelectorAll('i').forEach((marker, i) => {
      const done = i < lesson || (i === lesson && won);
      marker.textContent = done ? '✓' : String(i + 1);
      marker.className = done ? 'done' : i === lesson ? 'active' : '';
    });
    root.querySelector('small')!.textContent = teaching
      ? `Step ${lesson + 1} of ${lessons.length}`
      : `Hole ${index + 1} of ${greens.length}`;
    root.querySelector('b')!.textContent = teaching
      ? ['Your first putt', 'Aim and power', 'Around the shell'][lesson]
      : STARLIGHT_GOLF_HOLES[index].title;
    root.querySelector('span')!.textContent = teaching
      ? 'Practice only · No score'
      : `Par ${g.par}　 Strokes ${strokes}　 Best total ${total}${complete ? ' / 20' : ''}`;
    button('next').textContent = won
      ? teaching
        ? lesson === lessons.length - 1
          ? 'Play hole 1'
          : 'Next step'
        : complete
          ? 'New round'
          : 'Next hole'
      : 'Putt';
    button('next').disabled = rolling;
    meter.value = power;
  }
  function target() {
    angle = Math.atan2(g.cup.y - b.y, g.cup.x - b.x);
    power = Math.min(0.7, Math.sqrt(640 * Math.hypot(g.cup.y - b.y, g.cup.x - b.x)) / 1000);
  }
  function load(i: number, step = i === 0 && !offered ? 0 : -1) {
    if (i === 0) offered = true;
    canvas.focus({ preventScroll: true });
    lesson = step;
    index = i;
    g = lessons[lesson] ?? greens[i];
    b = ballAt(g.tee);
    strokes = 0;
    rolling = won = false;
    drag = null;
    target();
    output.textContent = g.hint;
    update();
  }
  function putt() {
    if (rolling) return;
    if (won) {
      if (lesson >= 0) {
        load(0, lesson + 1 < lessons.length ? lesson + 1 : -1);
        return;
      }
      const next = greens.findIndex((_, i) => !scores[i]);
      if (next < 0) scores.length = 0;
      load(next < 0 ? 0 : next);
      return;
    }
    if (power < 0.035) {
      target();
      update();
      return;
    }
    const v = velocity();
    start = { x: b.x, y: b.y };
    b.vx = v.x;
    b.vy = v.y;
    rolling = true;
    strokes++;
    update();
  }
  function draw(now: number) {
    carry += Math.min(0.08, (now - last) / 1000);
    last = now;
    while (carry >= tick) {
      carry -= tick;
      time += tick;
      if (!rolling) continue;
      const event = advance(g, b, time, start);
      if (event === 'roll' || event === 'warp') continue;
      rolling = false;
      won = event === 'cup';
      if (won && lesson >= 0) {
        output.textContent = [
          'Great first putt! Tap Next step to learn how to aim.',
          'Nice aim! Tap Next step to try an obstacle.',
          'Tutorial complete! Tap Play hole 1 to start scoring.',
        ][lesson];
      } else if (won) {
        scores[index] = Math.min(scores[index] ?? Infinity, strokes);
        output.textContent =
          (strokes === 1 ? 'Hole in one!' : strokes < g.par ? 'Under par!' : 'In the cup!') +
          '  ' +
          greens.map((_, i) => scores[i] ?? '·').join(' / ');
      } else {
        output.textContent =
          event === 'splash'
            ? 'Splash! Try again from the same spot.'
            : lesson === 2 && b.x > 360 && b.y < 165
              ? 'Now aim at the flag. Tap Putt to finish.'
              : g.hint;
        target();
      }
      update();
    }
    paintGreen(ctx, g, b, time, rolling || won ? null : velocity(), won);
    frame = requestAnimationFrame(draw);
  }
  function aim(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) * 960) / rect.width - 30 - b.x,
      dy = ((e.clientY - rect.top) * 500) / rect.height - 30 - b.y;
    power = Math.min(1, Math.hypot(dx, dy) / 300);
    angle = Math.atan2(dy, dx);
    meter.value = power;
  }
  canvas.onpointerdown = (e) => {
    if (rolling || won || drag !== null) return;
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    aim(e);
  };
  canvas.onpointermove = (e) => {
    if (drag === e.pointerId) aim(e);
  };
  canvas.onpointerup = (e) => {
    if (drag === e.pointerId) {
      aim(e);
      drag = null;
      putt();
    }
  };
  canvas.onpointercancel = () => {
    drag = null;
    target();
    update();
  };
  button('next').onclick = putt;
  button('lesson').onclick = () => load(0, lesson >= 0 ? -1 : 0);
  button('reset').onclick = () => load(index, lesson);
  button('exit').onclick = () => dialog.close();
  function key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (
      (k === ' ' || k === 'enter') &&
      (controls?.contains(e.target as Node) || root.activeElement?.matches('button:focus-visible'))
    )
      return;
    if (
      ![
        'a',
        'd',
        'w',
        's',
        'arrowleft',
        'arrowright',
        'arrowup',
        'arrowdown',
        ' ',
        'enter',
      ].includes(k)
    )
      return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (rolling || drag !== null) return;
    if (k === ' ' || k === 'enter') {
      if (!e.repeat) putt();
      return;
    }
    if (k === 'a' || k === 'arrowleft') angle -= 0.035;
    if (k === 'd' || k === 'arrowright') angle += 0.035;
    if (k === 'w' || k === 'arrowup') power = Math.min(1, power + 0.025);
    if (k === 's' || k === 'arrowdown') power = Math.max(0.04, power - 0.025);
    meter.value = power;
  }
  window.addEventListener('keydown', key, true);
  dialog.onclose = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', key, true);
    if (controls) {
      controls.style.position = position ?? '';
      anchor.replaceWith(controls);
    }
    dialog.remove();
    onExit();
  };
  canvas.tabIndex = -1;
  dialog.showModal();

  load(first);
  frame = requestAnimationFrame(draw);
  return () => dialog.close();
}
