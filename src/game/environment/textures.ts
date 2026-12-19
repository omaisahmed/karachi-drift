import * as THREE from "three";

let cache: {
  glass: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  industrial: THREE.CanvasTexture;
  signs: THREE.CanvasTexture;
} | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return [c, ctx];
}

function finish(c: HTMLCanvasElement, repeat: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function glassTile(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(64, 64);
  g.fillStyle = "#eef3f8";
  g.fillRect(0, 0, 64, 64);
  // window
  const grad = g.createLinearGradient(0, 8, 0, 56);
  grad.addColorStop(0, "#5f88b0");
  grad.addColorStop(1, "#24405e");
  g.fillStyle = grad;
  g.fillRect(4, 10, 56, 44);
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.beginPath();
  g.moveTo(4, 10);
  g.lineTo(28, 10);
  g.lineTo(10, 54);
  g.lineTo(4, 54);
  g.fill();
  g.fillStyle = "#c9d4de";
  g.fillRect(0, 0, 64, 4);
  return finish(c, true);
}

function concreteTile(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(64, 64);
  g.fillStyle = "#f3efe6";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(0,0,0,0.05)";
  g.fillRect(0, 0, 64, 3);
  // window frame + glass
  g.fillStyle = "#ffffff";
  g.fillRect(15, 14, 34, 36);
  g.fillStyle = "#35546f";
  g.fillRect(18, 17, 28, 30);
  g.fillStyle = "rgba(255,255,255,0.25)";
  g.fillRect(18, 17, 12, 30);
  g.fillStyle = "#d9d3c6";
  g.fillRect(12, 50, 40, 4); // sill
  g.fillStyle = "#ffffff";
  g.fillRect(31, 17, 2, 30); // mullion
  return finish(c, true);
}

function industrialTile(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(64, 64);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? "#e9ecee" : "#cfd5d9";
    g.fillRect(i * 4, 0, 4, 64);
  }
  g.fillStyle = "rgba(0,0,0,0.12)";
  g.fillRect(0, 0, 64, 3);
  g.fillStyle = "#4a5560";
  g.fillRect(6, 8, 52, 7);
  g.fillStyle = "rgba(255,255,255,0.25)";
  g.fillRect(6, 8, 52, 2);
  return finish(c, true);
}

export interface SignDef {
  text: string;
  bg: string;
  fg: string;
  kind: "shop" | "direction" | "billboard";
}

// Original, generic names only — no real company logos.
export const SIGNS: SignDef[] = [
  { text: "KARACHI MART", bg: "#d62828", fg: "#ffffff", kind: "shop" },
  { text: "AL-BARAKAT", bg: "#1b8a4b", fg: "#ffffff", kind: "shop" },
  { text: "SEA VIEW CAFE", bg: "#12a3b4", fg: "#ffffff", kind: "shop" },
  { text: "FRESH JUICE", bg: "#ff8a1f", fg: "#ffffff", kind: "shop" },
  { text: "TEA HOUSE", bg: "#6b3a1e", fg: "#ffd23a", kind: "shop" },
  { text: "BIRYANI CENTRE", bg: "#ffd23a", fg: "#b3121b", kind: "shop" },
  { text: "CITY PHARMACY", bg: "#1fa35c", fg: "#ffffff", kind: "shop" },
  { text: "TECH PLAZA", bg: "#1f5fd6", fg: "#ffffff", kind: "shop" },
  { text: "HOTEL PEARL", bg: "#14284b", fg: "#f0c75e", kind: "shop" },
  { text: "BOOK CORNER", bg: "#7b3fc4", fg: "#ffffff", kind: "shop" },
  { text: "FAST FOOD", bg: "#e63946", fg: "#ffe14d", kind: "shop" },
  { text: "SWEETS & BAKERS", bg: "#ec5f9a", fg: "#ffffff", kind: "shop" },
  { text: "MOBILE ZONE", bg: "#16181d", fg: "#2ee6ff", kind: "shop" },
  { text: "ELECTRONICS", bg: "#2352b8", fg: "#ffd23a", kind: "shop" },
  { text: "TRADERS & SONS", bg: "#8a5a34", fg: "#ffffff", kind: "shop" },
  { text: "GOLD JEWELLERS", bg: "#101010", fg: "#f2c94c", kind: "shop" },
  { text: "FABRIC HOUSE", bg: "#c2368a", fg: "#ffffff", kind: "shop" },
  { text: "SPORTS WORLD", bg: "#ff6a00", fg: "#101010", kind: "shop" },
  { text: "CITY BANK", bg: "#154a9c", fg: "#ffffff", kind: "shop" },
  { text: "BLUE LAGOON", bg: "#0e8fb8", fg: "#ffffff", kind: "shop" },
  { text: "SADDAR  →", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "CLIFTON  ↗", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "AIRPORT  →", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "SHAHRAH-E-FAISAL", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "HARBOUR  →", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "SEA VIEW  3 KM", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "MAZAR-E-QUAID →", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "SPEED LIMIT 80", bg: "#f4f4f4", fg: "#c4161c", kind: "direction" },
  { text: "VISIT KARACHI", bg: "#1b3d8f", fg: "#ffd23a", kind: "billboard" },
  { text: "FRESH & COOL", bg: "#0fa3a3", fg: "#ffffff", kind: "billboard" },
  { text: "DRIVE SAFE", bg: "#ff8a1f", fg: "#1a1a1a", kind: "billboard" },
  { text: "KARACHI DRIFT", bg: "#05080f", fg: "#22e5ff", kind: "billboard" },
  { text: "BIRYANI  بریانی", bg: "#f2b705", fg: "#a1121a", kind: "shop" },
  { text: "CHAI  چائے", bg: "#7a3b1d", fg: "#ffe08a", kind: "shop" },
  { text: "HALEEM  حلیم", bg: "#2c6e49", fg: "#ffffff", kind: "shop" },
  { text: "NIHARI  نہاری", bg: "#a4161a", fg: "#ffffff", kind: "shop" },
  { text: "BUN KABAB  بن کباب", bg: "#ff7b00", fg: "#101010", kind: "shop" },
  { text: "کراچی ڈرائی فروٹ", bg: "#5a189a", fg: "#ffffff", kind: "shop" },
  { text: "JUICE  جوس", bg: "#fb8500", fg: "#ffffff", kind: "shop" },
  { text: "MOBILE  موبائل", bg: "#023e8a", fg: "#ffd60a", kind: "shop" },
  { text: "مزارِ قائد  →", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "کلفٹن  ↗", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "صدر  →", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "شاہراہِ فیصل", bg: "#0b6e3a", fg: "#ffffff", kind: "direction" },
  { text: "کراچی میں خوش آمدید", bg: "#1b3d8f", fg: "#ffd23a", kind: "billboard" },
  { text: "احتیاط سے چلائیں", bg: "#ff8a1f", fg: "#1a1a1a", kind: "billboard" },
];

