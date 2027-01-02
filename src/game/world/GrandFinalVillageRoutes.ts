import type { MapPoint } from './MapTraversal';

// Independent pavement circuits with clearance from solid village props.
export const GRAND_FINAL_VISITOR_ROUTES: Readonly<Record<string, readonly MapPoint[]>> = {
  nova: [
    { x: 810, y: 395 },
    { x: 900, y: 395 },
    { x: 900, y: 500 },
    { x: 810, y: 500 },
  ],
  clover: [
    { x: 1110, y: 410 },
    { x: 1030, y: 410 },
    { x: 1030, y: 520 },
    { x: 1110, y: 520 },
  ],
  breeze: [
    { x: 1140, y: 1110 },
    { x: 1260, y: 1110 },
    { x: 1260, y: 1190 },
    { x: 1140, y: 1190 },
  ],
  aurora: [
    { x: 450, y: 278 },
    { x: 570, y: 278 },
  ],
  // The north passage is only 135px between the stadium and showroom.
  // A solid visitor blocks it after player clearance is applied. Give Glimmer
  // a nearby central plaza circuit so Seaglass's approach stays passable.
  glimmer: [
    { x: 1200, y: 347 },
    { x: 1280, y: 347 },
    { x: 1280, y: 500 },
    { x: 1200, y: 500 },
  ],
  thistle: [
    { x: 640, y: 1010 },
    { x: 740, y: 1010 },
    { x: 740, y: 1130 },
    { x: 640, y: 1130 },
  ],
  sunburst: [
    { x: 1210, y: 990 },
    { x: 1270, y: 990 },
    { x: 1270, y: 1070 },
    { x: 1210, y: 1070 },
  ],
  tansy: [
    { x: 275, y: 278 },
    { x: 205, y: 278 },
  ],
  maple: [
    { x: 205, y: 1018 },
    { x: 242, y: 1018 },
  ],
  // Keep the Welcome doorway clear of the visitor talk area.
  juniper: [
    { x: 205, y: 645 },
    { x: 205, y: 681 },
    { x: 240, y: 681 },
    { x: 240, y: 645 },
  ],
  fern: [
    { x: 640, y: 620 },
    { x: 690, y: 650 },
    { x: 690, y: 755 },
    { x: 640, y: 755 },
  ],
  coral: [
    { x: 1680, y: 684 },
    { x: 1740, y: 684 },
  ],
  skipper: [
    { x: 470, y: 1190 },
    { x: 620, y: 1190 },
  ],
  echo: [
    { x: 1250, y: 620 },
    { x: 1250, y: 730 },
    { x: 1280, y: 730 },
    { x: 1280, y: 620 },
  ],
  poppy: [
    { x: 230, y: 1120 },
    { x: 360, y: 1120 },
    { x: 360, y: 1200 },
    { x: 230, y: 1200 },
  ],
  sandy: [
    { x: 1510, y: 1130 },
    { x: 1660, y: 1130 },
    { x: 1660, y: 1210 },
    { x: 1510, y: 1210 },
  ],
  copper: [
    { x: 1115, y: 1290 },
    { x: 1270, y: 1290 },
  ],
  seaglass: [
    { x: 1600, y: 278 },
    { x: 1740, y: 278 },
  ],
  // Quill stays beside the Clubhouse path, clear of its doorway.
  quill: [
    { x: 1680, y: 1025 },
    { x: 1725, y: 1025 },
  ],
};
