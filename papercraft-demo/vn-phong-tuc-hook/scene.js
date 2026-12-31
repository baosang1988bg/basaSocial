/**
 * BRIEF      Việt Nam Phong Tục (1915, Phan Kế Bính) — Tập #1 Hook (6.60s) cho Book Studio (Hướng A).
 *            Lồng khớp vào khung .visual-wrap (936x984) của tập viet-nam-phong-tuc/ep-01-jmr6.
 * SUBJECT    Làng Việt Cổ bật mở 3D trên trang giấy dó ấm: Đình Làng mái ngói âm dương son đỏ trên nền gạch Bát Tràng,
 *            Cổng Làng vòm gạch có câu đối đỏ, Cây Đa cổ thụ, Ao Sen xanh ngọc, Cờ Hội ngũ sắc, Đèn lồng đỏ & Nhà ba gian.
 * STOCK      Warm Vietnamese giấy dó cardstock (#f6eedd), subtle low-amplitude fibre.
 * PALETTE    Synced to Book Studio `van-hoa` Bible: ground #efe4cc / #e3d2b0; brick yard #c57a54 / #b36642;
 *            lotus pond #2e7d6b / #1f5c50; lacquer #c94435 / #8e281d; gold #e3b94a; ochre wall #e6c678;
 *            terracotta roof #9e422b / #7e3220; timber #4a2a1a; foliage #3b6944 / #59874f / lotus #df6b82; ink #22283a.
 * LIGHT      Warm Vietnamese heritage afternoon sun (day -> warm golden shift via H.mixMood), soft amber-umber shadows.
 * LENS       fov 26, pitch 46 -> 41 deg, macro tilt-shift centered on Đình Làng courtyard; top-left & bottom-right calm
 *            for Book Studio's badge & callout pill.
 * FORMAT     936x984 (exact .visual-wrap dimensions), 30 fps, 6.60 s, paper foley stem only (no music).
 * GROUND     Continuous aged giấy dó village map sheet: brick-paved Đình courtyard, curved jade lotus pond with pink
 *            lotus pads, winding ochre dirt village lane leading through Cổng Làng, bamboo leaf & petal drifts.
 * LAYOUT     Đình Làng centerpiece at (0, -4.5); Bát Tràng brick courtyard in front; Ao Sen curving on lower-left;
 *            Cổng Làng greeting at (4.5, 4.2); giant Cây Đa shading left flank; Nhà ba gian + bamboo groves around back.
 * MOTION     autoOpen: false; rapid lively pop-up 0.12..1.75 s (so thumbnail/opening grabs attention fast!), smooth
 *            crane-orbit camera sweep across the village 0.25..6.60 s.
 * LIFE       Floating paper lotus lanterns/blossoms on Ao Sen, fluttering festival petals, swallows above the roof,
 *            curling temple incense puffs, subtle sunlit dust motes.
 * SOUND      Procedural warm paper flaps only (FLAP_PRESETS.warm), mixed softly beneath Book Studio VieNeu voiceover.
 */
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, prismFold, layeredCard, platform } from 'papercraft/lib/paperkit-3d.js';
import { glideSchedule, polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { FLAP_PRESETS } from 'papercraft/lib/paper-sound.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. Palette (100% synced with Book Studio `van-hoa` Editorial Paper-Stage) ---------------------------------------
const C = {
  ground: '#e9dcc0', groundWarm: '#f2e8d2', groundWash: '#dac8a3',
  lane: '#f3e6c8', laneEdge: '#c7b086',
  yard: '#c97e57', yardDeep: '#a95f3e', yardRim: '#e8d4ae',
  pond: '#2e7d6b', pondDeep: '#1f5d50', pondRim: '#e8d9b8', ripple: '#f4ebd4',
  wallA: '#e8ca7e', wallB: '#dcb664', wallC: '#f0ddb0',
  roofA: '#a63e29', roofB: '#863020', roofC: '#ba5034', moss: '#687344',
  lacquer: '#c94435', lacquerDark: '#8b241a',
  gold: '#e3b94a', glow: '#f4ca6a', cream: '#f8f0dc',
  timber: '#4a2b1c', timberLight: '#77492e',
  leafDark: '#365f40', leafMid: '#4f7e4d', bamboo: '#6b9454',
  lotus: '#df6f87', lotusLight: '#f3a4b5',
  flagRed: '#c94435', flagGold: '#e3b94a', flagTeal: '#2e7d6b', flagIndigo: '#2c3d70',
  ink: '#22283a',
};

// Curved village lane & lotus pond coordinates
const laneX = (z) => 3.8 + z * 0.28 + Math.sin(z * 0.16 + 0.6) * 2.2 + Math.sin(z * 0.29) * 1.1;
const POND = { x: -7.8, z: 3.4, rx: 6.4, rz: 4.1 };
const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;
const pondPts = (k) => Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2;
  const w = 1 + 0.08 * Math.sin(a * 3 + 0.7) + 0.05 * Math.sin(a * 5 - 0.5);
  return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w];
});

const DINH = { x: 0.2, z: -4.8 };

