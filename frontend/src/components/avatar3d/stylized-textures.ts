import * as THREE from "three";
import type { FaceParams, MakeupParams } from "@/lib/types";
import { hexToRgb } from "./procedural-textures";

/**
 * Generates a polished, natural stylized 512x512 human iris texture in the
 * Snapchat 3D Bitmoji aesthetic: crisp bright sclera, well-proportioned iris
 * with dark limbal ring, delicate radial fibers, rich natural/stylized color,
 * crisp pupil, soft upper-lid shadow, and realistic dual studio catchlights.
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

  const [r, g, b] = hexToRgb(baseHex || "#5c3b28");

  // Clean soft off-white sclera (slightly warm, natural — not sterile neon white)
  ctx.fillStyle = "#faf8f7";
  ctx.fillRect(0, 0, size, size);

  // Subtle soft vignette at outer sclera edges for realistic curvature depth
  const scleraShade = ctx.createRadialGradient(size / 2, size / 2, size * 0.24, size / 2, size / 2, size * 0.56);
  scleraShade.addColorStop(0, "rgba(255,255,255,0)");
  scleraShade.addColorStop(1, "rgba(195,180,192,0.28)");
  ctx.fillStyle = scleraShade;
  ctx.fillRect(0, 0, size, size);

  // Gentle upper eyelid ambient shadow across top edge of eye
  const upperShade = ctx.createLinearGradient(0, size * 0.12, 0, size * 0.42);
  upperShade.addColorStop(0, "rgba(110, 88, 108, 0.34)");
  upperShade.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = upperShade;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  // Equirectangular SphereGeometry UV correction: front visible eye hemisphere
  // spans ~u=[0.34..0.66], v=[0.22..0.78] — so sizing iris X/Y to 0.125 / 0.21
  // reveals crisp bright white sclera cleanly on BOTH left and right corners!
  const irX = size * 0.122;
  const irY = size * 0.205;
  const irR = irY;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, irX, irY, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${Math.max(10, Math.round(r * 0.26))}, ${Math.max(8, Math.round(g * 0.24))}, ${Math.max(12, Math.round(b * 0.3))})`;
  ctx.fill();
  ctx.clip();

  // Smooth inner iris gradient (deep top under upper lash, warm luminous lower arc)
  const [sr, sg, sb] = secondaryHex
    ? hexToRgb(secondaryHex)
    : [Math.min(255, r + 48), Math.min(255, g + 38), Math.min(255, b + 52)];

  const irisGrad = ctx.createLinearGradient(0, cy - irY, 0, cy + irY);
  irisGrad.addColorStop(0.0, `rgb(${Math.max(10, Math.round(r * 0.3))}, ${Math.max(8, Math.round(g * 0.26))}, ${Math.max(14, Math.round(b * 0.38))})`);
  irisGrad.addColorStop(0.45, `rgb(${r}, ${g}, ${b})`);
  irisGrad.addColorStop(0.82, `rgb(${sr}, ${sg}, ${sb})`);
  irisGrad.addColorStop(1.0, `rgb(${Math.min(255, sr + 32)}, ${Math.min(255, sg + 28)}, ${Math.min(255, sb + 36)})`);
  ctx.fillStyle = irisGrad;
  ctx.fillRect(cx - irX, cy - irY, irX * 2, irY * 2);

  // Subtle organic radial iris fibers (scaled for equirectangular aspect!)
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(18, 12, 24, 0.22)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (irX * 0.36), cy + Math.sin(a) * (irY * 0.36));
    ctx.lineTo(cx + Math.cos(a) * (irX * 0.92), cy + Math.sin(a) * (irY * 0.92));
    ctx.stroke();
  }

  // Crisp velvety round pupil (compensated for UV stretch!)
  ctx.fillStyle = "#0e0a14";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, irX * 0.44, irY * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft upper iris shadow band
  const lidShadow = ctx.createLinearGradient(0, cy - irY, 0, cy - irY * 0.08);
  lidShadow.addColorStop(0, "rgba(16, 10, 24, 0.42)");
  lidShadow.addColorStop(1, "rgba(16, 10, 24, 0)");
  ctx.fillStyle = lidShadow;
  ctx.fillRect(cx - irX, cy - irY, irX * 2, irY);

  // Clean crisp studio catchlights!
  ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
  ctx.beginPath();
  ctx.ellipse(cx - irX * 0.36, cy - irY * 0.32, irX * 0.22, irY * 0.19, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.beginPath();
  ctx.ellipse(cx + irX * 0.34, cy + irY * 0.28, irX * 0.09, irY * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  void irR;
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates smooth stylized human skin shading for the Bitmoji-style head:
 * gentle forehead/chin illumination, soft sculpted temple & jaw contour,
 * warm understated cheek blush, subtle eye-socket & under-nose depth,
 * eyeshadow blending, optional freckles & beauty mark.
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

  const [r, g, b] = hexToRgb(skinHex || "#f1c2a5");
  const shift =
    face.undertone === "warm"
      ? [6, 0, -6]
      : face.undertone === "golden"
      ? [8, 3, -10]
      : face.undertone === "cool"
      ? [3, -2, 6]
      : face.undertone === "olive"
      ? [-2, 3, -7]
      : face.undertone === "deep"
      ? [-8, -6, -4]
      : [0, 0, 0];

  const br = Math.min(255, Math.max(25, r + shift[0]));
  const bg = Math.min(255, Math.max(20, g + shift[1]));
  const bb = Math.min(255, Math.max(18, b + shift[2]));

  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, w, h);

  const softOval = (cx: number, cy: number, rx: number, ry: number, alpha: number, rgb: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gr.addColorStop(0.58, `rgba(${rgb}, ${alpha * 0.36})`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Subtle center-face illumination (forehead, nose bridge, cheekbones, chin)
  softOval(512, 240, 120, 145, 0.24, `${Math.min(255, br + 22)},${Math.min(255, bg + 18)},${Math.min(255, bb + 14)}`);
  // Soft temple & jawline contour for dimensional stylized human look
  const shadeRgb = `${Math.max(0, br - 42)},${Math.max(0, bg - 38)},${Math.max(0, bb - 32)}`;
  softOval(365, 250, 72, 130, 0.16, shadeRgb);
  softOval(659, 250, 72, 130, 0.16, shadeRgb);
  softOval(512, 350, 110, 48, 0.14, shadeRgb);
  // Subtle eye-socket ambient occlusion
  softOval(462, 244, 42, 28, 0.16, shadeRgb);
  softOval(562, 244, 42, 28, 0.16, shadeRgb);

  // Soft healthy cheek blush (natural & flattering, NOT loud doll circles!)
  const blushAmt = Math.max(gender === "female" ? 0.28 : 0.16, makeup.blush * 0.45);
  softOval(432, 286, 54, 30, blushAmt, "228, 112, 122");
  softOval(592, 286, 54, 30, blushAmt, "228, 112, 122");
  softOval(512, 274, 18, 12, blushAmt * 0.28, "228, 112, 122");

  // Soft eyeshadow blending above eyes
  if (makeup.eyeshadow > 0.04 || gender === "female") {
    const [er, eg, eb] = hexToRgb(makeup.eyeshadowColor || "#d296a0");
    const eAlpha = Math.max(gender === "female" ? 0.18 : 0, makeup.eyeshadow * 0.35);
    softOval(462, 228, 36, 18, eAlpha, `${er},${eg},${eb}`);
    softOval(562, 228, 36, 18, eAlpha, `${er},${eg},${eb}`);
  }

  // Subtle nose-bridge & cheekbone satin highlight
  softOval(512, 256, 10, 26, 0.18, "255, 250, 246");
  softOval(432, 272, 24, 10, 0.15, "255, 248, 244");
  softOval(592, 272, 24, 10, 0.15, "255, 248, 244");

  // Delicate natural freckles when enabled
  if (face.freckles > 0.04) {
    ctx.fillStyle = `rgba(${Math.max(40, br - 72)}, ${Math.max(30, bg - 72)}, ${Math.max(25, bb - 72)}, ${Math.min(0.62, face.freckles * 0.65)})`;
    const spots = [
      [436, 282], [446, 288], [428, 289], [454, 279], [440, 294],
      [588, 282], [578, 288], [596, 289], [570, 279], [584, 294],
      [502, 274], [522, 274], [512, 277],
    ];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.9 + (fx % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (face.beautyMark) {
    ctx.fillStyle = `rgba(${Math.max(25, br - 115)}, ${Math.max(20, bg - 115)}, ${Math.max(18, bb - 115)}, 0.85)`;
    ctx.beginPath();
    ctx.arc(572, 304, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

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
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(0, 0, size, size * 0.44);
    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, size * 0.44, size, size * 0.44);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, size * 0.432, size, 9);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, primaryHex);
    g.addColorStop(0.55, primaryHex);
    g.addColorStop(1, secondaryHex || primaryHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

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

export function createMonogramPatchTexture(letter: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.font = "900 italic 88px sans-serif";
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

export function createDenimTexture(baseHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const fade = ctx.createLinearGradient(0, 0, 0, size);
  fade.addColorStop(0, "rgba(0,0,0,0.14)");
  fade.addColorStop(0.45, "rgba(255,255,255,0.08)");
  fade.addColorStop(1, "rgba(0,0,0,0.16)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftBlushTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, "rgba(232, 114, 134, 0.7)");
  g.addColorStop(0.45, "rgba(232, 126, 144, 0.28)");
  g.addColorStop(1.0, "rgba(232, 136, 154, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean, refined studio cyclorama backdrop with subtle pearl-lavender, soft
 * blush, and pastel sky-blue portrait depth (zero distracting neon bars).
 */
export function createPastelStudioBackdrop(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const hGrad = ctx.createLinearGradient(0, 0, w, h);
  hGrad.addColorStop(0.0, "#f5dce9");
  hGrad.addColorStop(0.45, "#ece6fa");
  hGrad.addColorStop(1.0, "#d8ebfb");
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  const center = ctx.createRadialGradient(w * 0.5, h * 0.32, 50, w * 0.5, h * 0.38, w * 0.58);
  center.addColorStop(0, "rgba(255, 253, 255, 0.72)");
  center.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = center;
  ctx.fillRect(0, 0, w, h);

  const floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
  floor.addColorStop(0, "rgba(224, 214, 246, 0)");
  floor.addColorStop(1, "rgba(196, 188, 232, 0.62)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
