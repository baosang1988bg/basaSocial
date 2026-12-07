/**
 * BRIEF      Phố cổ Hội An lúc hoàng hôn chuyển sang chạng vạng lên đèn — 7s 9:16 Reel pop-up hook cho BaSaSocial
 *            (Sử Việt 30s / Book Studio văn hoá). Không dùng API vẽ ảnh; 100% giấy cắt dán procedural.
 * SUBJECT    Chùa Cầu (cầu mái ngói cong) bắc qua khúc sông Hoài uốn lượn, hai bên bờ là dãy nhà ống tường vàng
 *            nghệ Hội An, mái ngói âm dương phủ rêu, cửa gỗ nâu sẫm, đèn lồng đỏ-vàng thắp sáng, thuyền gỗ thả hoa
 *            đăng, bụi hoa giấy tím hồng và khóm tre / bàng ven bờ.
 * STOCK      Matte warm cream cardstock (#f6eedc), low-amplitude fibre.
 * PALETTE    ground #dcc9a3 / #cbb58b; canal #2a6d74 / #1e4f58 / quay #e8d8b6; wall #e3b448 / #d89b38 / #edd290;
 *            roof #9c432b / #7b3322 / moss #68663d; timber #4d2c1b; lacquer #b83226; lanternGlow #f7c752;
 *            foliage #3d6b47 / #5b854d / bougainvillea #c63b5c; ink #321d12; leak golden #8c4d2e -> dusk #4d3b75.
 * LIGHT      Starts in warm golden hour, eases into lantern-lit dusk (t = 2.0..5.6 s) via H.mixMood; warm practical
 *            lamps at Chùa Cầu, lantern posts and waterfront porches.
 * LENS       fov 26, pitch 46 -> 41 deg, macro tilt-shift sharp band centred on Chùa Cầu & waterfront houses, big
 *            blurred tropical trees & lantern eaves framing the bottom edge.
 * FORMAT     1080x1920 (9:16 Reel / TikTok / Shorts), 30 fps, 7.0 s; authored for 16:9 with subject [0, -3] lifted
 *            into the universal safe zone above lower-third captions.
 * GROUND     Continuous aged stone-paved quay sheet with curved Hoài River canal, stone embankment borders, water
 *            ripples, cobble paving bands, moss specks and fallen bougainvillea petals.
 * LAYOUT     S-curved Hoài River canal running diagonally from top-left to bottom-right; Chùa Cầu spans the focal
 *            crossing; staggered clusters of Hoi An ochre merchant houses on both banks; lantern poles along the quay;
 *            sampan boats + glowing flower lanterns on the water; dense bamboo/banyan & bougainvillea fill out to far rows.
 * MOTION     autoOpen: false; flat print 0..0.35 s -> staggered hinge pop-up (boats & quay -> Chùa Cầu -> merchant
 *            houses -> trees & lantern poles, 0.35..2.3 s) -> smooth crane-orbit camera sweep (0.4..7.0 s) + dusk glow.
 * LIFE       Floating sampans & glowing hoa đăng on the river, falling bougainvillea petals, warm golden dusk fireflies
 *            / embers over the canal, gliding paper swallows, soft incense smoke from Chùa Cầu shrine.
 * TYPES      boxFold (Hoi An houses + Chùa Cầu pavilion), platform (stone quays & arched bridge deck), crossCard
 *            (banyan & bamboo trees), layeredCard (bougainvillea & canal reeds), makeCard (sampans, lantern poles,
 *            paper hoa đăng, merchant stalls).
 * SOUND      Procedural warm paper flaps logged per H.fold + Vietnamese D-major pentatonic felt-piano score with harp
 *            flourish & warm arrival bell as lanterns illuminate.
 * BANNED     No sky/horizon/table edge, no gloss, no grey shadows, no stamped clones, no countryside colors/assets.
 * QA         Capture 9:16 stills at time=0.2, 1.4, 3.6, 6.2 (+ --safe all check), measure.py, then 7s 30fps MP4 with --audio.
 */
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, prismFold, layeredCard, platform, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { glideSchedule, polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { FLAP_PRESETS } from 'papercraft/lib/paper-sound.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. Palette (Hội An heritage: ochre walls, terracotta-moss tiles, jade Hoài canal, cinnabar lacquer, bougainvillea)
const C = {
  ground: '#dcc9a3', stoneWash: '#cbb58b', stoneWarm: '#e6d7b6', cobble: '#b89f78',
  quay: '#efe0bf', quayEdge: '#8a6f4d',
  canal: '#2a6d74', canalDeep: '#1d4f57', ripple: '#f4e4bd', rippleGold: '#f7ca62',
  wallA: '#e4b54a', wallB: '#d89f3b', wallC: '#ecd088', plasterDark: '#b88635',
  roofA: '#9d432b', roofB: '#7d3422', roofC: '#ad5234', moss: '#686b3e',
  timber: '#4f2d1c', timberLight: '#7a492d',
  lacquer: '#b93226', lacquerDark: '#7f1f18',
  gold: '#e8b648', glow: '#f2c468', cream: '#f5ead2',
  leafDark: '#365e41', leafMid: '#4c7a4d', leafBamboo: '#668f4e',
  boug: '#c73c5d', bougLight: '#e36b88',
  lanternRed: '#cf3428', lanternGold: '#f2b83a', lanternSilk: '#f2784b',
  ink: '#321d12',
};

// S-curved Hoài River canal running diagonally through the scene
const canalX = (z) => -2.2 - z * 0.42 + Math.sin(z * 0.14 + 0.4) * 3.4 + Math.sin(z * 0.25 - 0.9) * 1.8;
const canalHalfW = (z) => 4.2 + Math.sin(z * 0.18 + 1.1) * 0.45;
const BRIDGE_Z = -3.5;
const BRIDGE_X = canalX(BRIDGE_Z);

// Custom Hội An golden -> lantern dusk moods (tinted to Hoi An jade-amber-plum, never countryside pink)
const HOIAN_MOODS = {
  ...MOODS,
  golden: {
    key: '#ffca88', ki: 3.15, dir: [-0.82, 0.56, 0.48],
    fill: '#b8bed6', fi: 0.85,
    sky: '#ffe4c2', skyG: '#8c7662', si: 0.45,
    leak: '#8c4d2e', glow: 0.22, lamp: 1.0,
    post: { exposure: 0.85, tint: [1.01, 0.99, 0.97], saturation: 0.95, haze: '#dfc092', hazeStart: 28, hazeEnd: 92, hazeAmount: 0.32 },
  },
  dusk: {
    key: '#ffae78', ki: 2.55, dir: [-0.88, 0.40, 0.46],
    fill: '#6c68a6', fi: 1.25,
    sky: '#8880ba', skyG: '#4c4166', si: 0.95,
    leak: '#4d3b75', wrap: 0.36, glow: 0.92, lamp: 4.8,
    post: {
      exposure: 0.90, tint: [1.01, 0.97, 0.99], saturation: 0.94,
      haze: '#987c9c', hazeStart: 22, hazeEnd: 78, hazeAmount: 0.46,
      vignette: 0.14, vignetteColor: '#19132c', shadowTint: '#201e4a', shadowLift: 0.025,
    },
  },
};

const H = createHarness({
  ground: C.ground,
  stock: '#f6eedc',
  bounds: { x0: -58, x1: 58, z0: -60, z1: 38 },
  view: { pitch: 46, dist: 56, target: [BRIDGE_X, 2.2, BRIDGE_Z - 1.5], closer: 1.28, subjectY: 0.14 },
  subject: [BRIDGE_X, BRIDGE_Z - 1.5],
  moods: HOIAN_MOODS,
  mood: 'golden',
  autoOpen: false,
  roam: true,
  crossTurn: 38,
  flapVoicing: FLAP_PRESETS.warm,
});

const { flags } = H;
const D = P2.draw2;
let rnd = P2.rng(808);
const between = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// ---- 2. Printed ground: aged stone quays, cobble lanes, torn-edge Hoài River canal & lantern reflections -------------
H.printGround(({ g, ppu, X, Z, rnd: gr, washes, torn, band, ribbon, drifts }) => {
  washes([C.stoneWash, C.stoneWash, C.stoneWarm, C.ground, C.stoneWarm]);

  // Subtle paved town courtyards along both embankments (torn paper stone strips)
  for (const side of [-1, 1]) {
    const laneX = (z) => canalX(z) + side * (canalHalfW(z) + 2.4);
    torn(band(laneX, () => 1.85), C.quay, 'rgba(255,246,225,0.35)');
    ribbon(laneX, 1.2, P2.rgba(C.stoneWarm, 0.5), undefined, undefined, 0.18);
    // Stone slab joints along the waterfront promenade
    g.save();
    g.strokeStyle = P2.rgba(C.quayEdge, 0.34);
    g.lineWidth = 0.08 * ppu;
    for (let z = H.bounds.z0 + 1; z < H.bounds.z1 - 1; z += 1.35) {
      const cx = laneX(z);
      g.beginPath();
      g.moveTo(X(cx - 1.4), Z(z));
      g.lineTo(X(cx + 1.4), Z(z + (gr() - 0.5) * 0.25));
      g.stroke();
    }
    g.restore();
  }

  // Hoài River canal: stone embankment edge -> jade-teal water -> deeper channel -> warm ripples
  torn(band(canalX, (z) => canalHalfW(z) + 0.65), C.quayEdge);
  torn(band(canalX, (z) => canalHalfW(z) + 0.35), C.quay);
  torn(band(canalX, (z) => canalHalfW(z)), C.canal, 'rgba(246,232,196,0.32)');
  ribbon(canalX, 4.4, P2.rgba(C.canalDeep, 0.62), undefined, undefined, 0.45);

  // Ripples & warm lantern-shimmer strokes on the water
  for (let k = 0, n = Math.round(3.6 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {
    const z = H.bounds.z0 + gr() * (H.bounds.z1 - H.bounds.z0);
    const hw = canalHalfW(z) - 0.7;
    const x = canalX(z) + (gr() - 0.5) * hw * 1.7;
    const len = (0.55 + gr() * 1.25) * ppu;
    const warm = Math.abs(z - BRIDGE_Z) < 18 && gr() < 0.38;
    g.strokeStyle = warm ? P2.rgba(C.rippleGold, 0.78) : (k % 3 ? P2.rgba(C.ripple, 0.75) : P2.rgba(C.canalDeep, 0.65));
    g.lineWidth = (warm ? 0.13 : 0.1) * ppu;
    g.beginPath();
    g.moveTo(X(x) - len / 2, Z(z));
    g.quadraticCurveTo(X(x), Z(z) - 0.12 * ppu, X(x) + len / 2, Z(z));
    g.stroke();
  }

  // Moss specks & fallen bougainvillea petals in natural drifts on the stone banks
  drifts((x, y) => {
    if (gr() < 0.72) {
      g.fillStyle = P2.rgba(gr() < 0.5 ? C.moss : C.cobble, 0.55);
      g.beginPath();
      g.ellipse(x, y, 2.2 + gr() * 2.5, 1.4 + gr() * 1.6, gr() * 3, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = P2.rgba(gr() < 0.6 ? C.boug : C.bougLight, 0.78);
      for (let q = 0; q < 4; q++) {
        const a = q * 1.57 + gr();
        g.beginPath();
        g.arc(x + Math.cos(a) * 2.1, y + Math.sin(a) * 2.1, 1.4, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
});

// ---- 3. Layered-paper print painters (designed specifically for Hội An) ----------------------------------------------
function paintOchreWall({ wall = C.wallA, timber = C.timber, windows = 2, hasDoor = true, shutters = true } = {}) {
  return (P) => {
    const { box, g } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(wall, 0.12), P2.shade(wall, -0.14), 0.15);
    P.felt(0.75);
    // Aged stone plinth along base
    P.layer((lg) => {
      lg.fillRect(x0 - 0.1, y0 - 0.05, w + 0.2, h * 0.14);
    }, C.stoneWash, { lip: 0.8, shadow: 0.7 });
    // Lime plaster weathering & subtle horizontal timber cornice
    P.marks('dab', { color: P2.shade(wall, -0.28), alpha: 0.25, size: 0.09, density: 0.55 });
    P.layer((lg) => {
      lg.fillRect(x0 - 0.1, y0 + h * 0.52, w + 0.2, h * 0.075);
      lg.fillRect(x0 - 0.1, y0 + h * 0.90, w + 0.2, h * 0.09);
    }, timber, { lip: 0.85, shadow: 1.0 });

    // Ground-floor wooden shop door / colonnade
    if (hasDoor) {
      const dw = w * 0.32, dh = h * 0.42, dx = x0 + (w - dw) * 0.5;
      P.layer((lg) => {
        lg.fillRect(dx - w * 0.04, y0, dw + w * 0.08, dh + h * 0.05);
      }, timber, { lip: 0.9, shadow: 1.0 });
      P.layer((lg) => {
        lg.fillRect(dx, y0 + h * 0.02, dw, dh);
      }, C.glow, { lip: 0.5, shadow: 0.6 });
      // Wooden mullion bars over warm interior glow
      P.layer((lg) => {
        lg.fillRect(dx + dw * 0.46, y0, dw * 0.08, dh + h * 0.03);
        lg.fillRect(dx, y0 + dh * 0.52, dw, h * 0.045);
      }, timber, { lip: 0.6, shadow: 0.5 });
      P.glow((gg) => {
        gg.fillStyle = '#ffe599';
        gg.fillRect(dx + dw * 0.06, y0 + h * 0.05, dw * 0.36, dh * 0.86);
        gg.fillRect(dx + dw * 0.58, y0 + h * 0.05, dw * 0.36, dh * 0.86);
      });
    }

    // Upper-floor shuttered windows with warm glowing panes
    const wy = y0 + h * 0.63, wh = h * 0.22, ww = Math.min(w * 0.22, h * 0.24);
    for (let i = 0; i < windows; i++) {
      const wx = x0 + w * ((i + 1) / (windows + 1)) - ww * 0.5;
      if (shutters) {
        P.layer((lg) => {
          lg.fillRect(wx - ww * 0.34, wy, ww * 0.28, wh);
          lg.fillRect(wx + ww * 1.06, wy, ww * 0.28, wh);
        }, P2.shade(C.leafDark, -0.05), { lip: 0.8, shadow: 0.9 });
      }
      P.layer((lg) => {
        lg.fillRect(wx - ww * 0.08, wy - wh * 0.08, ww * 1.16, wh * 1.16);
      }, timber, { lip: 0.8, shadow: 0.9 });
      P.layer((lg) => {
        lg.fillRect(wx, wy, ww, wh);
      }, C.glow, { lip: 0.4, shadow: 0.5 });
      P.glow((gg) => {
        gg.fillStyle = '#ffdf88';
        gg.fillRect(wx + ww * 0.08, wy + wh * 0.08, ww * 0.84, wh * 0.84);
      });
    }

    // Hanging red/gold shop lantern motif under the eave
    P.layer((lg) => {
      const lx = x0 + w * 0.2, ly = y0 + h * 0.45, lr = Math.min(w, h) * 0.085;
      lg.beginPath(); lg.ellipse(lx, ly, lr * 0.85, lr, 0, 0, Math.PI * 2); lg.fill();
      const lx2 = x0 + w * 0.8;
      lg.beginPath(); lg.ellipse(lx2, ly, lr * 0.85, lr, 0, 0, Math.PI * 2); lg.fill();
    }, C.lanternRed, { lip: 0.9, shadow: 0.8 });
    P.glow((gg) => {
      const ly = y0 + h * 0.45, lr = Math.min(w, h) * 0.075;
      gg.fillStyle = '#ff9955';
      gg.beginPath(); gg.arc(x0 + w * 0.2, ly, lr, 0, Math.PI * 2); gg.fill();
      gg.beginPath(); gg.arc(x0 + w * 0.8, ly, lr, 0, Math.PI * 2); gg.fill();
    });

    P.innerShade(C.ink, { alpha: 0.34, blurPx: 8 });
  };
}

function paintClayRoof(base = C.roofA) {
  return (P) => {
    const { box } = P;
    P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.2), 0.1);
    P.felt(0.75);
    P2.scallopTiles(P, box, { color: P2.shade(base, -0.22), rows: 6 });
    // Aged green moss patches near ridge & eaves
    P.marks('dab', { color: C.moss, alpha: 0.5, size: 0.085, density: 0.5 });
    // Pale ceramic ridge trim band
    P.layer((lg) => {
      lg.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.11, box.w + 0.2, box.h * 0.12);
    }, C.cream, { lip: 0.8, shadow: 0.9 });
    P.innerShade(C.ink, { alpha: 0.35, blurPx: 8 });
  };
}

function paintBridgeFacade() {
  return (P) => {
    const { box } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(C.lacquer, 0.08), P2.shade(C.lacquerDark, -0.08), 0.1);
    P.felt(0.72);
    // Dark carved ironwood timber pillars + base beam
    P.layer((lg) => {
      lg.fillRect(x0 - 0.1, y0, w + 0.2, h * 0.22);
      lg.fillRect(x0 - 0.1, y0 + h * 0.82, w + 0.2, h * 0.16);
      for (let i = 0; i <= 5; i++) {
        const px = x0 + (w - 0.35) * (i / 5);
        lg.fillRect(px, y0, 0.34, h);
      }
    }, C.timber, { lip: 0.9, shadow: 1.0 });
    // Central gold-bordered nameplate ("Lai Viễn Kiều" golden plaque motif, abstract paper seal)
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.36, y0 + h * 0.62, w * 0.28, h * 0.22);
    }, C.gold, { lip: 0.9, shadow: 0.9 });
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.39, y0 + h * 0.65, w * 0.22, h * 0.16);
    }, C.lacquerDark, { lip: 0.5, shadow: 0.5 });
    // Glowing inner corridor openings between the red columns
    for (let i = 0; i < 5; i++) {
      const ox = x0 + w * (0.06 + i * 0.19), ow = w * 0.12;
      P.layer((lg) => {
        lg.fillRect(ox, y0 + h * 0.24, ow, h * 0.44);
      }, C.glow, { lip: 0.4, shadow: 0.6 });
    }
    P.glow((gg) => {
      gg.fillStyle = '#ffd97a';
      for (let i = 0; i < 5; i++) {
        const ox = x0 + w * (0.065 + i * 0.19), ow = w * 0.11;
        gg.fillRect(ox, y0 + h * 0.26, ow, h * 0.40);
      }
    });
    P.innerShade(C.ink, { alpha: 0.35, blurPx: 8 });
  };
}