const VANHOA_MOODS = {
  ...MOODS,
  heritageDay: {
    key: '#ffdfb4', ki: 3.05, dir: [-0.76, 0.74, 0.50],
    fill: '#f0dec4', fi: 0.92,
    sky: '#fff2dc', skyG: '#a89476', si: 0.48,
    leak: '#985c30', glow: 0.22, lamp: 1.0,
    post: { exposure: 0.90, tint: [1.01, 0.99, 0.97], saturation: 0.95, haze: '#e8d4b0', hazeStart: 28, hazeEnd: 92, hazeAmount: 0.28 },
  },
  heritageGold: {
    key: '#ffc886', ki: 3.15, dir: [-0.84, 0.52, 0.48],
    fill: '#c6c0d4', fi: 0.90,
    sky: '#ffe6c2', skyG: '#8f7864', si: 0.52,
    leak: '#8a4c2d', glow: 0.78, lamp: 3.8,
    post: { exposure: 0.90, tint: [1.02, 0.98, 0.96], saturation: 0.96, haze: '#e2bf90', hazeStart: 26, hazeEnd: 88, hazeAmount: 0.36 },
  },
};

const H = createHarness({
  ground: C.ground,
  stock: '#f6eedd',
  bounds: { x0: -56, x1: 56, z0: -58, z1: 38 },
  view: { pitch: 46, dist: 50, target: [0.0, 2.4, -2.5], closer: 1.06, subjectY: 0.06 },
  subject: [0.0, -2.5],
  moods: VANHOA_MOODS,
  mood: 'heritageDay',
  autoOpen: false,
  roam: true,
  crossTurn: 38,
  flapVoicing: FLAP_PRESETS.warm,
});

const { flags } = H;
const D = P2.draw2;
let rnd = P2.rng(1915);
const between = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// ---- 2. Printed ground: giấy dó sheet, Bát Tràng brick sân đình, jade lotus pond, village lane -----------------------
H.printGround(({ g, ppu, X, Z, rnd: gr, washes, torn, band, ribbon, drifts }) => {
  washes([C.groundWash, C.ground, C.groundWarm, C.ground, C.groundWarm]);

  // Bát Tràng brick-paved courtyard in front of Đình Làng
  const yardPts = [
    [-8.6, -9.2], [8.8, -9.2], [9.2, 2.2], [-8.0, 2.2],
  ];
  torn(yardPts.map(([x, z]) => [x * 1.04, z]), C.yardRim);
  torn(yardPts, C.yard, 'rgba(255,244,220,0.3)');
  // Brick course lines across the courtyard
  g.save();
  g.strokeStyle = P2.rgba(C.yardDeep, 0.36);
  g.lineWidth = 0.08 * ppu;
  for (let z = -8.6; z <= 1.8; z += 0.9) {
    g.beginPath(); g.moveTo(X(-8.0), Z(z)); g.lineTo(X(8.6), Z(z)); g.stroke();
  }
  for (let x = -7.6; x <= 8.2; x += 1.4) {
    g.beginPath(); g.moveTo(X(x), Z(-8.8)); g.lineTo(X(x), Z(1.8)); g.stroke();
  }
  g.restore();

  // Winding ochre-cream village lane leading to Cổng Làng & sân đình
  torn(band(laneX, (z) => 1.9 + Math.sin(z * 0.4) * 0.14), C.lane);
  ribbon(laneX, 1.05, P2.rgba(C.groundWarm, 0.5), undefined, undefined, 0.2);
  for (const sd of [-1, 1]) {
    ribbon((z) => laneX(z) + sd * 2.05, 0.35, P2.rgba(C.laneEdge, 0.38), undefined, undefined, 0.15);
  }

  // Ao Sen (jade-teal village lotus pond) on the lower-left
  torn(pondPts(1.10), C.pondRim);
  torn(pondPts(1.00), C.pond, 'rgba(248,238,212,0.32)');
  torn(pondPts(0.62), P2.rgba(C.pondDeep, 0.52), 'rgba(0,0,0,0)');
  for (let k = 0; k < 65; k++) {
    const a = gr() * 6.283, r = Math.sqrt(gr()) * 0.85;
    const x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r;
    const l = (0.45 + gr() * 0.75) * ppu;
    g.strokeStyle = P2.rgba(C.ripple, 0.72); g.lineWidth = 0.10 * ppu;
    g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.1 * ppu, X(x) + l / 2, Z(z)); g.stroke();
  }
  // Printed lotus pads & pink lotus blossoms on the pond
  for (let k = 0; k < 14; k++) {
    const a = gr() * 6.283, r = 0.38 + gr() * 0.48;
    const x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r;
    const rr = (0.42 + gr() * 0.26) * ppu;
    g.fillStyle = '#477a4b';
    g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), rr, a, a + 5.65); g.closePath(); g.fill();
    if (k % 2 === 0) {
      g.fillStyle = C.lotusLight;
      g.beginPath(); g.arc(X(x) + rr * 0.25, Z(z) - rr * 0.18, rr * 0.32, 0, 7); g.fill();
      g.fillStyle = C.gold;
      g.beginPath(); g.arc(X(x) + rr * 0.25, Z(z) - rr * 0.18, rr * 0.12, 0, 7); g.fill();
    }
  }

  // Natural bamboo leaf ticks & festival petals in drifts across the ground
  drifts((x, y) => {
    if (gr() < 0.72) {
      g.strokeStyle = P2.rgba(gr() < 0.5 ? '#6d7f4a' : '#94865b', 0.65);
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (gr() - 0.5) * 4, y - 5 - gr() * 4); g.stroke();
    } else {
      g.fillStyle = P2.rgba(gr() < 0.5 ? C.lacquer : C.gold, 0.72);
      g.beginPath(); g.arc(x, y, 2.0, 0, Math.PI * 2); g.fill();
    }
  });
});

