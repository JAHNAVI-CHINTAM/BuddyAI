import * as THREE from "three";
import type { FaceParams, MakeupParams } from "@/lib/types";
import { hexToRgb } from "./procedural-textures";

/**
 * Generates an ultra-vibrant, tall, glossy 512x512 stylized gem iris texture
 * matching the expressive violet/indigo/blue sparkle eyes in the reference image.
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

  // Clean bright white sclera with very soft upper lash ambient shadow
  ctx.fillStyle = "#fdfaff";
  ctx.fillRect(0, 0, size, size);

  const upperShade = ctx.createLinearGradient(0, 0, 0, size * 0.4);
  upperShade.addColorStop(0, "rgba(155, 130, 195, 0.42)");
  upperShade.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = upperShade;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2 + 10;
  // Slightly smaller gem iris so crisp bright white sclera frames BOTH sides cleanly!
  const irX = size * 0.31;
  const irY = size * 0.335;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, irX, irY, 0, 0, Math.PI * 2);
  // Rich deep outer limbal ring
  ctx.fillStyle = `rgb(${Math.max(8, r - 85)}, ${Math.max(6, g - 80)}, ${Math.max(22, b - 72)})`;
  ctx.fill();
  ctx.clip();

  // Saturated jewel gradient: deep indigo top -> rich iris mid -> glowing magenta/cyan lower bounce
  const [sr, sg, sb] = secondaryHex
    ? hexToRgb(secondaryHex)
    : [
        Math.min(255, r + 52),
        Math.min(255, g + 34),
        Math.min(255, b + 95),
      ];

  const grad = ctx.createLinearGradient(0, cy - irY, 0, cy + irY);
  grad.addColorStop(0.0, `rgb(${Math.max(12, Math.round(r * 0.25))}, ${Math.max(8, Math.round(g * 0.22))}, ${Math.max(30, Math.round(b * 0.42))})`);
  grad.addColorStop(0.32, `rgb(${Math.max(24, Math.round(r * 0.58))}, ${Math.max(14, Math.round(g * 0.45))}, ${Math.max(58, Math.round(b * 0.78))})`);
  grad.addColorStop(0.65, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(0.88, `rgb(${sr}, ${sg}, ${sb})`);
  grad.addColorStop(1.0, `rgb(${Math.min(255, sr + 55)}, ${Math.min(255, sg + 60)}, ${Math.min(255, sb + 70)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - irX, cy - irY, irX * 2, irY * 2);

  // Luminous lower crescent bounce (signature cute glowing anime-toy eye look!)
  const bounce = ctx.createRadialGradient(cx, cy + irY * 0.56, irX * 0.06, cx, cy + irY * 0.52, irX * 0.78);
  bounce.addColorStop(0, "rgba(216, 175, 255, 0.92)");
  bounce.addColorStop(0.38, "rgba(115, 185, 255, 0.55)");
  bounce.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bounce;
  ctx.beginPath();
  ctx.ellipse(cx, cy, irX, irY, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp subtle radial iris rays
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(255,255,255,0.2)" : "rgba(16, 6, 38, 0.34)";
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (irX * 0.34), cy + Math.sin(a) * (irY * 0.34));
    ctx.lineTo(cx + Math.cos(a) * (irX * 0.9), cy + Math.sin(a) * (irY * 0.9));
    ctx.stroke();
  }

  // Deep velvety oval pupil
  ctx.fillStyle = "#0e0620";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 8, irX * 0.48, irY * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner dark shadow crescent along top of iris for depth
  const topShadow = ctx.createLinearGradient(0, cy - irY, 0, cy - irY * 0.05);
  topShadow.addColorStop(0, "rgba(12, 4, 28, 0.72)");
  topShadow.addColorStop(1, "rgba(12, 4, 28, 0)");
  ctx.fillStyle = topShadow;
  ctx.fillRect(cx - irX, cy - irY, irX * 2, irY);

  // Cute glowing magenta/pink sparkle dot at lower-left
  ctx.fillStyle = "rgba(255, 165, 232, 0.9)";
  ctx.beginPath();
  ctx.ellipse(cx - irX * 0.36, cy + irY * 0.42, irX * 0.14, irY * 0.11, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Soft pastel blue sparkle dot at lower-right
  ctx.fillStyle = "rgba(155, 235, 255, 0.85)";
  ctx.beginPath();
  ctx.arc(cx + irX * 0.38, cy + irY * 0.36, irX * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // BIG crisp primary white studio catchlight (upper-left)
  ctx.fillStyle = "rgba(255, 255, 255, 0.99)";
  ctx.beginPath();
  ctx.ellipse(cx - irX * 0.34, cy - irY * 0.34, irX * 0.28, irY * 0.23, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Crisp secondary round catchlight (upper-right)
  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  ctx.beginPath();
  ctx.arc(cx + irX * 0.38, cy - irY * 0.28, irX * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Tiny twinkle dot (lower-center)
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.beginPath();
  ctx.arc(cx - irX * 0.14, cy + irY * 0.56, irX * 0.065, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a warm velvety stylized skin texture for the rounded head sphere.
 * Because ACES tone-mapping + studio fill lighten sRGB slightly, base skin tone
 * is gently warmed and blush gradients are rich & softly airbrushed.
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

  const [r, g, b] = hexToRgb(skinHex || "#f8ceb6");
  const shift =
    face.undertone === "warm"
      ? [6, -3, -8]
      : face.undertone === "golden"
      ? [8, 2, -12]
      : face.undertone === "cool"
      ? [4, -4, 3]
      : face.undertone === "olive"
      ? [-2, 2, -8]
      : face.undertone === "deep"
      ? [-8, -6, -4]
      : [0, -2, -4];

  const br = Math.min(255, Math.max(25, r + shift[0]));
  const bg = Math.min(255, Math.max(20, g + shift[1]));
  const bb = Math.min(255, Math.max(18, b + shift[2]));

  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, w, h);

  // Warm soft rosy center glow
  const faceGlow = ctx.createRadialGradient(512, 240, 20, 512, 255, 220);
  faceGlow.addColorStop(0, `rgba(${Math.min(255, br + 10)},${Math.min(255, bg + 4)},${Math.min(255, bb + 2)},0.4)`);
  faceGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, w, h);

  const drawBlush = (cx: number, cy: number, rx: number, ry: number, alpha: number, rgb = "240, 108, 126") => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gr.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.45})`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Rich soft rosy cheeks visible right below the big glossy eyes!
  const blushAmt = Math.max(gender === "female" ? 0.56 : 0.4, makeup.blush * 0.78);
  drawBlush(424, 294, 62, 40, blushAmt);
  drawBlush(600, 294, 62, 40, blushAmt);
  drawBlush(512, 276, 28, 18, blushAmt * 0.42); // cute nose warmth

  // Subtle warm contour along lower jaw & forehead temples
  drawBlush(360, 240, 75, 110, 0.14, "214, 134, 132");
  drawBlush(664, 240, 75, 110, 0.14, "214, 134, 132");

  // Soft pastel peach-lavender eyeshadow tint above upper lids
  if (makeup.eyeshadow > 0.04 || gender === "female") {
    const [er, eg, eb] = hexToRgb(makeup.eyeshadowColor || "#e69ac2");
    const eAlpha = Math.max(gender === "female" ? 0.24 : 0.08, makeup.eyeshadow * 0.42);
    drawBlush(452, 232, 44, 24, eAlpha, `${er},${eg},${eb}`);
    drawBlush(572, 232, 44, 24, eAlpha, `${er},${eg},${eb}`);
  }

  // Cute freckles when enabled
  if (face.freckles > 0.04) {
    ctx.fillStyle = `rgba(${Math.max(40, br - 76)}, ${Math.max(30, bg - 76)}, ${Math.max(25, bb - 76)}, ${Math.min(0.65, face.freckles * 0.7)})`;
    const spots = [
      [428, 286], [438, 292], [418, 293], [446, 283], [432, 298],
      [596, 286], [586, 292], [606, 293], [578, 283], [592, 298],
      [498, 280], [526, 280], [512, 283],
    ];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3 + (fx % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (face.beautyMark) {
    ctx.fillStyle = `rgba(${Math.max(25, br - 115)}, ${Math.max(20, bg - 115)}, ${Math.max(18, bb - 115)}, 0.85)`;
    ctx.beginPath();
    ctx.arc(576, 308, 3.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates clean streetwear bomber jacket fabric texture (color-blocked for boy,
 * sleek violet-lavender gradient for girl) WITHOUT wrapping pocket/monogram marks
 * onto the back view!
 */