export const SIGN_COLS = 4;
export const SIGN_ROWS = 12;
export const SIGN_SHOP = SIGNS.map((s, i) => (s.kind === "shop" ? i : -1)).filter((i) => i >= 0);
export const SIGN_DIRECTION = SIGNS.map((s, i) => (s.kind === "direction" ? i : -1)).filter((i) => i >= 0);
export const SIGN_BILLBOARD = SIGNS.map((s, i) => (s.kind === "billboard" ? i : -1)).filter((i) => i >= 0);

/** uv rectangle [u0, v0, u1, v1] for a sign index (v0 = bottom edge). */
export function signUV(index: number): [number, number, number, number] {
  const col = index % SIGN_COLS;
  const row = Math.floor(index / SIGN_COLS);
  const pad = 0.002;
  return [
    col / SIGN_COLS + pad,
    1 - (row + 1) / SIGN_ROWS + pad,
    (col + 1) / SIGN_COLS - pad,
    1 - row / SIGN_ROWS - pad,
  ];
}

function signAtlas(): THREE.CanvasTexture {
  const cw = 256;
  const ch = 64;
  const [c, g] = makeCanvas(cw * SIGN_COLS, ch * SIGN_ROWS);
  g.textAlign = "center";
  g.textBaseline = "middle";
  SIGNS.forEach((s, i) => {
    const x = (i % SIGN_COLS) * cw;
    const y = Math.floor(i / SIGN_COLS) * ch;
    g.fillStyle = s.bg;
    g.fillRect(x, y, cw, ch);
    // stripe + border for a hand-painted look
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(x, y, cw, 10);
    g.strokeStyle = s.fg;
    g.lineWidth = 3;
    g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
    let size = 30;
    g.font = `bold ${size}px "Arial Black", Impact, "Arial", "Segoe UI", "Noto Sans Arabic", sans-serif`;
    while (g.measureText(s.text).width > cw - 28 && size > 12) {
      size -= 1;
      g.font = `bold ${size}px "Arial Black", Impact, "Arial", "Segoe UI", "Noto Sans Arabic", sans-serif`;
    }
    g.fillStyle = s.fg;
    g.fillText(s.text, x + cw / 2, y + ch / 2 + 2);
  });
  return finish(c, false);
}

export function getTextures() {
  if (!cache) {
    cache = {
      glass: glassTile(),
      concrete: concreteTile(),
      industrial: industrialTile(),
      signs: signAtlas(),
    };
  }
  return cache;
}