// ---- 3. Layered-paper print painters (Northern Vietnamese heritage craft) --------------------------------------------
function paintClayRoof(base = C.roofA, withGoldCrest = false) {
  return (P) => {
    const { box } = P;
    P.gradient(P2.shade(base, 0.15), P2.shade(base, -0.2), 0.1);
    P.felt(0.75);
    P2.scallopTiles(P, box, { color: P2.shade(base, -0.22), rows: 6 });
    P.marks('dab', { color: C.moss, alpha: 0.45, size: 0.085, density: 0.45 });
    // Ridge beam (cream ceramic or ceremonial golden dragon crest)
    P.layer((lg) => {
      lg.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.12, box.w + 0.2, box.h * 0.13);
    }, withGoldCrest ? C.gold : C.cream, { lip: 0.9, shadow: 0.9 });
    if (withGoldCrest) {
      // Ornamental ridge medallion at center of Đình roof
      P.layer((lg) => {
        lg.beginPath();
        lg.arc(box.x0 + box.w * 0.5, box.y1 - box.h * 0.06, box.w * 0.045, 0, Math.PI * 2);
        lg.fill();
      }, C.lacquer, { lip: 0.9, shadow: 0.8 });
    }
    P.innerShade(C.ink, { alpha: 0.34, blurPx: 8 });
  };
}

function paintDinhFront() {
  return (P) => {
    const { box } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(C.timber, 0.08), P2.shade(C.timber, -0.15), 0.1);
    P.felt(0.72);
    // Warm sunlit lacquer interior & wooden bays (5 gian đình cổ)
    for (let i = 0; i < 5; i++) {
      const bx = x0 + w * (0.06 + i * 0.18), bw = w * 0.14;
      const isCenter = i === 2;
      P.layer((lg) => {
        lg.fillRect(bx, y0 + h * 0.05, bw, h * (isCenter ? 0.68 : 0.60));
      }, isCenter ? C.glow : C.wallA, { lip: 0.5, shadow: 0.7 });
      // Red carved lattice bars
      P.layer((lg) => {
        lg.fillRect(bx, y0 + h * 0.32, bw, h * 0.05);
        lg.fillRect(bx + bw * 0.46, y0 + h * 0.05, bw * 0.08, h * 0.60);
      }, C.lacquer, { lip: 0.7, shadow: 0.6 });
    }
    // 6 stout red-lacquered wooden columns (cột lim sơn son)
    P.layer((lg) => {
      lg.fillRect(x0 - 0.1, y0 + h * 0.74, w + 0.2, h * 0.22);
      for (let i = 0; i <= 5; i++) {
        const px = x0 + (w - 0.42) * (i / 5);
        lg.fillRect(px, y0, 0.42, h);
      }
    }, C.lacquer, { lip: 0.9, shadow: 1.0 });
    // Golden ceremonial horizontal plaque ("Hoành phi" sơn son thếp vàng) above center bay
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.33, y0 + h * 0.72, w * 0.34, h * 0.20);
    }, C.gold, { lip: 0.95, shadow: 0.9 });
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.36, y0 + h * 0.75, w * 0.28, h * 0.14);
    }, C.lacquerDark, { lip: 0.5, shadow: 0.4 });
    // Glowing inner sanctuary warmth
    P.glow((gg) => {
      gg.fillStyle = '#ffe088';
      gg.fillRect(x0 + w * 0.42, y0 + h * 0.10, w * 0.16, h * 0.54);
      gg.fillRect(x0 + w * 0.24, y0 + h * 0.14, w * 0.12, h * 0.44);
      gg.fillRect(x0 + w * 0.64, y0 + h * 0.14, w * 0.12, h * 0.44);
    });
    P.innerShade(C.ink, { alpha: 0.36, blurPx: 8 });
  };
}

function paintStonePlinth() {
  return (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.groundWarm, 0.04), P2.shade(C.groundWash, -0.18), 0.15);
    P.felt(0.78);
    P.marks('brick', { color: P2.shade(C.laneEdge, -0.35), alpha: 0.52, size: 0.12 });
    // Central stone staircase band
    P.layer((lg) => {
      const sw = box.w * 0.26, sx = box.x0 + (box.w - sw) * 0.5;
      for (let i = 0; i < 4; i++) {
        lg.fillRect(sx, box.y0 + box.h * (i * 0.24), sw, box.h * 0.19);
      }
    }, C.cream, { lip: 0.9, shadow: 0.85 });
    P.innerShade(C.ink, { alpha: 0.36, blurPx: 7 });
  };
}

function paintVillageHouse(wall = C.wallA, windows = 2) {
  return (P) => {
    const { box } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(wall, 0.12), P2.shade(wall, -0.14), 0.15);
    P.felt(0.75);
    P.layer((lg) => { lg.fillRect(x0 - 0.1, y0, w + 0.2, h * 0.16); }, C.groundWash, { lip: 0.7, shadow: 0.6 });
    // Wooden triple-bay doors (cửa bức bàn)
    const dw = w * 0.38, dh = h * 0.54, dx = x0 + (w - dw) * 0.5;
    P.layer((lg) => { lg.fillRect(dx - 0.12, y0, dw + 0.24, dh + 0.12); }, C.timber, { lip: 0.85, shadow: 0.9 });
    P.layer((lg) => { lg.fillRect(dx, y0 + h * 0.04, dw, dh * 0.92); }, C.glow, { lip: 0.4, shadow: 0.5 });
    P.layer((lg) => {
      lg.fillRect(dx + dw * 0.32, y0, dw * 0.06, dh);
      lg.fillRect(dx + dw * 0.64, y0, dw * 0.06, dh);
    }, C.timber, { lip: 0.6, shadow: 0.5 });
    P.glow((gg) => {
      gg.fillStyle = '#ffe08a';
      gg.fillRect(dx + dw * 0.06, y0 + h * 0.08, dw * 0.88, dh * 0.78);
    });
    if (windows >= 2) {
      for (const frac of [0.14, 0.86]) {
        const ww = w * 0.15, wh = h * 0.26, wx = x0 + w * frac - ww * 0.5, wy = y0 + h * 0.42;
        P.layer((lg) => { lg.fillRect(wx - 0.06, wy - 0.06, ww + 0.12, wh + 0.12); }, C.timber, { lip: 0.8, shadow: 0.8 });
        P.layer((lg) => { lg.fillRect(wx, wy, ww, wh); }, C.glow, { lip: 0.4, shadow: 0.4 });
      }
    }
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 7 });
  };
}

