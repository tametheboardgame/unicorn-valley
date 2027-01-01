import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { playActivitySfx } from '../audio/ActivityAudio';
import { formatShimmers } from '../economy/formatShimmers';
import { golfPrice, MoonbeamRoundService } from '../economy/MoonbeamRoundService';
import { greens, lessons } from '../minigames/MoonbeamCourse';
import { MoonbeamMatch, playerCounts, strokeLimit } from '../minigames/MoonbeamMatch';
import { advance, ballAt, tick } from '../minigames/MoonbeamPhysics';
import type { SaveService } from '../save/SaveService';
import type { GolfReceipt } from '../save/saveSchema';
import { STARLIGHT_GOLF_HOLES } from '../world/StarlightArcadeMap';
import { showGameDialog } from './GameDialog';
import { paintGreen } from './MoonbeamGreen';

export function openGolf(onExit: () => void, saves?: SaveService) {
  const reduced = isReducedMotionEnabled();
  const shop = saves ? new MoonbeamRoundService(saves) : null;
  let receipt: GolfReceipt | null = null;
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
header,section,footer,aside,article{display:flex;align-items:center;justify-content:center}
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
#next{color:#382048;border-color:#fff0b6;background:linear-gradient(#fff0aa,#ffbc58);box-shadow:0 4px #ae5a45}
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
#round-strip{display:none}
@media (orientation:portrait) and (min-height:790px){
#round-strip{display:grid;grid-template-columns:repeat(6,1fr);gap:clamp(3px,1vw,12px);width:min(94%,760px);margin-top:1.3vh}
#round-strip div{padding:9px 0;border:1px solid #9373c4;border-radius:14px;background:#161430ad;font-size:.76em;color:#ddd7f6}
#round-strip strong{display:block;margin-top:4px;font-size:1.6em;color:var(--gold)}
#round-strip [aria-current=true]{background:#174659;color:#fff;border-color:var(--mint)}
}
@media(min-width:971px) and (min-height:680px){
main{padding:69px 0 8px;gap:6px}
section,footer{padding:7px 16px}
canvas{width:min(100%,calc((100dvh - 267px)*1.92),1230px)}
}
label{display:flex;align-items:center;justify-content:center;flex:1;gap:12px}
meter{appearance:none;width:min(100%,320px);height:18px;background:#100d2c;border-radius:20px;overflow:hidden;border:2px solid #8875b3}
meter::-webkit-meter-inner-element{display:block;height:100%}
meter::-webkit-meter-bar{background:#100d2c;border:none;height:100%}
meter::-webkit-meter-optimum-value{background:linear-gradient(90deg,#64dcca,#ddf794,#ffce69);border-radius:20px}
#next{min-width:145px;font-size:1.12em}
@media(max-width:970px){
section{flex-wrap:wrap;justify-content:center;gap:8px 18px}
canvas{width:min(100%,max(260px,calc((100dvh - 365px)*1.92)))}
}
@media(max-width:650px){
header{font-size:16px;justify-content:flex-start;padding-left:85px;gap:4px}
header svg{display:none}
#exit{font-size:14px;padding:0 12px}
main{gap:12px}
section,footer{padding:10px 7px;gap:9px}
article{align-items:center;width:100%}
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
#panel{position:fixed;inset:0;display:grid;place-items:center;background:#140d32d9;z-index:5;overflow:auto;text-align:center;font:700 clamp(14px,2.1vmin,19px) system-ui;padding:70px 10px 14px}
#card{width:min(96%,570px);padding:clamp(14px,3vh,30px);border-radius:28px;border:2px solid #b88edf;background:linear-gradient(145deg,#493172,#251943);box-shadow:0 10px 50px #13092d}
#card h2{color:#ffdf89;margin:5px 0;font-size:1.65em}
#card p{line-height:1.45;margin:10px auto 18px;max-width:40ch}
#card button{margin:4px}
#ready{background:linear-gradient(#fff0aa,#ffbc58);color:#382048;border-color:#fff0b6}
#board{display:grid;grid-template-columns:auto repeat(6,1fr) auto;align-items:center;gap:3px;margin:16px 0;font-size:.9em}
#board em{font-style:normal;background:#22183b;padding:6px 3px;border-radius:6px}
#board em:nth-child(8n+1),#board em:nth-child(8n){color:#83f6df}
#board{max-height:max(85px,calc(100dvh - 375px));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;grid-auto-rows:max-content}
#board em:nth-child(-n+8){position:sticky;top:0;background:#372458;color:#ffdf89;z-index:1}
#board em.current{background:#205667;color:white}
#counts{display:grid;grid-template-columns:repeat(9,1fr);gap:5px;margin:16px auto}
#counts button{padding:0;margin:0;min-height:46px;border-radius:15px}
#counts [aria-pressed=true]{background:#83f6df;border-color:white;color:#143645}
#card small{color:#ffdf89}
@media(max-width:510px){#counts{grid-template-columns:repeat(3,1fr);max-width:245px}}
@media(max-height:480px){#counts{margin:6px auto}#board{max-height:max(66px,calc(100dvh - 248px))}#board em{padding:3px}}

#turn{color:#83f6df;padding:7px 14px;background:#171029;border-radius:18px}
@media(max-height:480px){#panel{padding-top:60px}#card{padding:9px}#card p,#board{margin:5px auto}#card h2{font-size:1.2em}}
</style>
<slot></slot>
<main>
<header><button id="exit">Exit</button><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M27 3a21 21 0 1 0 17 29A19 19 0 0 1 27 3"/><path d="m35 6 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff7cf"/></svg><strong>Moonbeam Mini Golf</strong></header>
<section><article><small></small><b></b></article><aside aria-label="Tutorial progress"><i>1</i><i>2</i><i>3</i></aside><div id="turn" hidden></div><span></span><button id="lesson">Tutorial</button></section>
<output aria-live="polite"></output>
<canvas width="1920" height="1000" aria-label="Drag towards your target. Use arrows or WASD to aim and set power, Space to putt."></canvas>
<footer><button id="reset">Retry hole</button><label>Power <meter max="1"></meter></label><button id="next">Putt</button></footer><div id="round-strip" role="group" aria-label="Six-hole scorecard"></div></main>
<div id="panel" hidden><div id="card" role="dialog" aria-labelledby="headline"><small id="subtitle">Moonbeam Mini Golf</small><h2 id="headline"></h2><p></p><div id="counts" role="group" aria-label="Number of players"></div><div id="board"></div><button id="back"></button><button id="ready"></button><button id="other" hidden></button></div></div>
`;
  document.body.append(dialog);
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
  let index = 0,
    g = greens[0],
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
  let match: MoonbeamMatch | undefined;
  let count = 2;
  const counts = root.querySelector<HTMLElement>('#counts')!;
  const subtitle = root.querySelector<HTMLElement>('#subtitle')!;
  const colours = [
    '#83f6df',
    '#ffbcde',
    '#ffdf89',
    '#b2d8ff',
    '#edbbff',
    '#ffc49a',
    '#cdf494',
    '#ffacac',
    '#a3eafa',
    '#e4deff',
  ];
  function selectCount(n: number) {
    count = n;
    for (const choice of counts.querySelectorAll('button'))
      choice.setAttribute('aria-pressed', String(choice.value === String(n)));
    button('ready').textContent = 'Confirm · ' + n + ' players';
  }
  for (const n of playerCounts) {
    const choice = document.createElement('button');
    choice.textContent = choice.value = String(n);
    choice.setAttribute('aria-label', n + ' players');
    choice.onclick = () => selectCount(n);
    counts.append(choice);
  }
  const panel = root.querySelector<HTMLElement>('#panel')!;
  const main = root.querySelector('main')!;
  function dismiss() {
    panel.hidden = true;
    // Reset the clock so a long handover cannot advance the next shot.
    last = performance.now();
    frame = requestAnimationFrame(draw);
    main.inert = false;
    canvas.focus({ preventScroll: true });
  }
  function promptTurn(
    title: string,
    message: string,
    action: string,
    accept: () => void,
    back = '',
  ) {
    drag = null;
    main.inert = true;
    panel.hidden = false;
    cancelAnimationFrame(frame);
    button('other').hidden = true;
    button('ready').disabled = false;
    root.querySelector('#headline')!.textContent = title;
    root.querySelector('p')!.textContent = message;
    const board = root.querySelector<HTMLElement>('#board')!;
    board.replaceChildren();
    board.hidden = !match;
    counts.hidden = !!match;
    subtitle.textContent = match
      ? 'Moonbeam Mini Golf · ' + match.count + ' players'
      : 'Moonbeam Mini Golf · Multiplayer';
    board.scrollTop = 0;
    if (match) {
      const cells = ['Hole', ...greens.map((_, i) => String(i + 1)), 'Total'];
      for (const player of match.cards.keys()) {
        cells.push(
          'Player ' + (player + 1),
          ...greens.map((_, i) => String(match?.cards[player][i] ?? '·')),
          String(match.total(player)),
        );
      }
      const highlighted = match.finished ? match.winners : [match.player + 1];
      for (const [i, text] of cells.entries()) {
        const row = Math.floor(i / 8);
        const cell = document.createElement('em');
        cell.textContent = text;
        if (highlighted.includes(row)) cell.className = 'current';
        if (row > 0 && i % 8 === 0) cell.style.color = colours[row - 1];
        board.append(cell);
      }
    }
    button('ready').textContent = action;
    button('ready').onclick = () => {
      dismiss();
      accept();
    };
    button('back').hidden = !back;
    button('back').textContent = back;
    button('back').onclick = () => {
      dismiss();
      if (match?.finished) dialog.close();
    };
    panel.tabIndex = -1;
    panel.focus();
    const active = board.querySelector<HTMLElement>('.current');
    if (active)
      board.scrollTop =
        active.getBoundingClientRect().top -
        board.getBoundingClientRect().top -
        active.offsetHeight -
        6;
  }
  function extra(text: string, action: () => void) {
    button('other').hidden = false;
    button('other').textContent = text;
    button('other').onclick = action;
  }
  function menu(
    title: string,
    description: string,
    action: string,
    accept: () => void,
    back = () => dialog.close(),
  ) {
    promptTurn(title, description, action, accept, 'Back');
    counts.hidden = true;
    subtitle.textContent = 'Moonbeam Mini Golf';
    button('back').onclick = back;
  }
  function retry() {
    menu(
      'Could not save',
      'Check your save before continuing. Any completed turns already saved are safe.',
      'Check round',
      lobby,
    );
  }
  function playPaid(round: GolfReceipt) {
    receipt = round;
    scores.length = 0;
    if (round.players === 1) {
      scores.push(...round.results);
      load(scores.length, scores.length === 0 ? 0 : -1);
    } else {
      count = round.players;
      match = new MoonbeamMatch(count);
      for (const result of round.results) match.record(result);
      load(match.hole, -1);
    }
  }
  function confirmPrice(players: number) {
    if (!shop) {
      playPaid({ players, id: 0, results: [], closed: false });
      receipt = null;
      return;
    }
    const entry = shop.entry();
    if (!entry || entry.resume) {
      lobby();
      return;
    }
    const group = players === 1 ? 'Solo' : players + ' players';
    menu(
      group + ' · 6 holes',
      `Your balance is ${formatShimmers(entry.balance)}. ${formatShimmers(golfPrice)} covers the whole round for everyone. Start at hole 1. No arcade tickets are awarded.`,
      entry.balance < golfPrice
        ? `Need ${formatShimmers(golfPrice)}`
        : `Pay ${formatShimmers(golfPrice)} and play`,
      () => {
        const paid = shop.start(players);
        if (paid) playPaid(paid);
        else retry();
      },
      lobby,
    );
    button('ready').disabled = entry.balance < golfPrice;
  }
  function lobby() {
    match = undefined;
    receipt = null;
    if (!shop) {
      menu(
        'How would you like to play?',
        'Free practice · Six holes. Play solo or pass the tablet. Your Adventure is unchanged.',
        'Solo',
        () => confirmPrice(1),
      );
      button('back').textContent = 'Exit';
      extra('Multiplayer · 2–10', () => {
        choosePlayers();
        button('back').onclick = lobby;
      });
      return;
    }
    const entry = shop.entry();
    if (!entry) {
      retry();
      return;
    }
    const previous = entry.resume;
    if (previous) {
      const hole = Math.floor(previous.results.length / previous.players) + 1;
      const who =
        previous.players === 1
          ? 'Solo'
          : `Player ${(previous.results.length % previous.players) + 1} of ${previous.players}`;
      menu(
        'Your round is saved',
        `${who} · Hole ${hole} of 6. Already paid. Resume at the start of this turn.`,
        'Resume for free',
        () => playPaid(previous),
      );
      extra('New round', () => {
        menu(
          'End saved round?',
          `Your saved scores will be cleared. A new round costs ${formatShimmers(golfPrice)}.`,
          'End saved round',
          () => {
            if (shop.advance(previous, null)) lobby();
            else retry();
          },
          lobby,
        );
      });
      return;
    }
    menu(
      'How would you like to play?',
      `${formatShimmers(golfPrice)} for all 6 holes, shared by up to 10 players. You have ${formatShimmers(entry.balance)}. Solo includes a tutorial. In Multiplayer, pass the tablet after each turn.`,
      'Solo',
      () => confirmPrice(1),
    );
    button('back').textContent = 'Exit';
    extra('Multiplayer · 2–10', () => {
      choosePlayers();
      button('back').onclick = lobby;
    });
  }
  function choosePlayers() {
    promptTurn(
      'How many players?',
      'Pass the tablet after each turn. Everyone plays each hole, up to eight shots. Lowest total wins.',
      'Start',
      () => confirmPrice(count),
      'Back',
    );
    selectCount(2);
  }
  function finishTurn() {
    if (!match) return;
    const player = match.player + 1;
    match.record(strokes);
    if (match.finished) {
      promptTurn(
        match.result,
        match.winners.length === match.count
          ? 'Everyone finished level!'
          : match.winners.length > 1
            ? 'Joint winners · Players ' + match.winners.join(', ')
            : 'Six holes complete! The lowest total wins.',
        shop ? `New round · ${formatShimmers(golfPrice)}` : 'New round',
        lobby,
        'Exit',
      );
      return;
    }
    const next = match.player + 1;
    const note = won
      ? strokes === 1
        ? 'Hole in one!'
        : strokes + ' strokes.'
      : 'Eight shots reached.';
    promptTurn(
      'Pass to Player ' + next,
      'Player ' +
        player +
        ' · ' +
        note +
        ' Next up, hole ' +
        (match.hole + 1) +
        ' · ' +
        STARLIGHT_GOLF_HOLES[match.hole].title,
      'Player ' + next + ' ready',
      () => load(match?.hole ?? 0, -1),
    );
    extra(shop ? 'Save and exit' : 'Exit', () => dialog.close());
  }
  const velocity = () => ({
    x: power * 1000 * Math.cos(angle),
    y: power * 1000 * Math.sin(angle),
  });
  function update() {
    const total = scores.reduce((a, v) => a + v, 0);
    const complete = scores.filter(Boolean).length === greens.length;
    button('lesson').hidden = !!match || index !== 0 || (won && lesson < 0);
    button('reset').hidden = !!match || won;
    const turn = root.querySelector<HTMLElement>('#turn')!;
    turn.hidden = !match;
    if (match) {
      turn.textContent = 'Player ' + (match.player + 1) + ' · Your turn';
      turn.style.color = colours[match.player];
    }
    button('lesson').textContent = lesson >= 0 ? 'Skip tutorial' : 'Tutorial';
    button('reset').textContent = lesson >= 0 ? 'Retry step' : 'Retry hole';
    const teaching = lesson >= 0;
    const strip = root.querySelector<HTMLElement>('#round-strip')!;
    strip.replaceChildren(
      ...greens.map((green, i) => {
        const tile = document.createElement('div');
        tile.setAttribute('aria-current', String(i === index));
        const best = match ? match.cards[match.player]?.[i] : scores[i];
        tile.textContent = 'Hole ' + (i + 1);
        const value = document.createElement('strong');
        value.textContent = best ? String(best) : 'Par ' + green.par;
        tile.append(value);
        return tile;
      }),
    );
    root.querySelector('main')!.classList.toggle('training', teaching);
    root.querySelector('strong')!.textContent = teaching
      ? 'Mini Golf Tutorial'
      : 'Moonbeam Mini Golf';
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
    if (match)
      root.querySelector('span')!.textContent =
        `Par ${g.par} · Shots ${strokes}/${strokeLimit} · Your total ${match.total(match.player)}`;
    button('next').textContent = won
      ? teaching
        ? lesson === lessons.length - 1
          ? 'Play hole 1'
          : 'Next step'
        : complete
          ? 'Finish round'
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
    if (match) time = 0;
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
    if (rolling || !panel.hidden) return;
    if (won) {
      if (lesson >= 0) {
        load(0, lesson + 1 < lessons.length ? lesson + 1 : -1);
        return;
      }
      const next = greens.findIndex((_, i) => !scores[i]);
      if (next < 0) {
        lobby();
        return;
      }
      load(next);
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
    playActivitySfx('golf-strike');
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
      if (won) playActivitySfx('table-score');
      if (shop && receipt && lesson < 0 && (won || (match && strokes >= strokeLimit))) {
        const saved = shop.advance(receipt, strokes);
        if (!saved) {
          retry();
          break;
        }
        receipt = saved;
      }
      if (match && (won || strokes >= strokeLimit)) {
        finishTurn();
        break;
      }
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
    paintGreen(ctx, g, b, time, rolling || won ? null : velocity(), won, reduced);
    if (panel.hidden) frame = requestAnimationFrame(draw);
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
  // Capture can end before pointerup (for example, when another surface
  // takes over). Only the current pointer may abandon its shot. On a normal
  // release, pointerup has already cleared drag before capture is lost.
  function cancelAim(event: PointerEvent) {
    if (event.pointerId !== drag) return;
    drag = null;
    target();
    update();
  }
  canvas.onpointercancel = cancelAim;
  canvas.onlostpointercapture = cancelAim;
  button('next').onclick = putt;
  button('lesson').onclick = () => load(0, lesson >= 0 ? -1 : 0);
  button('reset').onclick = () => load(index, lesson);
  function exitGolf() {
    if (receipt && !receipt.closed) {
      promptTurn(
        'Leave the course?',
        'Completed turns are saved. Return to any tee to restart the current turn for free.',
        'Save and exit',
        () => dialog.close(),
        'Keep playing',
      );
      counts.hidden = true;
      subtitle.textContent = 'Moonbeam Mini Golf';
      return;
    }
    dialog.close();
  }
  button('exit').onclick = exitGolf;
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (panel.hidden) exitGolf();
    else if (!button('back').hidden) button('back').click();
  };

  function key(e: KeyboardEvent) {
    if (!panel.hidden) {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      return;
    }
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
  const modal = showGameDialog(dialog, onExit, host);
  if (!modal) return;
  const { controls, scope } = modal;
  window.addEventListener('keydown', key, true);
  scope.own(() => {
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', key, true);
  });
  canvas.tabIndex = -1;

  load(0);
  lobby();
  return () => scope.close();
}