function paintStoneArch() {
  return (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.stoneWash, 0.12), P2.shade(C.quayEdge, -0.15), 0.2);
    P.felt(0.8);
    P.marks('brick', { color: P2.shade(C.quayEdge, -0.35), alpha: 0.55, size: 0.11 });
    P.marks('dab', { color: C.moss, alpha: 0.55, size: 0.09, density: 0.65 });
    P.innerShade(C.ink, { alpha: 0.4, blurPx: 8 });
  };
}

// Tropical banyan / bamboo tree (slotted cross, chunky layered foliage)
const banyanOutline = (w, h) => {
  const pts = [[-w * 0.14, 0], [w * 0.14, 0], [w * 0.12, h * 0.28]];
  const lobes = 7, cy = h * 0.62, rx = w * 0.48, ry = h * 0.36;
  for (let i = 0; i <= 36; i++) {
    const a = -0.32 + (i / 36) * (Math.PI + 0.64);
    const wave = 1 + 0.13 * Math.sin(a * lobes);
    pts.push([Math.cos(a) * rx * wave, cy + Math.sin(a) * ry * wave]);
  }
  pts.push([-w * 0.12, h * 0.28]);
  return P2.roughen(pts, rnd);
};

function paintTropicalTree(baseLeaf = C.leafMid, hasBlossom = false) {
  return (P) => {
    const { box, r } = P;
    const { x0, y0, w, h } = box;
    P.gradient(P2.shade(baseLeaf, 0.16), P2.shade(baseLeaf, -0.18), 0.3);
    P.felt(0.75);
    // Trunk + branches
    P.layer((lg) => {
      lg.fillRect(x0 + w * 0.42, y0 - 0.1, w * 0.16, h * 0.46);
      P2.fillLimb(lg, x0 + w * 0.5, y0 + h * 0.35, x0 + w * 0.35, y0 + h * 0.52, x0 + w * 0.22, y0 + h * 0.62, w * 0.08, w * 0.03);
      P2.fillLimb(lg, x0 + w * 0.5, y0 + h * 0.38, x0 + w * 0.65, y0 + h * 0.54, x0 + w * 0.78, y0 + h * 0.64, w * 0.08, w * 0.03);
    }, C.timber, { lip: 0.7, shadow: 0.9 });
    // Big layered leaf clusters across canopy
    const lightTone = P2.shade(baseLeaf, 0.26);
    const darkTone = P2.shade(baseLeaf, -0.26);
    P.layer((lg) => {
      for (let i = 0; i < 14; i++) {
        const lx = x0 + w * (0.14 + r() * 0.72), ly = y0 + h * (0.44 + r() * 0.46);
        P2.fillLeaf(lg, lx, ly, w * (0.16 + r() * 0.1), r() * Math.PI * 2, 0.45);
      }
    }, darkTone, { lip: 0.65, shadow: 0.85 });
    P.layer((lg) => {
      for (let i = 0; i < 14; i++) {
        const lx = x0 + w * (0.16 + r() * 0.68), ly = y0 + h * (0.50 + r() * 0.44);
        P2.fillLeaf(lg, lx, ly, w * (0.15 + r() * 0.09), r() * Math.PI * 2, 0.48);
      }
    }, lightTone, { lip: 1.0, shadow: 0.85 });
    if (hasBlossom) {
      P.layer((lg) => {
        for (let i = 0; i < 10; i++) {
          const bx = x0 + w * (0.18 + r() * 0.64), by = y0 + h * (0.48 + r() * 0.42);
          lg.beginPath(); lg.arc(bx, by, w * (0.045 + r() * 0.025), 0, Math.PI * 2); lg.fill();
        }
      }, C.boug, { lip: 0.9, shadow: 0.7 });
    }
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 8 });
  };
}

