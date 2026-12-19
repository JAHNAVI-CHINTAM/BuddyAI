import * as THREE from "three";
import type { FaceParams, FabricType, MakeupParams, PatternType } from "@/lib/types";

export function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || "#d49c78").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16) || 0xd49c78;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Generates a high-resolution procedural PBR face skin + makeup diffuse texture
 * mapped smoothly around the character's head sphere/ellipsoid.
 */
export function createFaceTexture(face: FaceParams, makeup: MakeupParams): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const [r, g, b] = hexToRgb(face.skinTone);
  const undertoneShift =
    face.undertone === "warm"
      ? [10, 2, -6]
      : face.undertone === "golden"
      ? [12, 6, -12]
      : face.undertone === "cool"
      ? [4, -4, 10]
      : face.undertone === "olive"
      ? [-2, 6, -8]
      : face.undertone === "deep"
      ? [-10, -8, -6]
      : [0, 0, 0];

  const baseR = Math.min(255, Math.max(20, r + undertoneShift[0]));
  const baseG = Math.min(255, Math.max(15, g + undertoneShift[1]));
  const baseB = Math.min(255, Math.max(12, b + undertoneShift[2]));

  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle skin pore/texture variation
  if (face.skinTexture > 0.05) {
    const count = Math.floor(face.skinTexture * 2600);
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const delta = Math.random() > 0.5 ? 10 : -10;
      ctx.fillStyle = `rgba(${Math.max(0, baseR + delta)},${Math.max(0, baseG + delta)},${Math.max(0, baseB + delta)},0.06)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Foundation smoothing sheen
  if (makeup.foundation > 0) {
    ctx.fillStyle = `rgba(${Math.min(255, baseR + 12)},${Math.min(255, baseG + 10)},${Math.min(255, baseB + 8)},${makeup.foundation * 0.22})`;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Front of UV sphere sits at x = 256 (u = 0.5)
  // Soft Contour around cheeks & jaw
  if (makeup.contour > 0.05) {
    const drawContour = (cx: number, cy: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 52);
      grad.addColorStop(0, `rgba(${Math.max(0, baseR - 48)},${Math.max(0, baseG - 40)},${Math.max(0, baseB - 34)},${makeup.contour * 0.45})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fill();
    };
    drawContour(192, 300);
    drawContour(320, 300);
  }

  // Blush on cheekbones
  if (makeup.blush > 0.02) {
    const drawBlush = (cx: number, cy: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 42);
      grad.addColorStop(0, `rgba(225, 95, 120, ${makeup.blush * 0.42})`);
      grad.addColorStop(1, "rgba(225, 95, 120, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fill();
    };
    drawBlush(204, 272);
    drawBlush(308, 272);
  }

  // Highlighter glow (nose bridge + cheekbones)
  if (makeup.highlighter > 0.05) {
    const drawGlow = (cx: number, cy: number, rad: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      grad.addColorStop(0, `rgba(255, 245, 232, ${makeup.highlighter * 0.38})`);
      grad.addColorStop(1, "rgba(255, 245, 232, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    };
    drawGlow(256, 250, 18);
    drawGlow(198, 256, 24);
    drawGlow(314, 256, 24);
  }

  // Eyeshadow halo around eye sockets
  if (makeup.eyeshadow > 0.02) {
    const [er, eg, eb] = hexToRgb(makeup.eyeshadowColor);
    const drawShadow = (cx: number, cy: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
      grad.addColorStop(0, `rgba(${er},${eg},${eb},${makeup.eyeshadow * 0.55})`);
      grad.addColorStop(1, `rgba(${er},${eg},${eb},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
    };
    drawShadow(222, 222);
    drawShadow(290, 222);
  }

  // Freckles across nose & cheeks
  if (face.freckles > 0.05) {
    const count = Math.floor(face.freckles * 65);
    ctx.fillStyle = `rgba(${Math.max(0, baseR - 60)},${Math.max(0, baseG - 52)},${Math.max(0, baseB - 45)},0.48)`;
    for (let i = 0; i < count; i++) {
      const x = 195 + Math.random() * 122;
      const y = 252 + Math.random() * 34;
      ctx.beginPath();
      ctx.arc(x, y, 1 + Math.random() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Beauty mark
  if (face.beautyMark) {
    ctx.fillStyle = "rgba(42, 26, 20, 0.78)";
    ctx.beginPath();
    ctx.arc(294, 294, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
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

  // Subtle weave grain based on fabric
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
    for (let x = 0; x < 512; x += 48) {
      ctx.fillRect(x, 0, 14, 512);
    }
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
        // Decorative diamond motif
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

  // Decorative hem embroidery border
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
