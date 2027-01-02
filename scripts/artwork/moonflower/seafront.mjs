// Keep the ticket hall open under the separately fading canopy.
function windowPane(b, x, y, w, h) {
  const { box, grad, line, ink } = b;
  box(x - 5, y - 6, w + 10, h + 12, 13, '#ffd788', ink, 4);
  box(x, y, w, h, 9, grad(y, y + h, '#344264', '#45879a', '#97ede1'), ink, 3);
  for (let i = 0; i < 2; i++)
    line(`M${x + 6 + i * 10} ${y + h * 0.52}l${w * 0.4} ${-h * 0.35}`, '#fffed69e', 5);
  box(x + w * 0.5 - 3, y, 6, h, 2, '#fff0b5', ink, 1);
  box(x, y + h / 2 - 3, w, 6, 2, '#fff0b5', ink, 1);
  box(x - 9, y + h - 3, w + 18, 13, 5, '#ffc173', ink, 3);
}
function roof(b) {
  const { path, grad, box, line, ink, at, oval, star } = b;
  path('M10 156L44 42H536L570 156V178H10Z', grad(42, 165, '#3a8f99', '#225273', '#213553'), ink, 6);
  for (let i = 0; i < 20; i++) {
    const x = 46 + i * 24.5,
      dx = (i - 9.5) * 3.2;
    line(`M${x} 45 l${dx} 109`, '#152e4a', 6);
    line(`M${x + 3} 45l${dx} 109`, '#87dbbd', 2.6);
  }
  box(35, 34, 510, 14, 6, '#ffc576', ink, 4);
  box(6, 148, 568, 30, 6, grad(149, 179, '#ffdd87', '#a85e43'), ink, 5);
  for (let i = 0; i < 21; i++) oval(20 + i * 27, 162, 5, 5, '#fff7bc', '#844557', 2);
  path('M143 150L290 6L437 150V183H143Z', grad(5, 184, '#68cbb7', '#327479', '#1c4469'), ink, 6);
  line('M134 155L290 7L446 155', '#502d4d', 16);
  line('M134 155L290 7L446 155', '#ffda8b', 9);
  oval(290, 85, 42, 42, '#ed9c55', ink, 5);
  oval(290, 85, 34, 34, '#fff1b0', ink, 3);
  for (let j = 0; j < 12; j++)
    at(290, 85, () => oval(0, -28, 1.8, 3, '#95523c'), (j * Math.PI) / 6);
  line('M290 63V85L308 93', ink, 5);
  oval(290, 85, 4, 4, '#ed7654');
  for (const x of [177, 403]) star(x, 132, 14);
}

function arcade(b) {
  const { box, path, line, oval, grad, at, ink, star, glow, pendant } = b;
  oval(316, 343, 292, 26, '#6d355661');
  box(30, 129, 560, 209, 18, grad(136, 346, '#ad426f', '#ed778b', '#faad7a'), ink, 6);
  for (let i = 0; i < 9; i++) box(34 + i * 62, 174, 27, 156, 5, '#ffe2a8');
  box(24, 319, 572, 27, 8, '#a2416c', ink, 5);
  box(220, 184, 180, 163, 12, '#ffd983', ink, 6);
  box(231, 193, 158, 152, 9, grad(204, 346, '#271e4f', '#5f3570', '#ffb16c'), ink, 4);
  path('M245 340L308 284L374 340Z', '#ffe399ac');
  star(309, 266, 14);
  for (const x of [121, 499]) {
    windowPane(b, x - 55, 208, 110, 81);
    at(x, 250, () => {
      box(-28, -38, 56, 76, 6, '#ca5687', ink, 4);
      box(-21, -28, 42, 32, 4, '#383852', ink, 2);
      star(0, -13, 13, '#fff0b3');
      box(-30, 9, 60, 14, 5, '#72e0da', ink, 3);
      oval(15, 14, 4, 4, '#ff7289');
      line('M-15 13V-1', ink, 4);
      oval(-15, 0, 6, 6, '#ffb64d', ink, 2);
    });
  }
  for (const x of [198, 422]) pendant(x, 214, 1.06);
  box(19, 80, 582, 84, 18, '#813668', ink, 5);
  for (let i = 0; i < 15; i++)
    box(
      12 + i * 40,
      109,
      40,
      72 + (i % 2) * 4,
      18,
      grad(
        110,
        180,
        ...(i % 2 ? ['#fffbca', '#fff4b4', '#edb46d'] : ['#ff90a2', '#eb477c', '#b83d72']),
      ),
      ink,
      3,
    );
  path(
    'M65 42H216Q310 -26 404 42H555L573 82L542 137H78L47 82Z',
    grad(8, 135, '#fc8795', '#b14b85', '#6b2f6d'),
    ink,
    6,
  );
  line('M69 55H215Q310 -11 405 55H552', '#ffc36c', 7);
  for (let i = 0; i < 17; i++) {
    const x = 78 + i * 29,
      y = 53 - 35 * Math.exp(-(((x - 310) / 72) ** 2));
    glow(x, y, 20, '#ffbb74ba');
    oval(x, y, 5, 5, '#fffbc4', '#a54a60', 1.4);
  }
  for (const x of [111, 509]) {
    glow(x, 90, 34, '#ff995c');
    star(x, 90, 27, '#ffce71');
    star(x, 90, 18);
  }
  for (const x of [46, 574]) {
    line(`M${x} 101V335`, ink, 14);
    line(`M${x} 101V335`, '#ffbe63', 8);
    for (let j = 0; j < 8; j++) oval(x, 111 + j * 29, 6, 6, '#fff7a9', '#9f4b66', 1.8);
  }
}