// Bougainvillea & waterfront foliage mound
const moundPts = (w, h, lobes = 7) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth: 0.18 }), rnd);
function paintBougainvillea(col = C.leafDark, flowerCol = C.boug) {
  return (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.18), 0.25);
    P.felt(0.7);
    P.layer((lg) => {
      for (let i = 0; i < 12; i++) {
        const x = box.x0 + box.w * (0.12 + r() * 0.76), y = box.y0 + box.h * (0.2 + r() * 0.68);
        P2.fillLeaf(lg, x, y, box.w * 0.16, r() * Math.PI, 0.45);
      }
    }, P2.shade(col, 0.22), { lip: 0.85, shadow: 0.7 });
    P.layer((lg) => {
      for (let i = 0; i < 11; i++) {
        const x = box.x0 + box.w * (0.14 + r() * 0.72), y = box.y0 + box.h * (0.28 + r() * 0.62);
        lg.beginPath(); lg.arc(x, y, box.w * (0.05 + r() * 0.03), 0, Math.PI * 2); lg.fill();
      }
    }, flowerCol, { lip: 1.0, shadow: 0.8 });
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 7 });
  };
}

// Wooden sampan boat with glowing paper bow lantern
function makeSampan() {
  const pts = P2.fromDrawing((g) => {
    D.poly(g, [[-1.35, 0.45], [-0.95, 0.0], [0.95, 0.0], [1.45, 0.48], [0.92, 0.34], [-0.92, 0.34]]);
    // Curved bamboo canopy mid-boat (overlaps hull cleanly)
    D.ell(g, -0.05, 0.40, 0.58, 0.36);
    // Bow lantern pole + silk lantern (connected cleanly as one cut piece)
    D.rect(g, 0.82, 0.24, 0.12, 0.78);
    D.rect(g, 0.82, 0.88, 0.26, 0.10);
    D.ell(g, 1.02, 0.84, 0.20, 0.24);
  }, { w: 3.1, h: 1.35, name: 'sampan' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(C.timberLight, C.timber, 0.15);
    P.felt(0.75);
    // Bamboo woven canopy
    P.layer((lg) => {
      lg.beginPath();
      lg.ellipse(box.x0 + box.w * 0.47, box.y0 + box.h * 0.36, box.w * 0.2, box.h * 0.25, 0, 0, Math.PI * 2);
      lg.fill();
    }, C.wallC, { lip: 0.9, shadow: 0.8 });
    // Glowing red-gold bow lantern
    P.layer((lg) => {
      lg.beginPath();
      lg.ellipse(box.x0 + box.w * 0.85, box.y0 + box.h * 0.72, box.w * 0.07, box.h * 0.18, 0, 0, Math.PI * 2);
      lg.fill();
    }, C.lanternGold, { lip: 0.9, shadow: 0.7 });
    P.glow((gg) => {
      gg.fillStyle = '#ffd56a';
      gg.beginPath();
      gg.ellipse(box.x0 + box.w * 0.85, box.y0 + box.h * 0.72, box.w * 0.065, box.h * 0.16, 0, 0, Math.PI * 2);
      gg.fill();
    });
    P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 });
  };
  return [pts, paint];
}

