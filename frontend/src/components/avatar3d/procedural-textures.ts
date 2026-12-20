import * as THREE from "three";
import type { FaceParams, FabricType, MakeupParams, PatternType } from "@/lib/types";

export function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || "#d49c78").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16) || 0xd49c78;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Generates a high-resolution (1024x1024) procedural PBR face skin + makeup
 * diffuse texture inspired by Character Creator 4 studio portraits:
 * soft subsurface blush transitions, subtle pores, feathered brows,
 * tear-duct shading, natural lip gradient, and realistic under-eye softness.
 */
export function createFaceTexture(face: FaceParams, makeup: MakeupParams): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const [r, g, b] = hexToRgb(face.skinTone);
  const undertoneShift =
    face.undertone === "warm"
      ? [10, 2, -6]
      : face.undertone === "golden"
      ? [12, 6, -12]
      : face.undertone === "cool"
      ? [4, -3, 9]
      : face.undertone === "olive"
      ? [-2, 6, -8]
      : face.undertone === "deep"
      ? [-10, -8, -6]
      : [0, 0, 0];

  const baseR = Math.min(255, Math.max(20, r + undertoneShift[0]));
  const baseG = Math.min(255, Math.max(15, g + undertoneShift[1]));
  const baseB = Math.min(255, Math.max(12, b + undertoneShift[2]));

  // Smooth base tone with gentle radial center glow (studio key-light feel)
  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, size, size);

  const centerGlow = ctx.createRadialGradient(512, 495, 40, 512, 512, 340);
  centerGlow.addColorStop(0, `rgba(${Math.min(255, baseR + 14)},${Math.min(255, baseG + 10)},${Math.min(255, baseB + 8)},0.35)`);
  centerGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, size, size);

  // Fine organic skin micro-texture
  const grainCount = Math.floor(Math.max(0.15, face.skinTexture) * 5200);
  for (let i = 0; i < grainCount; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const delta = Math.random() > 0.5 ? 8 : -8;
    ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, baseR + delta))},${Math.max(0, Math.min(255, baseG + delta))},${Math.max(0, Math.min(255, baseB + delta))},0.045)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Foundation smoothing
  if (makeup.foundation > 0) {
    ctx.fillStyle = `rgba(${Math.min(255, baseR + 10)},${Math.min(255, baseG + 8)},${Math.min(255, baseB + 7)},${makeup.foundation * 0.18})`;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle subsurface shadow under cheekbones & jawline (front sits at u=0.5 => x=512)
  const contourStrength = Math.max(0.16, makeup.contour);
  const drawShade = (cx: number, cy: number, rx: number, alpha: number, color?: string) => {
    const grad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    grad.addColorStop(0, color || `rgba(${Math.max(0, baseR - 46)},${Math.max(0, baseG - 40)},${Math.max(0, baseB - 34)},${alpha})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  };

  // Jaw / temple / cheek contour
  drawShade(370, 595, 95, contourStrength * 0.32);
  drawShade(654, 595, 95, contourStrength * 0.32);
  drawShade(512, 690, 88, 0.16); // under-lip chin shadow
  drawShade(482, 540, 26, 0.18); // nose side left
  drawShade(542, 540, 26, 0.18); // nose side right
  drawShade(512, 566, 22, 0.22); // under nose tip

  // Soft eye-socket occlusion shading
  drawShade(450, 468, 48, 0.22);
  drawShade(574, 468, 48, 0.22);

  // Rose-peach subsurface blush on cheekbones & nose tip
  const blushAlpha = Math.max(0.18, makeup.blush * 0.45);
  drawShade(408, 536, 78, blushAlpha, `rgba(222, 112, 122, ${blushAlpha})`);
  drawShade(616, 536, 78, blushAlpha, `rgba(222, 112, 122, ${blushAlpha})`);
  drawShade(512, 550, 26, blushAlpha * 0.38, `rgba(222, 112, 122, ${blushAlpha * 0.38})`);

  // Soft highlighter on nose bridge, cupid's bow & cheekbones
  const glowAlpha = Math.max(0.18, makeup.highlighter * 0.42);
  drawShade(512, 514, 22, glowAlpha, `rgba(255, 248, 242, ${glowAlpha})`);
  drawShade(512, 548, 12, glowAlpha * 0.9, `rgba(255, 250, 245, ${glowAlpha * 0.9})`);
  drawShade(512, 588, 12, glowAlpha * 0.65, `rgba(255, 248, 244, ${glowAlpha * 0.65})`);
  drawShade(406, 502, 42, glowAlpha * 0.65, `rgba(255, 248, 244, ${glowAlpha * 0.65})`);
  drawShade(618, 502, 42, glowAlpha * 0.65, `rgba(255, 248, 244, ${glowAlpha * 0.65})`);

  // Eyeshadow blending halo
  if (makeup.eyeshadow > 0.02) {
    const [er, eg, eb] = hexToRgb(makeup.eyeshadowColor);
    drawShade(450, 456, 42, makeup.eyeshadow * 0.45, `rgba(${er},${eg},${eb},${makeup.eyeshadow * 0.45})`);
    drawShade(574, 456, 42, makeup.eyeshadow * 0.45, `rgba(${er},${eg},${eb},${makeup.eyeshadow * 0.45})`);
  }

  // Painted feathered eyebrow shadow for ultra-soft realism
  ctx.strokeStyle = "rgba(75, 58, 48, 0.36)";
  ctx.lineCap = "round";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(418, 420);
  ctx.quadraticCurveTo(450, 408, 480, 417);
  ctx.moveTo(544, 417);
  ctx.quadraticCurveTo(574, 408, 606, 420);
  ctx.stroke();

  // Soft outer lip tint halo matching lipstick color
  const [lr, lg, lb] = hexToRgb(makeup.lipstickColor);
  drawShade(512, 622, 46, Math.max(0.2, makeup.lipstickOpacity * 0.38), `rgba(${lr},${lg},${lb},${Math.max(0.2, makeup.lipstickOpacity * 0.38)})`);

  // Freckles across nose & cheeks
  if (face.freckles > 0.05) {
    const count = Math.floor(face.freckles * 85);
    ctx.fillStyle = `rgba(${Math.max(0, baseR - 64)},${Math.max(0, baseG - 54)},${Math.max(0, baseB - 46)},0.44)`;
    for (let i = 0; i < count; i++) {
      const x = 395 + Math.random() * 234;
      const y = 504 + Math.random() * 68;
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + Math.random() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Beauty mark
  if (face.beautyMark) {
    ctx.fillStyle = "rgba(42, 26, 20, 0.72)";
    ctx.beginPath();
    ctx.arc(588, 568, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a realistic multi-strand hair texture with silky sheen and smooth
 * root-to-tip ombre transition (e.g., ash-blonde roots -> muted teal tips).
 */
export function createHairStrandTexture(rootHex: string, tipHex: string, highlightStrength: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const blend = Math.max(0.0, Math.min(1.0, highlightStrength));
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, rootHex);
  grad.addColorStop(0.42, rootHex);
  if (blend > 0.08) {
    grad.addColorStop(0.75, tipHex);
    grad.addColorStop(1.0, tipHex);
  } else {
    grad.addColorStop(1.0, rootHex);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine silky vertical hair strand lines & anisotropic specular highlights
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 512;
    const isLight = Math.random() > 0.55;
    ctx.strokeStyle = isLight
      ? `rgba(255, 255, 255, ${0.05 + Math.random() * 0.14})`
      : `rgba(15, 18, 22, ${0.06 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (Math.random() - 0.5) * 14, 170, x + (Math.random() - 0.5) * 14, 340, x + (Math.random() - 0.5) * 8, 512);
    ctx.stroke();
  }

  // Glossy crown highlight band
  const sheen = ctx.createLinearGradient(0, 60, 0, 220);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.18)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 60, 512, 160);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic radial iris texture with limbal ring & fiber striations.
 */
export function createIrisTexture(eyeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const [r, g, b] = hexToRgb(eyeHex);

  ctx.fillStyle = `rgb(${Math.max(0, r - 35)},${Math.max(0, g - 35)},${Math.max(0, b - 35)})`;
  ctx.fillRect(0, 0, 256, 256);

  const irisGrad = ctx.createRadialGradient(128, 128, 22, 128, 128, 118);
  irisGrad.addColorStop(0, `rgb(${Math.min(255, r + 35)},${Math.min(255, g + 25)},${Math.min(255, b + 15)})`);
  irisGrad.addColorStop(0.65, `rgb(${r},${g},${b})`);
  irisGrad.addColorStop(0.92, `rgb(${Math.max(0, r - 48)},${Math.max(0, g - 48)},${Math.max(0, b - 48)})`);
  irisGrad.addColorStop(1, "#09090b");
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(255,255,255,0.12)` : `rgba(0,0,0,0.22)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }

  // Crisp pupil
  ctx.fillStyle = "#08080a";
  ctx.beginPath();
  ctx.arc(128, 128, 42, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural fabric & pattern PBR textures for garments.
 */
export function createGarmentTexture(
  primary: string,
  secondary: string,
  pattern: PatternType = "solid",
  fabric: FabricType = "cotton",
  embroidery: string = "none"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  if (pattern === "ombre") {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, primary);
    grad.addColorStop(1, secondary || "#ec4899");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  } else {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
  }

  ctx.globalAlpha = fabric === "denim" ? 0.14 : fabric === "knit" ? 0.12 : 0.05;
  ctx.strokeStyle = "#ffffff";
  const step = fabric === "knit" ? 12 : fabric === "denim" ? 8 : 16;
  for (let i = 0; i < 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const sec = secondary || "#f59e0b";

  if (pattern === "stripes") {
    ctx.fillStyle = sec;
    for (let x = 0; x < 512; x += 48) ctx.fillRect(x, 0, 14, 512);
  } else if (pattern === "plaid") {
    ctx.fillStyle = sec;
    ctx.globalAlpha = 0.42;
    for (let x = 0; x < 512; x += 64) {
      ctx.fillRect(x, 0, 18, 512);
      ctx.fillRect(0, x, 512, 18);
    }
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    for (let x = 32; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.moveTo(0, x);
      ctx.lineTo(512, x);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "polka") {
    ctx.fillStyle = sec;
    for (let y = 24; y < 512; y += 64) {
      for (let x = 24; x < 512; x += 64) {
        const offset = (Math.floor(y / 64) % 2) * 32;
        ctx.beginPath();
        ctx.arc((x + offset) % 512, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === "floral") {
    for (let y = 40; y < 512; y += 96) {
      for (let x = 40; x < 512; x += 96) {
        ctx.fillStyle = sec;
        for (let p = 0; p < 5; p++) {
          const ang = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14, 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === "paisley" || pattern === "embroidered") {
    ctx.strokeStyle = sec;
    ctx.lineWidth = 4;
    for (let y = 48; y < 512; y += 96) {
      for (let x = 48; x < 512; x += 96) {
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.fillStyle = sec;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + 48, y - 16);
        ctx.lineTo(x + 62, y);
        ctx.lineTo(x + 48, y + 16);
        ctx.lineTo(x + 34, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  } else if (pattern === "geometric") {
    ctx.strokeStyle = sec;
    ctx.lineWidth = 5;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        const py = y + ((x / 32) % 2 === 0 ? 0 : 28);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }

  if (embroidery && embroidery !== "none") {
    ctx.fillStyle = embroidery === "mirror_work" ? "#e0f2fe" : sec;
    ctx.fillRect(0, 466, 512, 10);
    ctx.fillRect(0, 488, 512, 18);
    for (let x = 16; x < 512; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 456, embroidery === "mirror_work" ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function getFabricMaterialProps(fabric: FabricType = "cotton") {
  switch (fabric) {
    case "silk":
    case "satin":
      return { roughness: 0.28, metalness: 0.14 };
    case "velvet":
      return { roughness: 0.88, metalness: 0.05 };
    case "leather":
      return { roughness: 0.34, metalness: 0.2 };
    case "metallic":
      return { roughness: 0.22, metalness: 0.78 };
    case "chiffon":
      return { roughness: 0.55, metalness: 0.05 };
    case "denim":
      return { roughness: 0.85, metalness: 0.0 };
    case "knit":
    case "fleece":
      return { roughness: 0.92, metalness: 0.0 };
    default:
      return { roughness: 0.68, metalness: 0.02 };
  }
}