export function createStreetwearJacketTexture(
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
  variant: "colorblock" | "solid_rib" = "colorblock"
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  if (variant === "colorblock") {
    // Rich cyan upper chest, blush pink lower body, crisp white piping divider
    ctx.fillStyle = secondaryHex; // sky cyan
    ctx.fillRect(0, 0, size, size * 0.44);
    ctx.fillStyle = primaryHex; // soft bubblegum pink
    ctx.fillRect(0, size * 0.44, size, size * 0.44);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, size * 0.432, size, 10);
  } else {
    // Cozy violet-lavender bomber fabric with soft vertical depth
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, primaryHex);
    g.addColorStop(0.55, primaryHex);
    g.addColorStop(1, secondaryHex || primaryHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle knitted fleece micro-weave + soft stitch seams
  ctx.globalAlpha = 0.055;
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Ribbed hem band with twin crisp athletic stripes
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, size * 0.87, size, size * 0.13);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, size * 0.902, size, 7);
  ctx.fillRect(0, size * 0.946, size, 7);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an alpha-backed varsity monogram chest emblem placed cleanly ONLY
 * on the front left chest of the bomber jacket!
 */
export function createMonogramPatchTexture(letter: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.font = "900 italic 92px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#ffffff";
  ctx.lineJoin = "round";
  ctx.strokeText(letter, size / 2, size / 2 + 4);
  ctx.fillStyle = bgHex;
  ctx.fillText(letter, size / 2, size / 2 + 4);
  ctx.lineWidth = 4;
  ctx.strokeStyle = fgHex;
  ctx.strokeText(letter, size / 2, size / 2 + 4);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates soft washed denim texture with delicate twill grain and vertical seam shading.
 */
export function createDenimTexture(baseHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const fade = ctx.createLinearGradient(0, 0, 0, size);
  fade.addColorStop(0, "rgba(0,0,0,0.16)");
  fade.addColorStop(0.45, "rgba(255,255,255,0.1)");
  fade.addColorStop(1, "rgba(0,0,0,0.18)");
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
 * Soft radial airbrushed blush disc texture so cheek warmth melts seamlessly
 * into the skin with zero harsh circular edges!
 */
export function createSoftBlushTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, "rgba(255, 118, 152, 0.92)");
  g.addColorStop(0.42, "rgba(255, 130, 160, 0.45)");
  g.addColorStop(1.0, "rgba(255, 140, 170, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the signature dreamy pastel studio backdrop (warm blush pink ->
 * pearl lavender -> pastel sky blue) matching the uploaded reference photo!
 */
export function createPastelStudioBackdrop(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.0, "#f9c6df");
  hGrad.addColorStop(0.28, "#f7d4ec");
  hGrad.addColorStop(0.52, "#e5dcf9");
  hGrad.addColorStop(0.78, "#cfe4fb");
  hGrad.addColorStop(1.0, "#bfe0fb");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft studio spotlight center glow (keeps pastel vibrant without washing out characters!)
  const center = ctx.createRadialGradient(w * 0.5, h * 0.34, 40, w * 0.5, h * 0.38, w * 0.6);
  center.addColorStop(0, "rgba(255, 248, 255, 0.55)");
  center.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = center;
  ctx.fillRect(0, 0, w, h);

  // Soft out-of-focus neon pink & cyan horizon glow matching reference studio floor!
  const glow = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  glow(w * 0.16, h * 0.72, 230, 56, "rgba(255, 92, 178, 0.5)");
  glow(w * 0.84, h * 0.72, 230, 56, "rgba(68, 214, 255, 0.52)");
  glow(w * 0.5, h * 0.76, 260, 48, "rgba(182, 134, 255, 0.32)");

  // Subtle floor depth gradient
  const floor = ctx.createLinearGradient(0, h * 0.7, 0, h);
  floor.addColorStop(0, "rgba(232, 214, 252, 0)");
  floor.addColorStop(0.5, "rgba(220, 206, 248, 0.45)");
  floor.addColorStop(1, "rgba(202, 196, 244, 0.72)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.7, w, h * 0.3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