// Hanging silk lantern post along the stone quay (all parts connected cleanly inside bounding box)
function makeLanternPost(lanternCol = C.lanternRed) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.34, 0, 0.68, 0.24);
    D.rect(g, -0.10, 0, 0.20, 3.05);
    D.rect(g, -0.10, 2.86, 0.88, 0.16);
    D.rect(g, 0.54, 2.50, 0.14, 0.42);  // cord connecting arm to lantern cleanly
    D.ell(g, 0.61, 2.26, 0.34, 0.44);
    D.rect(g, 0.53, 1.66, 0.16, 0.24);  // gold tassel connected to lantern base
  }, { w: 2.2, h: 3.3, name: 'lanternPost' });
  const paint = (P) => {
    const { box } = P;
    P.fill(C.timber);
    P.felt(0.7);
    P.layer((lg) => {
      lg.beginPath();
      lg.ellipse(box.x0 + box.w * 0.72, box.y0 + box.h * 0.74, box.w * 0.26, box.h * 0.15, 0, 0, Math.PI * 2);
      lg.fill();
    }, lanternCol, { lip: 0.9, shadow: 0.8 });
    // Gold silk cap & tassel
    P.layer((lg) => {
      lg.fillRect(box.x0 + box.w * 0.64, box.y0 + box.h * 0.55, box.w * 0.14, box.h * 0.08);
    }, C.gold, { lip: 0.8, shadow: 0.5 });
    P.glow((gg) => {
      gg.fillStyle = lanternCol === C.lanternRed ? '#ff9452' : '#ffe078';
      gg.beginPath();
      gg.ellipse(box.x0 + box.w * 0.72, box.y0 + box.h * 0.74, box.w * 0.24, box.h * 0.14, 0, 0, Math.PI * 2);
      gg.fill();
    });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 });
  };
  return [pts, paint];
}