function castle(b, shell) {
  const { box, grad, oval, ink, at, path, line, star, glow, grain } = b;
  const sand = (x, y, w, h) =>
    box(x, y, w, h, 9, grad(y, y + h, '#fff2bc', '#ffcd7d', '#e69653', '#b35b43'), '#8e4443', 4);
  oval(226, 325, 211, 30, '#95475663');
  sand(88, 121, 270, 201);
  for (let i = 0; i < 5; i++) sand(102 + i * 53, 96, 34, 51);
  sand(77, 132, 296, 29);
  for (const x of [76, 374]) {
    at(x, 0, () => {
      line('M0 119V23', ink, 6);
      oval(0, 24, 8, 8, '#ffca5e', ink, 3);
      path('M3 29Q28 22 62 43L3 66Z', '#37a8ad', ink, 3);
      star(21, 43, 12);
      sand(-43, 148, 86, 180);
      for (const dx of [-35, 0, 35]) sand(dx - 12, 122, 24, 44);
      sand(-52, 154, 104, 24);
      box(-15, 197, 30, 55, 15, grad(197, 252, '#633753', '#ed9955'), ink, 4);
      star(0, 224, 8);
      shell(b, 0, 287, 0.8, true);
    });
  }
  grain(104, 174, 239, 144, 170, '#92444459');
  box(162, 208, 126, 123, 48, '#ffda85', '#984649', 5);
  path(
    'M172 332V265C172 198 278 198 278 265V332Z',
    grad(220, 333, '#492546', '#77385c', '#ffb364'),
    ink,
    4,
  );
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * i) / 8;
    oval(225 + 61 * Math.cos(a), 265 - 53 * Math.sin(a), 5, 5, '#fff7c1', '#b46146', 1.4);
  }
  glow(225, 94, 83, '#fffac69e');
  shell(b, 225, 99, 1.46, true);
  for (const x of [46, 135, 315, 404]) shell(b, x, 321, 0.64);
}
export function buildings({ shell, tuft }) {
  return [
    ['canopy', 435, 144, (b) => b.at(0, 0, () => roof(b), 0, 0.75)],
    [
      'ticket-hall',
      444,
      171,
      (b) =>
        b.at(
          0,
          0,
          () => {
            for (const x of [36, 396]) {
              b.box(x, 10, 160, 181, 6, b.grad(13, 181, '#bf6a4a', '#ffe79e', '#dd9460'), b.ink, 4);
              for (let j = 0; j < 8; j++) b.box(x + 5, 53 + j * 16, 150, 3, 1, '#bc6e50');
              windowPane(b, x + 35, 69, 90, 64);
              b.box(x - 9, 173, 178, 24, 6, '#37646a', b.ink, 4);
              tuft(b, x + 65, 201, 0.76);
              b.pendant(x === 36 ? 181 : 411, 99, 0.89);
            }
          },
          0,
          0.75,
        ),
    ],
    ['arcade', 465, 279, (b) => b.at(0, 0, () => arcade(b), 0, 0.75)],
    ['castle', 360, 288, (b) => b.at(0, 0, () => castle(b, shell), 0, 0.8)],
  ];
}