// Cổng Làng (Traditional arched brick village gate with crimson couplets & tile roof)
function makeCongLang() {
  const pts = P2.fromDrawing((g) => {
    // Two sturdy gate pillars + lintel + curved tiered roof
    D.rect(g, -2.55, 0, 1.35, 3.35);
    D.rect(g, 1.20, 0, 1.35, 3.35);
    D.rect(g, -2.65, 2.55, 5.30, 1.05);
    // Flared terracotta gate roof
    D.poly(g, [[-3.25, 3.50], [3.25, 3.50], [2.45, 4.45], [-2.45, 4.45]]);
    D.poly(g, [[-2.15, 4.35], [2.15, 4.35], [1.45, 5.10], [-1.45, 5.10]]);
    D.rect(g, -0.35, 5.00, 0.70, 0.32); // ceramic finial
  }, { w: 6.9, h: 5.5, name: 'congLang' });
  const paint = (P) => {
    const { box } = P;
    const { x0, y0, w, h } = box;
    P.gradient(C.wallC, C.groundWash, 0.15);
    P.felt(0.76);
    P.marks('brick', { color: P2.shade(C.laneEdge, -0.3), alpha: 0.42, size: 0.08 });
    // Terracotta upper roofs
    P.layer((lg) => {
      lg.fillRect(x0 - 0.1, y0 + h * 0.64, w + 0.2, h * 0.38);
    }, C.roofA, { lip: 0.9, shadow: 0.9 });
    P2.scallopTiles(P, { x0, y0: y0 + h * 0.64, x1: x0 + w, y1: y0 + h, w, h: h * 0.36 }, { color: C.roofB, rows: 4 });
    // Crimson couplets (câu đối đỏ) mounted on both gate pillars
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.15, y0 + h * 0.14, w * 0.08, h * 0.42);
      lg.fillRect(x0 + w * 0.77, y0 + h * 0.14, w * 0.08, h * 0.42);
      // Horizontal village name plaque above arch
      lg.fillRect(x0 + w * 0.34, y0 + h * 0.50, w * 0.32, h * 0.12);
    }, C.lacquer, { lip: 0.9, shadow: 0.85 });
    // Golden calligraphic dots on couplets & plaque
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.38, y0 + h * 0.535, w * 0.24, h * 0.05);
      for (let i = 0; i < 4; i++) {
        const cy = y0 + h * (0.20 + i * 0.085);
        lg.fillRect(x0 + w * 0.175, cy, w * 0.03, h * 0.04);
        lg.fillRect(x0 + w * 0.795, cy, w * 0.03, h * 0.04);
      }
    }, C.gold, { lip: 0.8, shadow: 0.4 });
    P.innerShade(C.ink, { alpha: 0.34, blurPx: 7 });
  };
  return [pts, paint];
}

// Ceremonial Vietnamese square festival flag (Cờ hội ngũ sắc)
function makeFestivalFlag(primary = C.flagRed, border = C.flagGold) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.35, 0, 0.70, 0.24);
    D.rect(g, -0.10, 0, 0.20, 4.40);
    // Square serrated festival banner attached cleanly to pole
    D.poly(g, [[0.06, 4.15], [1.65, 3.85], [1.45, 2.35], [0.06, 2.60]]);
  }, { w: 3.6, h: 4.6, name: 'festivalFlag' });
  const paint = (P) => {
    const { box } = P;
    P.fill(C.timberLight);
    P.felt(0.7);
    // Outer golden fringed square banner
    P.layer((lg) => {
      lg.fillRect(box.x0 + box.w * 0.32, box.y0 + box.h * 0.52, box.w * 0.66, box.h * 0.40);
    }, border, { lip: 0.9, shadow: 0.8 });
    // Inner colored square
    P.layer((lg) => {
      lg.fillRect(box.x0 + box.w * 0.40, box.y0 + box.h * 0.58, box.w * 0.48, box.h * 0.28);
    }, primary, { lip: 0.85, shadow: 0.7 });
    // Center emblem dot
    P.layer((lg) => {
      lg.beginPath();
      lg.arc(box.x0 + box.w * 0.64, box.y0 + box.h * 0.72, box.w * 0.09, 0, Math.PI * 2);
      lg.fill();
    }, C.cream, { lip: 0.8, shadow: 0.4 });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 });
  };
  return [pts, paint];
}