// Glowing floating lotus flower lantern (hoa đăng) on the river
function makeHoaDang(petalCol = C.bougLight) {
  const pts = P2.fromDrawing((g) => {
    D.poly(g, [[-0.42, 0.0], [0.42, 0.0], [0.55, 0.34], [0.22, 0.46], [0, 0.58], [-0.22, 0.46], [-0.55, 0.34]]);
  }, { w: 1.1, h: 0.62, name: 'hoadang' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(petalCol, 0.2), petalCol, 0.1);
    P.layer((lg) => {
      lg.beginPath();
      lg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.56, box.w * 0.16, 0, Math.PI * 2);
      lg.fill();
    }, C.glow, { lip: 0.8, shadow: 0.4 });
    P.glow((gg) => {
      gg.fillStyle = '#ffe58a';
      gg.beginPath();
      gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.56, box.w * 0.24, 0, Math.PI * 2);
      gg.fill();
    });
  };
  return [pts, paint];
}

// Reeds / lotus leaves along the embankment
const reedPts = () => P2.shape.mound(rnd, { w: between(2.4, 3.4), h: between(2.2, 3.2), lobes: 8, depth: 0.44 });
const paintReeds = () => (P) => {
  P.gradient(P2.shade(C.leafBamboo, 0.14), C.leafDark, 0.1);
  P.felt(0.7);
  P.marks('tick', { color: P2.shade(C.leafBamboo, 0.35), alpha: 0.55, size: 0.08 });
  P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 });
};

// ---- 4. Build the Hội An world & collect staged cue groups -----------------------------------------------------------
const STAGES = { river: [], bridge: [], houses: [], lanterns: [], trees: [], fill: [] };
const LIFE_ANCHORS = { floaters: [], smoke: [], lanterns: [] };
const keepOut = [];
const mark = (x, z, r) => keepOut.push([x, z, r]);
const canalDist = (x, z) => {
  let d = 1e9;
  for (let s = -4; s <= 4; s += 0.35) d = Math.min(d, Math.hypot(x - canalX(z + s), s) - canalHalfW(z + s));
  return d;
};
const free = (x, z, m = 0) => canalDist(x, z) > 0.8 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

