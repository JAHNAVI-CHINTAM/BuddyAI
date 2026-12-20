import * as THREE from "three";
import type { FaceParams, MakeupParams } from "@/lib/types";
import { hexToRgb } from "./procedural-textures";

/**
 * Generates an ultra-glossy stylized 512x512 iris texture matching the luminous
 * multi-tone gem eyes from the BuddyAI style reference (deep limbal ring,
 * jewel gradient, lower cyan/violet bounce glow, starburst fibers, and crisp
 * layered specular catchlights).
 */
export function createGlossyIrisTexture(
  baseHex: string,
  secondaryHex?: string
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const [r, g, b] = hexToRgb(baseHex || "#5b21b6");
  const isDark = r * 0.3 + g * 0.59 + b * 0.11 < 65;

  // Crisp soft-white sclera with delicate lavender-pink upper socket shading
  ctx.fillStyle = "#fdfbff";
  ctx.fillRect(0, 0, size, size);

  const upperShade = ctx.createLinearGradient(0, 0, 0, size * 0.38);
  upperShade.addColorStop(0, "rgba(182, 162, 210, 0.38)");
  upperShade.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = upperShade;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2 + 6;
  const ir = size * 0.36;

  // Deep velvety outer limbal ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ir, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${Math.max(8, r - 85)}, ${Math.max(6, g - 80)}, ${Math.max(18, b - 70)})`;
  ctx.fill();
  ctx.clip();

  // Jewel-tone vertical iris gradient (rich dark top -> vibrant mid -> pastel bounce bottom)
  const [sr, sg, sb] = secondaryHex
    ? hexToRgb(secondaryHex)
    : [
        Math.min(255, r + (isDark ? 70 : 48)),
        Math.min(255, g + (isDark ? 55 : 28)),
        Math.min(255, b + (isDark ? 120 : 88)),
      ];

  const grad = ctx.createLinearGradient(0, cy - ir, 0, cy + ir);
  grad.addColorStop(0, `rgb(${Math.max(10, r - 60)}, ${Math.max(8, g - 60)}, ${Math.max(20, b - 40)})`);
  grad.addColorStop(0.45, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(0.76, `rgb(${sr}, ${sg}, ${sb})`);
  grad.addColorStop(1, `rgb(${Math.min(255, sr + 55)}, ${Math.min(255, sg + 38)}, ${Math.min(255, sb + 62)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - ir, cy - ir, ir * 2, ir * 2);

  // Soft lower crescent glow (gives the cute luminous anime/designer-toy bounce)
  const bounce = ctx.createRadialGradient(cx, cy + ir * 0.52, ir * 0.08, cx, cy + ir * 0.5, ir * 0.72);
  bounce.addColorStop(0, `rgba(${Math.min(255, sr + 95)}, ${Math.min(255, sg + 78)}, ${Math.min(255, sb + 95)}, 0.85)`);
  bounce.addColorStop(0.55, `rgba(${sr}, ${sg}, ${sb}, 0.35)`);
  bounce.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bounce;
  ctx.beginPath();
  ctx.arc(cx, cy, ir, 0, Math.PI * 2);
  ctx.fill();

  // Delicate radial crystalline iris fibers
  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(255,255,255,0.22)" : "rgba(18, 10, 42, 0.25)";
    ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (ir * 0.36), cy + Math.sin(a) * (ir * 0.36));
    ctx.lineTo(cx + Math.cos(a) * (ir * 0.9), cy + Math.sin(a) * (ir * 0.9));
    ctx.stroke();
  }

  // Soft inner dark ring around pupil for depth
  const darkTop = ctx.createRadialGradient(cx, cy - ir * 0.2, ir * 0.1, cx, cy, ir * 0.72);
  darkTop.addColorStop(0, "rgba(15, 8, 30, 0.72)");
  darkTop.addColorStop(0.65, "rgba(15, 8, 30, 0.12)");
  darkTop.addColorStop(1, "rgba(15, 8, 30, 0)");
  ctx.fillStyle = darkTop;
  ctx.beginPath();
  ctx.arc(cx, cy, ir * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // Cute large velvety pupil
  ctx.fillStyle = "#100820";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, ir * 0.44, ir * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny warm pink/violet sparkle dot at bottom-left of pupil
  ctx.fillStyle = "rgba(244, 174, 255, 0.78)";
  ctx.beginPath();
  ctx.arc(cx - ir * 0.36, cy + ir * 0.42, ir * 0.13, 0, Math.PI * 2);
  ctx.fill();

  // Subtle pastel blue sparkle dot at lower-right of iris
  ctx.fillStyle = "rgba(165, 243, 252, 0.75)";
  ctx.beginPath();
  ctx.arc(cx + ir * 0.4, cy + ir * 0.34, ir * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Primary large glossy studio catchlight (upper-left)
  ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
  ctx.beginPath();
  ctx.ellipse(cx - ir * 0.34, cy - ir * 0.34, ir * 0.25, ir * 0.2, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Secondary crisp round catchlight (upper-right)
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.beginPath();
  ctx.arc(cx + ir * 0.38, cy - ir * 0.26, ir * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Tiny star twinkle catchlight (lower center-left)
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(cx - ir * 0.16, cy + ir * 0.54, ir * 0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a velvety stylized skin texture for the rounded head sphere:
 * front center of a SphereGeometry faces +X (u=0.5) when rotated -PI/2 around Y.
 * Paints warm rosy cheeks, subtle nose warmth, delicate freckles, beauty mark,
 * and soft airbrushed eye/brow transitions.
 */
export function createStylizedFaceTexture(
  skinHex: string,
  face: FaceParams,
  makeup: MakeupParams,
  gender: "female" | "male" = "female"
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const [r, g, b] = hexToRgb(skinHex || "#fce0cf");
  const shift =
    face.undertone === "warm"
      ? [6, 1, -4]
      : face.undertone === "golden"
      ? [8, 5, -9]
      : face.undertone === "cool"
      ? [4, -2, 6]
      : face.undertone === "olive"
      ? [-2, 4, -6]
      : face.undertone === "deep"
      ? [-8, -6, -4]
      : [0, 0, 0];

  const br = Math.min(255, Math.max(25, r + shift[0]));
  const bg = Math.min(255, Math.max(20, g + shift[1]));
  const bb = Math.min(255, Math.max(18, b + shift[2]));

  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, w, h);

  // Soft studio frontal illumination warmth
  const faceGlow = ctx.createRadialGradient(512, 245, 22, 512, 260, 210);
  faceGlow.addColorStop(0, `rgba(${Math.min(255, br + 12)},${Math.min(255, bg + 9)},${Math.min(255, bb + 7)},0.45)`);
  faceGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, w, h);

  // Adorable rosy blush ovals on cheeks (sits at u ~ 0.43 and 0.57, v ~ 0.57 => y ~ 292)
  const blushAmt = Math.max(gender === "female" ? 0.36 : 0.24, makeup.blush * 0.65);
  const drawBlush = (cx: number, cy: number, rx: number, ry: number, alpha: number, rgb = "244, 128, 148") => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gr.addColorStop(0.6, `rgba(${rgb}, ${alpha * 0.4})`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawBlush(422, 290, 56, 36, blushAmt);
  drawBlush(602, 290, 56, 36, blushAmt);
  drawBlush(512, 274, 24, 15, blushAmt * 0.45); // cute nose blush

  // Soft pastel eyeshadow halo above eyes
  if (makeup.eyeshadow > 0.05 || gender === "female") {
    const [er, eg, eb] = hexToRgb(makeup.eyeshadowColor || "#e9a8c9");
    const eAlpha = Math.max(gender === "female" ? 0.16 : 0, makeup.eyeshadow * 0.36);
    drawBlush(454, 240, 42, 24, eAlpha, `${er},${eg},${eb}`);
    drawBlush(570, 240, 42, 24, eAlpha, `${er},${eg},${eb}`);
  }

  // Subtle dewy cheek highlighter dots
  const hiAmt = Math.max(0.18, makeup.highlighter * 0.42);
  drawBlush(414, 274, 22, 12, hiAmt, "255,250,255");
  drawBlush(610, 274, 22, 12, hiAmt, "255,250,255");
  drawBlush(512, 268, 12, 8, hiAmt * 0.9, "255,252,255");

  // Cute nose-bridge & cheek freckles when enabled
  if (face.freckles > 0.04) {
    ctx.fillStyle = `rgba(${Math.max(40, br - 72)}, ${Math.max(30, bg - 76)}, ${Math.max(25, bb - 76)}, ${Math.min(0.65, face.freckles * 0.65)})`;
    const spots = [
      [428, 282], [438, 288], [418, 289], [446, 279], [432, 294],
      [596, 282], [586, 288], [606, 289], [578, 279], [592, 294],
      [498, 276], [526, 276], [512, 279],
    ];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2 + (fx % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Optional beauty mark
  if (face.beautyMark) {
    ctx.fillStyle = `rgba(${Math.max(25, br - 110)}, ${Math.max(20, bg - 110)}, ${Math.max(18, bb - 110)}, 0.8)`;
    ctx.beginPath();
    ctx.arc(576, 304, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a crisp color-blocked streetwear hoodie / bomber jacket texture
 * inspired by the reference duo — ribbed trims, diagonal white pocket welts,
 * zipper seam, subtle stitching, and an original BuddyAI monogram patch.
 */
export function createStreetwearJacketTexture(
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
  monogram: string = "B",
  variant: "colorblock" | "solid_rib" = "colorblock"
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);

  if (variant === "colorblock") {
    // Upper sky/cyan block, lower blush/secondary block
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(0, 0, size, size * 0.42);
    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, size * 0.42, size, size * 0.46);
    // Crisp white dividing piping
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, size * 0.415, size, 8);
  } else {
    // Soft vertical gradient sheen for purple/pastel bomber jacket
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, primaryHex);
    g.addColorStop(1, secondaryHex || primaryHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle knitted fleece micro-weave
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Ribbed hem cuff with crisp twin athletic stripes
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, size * 0.87, size, size * 0.13);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, size * 0.9, size, 6);
  ctx.fillRect(0, size * 0.945, size, 6);

  // Diagonal white pocket welts on front
  ctx.fillStyle = "#f8fafc";
  ctx.save();
  ctx.translate(150, 345);
  ctx.rotate(-0.22);
  ctx.fillRect(-10, -34, 18, 68);
  ctx.restore();

  ctx.save();
  ctx.translate(362, 345);
  ctx.rotate(0.22);
  ctx.fillRect(-8, -34, 18, 68);
  ctx.restore();

  // Varsity-style original BuddyAI monogram patch on left chest
  if (monogram) {
    ctx.save();
    ctx.font = "900 58px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#f8fafc";
    ctx.strokeText(monogram, 348, 178);
    ctx.fillStyle = accentHex;
    ctx.fillText(monogram, 348, 178);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates soft washed denim or cotton pants texture with subtle seam lines.
 */
export function createDenimTexture(baseHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Diagonal twill weave
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Subtle top-to-bottom fade
  const fade = ctx.createLinearGradient(0, 0, 0, size);
  fade.addColorStop(0, "rgba(0,0,0,0.12)");
  fade.addColorStop(0.5, "rgba(255,255,255,0.06)");
  fade.addColorStop(1, "rgba(0,0,0,0.14)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the signature dreamy pastel studio backdrop (blush pink -> pearl
 * lavender -> sky blue with soft neon floor bounce) matching the uploaded
 * reference aesthetic.
 */
export function createPastelStudioBackdrop(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Horizontal blush-pink -> pearl-lavender -> sky-blue gradient
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0, "#ffe0ee");
  hGrad.addColorStop(0.32, "#f8e2f6");
  hGrad.addColorStop(0.55, "#ede4ff");
  hGrad.addColorStop(0.82, "#dff0ff");
  hGrad.addColorStop(1, "#d3ecff");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft overhead studio dome brightness
  const topGlow = ctx.createRadialGradient(w * 0.5, h * 0.25, 40, w * 0.5, h * 0.35, w * 0.65);
  topGlow.addColorStop(0, "rgba(255, 255, 255, 0.72)");
  topGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h);

  // Soft neon pink & cyan glow strips along studio floor horizon
  const drawNeonGlow = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawNeonGlow(w * 0.18, h * 0.74, 240, 62, "rgba(255, 108, 186, 0.52)");
  drawNeonGlow(w * 0.82, h * 0.74, 240, 62, "rgba(92, 224, 255, 0.52)");
  drawNeonGlow(w * 0.5, h * 0.78, 280, 50, "rgba(196, 152, 255, 0.34)");

  // Subtle floor fade
  const floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
  floor.addColorStop(0, "rgba(244, 232, 255, 0)");
  floor.addColorStop(0.55, "rgba(232, 222, 252, 0.5)");
  floor.addColorStop(1, "rgba(214, 212, 248, 0.78)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
