import * as THREE from 'three';

/* Paper, wax and stamp surfaces for the 3D letter, painted on canvases. */

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The invitation card that slides out of the envelope (2.8 x 1.85 units). */
export function letterTexture() {
  const [c, g] = canvas(1024, 676);
  g.fillStyle = '#FBF5E6';
  g.fillRect(0, 0, 1024, 676);
  g.strokeStyle = 'rgba(120,90,60,.13)';
  g.lineWidth = 2;
  for (let y = 70; y < 676; y += 56) {
    g.beginPath();
    g.moveTo(40, y);
    g.lineTo(984, y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(158,27,27,.45)';
  g.lineWidth = 3;
  g.strokeRect(26, 26, 972, 624);
  g.strokeStyle = 'rgba(158,27,27,.22)';
  g.strokeRect(38, 38, 948, 600);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#9E1B1B';
  g.font = '64px "Tiro Bangla", serif';
  g.fillText('শুভ প্রীতিভোজ', 512, 190);
  g.fillStyle = '#3B2414';
  g.font = '150px "Great Vibes", cursive';
  g.fillText('Sudesh & Rini', 512, 345);
  g.font = '40px "Special Elite", monospace';
  g.fillText('SUN · 13 DEC 2026 · 7 PM', 512, 480);
  g.fillStyle = '#7A5B43';
  g.font = 'italic 34px "Cormorant Garamond", serif';
  g.fillText('Amantran Complex, Sonarpur', 512, 545);
  return toTexture(c);
}

/** Front pocket of the envelope; mapped onto a ShapeGeometry spanning x ±1.6, y ±1.05. */
export function pocketTexture() {
  const [c, g] = canvas(1024, 672);
  const gr = g.createLinearGradient(400, 0, 624, 672);
  gr.addColorStop(0, '#F1DDB7');
  gr.addColorStop(1, '#E3C796');
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, 672);
  g.fillStyle = '#7A5B43';
  g.font = '30px "Special Elite", monospace';
  g.fillText('Sri / Srimati ________________', 123, 575);
  const t = toTexture(c);
  t.repeat.set(1 / 3.2, 1 / 2.1);
  t.offset.set(0.5, 0.5);
  return t;
}

/** Outside of the flap; mapped onto a triangle spanning x ±1.6, y −1.2..0. */
export function flapTexture() {
  const [c, g] = canvas(512, 192);
  const gr = g.createLinearGradient(0, 0, 0, 192);
  gr.addColorStop(0, '#E9CFA0');
  gr.addColorStop(1, '#DDBF8A');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 192);
  const t = toTexture(c);
  t.repeat.set(1 / 3.2, 1 / 1.2);
  t.offset.set(0.5, 1);
  return t;
}

/** Face of the wax seal with the couple's initials. */
export function sealTexture() {
  const [c, g] = canvas(256, 256);
  const gr = g.createRadialGradient(90, 80, 10, 128, 128, 128);
  gr.addColorStop(0, '#C83A3A');
  gr.addColorStop(0.55, '#9E1B1B');
  gr.addColorStop(1, '#6E0F0F');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(0,0,0,.2)';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 104, 0, 7);
  g.stroke();
  g.strokeStyle = 'rgba(255,220,180,.28)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(128, 128, 94, 0, 7);
  g.stroke();
  g.fillStyle = '#F7D9B0';
  g.font = '70px "Tiro Bangla", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('সু-রি', 128, 138);
  return toTexture(c);
}

/** Howrah-bridge postage stamp with real perforation holes (use alphaTest). */
export function stampTexture() {
  const W = 248;
  const H = 296;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#F2E3C6';
  g.fillRect(0, 0, W, H);
  g.save();
  g.scale(4, 4);
  g.strokeStyle = '#9E1B1B';
  g.lineWidth = 1.2;
  g.strokeRect(7, 7, 48, 60);
  g.strokeStyle = '#3B2414';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(12, 50);
  g.lineTo(50, 50);
  g.moveTo(14, 50);
  g.lineTo(22, 30);
  g.lineTo(31, 44);
  g.lineTo(40, 30);
  g.lineTo(48, 50);
  g.moveTo(22, 30);
  g.lineTo(40, 30);
  g.moveTo(18, 40);
  g.lineTo(44, 40);
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#9E1B1B';
  g.font = '600 7px Inter, sans-serif';
  g.fillText('INDIA ₹13', 31, 21);
  g.fillStyle = '#3B2414';
  g.font = '5.5px Inter, sans-serif';
  g.fillText('HOWRAH', 31, 61);
  g.restore();
  g.globalCompositeOperation = 'destination-out';
  const hole = (x, y) => {
    g.beginPath();
    g.arc(x, y, 10.4, 0, 7);
    g.fill();
  };
  for (let i = 0; i < 8; i++) {
    hole((4 + i * 7.7) * 4, 0);
    hole((4 + i * 7.7) * 4, H);
  }
  for (let i = 0; i < 9; i++) {
    hole(0, (5 + i * 8) * 4);
    hole(W, (5 + i * 8) * 4);
  }
  return toTexture(c);
}