function buildWorld() {
  // 4A. HERO LANDMARK: Chùa Cầu (Japanese Covered Bridge) spanning the Hoài River
  const dxC = canalX(BRIDGE_Z + 0.5) - canalX(BRIDGE_Z - 0.5);
  const bridgeYaw = Math.atan2(1, -dxC) - Math.PI / 2; // span perpendicular across the canal
  const span = 11.4, bridgeD = 3.5, archH = 1.65;
  // Arched stone pier platform supporting the covered wooden pavilion
  const archHole = [
    [-2.4, 0], [2.4, 0], [2.1, 0.82], [1.2, 1.32], [0, 1.46], [-1.2, 1.32], [-2.1, 0.82],
  ];
  const basePier = platform({
    w: span, d: bridgeD, h: archH, paper: H.paper, seed: 301,
    holes: { face: [archHole], support: [archHole.map(([x, y]) => [x * 0.85, y - archH])] },
    paints: { face: paintStoneArch(), deck: (P) => { P.fill(C.timberLight); P.marks('stripe', { color: C.timber, alpha: 0.55, size: 0.08 }); }, support: paintStoneArch() },
    print: H.cardOpts(BRIDGE_X, BRIDGE_Z),
  });
  const pierH = H.popup(null, null, { node: basePier, height: archH, x: BRIDGE_X, z: BRIDGE_Z, yaw: bridgeYaw, level: true });
  STAGES.bridge.push(pierH);

  // Lacquered red wooden pavilion standing ON Chùa Cầu deck
  const pav = boxFold({
    w: span * 0.88, d: bridgeD * 0.82, wallH: 2.3, roofH: 2.25, overhang: 0.35,
    paper: H.paper, seed: 307,
    paints: { front: paintBridgeFacade(), gable: paintBridgeFacade(), roof: paintClayRoof(C.roofA) },
    print: H.cardOpts(BRIDGE_X, BRIDGE_Z),
  });
  const pavH = H.popup(null, null, {
    node: pav, height: 4.55, parent: basePier.userData.deck,
    x: 0, z: -bridgeD * 0.14, order: pierH.order + 0.4,
  });
  H.glowing(pavH.group);
  STAGES.bridge.push(pavH);
  // Warm practical lamps illuminating Chùa Cầu arch & river surface
  H.lamp(BRIDGE_X, 3.2, BRIDGE_Z + 1.8, 1.25, 16);
  H.lamp(BRIDGE_X - 3.6, 2.8, BRIDGE_Z + 1.5, 0.9, 13);
  H.lamp(BRIDGE_X + 3.6, 2.8, BRIDGE_Z + 1.5, 0.9, 13);
  LIFE_ANCHORS.smoke.push([BRIDGE_X, 6.2, BRIDGE_Z]);
  mark(BRIDGE_X, BRIDGE_Z, span * 0.58);

  // 4B. Hội An golden-ochre merchant tube houses flanking both banks of Hoài River
  const housesSpec = [
    // East bank (+1): iconic golden shophouses lining the waterfront
    { z: -13.5, side: 1, off: 5.8, w: 5.2, d: 4.2, wallH: 3.9, roofH: 2.1, wall: C.wallA, roof: C.roofA, yaw: -0.22, seed: 401 },
    { z: -8.2,  side: 1, off: 5.4, w: 4.4, d: 3.8, wallH: 3.5, roofH: 1.9, wall: C.wallB, roof: C.roofB, yaw: -0.30, seed: 409 },
    { z: 3.2,   side: 1, off: 5.6, w: 5.0, d: 4.0, wallH: 3.8, roofH: 2.0, wall: C.wallA, roof: C.roofC, yaw: -0.35, seed: 419 },
    { z: 8.8,   side: 1, off: 5.8, w: 4.6, d: 3.8, wallH: 3.4, roofH: 1.8, wall: C.wallC, roof: C.roofA, yaw: -0.25, seed: 429 },
    // West bank (-1): merchant houses + tiled pagoda pavilion
    { z: -15.0, side: -1, off: 5.8, w: 4.8, d: 4.0, wallH: 3.6, roofH: 2.0, wall: C.wallC, roof: C.roofB, yaw: 0.28, seed: 439 },
    { z: -9.5,  side: -1, off: 5.5, w: 5.4, d: 4.1, wallH: 4.1, roofH: 2.2, wall: C.wallA, roof: C.roofA, yaw: 0.22, seed: 449 },
    { z: 2.8,   side: -1, off: 5.6, w: 4.6, d: 3.8, wallH: 3.5, roofH: 1.9, wall: C.wallB, roof: C.roofC, yaw: 0.34, seed: 459 },
    { z: 8.5,   side: -1, off: 6.0, w: 5.2, d: 4.0, wallH: 3.8, roofH: 2.1, wall: C.wallA, roof: C.roofB, yaw: 0.20, seed: 469 },
    // Far-row heritage houses (fill the tall 9:16 top third cleanly!)
    { z: -22.0, side: 1,  off: 6.0, w: 5.4, d: 4.0, wallH: 3.8, roofH: 2.0, wall: C.wallB, roof: C.roofA, yaw: -0.18, seed: 479 },
    { z: -23.5, side: -1, off: 6.2, w: 5.0, d: 3.9, wallH: 3.6, roofH: 1.9, wall: C.wallC, roof: C.roofC, yaw: 0.24, seed: 489 },
    { z: -30.5, side: 1,  off: 6.4, w: 5.6, d: 4.2, wallH: 4.0, roofH: 2.1, wall: C.wallA, roof: C.roofB, yaw: -0.15, seed: 499 },
    { z: -31.5, side: -1, off: 6.4, w: 5.2, d: 4.0, wallH: 3.7, roofH: 2.0, wall: C.wallB, roof: C.roofA, yaw: 0.16, seed: 509 },
  ];

  for (const hs of housesSpec) {
    const x = canalX(hs.z) + hs.side * (canalHalfW(hs.z) + hs.off);
    const z = hs.z;
    const node = boxFold({
      w: hs.w, d: hs.d, wallH: hs.wallH, roofH: hs.roofH, overhang: 0.28,
      paper: H.paper, seed: hs.seed,
      paints: {
        front: paintOchreWall({ wall: hs.wall, windows: hs.w > 4.9 ? 2 : 1, hasDoor: true }),
        gable: paintOchreWall({ wall: P2.shade(hs.wall, -0.06), windows: 1, hasDoor: false }),
        roof: paintClayRoof(hs.roof),
      },
      print: H.cardOpts(x, z),
    });
    const h = H.popup(null, null, { node, height: hs.wallH + hs.roofH, x, z, yaw: hs.yaw });
    H.glowing(h.group);
    STAGES.houses.push(h);
    if (Math.abs(z - BRIDGE_Z) < 16) {
      H.lamp(x - hs.side * 2.4, 2.3, z + 1.4, 0.72, 11);
    }
    mark(x, z, Math.max(hs.w, hs.d) * 0.78);
  }

  // Hexagonal garden tea pavilion (prismFold) beside the east quay
  {
    const pz = -1.5, px = canalX(pz) + canalHalfW(pz) + 11.2;
    const hex = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return [Math.cos(a) * 2.3, Math.sin(a) * 2.3];
    });
    const kiosk = prismFold(hex, {
      h: 2.9, roof: 'pyramid', roofH: 2.2, center: true, paper: H.paper, seed: 551,
      paints: { wall: paintBridgeFacade(), roof: paintClayRoof(C.roofC) },
      print: H.cardOpts(px, pz),
    });
    const kh = H.popup(null, null, { node: kiosk, height: 5.1, x: px, z: pz, yaw: -0.2 });
    H.glowing(kh.group);
    STAGES.houses.push(kh);
    mark(px, pz, 3.6);
  }

  // 4C. River life: wooden sampan boats & glowing hoa đăng lanterns floating on the Hoài River
  const sampans = [
    { z: 2.6, dx: -0.8, yaw: 0.32, scale: 1.38 },
    { z: -11.4, dx: 0.9, yaw: -0.28, scale: 1.25 },
    { z: 9.2, dx: 0.7, yaw: 0.18, scale: 1.45 },
    { z: -19.8, dx: -0.6, yaw: -0.22, scale: 1.2 },
  ];
  for (const sp of sampans) {
    const x = canalX(sp.z) + sp.dx;
    const [pts, paint] = makeSampan();
    const h = H.popup(pts, paint, { x, z: sp.z, yaw: sp.yaw, scale: sp.scale, sway: 0.3 });
    H.glowing(h.group);
    STAGES.river.push(h);
    LIFE_ANCHORS.floaters.push([h, 0.42]);
    if (Math.abs(sp.z) < 10) H.lamp(x + 1.0, 1.3, sp.z, 0.55, 8);
  }

  // Glowing paper lotus lanterns (hoa đăng) drifting near Chùa Cầu
  const hoaCoords = [
    [-0.4, 0.9], [1.4, 2.0], [-1.8, 4.6], [0.6, 5.8], [-1.1, -8.2], [1.5, -10.2], [0.2, 7.6], [-2.1, -13.5],
  ];
  hoaCoords.forEach(([dx, z], i) => {
    const x = canalX(z) + dx;
    const [pts, paint] = makeHoaDang([C.bougLight, C.lanternGold, C.lanternSilk, C.cream][i % 4]);
    const h = H.popup(pts, paint, { x, z, yaw: (rnd() - 0.5) * 0.6, scale: 0.85 + rnd() * 0.3 });
    H.glowing(h.group);
    STAGES.river.push(h);
    LIFE_ANCHORS.floaters.push([h, 0.35]);
  });

  // 4D. Silk lantern poles along both stone embankments
  const lanternPalette = [C.lanternRed, C.lanternGold, C.lanternSilk, C.lanternRed, C.lanternGold];
  const postZs = [-16, -10.5, -6.8, 0.5, 4.8, 9.2, -21];
  postZs.forEach((z, i) => {
    for (const side of [-1, 1]) {
      const x = canalX(z) + side * (canalHalfW(z) + 1.65);
      if (!free(x, z, 0.15)) continue;
      const [pts, paint] = makeLanternPost(lanternPalette[(i + (side > 0 ? 1 : 0)) % lanternPalette.length]);
      const h = H.popup(pts, paint, { x, z, yaw: side > 0 ? Math.PI : 0, scale: 1.18 });
      H.glowing(h.group);
      STAGES.lanterns.push(h);
      LIFE_ANCHORS.lanterns.push([x, z]);
      if (Math.abs(z - BRIDGE_Z) < 12) H.lamp(x - side * 0.7, 2.9, z, 0.42, 7.5);
      mark(x, z, 1.0);
    }
  });

  // 4E. Waterfront bougainvillea bushes & reeds tucked beside houses & canal banks
  function bougBush(x, z, scale = 1, yaw = 0) {
    const w = between(3.4, 4.8), col = pick([C.leafDark, C.leafMid]), fl = pick([C.boug, C.bougLight]);
    const node = layeredCard([
      { pts: moundPts(w, w * 0.48, 7), paint: paintBougainvillea(P2.shade(col, -0.08), fl) },
      { pts: moundPts(w * 0.72, w * 0.34, 5), paint: paintBougainvillea(P2.shade(col, 0.1), fl), z: 0.35 },
    ], H.cardOpts(x, z, scale));
    const h = H.popup(null, null, { node, height: w * 0.48, x, z, yaw, scale, sway: 0.5 });
    STAGES.trees.push(h);
    return h;
  }

  // Reeds along the canal banks
  for (let z = -28; z <= 14; z += 4.2) {
    for (const side of [-1, 1]) {
      if (Math.abs(z - BRIDGE_Z) < 3.5) continue;
      const x = canalX(z) + side * (canalHalfW(z) + 0.45);
      if (rnd() < 0.65) {
        const h = H.popup(reedPts(), paintReeds(), { x, z, yaw: (rnd() - 0.5) * 0.5, scale: 0.75 + rnd() * 0.35, sway: 0.75 });
        STAGES.fill.push(h);
      }
    }
  }

  // 4F. Rich tropical tree & garden fill across the whole diorama (including far rows visible in 9:16!)
  const placed = [];
  for (let gz = -44; gz <= 18; gz += 3.8) {
    for (let gx = -32; gx <= 34; gx += 3.8) {
      const seed = (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ 1337) >>> 0;
      rnd = P2.rng(seed);
      const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4;
      if (!free(x, z, 1.3) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.4)) continue;
      // Keep an open viewing corridor directly in front of Chùa Cầu so no tall tree hides the landmark
      if (z > BRIDGE_Z + 1.5 && z < BRIDGE_Z + 13 && Math.abs(x - BRIDGE_X) < 6.5) continue;
      placed.push([x, z]);
      const roll = rnd();
      if (roll < 0.46) {
        const th = between(6.8, 9.2), tw = th * between(0.76, 0.9);
        const h = H.popup(banyanOutline(tw, th), paintTropicalTree(pick([C.leafDark, C.leafMid, C.leafBamboo]), rnd() < 0.35), {
          x, z, cross: true, sway: 0.65,
        });
        STAGES.trees.push(h);
      } else if (roll < 0.82) {
        bougBush(x, z, 0.85 + rnd() * 0.45, (rnd() - 0.5) * 0.6);
      } else {
        const h = H.popup(reedPts(), paintReeds(), { x, z, yaw: (rnd() - 0.5) * 0.6, scale: 0.8 + rnd() * 0.3, sway: 0.6 });
        STAGES.fill.push(h);
      }
    }
  }

  // 4G. Big blurred foreground paper trees & bougainvillea along the bottom edge (sells miniature 9:16 scale!)
  rnd = P2.rng(909);
  for (const [sx, dz, sc, kind] of [[-0.95, 5.2, 1.85, 'tree'], [-0.32, 6.8, 1.55, 'bush'], [0.35, 7.2, 1.45, 'bush'], [0.95, 5.6, 1.9, 'tree']]) {
    const p = H.groundAt(sx, -1);
    if (!p) continue;
    const x = p.x, z = p.z + dz;
    if (kind === 'tree') {
      const h = H.popup(banyanOutline(7.2, 8.6), paintTropicalTree(C.leafDark, true), { x, z, cross: true, scale: sc, sway: 0.45 });
      STAGES.fill.push(h);
    } else {
      bougBush(x, z, sc, (rnd() - 0.5) * 0.4);
    }
  }
}