// Red paper festival lantern pole (all connected cleanly inside box)
function makeLanternPole(col = C.lacquer) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.34, 0, 0.68, 0.22);
    D.rect(g, -0.10, 0, 0.20, 3.10);
    D.rect(g, -0.10, 2.90, 0.88, 0.16);
    D.rect(g, 0.54, 2.54, 0.14, 0.42);
    D.ell(g, 0.61, 2.28, 0.34, 0.44);
    D.rect(g, 0.53, 1.68, 0.16, 0.24);
  }, { w: 2.3, h: 3.35, name: 'lanternPole' });
  const paint = (P) => {
    const { box } = P;
    P.fill(C.timber);
    P.felt(0.7);
    P.layer((lg) => {
      lg.beginPath();
      lg.ellipse(box.x0 + box.w * 0.72, box.y0 + box.h * 0.74, box.w * 0.26, box.h * 0.15, 0, 0, Math.PI * 2);
      lg.fill();
    }, col, { lip: 0.9, shadow: 0.8 });
    P.layer((lg) => {
      lg.fillRect(box.x0 + box.w * 0.64, box.y0 + box.h * 0.55, box.w * 0.14, box.h * 0.08);
    }, C.gold, { lip: 0.8, shadow: 0.5 });
    P.glow((gg) => {
      gg.fillStyle = col === C.lacquer ? '#ff9658' : '#ffe27c';
      gg.beginPath();
      gg.ellipse(box.x0 + box.w * 0.72, box.y0 + box.h * 0.74, box.w * 0.23, box.h * 0.13, 0, 0, Math.PI * 2);
      gg.fill();
    });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 });
  };
  return [pts, paint];
}

// Massive village banyan tree (Cây đa cổ thụ) & bamboo clumps
const banyanOutline = (w, h) => {
  const pts = [[-w * 0.17, 0], [w * 0.17, 0], [w * 0.14, h * 0.30]];
  const lobes = 7, cy = h * 0.63, rx = w * 0.49, ry = h * 0.36;
  for (let i = 0; i <= 36; i++) {
    const a = -0.32 + (i / 36) * (Math.PI + 0.64);
    const wave = 1 + 0.13 * Math.sin(a * lobes);
    pts.push([Math.cos(a) * rx * wave, cy + Math.sin(a) * ry * wave]);
  }
  pts.push([-w * 0.14, h * 0.30]);
  return P2.roughen(pts, rnd);
};

function paintBanyan(baseLeaf = C.leafMid) {
  return (P) => {
    const { box, r } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(baseLeaf, 0.15), P2.shade(baseLeaf, -0.18), 0.3);
    P.felt(0.75);
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.40, y0 - 0.1, w * 0.20, h * 0.48);
      // Aerial banyan roots
      lg.fillRect(x0 + w * 0.28, y0, w * 0.05, h * 0.44);
      lg.fillRect(x0 + w * 0.67, y0, w * 0.05, h * 0.42);
      P2.fillLimb(lg, x0 + w * 0.5, y0 + h * 0.36, x0 + w * 0.34, y0 + h * 0.54, x0 + w * 0.20, y0 + h * 0.64, w * 0.09, w * 0.03);
      P2.fillLimb(lg, x0 + w * 0.5, y0 + h * 0.38, x0 + w * 0.66, y0 + h * 0.55, x0 + w * 0.80, y0 + h * 0.65, w * 0.09, w * 0.03);
    }, C.timber, { lip: 0.75, shadow: 0.9 });
    P.layer((lg) => {
      for (let i = 0; i < 15; i++) {
        const lx = x0 + w * (0.12 + r() * 0.76), ly = y0 + h * (0.44 + r() * 0.46);
        P2.fillLeaf(lg, lx, ly, w * (0.16 + r() * 0.1), r() * Math.PI * 2, 0.46);
      }
    }, P2.shade(baseLeaf, -0.24), { lip: 0.65, shadow: 0.85 });
    P.layer((lg) => {
      for (let i = 0; i < 14; i++) {
        const lx = x0 + w * (0.14 + r() * 0.72), ly = y0 + h * (0.50 + r() * 0.44);
        P2.fillLeaf(lg, lx, ly, w * (0.15 + r() * 0.09), r() * Math.PI * 2, 0.48);
      }
    }, P2.shade(baseLeaf, 0.24), { lip: 1.0, shadow: 0.85 });
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 8 });
  };
}

// Bamboo clump & hibiscus/lotus foliage mounds
const moundPts = (w, h, lobes = 7) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth: 0.2 }), rnd);
function paintFoliageMound(col = C.leafDark, accent = C.lotus) {
  return (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.18), 0.25);
    P.felt(0.7);
    P.layer((lg) => {
      for (let i = 0; i < 11; i++) {
        P2.fillLeaf(lg, box.x0 + box.w * (0.12 + r() * 0.76), box.y0 + box.h * (0.2 + r() * 0.68), box.w * 0.16, r() * Math.PI, 0.45);
      }
    }, P2.shade(col, 0.22), { lip: 0.85, shadow: 0.7 });
    if (accent) {
      P.layer((lg) => {
        for (let i = 0; i < 8; i++) {
          lg.beginPath();
          lg.arc(box.x0 + box.w * (0.16 + r() * 0.68), box.y0 + box.h * (0.3 + r() * 0.56), box.w * 0.055, 0, Math.PI * 2);
          lg.fill();
        }
      }, accent, { lip: 0.95, shadow: 0.7 });
    }
    P.innerShade(C.ink, { alpha: 0.30, blurPx: 6 });
  };
}

// Standing paper lotus flower on Ao Sen
function makeLotusBlossom() {
  const pts = P2.fromDrawing((g) => {
    D.poly(g, [[-0.52, 0], [0.52, 0], [0.68, 0.42], [0.30, 0.62], [0, 0.82], [-0.30, 0.62], [-0.68, 0.42]]);
  }, { w: 1.6, h: 1.0, name: 'lotus' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(C.lotusLight, C.lotus, 0.1);
    P.layer((lg) => {
      lg.beginPath(); lg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.48, box.w * 0.16, 0, Math.PI * 2); lg.fill();
    }, C.gold, { lip: 0.9, shadow: 0.5 });
  };
  return [pts, paint];
}

