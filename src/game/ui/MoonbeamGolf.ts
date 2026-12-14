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
 main{min-height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;font:700 clamp(13px,2.2vmin,21px) system-ui;gap:1vh;text-align:center}
 header,footer,nav{display:flex;align-items:center;justify-content:center;gap:1.5vw;flex-wrap:wrap}
 b{color:#ffe196;font-size:1.25em}
 button{border:2px solid #b098eb;border-radius:30px;background:#423477;color:white;font:inherit;min-height:40px;min-width:40px;padding:.35em .85em;cursor:pointer}
 button[aria-current=true],#next{background:#ffe196;color:#352252;border-color:#fff2ba}
 canvas{outline:none;width:min(99vw,max(48vh,calc((100dvh - 226px)*1.92)),1050px);height:auto;touch-action:none;cursor:crosshair}
 span{color:#d6cafa}output{max-width:94vw}meter{width:20vw}button:disabled{opacity:.45}
 @media(max-width:540px){nav{gap:3px}button{padding:.35em .55em}main{gap:2vh}}
 </style><main><header><b></b><slot></slot><button id="exit">Exit</button></header>
 <nav><button id="lesson">Tutorial</button></nav><span></span><canvas width="1920" height="1000" aria-label="Drag towards your target. Use arrows or WASD to aim and set power, Space to putt."></canvas>
 <output aria-live="polite"></output><footer><button id="reset">Retry hole</button><label>Power <meter max="1"></meter></label><button id="next">Putt</button></footer></main>`;
  document.body.append(dialog);
  // A modal makes siblings inert. Slot the existing controls into the header
  // so the game's audio settings and fullscreen listeners remain authoritative.
  const controls = document.querySelector<HTMLElement>('.global-game-controls');
  const anchor = document.createComment('golf controls');
  const position = controls?.style.position;
  if (controls) {
    controls.before(anchor);
    controls.style.position = 'static';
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
    root.querySelector('b')!.textContent =
      'Hole ' + (index + 1) + ' · ' + STARLIGHT_GOLF_HOLES[index].title;
    root.querySelector('span')!.textContent =
      'Par ' +
      g.par +
      '　 Strokes ' +
      strokes +
      '　 Best total ' +
      total +
      (complete ? ' / 20' : '');
    button('next').textContent = won ? (complete ? 'New round' : 'Next hole') : 'Putt';
    if (lesson >= 0) {
      root.querySelector('b')!.textContent =
        'Practice · ' + ['First putt', 'Aim and power', 'Around the shell'][lesson];
      root.querySelector('span')!.textContent =
        'Step ' + (lesson + 1) + ' of ' + lessons.length + ' · Practice shots do not count';
      if (won)
        button('next').textContent = lesson === lessons.length - 1 ? 'Play hole 1' : 'Next step';
    }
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
        output.textContent = ['Great first putt!', 'Nice aim!', 'You’re ready for the course!'][
          lesson
        ];
      } else if (won) {
        scores[index] = Math.min(scores[index] ?? Infinity, strokes);
        output.textContent =
          (strokes === 1 ? 'Hole in one!' : strokes < g.par ? 'Under par!' : 'In the cup!') +
          '  ' +
          greens.map((_, i) => scores[i] ?? '·').join(' / ');
      } else {
        output.textContent = event === 'splash' ? 'Splash! Try again from the same spot.' : g.hint;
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