buildWorld();

// ---- 5. Living paper world (petals, fireflies/lantern-motes, swallows, smoke, floating sampans) ----------------------
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 77, wind: [0.85, 0.45] });
  // Soft falling bougainvillea petals in warm dusk breeze
  life.fallers({ count: 38, cut: 'leaf', colors: [C.boug, C.bougLight, C.wallC], size: [0.16, 0.24], fall: [0.45, 0.8], land: 8 });
  // Glowing golden fireflies / warm lantern-sparks rising gently over the canal at dusk
  life.motes({ count: 34, colors: ['#ffd56b', '#ffae52', '#ffe9a6'], cut: 'disc', size: [0.055, 0.095], speed: [0.22, 0.45], height: [0.25, 2.2], rise: 0.18, glow: 1.7, day: 0.25, night: 1.0 });
  // Paper swallows gliding high over the terracotta roofs
  life.flock({ size: 4, every: 12, cross: 7, height: 3.1, colors: ['#f6eedc', '#dfd2b8'] });
  // Gentle incense smoke curling above Chùa Cầu
  life.puffs({ at: LIFE_ANCHORS.smoke, perEmitter: 3, life: 4.2, rise: 0.48, size: [0.18, 0.4], colors: ['#f6eedc', '#e6d8be'], night: 0.8 });
  // Sampans and hoa đăng bobbing gently on the river
  for (const [h, roam] of LIFE_ANCHORS.floaters) life.critter(h.group, { behaviour: 'float', roam });
  life.reset(H.target);
  H.onStep((t, dt) => {
    const duskK = H.THREE.MathUtils.smoothstep(t, 1.8, 5.4);
    life.setNight(duskK * 0.72);
    life.update(dt, H.target);
  });
  H.onRestart(() => life.reset(H.target));
}