// Wooden village well (giếng làng)
function makeVillageWell() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.82, 0, 1.64, 0.78);
    D.rect(g, -0.72, 0.68, 0.16, 1.05);
    D.rect(g, 0.56, 0.68, 0.16, 1.05);
    D.poly(g, [[-1.02, 1.62], [0, 2.22], [1.02, 1.62]]);
  }, { w: 2.3, h: 2.4, name: 'well' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(C.groundWarm, C.groundWash, 0.2);
    P.marks('brick', { color: P2.shade(C.laneEdge, -0.35), alpha: 0.5, size: 0.11 });
    P.layer((lg) => { lg.fillRect(box.x0 - 0.1, box.y0 + box.h * 0.66, box.w + 0.2, box.h * 0.36); }, C.roofA, { lip: 0.9, shadow: 0.85 });
    P2.scallopTiles(P, { x0: box.x0, y0: box.y0 + box.h * 0.66, x1: box.x1, y1: box.y1, w: box.w, h: box.h * 0.34 }, { color: C.roofB, rows: 3 });
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 5 });
  };
  return [pts, paint];
}

// ---- 4. Build the Làng Việt Cổ world & collect staged cue groups -----------------------------------------------------
const STAGES = { pond: [], dinh: [], gate: [], flags: [], houses: [], trees: [] };
const LIFE_ANCHORS = { floaters: [], smoke: [] };
const keepOut = [];
const mark = (x, z, r) => keepOut.push([x, z, r]);
const laneDist = (x, z) => {
  let d = 1e9;
  for (let s = -3; s <= 3; s += 0.4) d = Math.min(d, Math.hypot(x - laneX(z + s), s));
  return d;
};
const inYard = (x, z) => x > -9.2 && x < 9.4 && z > -9.8 && z < 2.8;
const free = (x, z, m = 0) => !inPond(x, z, 1.08) && !inYard(x, z) && laneDist(x, z) > 2.2 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