// ---- 6. 7-second 9:16 Film Choreography: staggered pop-up + smooth crane-orbit + golden -> dusk lighting -------------
const DURATION = 7.0;
const glide = glideSchedule({ duration: DURATION, fps: 30, holdStart: 0.35, easeIn: 1.6, easeOut: 1.4, holdEnd: 0.4 });
const evalCam = (t) => {
  const u = glide(t);
  const tgt = [BRIDGE_X - 0.6 + u * 1.1, 2.2 + u * 0.45, BRIDGE_Z - 1.2 - u * 0.9];
  const azim = -0.22 + u * 0.40;          // smooth ~23 deg orbit around Chùa Cầu
  const pitchDeg = 47.0 - u * 4.5;        // crane gently downward into the lantern canal
  const dist = 58.0 - u * 8.5;            // keep both banks of golden shophouses nicely framed
  return {
    tgt, yaw: azim, dist, pitchDeg,
    pos: polarCameraPos({ target: tgt, azim, pitchDeg, dist, time: t, drift: 0.04 }),
  };
};
const camCheck = checkContinuity(evalCam, { duration: DURATION, fps: 30 });
if (!camCheck.ok) console.warn('papercraft camera continuity issues:', camCheck.issues);

H.setCameraController((t, dt, ctx) => {
  const c = evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(BRIDGE_X, 2.6, BRIDGE_Z);
  ctx.fitShadow(ctx.lights, ctx.target);
  // Smooth golden-hour -> lantern-lit dusk lighting transition
  const duskK = H.THREE.MathUtils.smoothstep(t, 1.8, 5.4);
  H.mixMood('golden', 'dusk', duskK);
});

// Staggered pop-up cues (rise in clean narrative order with automatic paper foley!)
H.cue(0.30, () => STAGES.river.forEach((h, i) => H.fold(h, true, i * 0.045)));
H.cue(0.65, () => STAGES.bridge.forEach((h, i) => H.fold(h, true, i * 0.18)));
H.cue(1.05, () => STAGES.houses.forEach((h, i) => H.fold(h, true, i * 0.075)));
H.cue(1.55, () => STAGES.trees.forEach((h, i) => H.fold(h, true, Math.min(0.85, i * 0.025))));
H.cue(1.85, () => STAGES.lanterns.forEach((h, i) => H.fold(h, true, i * 0.045)));
H.cue(2.05, () => STAGES.fill.forEach((h, i) => H.fold(h, true, Math.min(0.6, i * 0.02))));

// ---- 7. Vietnamese D-major pentatonic felt-piano score (D - E - F# - A - B) ------------------------------------------
const SCORE = {
  bpm: 74,
  gain: 0.62,
  dry: 0.85,
  wet: 0.36,
  reverbDuration: 2.4,
  seed: 1999,
  startOffset: 0.08,
  fadeIn: 0.25,
  fadeOut: 1.1,
  bars: [
    // Bar 1: Dmaj9 (D3-A3-E4-F#4)
    { beats: 4, chord: [50, 57, 64, 66], bass: [[0, 38, 0.30]], melody: [[0.5, 62, 0.22], [2.0, 66, 0.24], [3.0, 64, 0.20]] },
    // Bar 2: Bm7 (B2-F#3-A3-D4)
    { beats: 4, chord: [47, 54, 57, 62], bass: [[0, 35, 0.29]], melody: [[0.5, 62, 0.22], [1.5, 59, 0.20], [3.0, 57, 0.23]] },
    // Bar 3: Gmaj7 (G2-D3-F#3-B3)
    { beats: 4, chord: [43, 50, 54, 59], bass: [[0, 31, 0.30]], melody: [[0.5, 64, 0.24], [2.0, 62, 0.22], [3.25, 59, 0.20]] },
    // Bar 4: A6sus4 -> D (A2-E3-F#3-A3)
    { beats: 4, chord: [45, 52, 54, 57], bass: [[0, 33, 0.28]], melody: [[0.5, 61, 0.22], [2.0, 62, 0.25]] },
  ],
  flourishes: [
    { t: 0.70, notes: [62, 64, 66, 69, 71], step: 0.09, vel: 0.22, pan: -0.2 }, // Chùa Cầu pops up
    { t: 3.10, notes: [66, 69, 71, 74], step: 0.11, vel: 0.20, pan: 0.25 },    // Lanterns ignite at dusk
  ],
  bells: [
    { t: 3.45, midi: 74, vel: 0.18, pan: 0.0, dur: 2.6 }, // Warm arrival bell as Hội An glows
  ],
};
H.setMusicRenderer((sec, sr, from) => renderScoreOffline(SCORE, sec, { sampleRate: sr, from }));

H.start();