function buildWorld() {
  // 4A. HERO LANDMARK: Đình Làng Việt Cổ (stone plinth platform + grand lacquered boxFold hall)
  const dinhW = 11.4, dinhD = 4.6, plinthH = 1.15;
  const plinth = platform({
    w: dinhW + 1.4, d: dinhD + 1.2, h: plinthH, paper: H.paper, seed: 101,
    paints: {
      face: paintStonePlinth(),
      deck: (P) => { P.fill(C.yard); P.marks('brick', { color: C.yardDeep, alpha: 0.45, size: 0.09 }); },
      support: paintStonePlinth(),
    },
    print: H.cardOpts(DINH.x, DINH.z),
  });
  const plinthHnd = H.popup(null, null, { node: plinth, height: plinthH, x: DINH.x, z: DINH.z, yaw: 0.04, level: true });
  STAGES.dinh.push(plinthHnd);

  const hall = boxFold({
    w: dinhW, d: dinhD, wallH: 3.15, roofH: 3.1, overhang: 0.55,
    paper: H.paper, seed: 107,
    paints: { front: paintDinhFront(), gable: paintVillageHouse(C.wallA, 1), roof: paintClayRoof(C.roofA, true) },
    print: H.cardOpts(DINH.x, DINH.z),
  });
  const hallHnd = H.popup(null, null, {
    node: hall, height: 6.25, parent: plinth.userData.deck,
    x: 0, z: -0.45, order: plinthHnd.order + 0.35,
  });
  H.glowing(hallHnd.group);
  STAGES.dinh.push(hallHnd);
  H.lamp(DINH.x, 3.6, DINH.z + 2.8, 1.1, 16);
  H.lamp(DINH.x - 4.5, 2.8, DINH.z + 2.2, 0.75, 12);
  H.lamp(DINH.x + 4.5, 2.8, DINH.z + 2.2, 0.75, 12);
  LIFE_ANCHORS.smoke.push([DINH.x, 7.6, DINH.z]);
  mark(DINH.x, DINH.z, 7.8);

  // 4B. Cổng Làng (Arched village gate on the lane entering the courtyard)
  {
    const gz = 4.6, gx = laneX(gz);
    const [pts, paint] = makeCongLang();
    const h = H.popup(pts, paint, { x: gx, z: gz, yaw: -0.22, scale: 1.08 });
    STAGES.gate.push(h);
    H.lamp(gx, 3.4, gz + 1.2, 0.7, 11);
    mark(gx, gz, 4.4);
  }

  // 4C. Iconic Giant Cây Đa cổ thụ (Village Banyan) shading the left side of Đình & Ao Sen
  {
    const bx = -10.8, bz = -4.2;
    const h = H.popup(banyanOutline(9.6, 10.6), paintBanyan(C.leafDark), { x: bx, z: bz, cross: true, sway: 0.5 });
    STAGES.gate.push(h);
    mark(bx, bz, 5.2);
  }
  // Village brick well right beside Cây Đa
  {
    const [pts, paint] = makeVillageWell();
    const h = H.popup(pts, paint, { x: -7.6, z: -1.8, yaw: 0.25, scale: 1.1 });
    STAGES.flags.push(h);
    mark(-7.6, -1.8, 2.0);
  }

  // 4D. Cờ Hội ngũ sắc (Festival flags) & Red Lantern Poles framing the Bát Tràng sân đình
  const flagSpecs = [
    [-7.6, -7.8, C.flagRed, C.flagGold, 0.15],
    [8.0,  -7.8, C.flagTeal, C.flagGold, -0.18],
    [-7.2, 0.8,  C.flagIndigo, C.flagGold, 0.22],
    [8.2,  0.6,  C.flagRed, C.flagGold, -0.2],
  ];
  for (const [fx, fz, col, bor, yaw] of flagSpecs) {
    const [pts, paint] = makeFestivalFlag(col, bor);
    const h = H.popup(pts, paint, { x: fx, z: fz, yaw, scale: 1.05, sway: 0.8 });
    STAGES.flags.push(h);
  }

  const lanternSpecs = [
    [-5.2, 1.4, C.lacquer, 0.15],
    [1.6,  1.6, C.gold, -0.1],
    [7.2,  -2.5, C.lacquer, Math.PI],
    [-8.2, -2.5, C.gold, 0],
    [laneX(8.6) - 2.3, 8.6, C.lacquer, 0.2],
    [laneX(8.6) + 2.3, 8.6, C.gold, Math.PI - 0.2],
  ];
  for (const [lx, lz, col, yaw] of lanternSpecs) {
    const [pts, paint] = makeLanternPole(col);
    const h = H.popup(pts, paint, { x: lx, z: lz, yaw, scale: 1.05 });
    H.glowing(h.group);
    STAGES.flags.push(h);
    H.lamp(lx, 2.8, lz + 0.5, 0.45, 8);
  }

  // 4E. Standing paper lotus blossoms floating on Ao Sen
  const lotusCoords = [[-9.6, 2.2], [-6.2, 1.8], [-8.8, 4.8], [-5.4, 4.6], [-7.4, 3.2], [-10.8, 4.0]];
  for (const [lx, lz] of lotusCoords) {
    const [pts, paint] = makeLotusBlossom();
    const h = H.popup(pts, paint, { x: lx, z: lz, yaw: (rnd() - 0.5) * 0.5, scale: 0.9 + rnd() * 0.35, sway: 0.35 });
    STAGES.pond.push(h);
    LIFE_ANCHORS.floaters.push([h, 0.22]);
  }

  // 4F. Traditional Nhà Ba Gian (Northern Vietnamese tile-roofed houses) around the village & far rows
  const houses = [
    { x: 13.6, z: -7.5,  w: 5.8, d: 4.0, wallH: 3.1, roofH: 2.2, wall: C.wallA, roof: C.roofB, yaw: -0.28, seed: 201 },
    { x: 14.2, z: 1.0,   w: 5.2, d: 3.8, wallH: 2.9, roofH: 2.0, wall: C.wallB, roof: C.roofA, yaw: -0.34, seed: 211 },
    { x: -15.5, z: -10.5, w: 5.6, d: 4.0, wallH: 3.0, roofH: 2.1, wall: C.wallC, roof: C.roofC, yaw: 0.26, seed: 221 },
    { x: -10.2, z: -17.5, w: 6.0, d: 4.2, wallH: 3.2, roofH: 2.2, wall: C.wallA, roof: C.roofA, yaw: 0.16, seed: 231 },
    { x: 6.2,   z: -18.5, w: 6.2, d: 4.2, wallH: 3.3, roofH: 2.3, wall: C.wallB, roof: C.roofB, yaw: -0.14, seed: 241 },
    { x: -1.8,  z: -24.5, w: 5.8, d: 4.0, wallH: 3.1, roofH: 2.1, wall: C.wallC, roof: C.roofA, yaw: 0.08, seed: 251 },
    { x: 14.5,  z: -22.0, w: 5.4, d: 3.9, wallH: 3.0, roofH: 2.0, wall: C.wallA, roof: C.roofC, yaw: -0.2, seed: 261 },
  ];
  for (const hs of houses) {
    const node = boxFold({
      w: hs.w, d: hs.d, wallH: hs.wallH, roofH: hs.roofH, overhang: 0.3,
      paper: H.paper, seed: hs.seed,
      paints: { front: paintVillageHouse(hs.wall, 2), gable: paintVillageHouse(P2.shade(hs.wall, -0.06), 0), roof: paintClayRoof(hs.roof) },
      print: H.cardOpts(hs.x, hs.z),
    });
    const h = H.popup(null, null, { node, height: hs.wallH + hs.roofH, x: hs.x, z: hs.z, yaw: hs.yaw });
    H.glowing(h.group);
    STAGES.houses.push(h);
    mark(hs.x, hs.z, Math.max(hs.w, hs.d) * 0.78);
  }

  // Hexagonal water pavilion (Thủy Đình) at the far corner of Ao Sen
  {
    const px = -14.8, pz = 2.6;
    const hex = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * Math.PI * 2) * 2.2, Math.sin((i / 6) * Math.PI * 2) * 2.2]);
    const pav = prismFold(hex, {
      h: 2.6, roof: 'pyramid', roofH: 2.1, center: true, paper: H.paper, seed: 299,
      paints: { wall: paintDinhFront(), roof: paintClayRoof(C.roofC) },
      print: H.cardOpts(px, pz),
    });
    const h = H.popup(null, null, { node: pav, height: 4.7, x: px, z: pz, yaw: 0.25 });
    H.glowing(h.group);
    STAGES.houses.push(h);
    mark(px, pz, 3.6);
  }

  // 4G. Dense bamboo groves, banyan trees & hibiscus/lotus hedges across the village
  function bushStack(x, z, scale = 1, yaw = 0, accent = C.lotus) {
    const w = between(3.6, 5.0), col = pick([C.leafDark, C.leafMid, C.bamboo]);
    const node = layeredCard([
      { pts: moundPts(w, w * 0.46, 7), paint: paintFoliageMound(P2.shade(col, -0.08), accent) },
      { pts: moundPts(w * 0.72, w * 0.34, 5), paint: paintFoliageMound(P2.shade(col, 0.10), accent), z: 0.35 },
    ], H.cardOpts(x, z, scale));
    const h = H.popup(null, null, { node, height: w * 0.46, x, z, yaw, scale, sway: 0.55 });
    STAGES.trees.push(h);
  }

  const placed = [];
  for (let gz = -36; gz <= 16; gz += 3.9) {
    for (let gx = -30; gx <= 30; gx += 3.9) {
      const seed = (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ 1915) >>> 0;
      rnd = P2.rng(seed);
      const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4;
      if (!free(x, z, 1.2) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.5)) continue;
      // Keep an open viewing corridor directly in front of Đình Làng & Cổng Làng
      if (z > 2 && z < 13 && Math.abs(x - 1.5) < 7.2) continue;
      placed.push([x, z]);
      if (rnd() < 0.48) {
        const th = between(6.8, 9.2), tw = th * between(0.78, 0.9);
        const h = H.popup(banyanOutline(tw, th), paintBanyan(pick([C.leafDark, C.leafMid, C.bamboo])), { x, z, cross: true, sway: 0.6 });
        STAGES.trees.push(h);
      } else {
        bushStack(x, z, 0.85 + rnd() * 0.45, (rnd() - 0.5) * 0.6, rnd() < 0.45 ? C.lotus : null);
      }
    }
  }

  // Big blurred foreground bamboo & blossom cards along the bottom edge
  rnd = P2.rng(2026);
  for (const [sx, dz, sc, kind] of [[-0.92, 4.8, 1.75, 'tree'], [-0.30, 6.2, 1.45, 'bush'], [0.95, 5.2, 1.8, 'tree']]) {
    const p = H.groundAt(sx, -1);
    if (!p) continue;
    const x = p.x, z = p.z + dz;
    if (kind === 'tree') {
      const h = H.popup(banyanOutline(7.0, 8.4), paintBanyan(C.leafDark), { x, z, cross: true, scale: sc, sway: 0.4 });
      STAGES.trees.push(h);
    } else {
      bushStack(x, z, sc, (rnd() - 0.5) * 0.4, C.lotus);
    }
  }
}

buildWorld();

// ---- 5. Living paper world (petals, swallows, temple incense smoke, sunlit motes, bobbing lotus) ---------------------
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 1915, wind: [0.85, 0.4] });
  life.fallers({ count: 32, cut: 'leaf', colors: [C.lotusLight, C.gold, C.bamboo], size: [0.16, 0.24], fall: [0.45, 0.8], land: 8 });
  life.motes({ count: 26, colors: ['#ffe28a', '#f7cf78', '#fff2c4'], cut: 'disc', size: [0.05, 0.085], speed: [0.22, 0.45], height: [0.3, 2.2], rise: 0.16, glow: 1.35, day: 0.45, night: 0.9 });
  life.flock({ size: 4, every: 11, cross: 6.5, height: 3.0, colors: ['#f8f0dc', '#e5d8be'] });
  life.puffs({ at: LIFE_ANCHORS.smoke, perEmitter: 3, life: 4.0, rise: 0.45, size: [0.18, 0.38], colors: ['#f8f0dc', '#e8dcc4'] });
  for (const [h, roam] of LIFE_ANCHORS.floaters) life.critter(h.group, { behaviour: 'float', roam });
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 6. 6.60s Hook Choreography (synced to viet-nam-phong-tuc/ep-01-jmr6 Beat 0: t = 0.00..6.60 s) -------------------
const DURATION = 6.60;
const glide = glideSchedule({ duration: DURATION, fps: 30, holdStart: 0.20, easeIn: 1.35, easeOut: 1.25, holdEnd: 0.25 });
const evalCam = (t) => {
  const u = glide(t);
  const tgt = [0.4 - u * 0.7, 2.2 + u * 0.45, -1.8 - u * 1.4];
  const azim = -0.22 + u * 0.42;
  const pitchDeg = 46.5 - u * 4.5;
  const dist = 51.0 - u * 7.5;
  return {
    tgt, yaw: azim, dist, pitchDeg,
    pos: polarCameraPos({ target: tgt, azim, pitchDeg, dist, time: t, drift: 0.035 }),
  };
};
const camCheck = checkContinuity(evalCam, { duration: DURATION, fps: 30 });
if (!camCheck.ok) console.warn('camera continuity issues:', camCheck.issues);

H.setCameraController((t, dt, ctx) => {
  const c = evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(DINH.x, 2.8, DINH.z + 1.2);
  ctx.fitShadow(ctx.lights, ctx.target);
  const warmK = H.THREE.MathUtils.smoothstep(t, 1.4, 5.5);
  H.mixMood('heritageDay', 'heritageGold', warmK);
});

// Rapid lively pop-up reveal so Beat 0 Hook hooks viewers within 1.5 seconds!
H.cue(0.10, () => STAGES.pond.forEach((h, i) => H.fold(h, true, i * 0.04)));
H.cue(0.28, () => STAGES.gate.forEach((h, i) => H.fold(h, true, i * 0.14)));
H.cue(0.55, () => STAGES.dinh.forEach((h, i) => H.fold(h, true, i * 0.18)));
H.cue(0.92, () => STAGES.flags.forEach((h, i) => H.fold(h, true, i * 0.045)));
H.cue(1.15, () => STAGES.houses.forEach((h, i) => H.fold(h, true, i * 0.065)));
H.cue(1.45, () => STAGES.trees.forEach((h, i) => H.fold(h, true, Math.min(0.65, i * 0.018))));

// NOTE: No H.setMusicRenderer() here on purpose — capture.py --audio exports pure paper foley only,
// so Book Studio's own background music + VieNeu Trúc Ly voiceover lead cleanly with zero musical clash!
H.start();
