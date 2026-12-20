import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { CharacterData, ExpressionType, PoseType } from "@/lib/types";
import { createGarmentTexture, getFabricMaterialProps } from "./procedural-textures";
import {
  createDenimTexture,
  createGlossyIrisTexture,
  createMonogramPatchTexture,
  createPastelStudioBackdrop,
  createSoftBlushTexture,
  createStreetwearJacketTexture,
  createStylizedFaceTexture,
} from "./stylized-textures";

export interface StylizedRig {
  root: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  hairSwayGroup: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  leftLid: THREE.Mesh;
  rightLid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  mouthGroup: THREE.Group;
  mouthOpenGroup: THREE.Group;
  mouthLine: THREE.Mesh;
  blushBoostMats: THREE.MeshBasicMaterial[];
  skirtGroup?: THREE.Group;
  role: "avatar" | "buddy";
  gender: "female" | "male";
  pose: PoseType;
  expression: ExpressionType;
  baseScale: number;
  baseSmile: number;
  eyeGaze: "center" | "left" | "right" | "up";
  browOffset: number;
  eyeWideOffset: number;
  texturesToDispose: THREE.Texture[];
  materialsToDispose: THREE.Material[];
  geometriesToDispose: THREE.BufferGeometry[];
}

/**
 * Creates a smooth, plush, organically tapered 3D hair lock along a curve
 * with rounded ends (no harsh boxy seams or flat ribbon artifacts).
 */
function createHairLock(
  points: [number, number, number][],
  baseRadius: number,
  tipRadius: number,
  material: THREE.Material,
  flattenZ = 0.62,
  tubularSegments = 22,
  radialSegments = 12
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rootPinch = Math.min(1, t * 5.0);
    const belly = 0.8 + 0.34 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.72);
    const radius = THREE.MathUtils.lerp(baseRadius * belly, tipRadius, Math.pow(t, 1.5)) * (0.45 + 0.55 * rootPinch);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v) * flattenZ;
      positions.push(
        p.x + radius * (cos * N.x + sin * B.x),
        p.y + radius * (cos * N.y + sin * B.y),
        p.z + radius * (cos * N.z + sin * B.z)
      );
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a continuous, gapless, softly rippled sculpted back-hair cape for long
 * hairstyles (replaces spaced-out tubes so front, side, 3/4, and back views all
 * look like a cohesive, solid, high-end stylized 3D game asset!).
 */
function createLongBackHairShell(
  hairMat: THREE.Material,
  regGeo: (g: THREE.BufferGeometry) => void
): THREE.Mesh {
  const segU = 36;
  const segV = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = crown top, 1 = soft wavy tips near mid-back
    const y = THREE.MathUtils.lerp(0.64, -0.34, v);
    const widthCurve = 0.34 + Math.sin(v * Math.PI * 0.85) * 0.1 + v * 0.045;
    const depthCurve = 0.32 + Math.sin(v * Math.PI * 0.72) * 0.065;
    // Sweeps back cleanly past shoulders with gentle outward flip near tips
    const backOffsetZ = -0.08 - Math.sin(v * Math.PI * 0.65) * 0.09 - v * 0.07;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1 across back hemisphere
      const angle = THREE.MathUtils.lerp(Math.PI * 0.78, Math.PI * 2.22, u); // wraps smoothly behind ears!
      // Soft sculpted strand wave ridges along width
      const wave = Math.sin(u * Math.PI * 10) * 0.016 * Math.sin(v * Math.PI * 0.9);
      const bottomFlip = Math.sin(u * Math.PI * 8) * 0.018 * Math.pow(v, 2.2);
      const rX = widthCurve + wave;
      const rZ = depthCurve + wave * 0.8;
      // Tuck top seamlessly onto scalp
      const taperTop = v < 0.18 ? THREE.MathUtils.lerp(0.75, 1.0, v / 0.18) : 1.0;

      const x = Math.cos(angle) * rX * taperTop;
      const z = Math.sin(angle) * rZ * taperTop + backOffsetZ;
      positions.push(x, y + bottomFlip, z);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  regGeo(geo);

  const mesh = new THREE.Mesh(geo, hairMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds an adorable, plump, generously sized 5-finger stylized hand matching
 * the cute friendly waving hands in the uploaded reference image!
 */
function buildCuteHand(
  side: "left" | "right",
  skinMat: THREE.Material,
  regGeo: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const s = side === "left" ? -1 : 1;
  const hand = new THREE.Group();

  // Slightly larger rounded palm
  const palmGeo = new THREE.SphereGeometry(0.072, 22, 18);
  palmGeo.scale(1.02, 1.08, 0.54);
  regGeo(palmGeo);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.042, 0);
  palm.castShadow = true;
  hand.add(palm);

  // Cute chunky spread fingers (matching friendly open-palm wave in reference!)
  const fingers = [
    { x: -0.056 * s, y: -0.114, len: 0.068, r: 0.017, ang: 0.34 * s },
    { x: -0.021 * s, y: -0.132, len: 0.084, r: 0.0175, ang: 0.1 * s },
    { x: 0.017 * s, y: -0.128, len: 0.08, r: 0.017, ang: -0.08 * s },
    { x: 0.05 * s, y: -0.106, len: 0.062, r: 0.0155, ang: -0.28 * s },
  ];

  for (const fc of fingers) {
    const fGeo = new THREE.CapsuleGeometry(fc.r, fc.len, 8, 14);
    regGeo(fGeo);
    const f = new THREE.Mesh(fGeo, skinMat);
    f.position.set(fc.x, fc.y, 0);
    f.rotation.z = fc.ang;
    f.castShadow = true;
    hand.add(f);
  }

  // Adorable rounded thumb
  const tGeo = new THREE.CapsuleGeometry(0.019, 0.056, 8, 14);
  regGeo(tGeo);
  const thumb = new THREE.Mesh(tGeo, skinMat);
  thumb.position.set(-0.074 * s, -0.052, 0.016);
  thumb.rotation.z = 0.72 * s;
  thumb.rotation.x = 0.2;
  thumb.castShadow = true;
  hand.add(thumb);

  return hand;
}

/**
 * Builds chunky stylized platform sneakers, ankle boots, heels, or golden juttis
 * grounded cleanly at y = 0.
 */
function buildFootwear(
  type: string,
  colorHex: string,
  accentHex: string,
  regGeo: (g: THREE.BufferGeometry) => void,
  regMat: (m: THREE.Material) => void
): THREE.Group {
  const shoe = new THREE.Group();
  const isJutti = type.includes("jutti");
  const isBoot = type.includes("boot");
  const isHeel = type.includes("heel");

  const upperMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: isHeel ? 0.3 : 0.48,
    metalness: isHeel ? 0.45 : isJutti ? 0.22 : 0.02,
    clearcoat: 0.22,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isBoot ? "#1e1b2e" : isHeel ? "#3f2e3a" : "#ffffff"),
    roughness: 0.52,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.42,
    metalness: isJutti ? 0.55 : 0.05,
  });
  regMat(upperMat);
  regMat(soleMat);
  regMat(trimMat);

  // Thick chunky platform sole
  const soleGeo = new THREE.CapsuleGeometry(0.08, 0.125, 10, 20);
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.scale(1.1, isHeel ? 0.28 : 0.52, 1.0);
  regGeo(soleGeo);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, isHeel ? 0.045 : 0.042, 0.048);
  sole.castShadow = true;
  shoe.add(sole);

  if (isHeel) {
    const heelGeo = new THREE.CylinderGeometry(0.024, 0.015, 0.075, 12);
    regGeo(heelGeo);
    const heel = new THREE.Mesh(heelGeo, upperMat);
    heel.position.set(0, 0.038, -0.048);
    heel.castShadow = true;
    shoe.add(heel);
  }

  // Smooth rounded sneaker/boot upper
  const upperGeo = new THREE.SphereGeometry(0.084, 24, 18);
  upperGeo.scale(0.96, isBoot ? 0.96 : 0.68, isJutti ? 1.54 : 1.44);
  regGeo(upperGeo);
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.position.set(0, isBoot ? 0.11 : 0.088, 0.046);
  upper.castShadow = true;
  shoe.add(upper);

  if (isBoot) {
    const shaftGeo = new THREE.CylinderGeometry(0.082, 0.078, 0.18, 20);
    regGeo(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, upperMat);
    shaft.position.set(0, 0.17, -0.01);
    shaft.castShadow = true;
    shoe.add(shaft);
  } else {
    const stripeGeo = new THREE.TorusGeometry(0.072, 0.014, 8, 22);
    stripeGeo.rotateX(Math.PI / 2);
    regGeo(stripeGeo);
    const stripe = new THREE.Mesh(stripeGeo, trimMat);
    stripe.position.set(0, isHeel ? 0.085 : 0.125, 0.0);
    shoe.add(stripe);
  }

  if (isJutti) {
    const curlGeo = new THREE.ConeGeometry(0.025, 0.056, 10);
    regGeo(curlGeo);
    const curl = new THREE.Mesh(curlGeo, trimMat);
    curl.position.set(0, 0.1, 0.175);
    curl.rotation.x = -0.7;
    shoe.add(curl);
  } else if (!isHeel) {
    const laceGeo = new THREE.BoxGeometry(0.074, 0.014, 0.018);
    regGeo(laceGeo);
    for (let i = 0; i < 2; i++) {
      const lace = new THREE.Mesh(laceGeo, trimMat);
      lace.position.set(0, 0.122 + i * 0.013, 0.046 + i * 0.032);
      lace.rotation.x = 0.25;
      shoe.add(lace);
    }
  }

  return shoe;
}

/**
 * Builds the cute smiling D-shaped open mouth (soft coral cavity, rounded pink
 * tongue pillow, smooth curved upper teeth band — zero protruding fangs!).
 */
function buildAdorableMouth(
  regGeo: (g: THREE.BufferGeometry) => void,
  regMat: <T extends THREE.Material>(m: T) => T
): { mouthGroup: THREE.Group; mouthOpenGroup: THREE.Group; mouthLine: THREE.Mesh } {
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.162, 0.308);
  mouthGroup.rotation.x = 0.18;

  const mouthOpenGroup = new THREE.Group();
  mouthGroup.add(mouthOpenGroup);

  // Clean smiling D-shape silhouette (flat soft-curved top lip, plump rounded bottom!)
  const dShape = new THREE.Shape();
  dShape.moveTo(-0.068, 0.012);
  dShape.quadraticCurveTo(0, 0.022, 0.068, 0.012);
  dShape.quadraticCurveTo(0.062, -0.058, 0, -0.064);
  dShape.quadraticCurveTo(-0.062, -0.058, -0.068, 0.012);

  const cavityGeo = new THREE.ShapeGeometry(dShape, 20);
  regGeo(cavityGeo);
  const cavityMat = regMat(
    new THREE.MeshBasicMaterial({
      color: "#8e2942",
      side: THREE.DoubleSide,
    })
  );
  const cavity = new THREE.Mesh(cavityGeo, cavityMat);
  cavity.position.set(0, 0.0, 0.0);
  mouthOpenGroup.add(cavity);

  // Smooth thin rounded upper teeth crescent tucked cleanly along top edge!
  const teethShape = new THREE.Shape();
  teethShape.moveTo(-0.054, 0.011);
  teethShape.quadraticCurveTo(0, 0.019, 0.054, 0.011);
  teethShape.quadraticCurveTo(0, -0.002, -0.054, 0.011);
  const teethGeo = new THREE.ShapeGeometry(teethShape, 16);
  regGeo(teethGeo);
  const teethMat = regMat(new THREE.MeshBasicMaterial({ color: "#fffdfb", side: THREE.DoubleSide }));
  const teeth = new THREE.Mesh(teethGeo, teethMat);
  teeth.position.set(0, 0.0, 0.003);
  mouthOpenGroup.add(teeth);

  // Adorable rounded pink tongue resting along lower curve
  const tShape = new THREE.Shape();
  tShape.moveTo(-0.044, -0.036);
  tShape.quadraticCurveTo(0, -0.016, 0.044, -0.036);
  tShape.quadraticCurveTo(0.034, -0.061, 0, -0.062);
  tShape.quadraticCurveTo(-0.034, -0.061, -0.044, -0.036);
  const tGeo = new THREE.ShapeGeometry(tShape, 16);
  regGeo(tGeo);
  const tMat = regMat(new THREE.MeshBasicMaterial({ color: "#f87195", side: THREE.DoubleSide }));
  const tongue = new THREE.Mesh(tGeo, tMat);
  tongue.position.set(0, 0.0, 0.004);
  mouthOpenGroup.add(tongue);

  // Soft warm closed smile curve (for shy/sad/angry/sleepy/calm)
  const lineGeo = new THREE.TorusGeometry(0.048, 0.0075, 8, 22, Math.PI * 0.72);
  regGeo(lineGeo);
  const lineMat = regMat(new THREE.MeshStandardMaterial({ color: "#a8465d", roughness: 0.5 }));
  const mouthLine = new THREE.Mesh(lineGeo, lineMat);
  mouthLine.position.set(0, 0.014, 0.008);
  mouthLine.rotation.z = Math.PI * 1.14;
  mouthLine.visible = false;
  mouthGroup.add(mouthLine);

  return { mouthGroup, mouthOpenGroup, mouthLine };
}

/**
 * Builds the complete refined stylized 3D BuddyAI character (male or female)
 * matched tightly to the proportions, glossy eyes, sculpted hair, warm peach skin,
 * and chunky streetwear jackets of the uploaded reference image!
 */
export function buildLegacyChibiCharacter(character: CharacterData): StylizedRig {
  const texturesToDispose: THREE.Texture[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const blushBoostMats: THREE.MeshBasicMaterial[] = [];

  const regTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  const gender: "female" | "male" = character.gender || (character.role === "buddy" ? "female" : "male");
  const tw = character.studio_tweaks || {};
  const fp = character.face_params;
  const bp = character.body_params;
  const hp = character.hair_params;
  const mp = character.makeup_params;
  const op = character.outfit_params;

  // Warm luminous ivory-peach default skin tones (radiant & adorable under pastel studio light!)
  const rawSkin = tw.skinTint || fp.skinTone || (gender === "female" ? "#ffe3d4" : "#ffdfc9");
  const skinHex =
    rawSkin.toLowerCase() === "#fde3d4" ? "#ffe3d4" : rawSkin.toLowerCase() === "#fce0cf" ? "#ffdfc9" : rawSkin;
  const eyeHex = tw.eyeTint || fp.eyeColor || (gender === "female" ? "#6d28d9" : "#4f46e5");
  const hairHex = tw.hairTint || hp.color || (gender === "female" ? "#281c2e" : "#1c1932");
  const highlightHex = tw.hairTipTint || hp.highlightColor || (gender === "female" ? "#9d6bf2" : "#a855f7");
  const highlightStrength = tw.hairOmbreStrength ?? hp.highlightStrength ?? 0.35;
  const hairShine = tw.hairShine ?? 0.62;

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Smooth velvet-peach stylized vinyl skin (low glare, warm soft blush sheen!)
  const faceTex = regTex(createStylizedFaceTexture(skinHex, fp, mp, gender));
  const faceSkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      map: faceTex,
      roughness: 0.64,
      metalness: 0.0,
      sheen: 0.32,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color("#ffb6c8"),
      clearcoat: 0.04,
      clearcoatRoughness: 0.8,
    })
  );
  const bodySkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinHex),
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.28,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color("#ffb6c8"),
      clearcoat: 0.04,
      clearcoatRoughness: 0.8,
    })
  );
  const earInnerMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(skinHex).lerp(new THREE.Color("#f0809a"), 0.42),
      roughness: 0.72,
    })
  );

  // Silky sculpted hair materials — velvety sheen WITHOUT harsh plastic disco-ball glare!
  const hairMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex),
      roughness: THREE.MathUtils.lerp(0.62, 0.38, hairShine),
      metalness: 0.02,
      clearcoat: 0.1 + hairShine * 0.12,
      clearcoatRoughness: 0.46,
      sheen: 0.52,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(highlightHex).lerp(new THREE.Color("#ffffff"), 0.3),
    })
  );
  const hairHighlightMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex).lerp(new THREE.Color(highlightHex), Math.max(0.32, highlightStrength * 0.85)),
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
      sheen: 0.58,
      sheenRoughness: 0.46,
      sheenColor: new THREE.Color("#f5d0fe"),
    })
  );

  // Clothing configuration
  const hasIndian = Boolean(op.indian);
  const hasDress = Boolean(op.dress) && !hasIndian;
  const hasOuter = Boolean(op.outerwear) && !hasIndian && !hasDress;
  const isShorts = (op.bottom || "").includes("short");
  const isSkirt = (op.bottom || "").includes("skirt") && !hasIndian && !hasDress;
  const bottomHex = op.bottomColor || (gender === "female" ? "#2d2d3d" : "#4b6eb0");
  const topHex = op.topColor || "#ffffff";
  const outerHex = op.outerwearColor || (gender === "female" ? "#8b5cf6" : "#f49cc4");
  const accentHex = op.accentColor || (gender === "female" ? "#5eead4" : "#1e1b4b");
  const shoeHex = op.footwearColor || "#f8fafc";

  const widthMul = (bp.shoulderWidth ? 0.88 + bp.shoulderWidth * 0.24 : 1) * (tw.bodyWidth ?? 1);
  const torsoWidth = (gender === "male" ? 0.215 : 0.18) * widthMul;
  const torsoDepth = (gender === "male" ? 0.155 : 0.138) * widthMul;
  const hipX = gender === "male" ? 0.112 : 0.102;
  const shoulderX = (gender === "male" ? 0.255 : 0.218) * widthMul;

  // =========================================================================
  // LEGS & CHUNKY PLATFORM SNEAKERS (grounded cleanly at y = 0)
  // =========================================================================
  const buildLeg = (side: "left" | "right"): { leg: THREE.Group; shin: THREE.Group } => {
    const s = side === "left" ? -1 : 1;
    const leg = new THREE.Group();
    leg.position.set(s * hipX, 0.66, 0);

    const shin = new THREE.Group();
    shin.position.set(0, -0.27, 0);
    leg.add(shin);

    const wearPants = !isShorts && !isSkirt && !hasDress && !hasIndian;
    const isJumpsuit = hasDress && (op.dress || "").includes("jumpsuit");
    const isSharara = hasIndian && ((op.indian || "").includes("sharara") || (op.indian || "").includes("kurta"));

    let legMat: THREE.Material = bodySkinMat;
    if (wearPants || isJumpsuit || isSharara) {
      const pHex = isSharara ? op.indianColor || "#1e3a8a" : isJumpsuit ? op.dressColor || "#18181b" : bottomHex;
      const pTex = regTex(createDenimTexture(pHex));
      legMat = regMat(
        new THREE.MeshPhysicalMaterial({
          map: pTex,
          roughness: 0.78,
          sheen: 0.18,
          sheenColor: new THREE.Color("#dbeafe"),
        })
      );
    }

    const thighGeo = new THREE.CylinderGeometry(
      wearPants || isSharara ? 0.105 : 0.088,
      wearPants || isSharara ? 0.095 : 0.072,
      0.3,
      22
    );
    regGeo(thighGeo);
    const thigh = new THREE.Mesh(thighGeo, legMat);
    thigh.position.set(0, -0.13, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    // Rounded knee cap joint sphere (no crease gap when bending/sitting!)
    const kneeGeo = new THREE.SphereGeometry(wearPants || isSharara ? 0.095 : 0.072, 18, 14);
    regGeo(kneeGeo);
    const knee = new THREE.Mesh(kneeGeo, legMat);
    knee.position.set(0, -0.27, 0);
    leg.add(knee);

    if (isShorts) {
      const cuffMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.8 }));
      const shortLegGeo = new THREE.CylinderGeometry(0.11, 0.106, 0.16, 22);
      regGeo(shortLegGeo);
      const shortLeg = new THREE.Mesh(shortLegGeo, cuffMat);
      shortLeg.position.set(0, -0.055, 0);
      shortLeg.castShadow = true;
      leg.add(shortLeg);

      const hemMat = regMat(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex).offsetHSL(0, 0, 0.16), roughness: 0.74 })
      );
      const hemGeo = new THREE.TorusGeometry(0.106, 0.015, 8, 22);
      hemGeo.rotateX(Math.PI / 2);
      regGeo(hemGeo);
      const hem = new THREE.Mesh(hemGeo, hemMat);
      hem.position.set(0, -0.132, 0);
      leg.add(hem);
    }

    const calfGeo = new THREE.CylinderGeometry(
      wearPants || isSharara ? 0.095 : 0.071,
      wearPants || isSharara ? 0.084 : 0.056,
      0.28,
      22
    );
    regGeo(calfGeo);
    const calf = new THREE.Mesh(calfGeo, legMat);
    calf.position.set(0, -0.13, 0);
    calf.castShadow = true;
    shin.add(calf);

    if ((isShorts || isSkirt) && !(op.footwear || "").includes("heel")) {
      const sockMat = regMat(new THREE.MeshStandardMaterial({ color: "#fffdfd", roughness: 0.88 }));
      const sockGeo = new THREE.CylinderGeometry(0.062, 0.059, 0.085, 18);
      regGeo(sockGeo);
      const sock = new THREE.Mesh(sockGeo, sockMat);
      sock.position.set(0, -0.24, 0);
      shin.add(sock);
    }

    const shoe = buildFootwear(
      op.footwear || "chunky-sneakers",
      shoeHex,
      hasIndian ? op.indianSecondary || "#fbbf24" : outerHex,
      regGeo,
      regMat
    );
    shoe.position.set(0, -0.39, 0);
    shin.add(shoe);

    return { leg, shin };
  };

  const leftLegBuilt = buildLeg("left");
  const rightLegBuilt = buildLeg("right");
  bodyRoot.add(leftLegBuilt.leg);
  bodyRoot.add(rightLegBuilt.leg);

  // =========================================================================
  // TORSO, PILLOWY BOMBER JACKET, BELTED SHORTS & INDIAN COUTURE
  // =========================================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.68, 0);
  bodyRoot.add(torsoGroup);

  // Smooth rounded pelvis/hips
  if (isShorts || (!hasIndian && !hasDress && !isSkirt)) {
    const hipMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.78 }));
    const hipGeo = new THREE.SphereGeometry(0.205, 26, 20);
    hipGeo.scale(widthMul * (gender === "female" ? 1.02 : 1.04), 0.56, 0.78);
    regGeo(hipGeo);
    const hip = new THREE.Mesh(hipGeo, hipMat);
    hip.position.set(0, 0.015, 0);
    hip.castShadow = true;
    torsoGroup.add(hip);

    if (isShorts) {
      const beltMat = regMat(new THREE.MeshStandardMaterial({ color: "#13131c", roughness: 0.36, metalness: 0.14 }));
      const beltGeo = new THREE.TorusGeometry(0.184 * widthMul, 0.02, 10, 28);
      beltGeo.rotateX(Math.PI / 2);
      beltGeo.scale(1.06, 0.84, 1.0);
      regGeo(beltGeo);
      const belt = new THREE.Mesh(beltGeo, beltMat);
      belt.position.set(0, 0.085, 0);
      torsoGroup.add(belt);

      const buckleMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", roughness: 0.18, metalness: 0.92 }));
      const bGeo = new THREE.TorusGeometry(0.028, 0.007, 8, 4);
      bGeo.rotateZ(Math.PI / 4);
      bGeo.scale(1.18, 0.88, 1.0);
      regGeo(bGeo);
      const buckle = new THREE.Mesh(bGeo, buckleMat);
      buckle.position.set(0, 0.085, 0.16);
      torsoGroup.add(buckle);
    }
  }

  // Smooth inner skin core (visible cute midriff on female crop top!)
  const isCropped = gender === "female" && !hasIndian && !hasDress && (op.garmentLength === "cropped" || (op.top || "").includes("crop"));
  const innerSkinGeo = new THREE.CylinderGeometry(torsoWidth * 0.76, torsoWidth * 0.84, 0.42, 24);
  innerSkinGeo.scale(1.0, 1.0, torsoDepth / torsoWidth);
  regGeo(innerSkinGeo);
  const innerCore = new THREE.Mesh(innerSkinGeo, bodySkinMat);
  innerCore.position.set(0, 0.25, 0);
  torsoGroup.add(innerCore);

  // Inner top (ribbed white crop top / crisp white tee / silk choli)
  const innerTopColor = hasIndian ? op.indianColor || "#9d174d" : hasDress ? op.dressColor || "#3b0764" : topHex;
  const innerTopTex = regTex(
    createGarmentTexture(
      innerTopColor,
      hasIndian ? op.indianSecondary || "#fbbf24" : op.topSecondary || "#ede9fe",
      hasIndian ? op.indianPattern || "embroidered" : op.topPattern || "solid",
      hasIndian ? op.indianFabric || "silk" : op.topFabric || "cotton",
      hasIndian ? "zardozi" : "none"
    )
  );
  const innerTopMat = regMat(
    new THREE.MeshPhysicalMaterial({
      map: innerTopTex,
      ...getFabricMaterialProps(hasIndian ? op.indianFabric || "silk" : op.topFabric || "cotton"),
      sheen: 0.24,
      sheenColor: new THREE.Color("#ffffff"),
    })
  );

  const topHeight = isCropped ? 0.23 : 0.42;
  const topY = isCropped ? 0.34 : 0.26;
  const topGeo = new THREE.CylinderGeometry(torsoWidth * 0.92, torsoWidth * 0.84, topHeight, 28);
  topGeo.scale(1.0, 1.0, (torsoDepth / torsoWidth) * 1.05);
  regGeo(topGeo);
  const innerTop = new THREE.Mesh(topGeo, innerTopMat);
  innerTop.position.set(0, topY, 0);
  innerTop.castShadow = true;
  torsoGroup.add(innerTop);

  // Rounded chest cap smoothly connecting shoulders
  const capGeo = new THREE.SphereGeometry(torsoWidth * 0.92, 24, 16);
  capGeo.scale(1.06, 0.44, (torsoDepth / torsoWidth) * 1.05);
  regGeo(capGeo);
  const topCap = new THREE.Mesh(capGeo, innerTopMat);
  topCap.position.set(0, topY + topHeight / 2 - 0.01, 0);
  torsoGroup.add(topCap);

  // Pillowy sculpted zip-up BOMBER HOODIE JACKET (NO tin-can cylinder edges!)
  let sleeveMat: THREE.Material = innerTopMat;
  if (hasOuter) {
    const isBoyBlock = gender === "male";
    const jacketTex = regTex(
      createStreetwearJacketTexture(
        outerHex,
        isBoyBlock ? "#62d8f8" : new THREE.Color(outerHex).offsetHSL(0.02, 0.05, -0.06).getStyle(),
        accentHex,
        isBoyBlock ? "colorblock" : "solid_rib"
      )
    );
    const jacketMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: jacketTex,
        roughness: 0.62,
        metalness: 0.02,
        sheen: 0.42,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color("#f5d0fe"),
      })
    );
    const ribMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex), roughness: 0.72 }));
    const whiteTrimMat = regMat(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.56 }));

    // Smooth pillowy bloused bomber profile using LatheGeometry!
    const bomberProfile = [
      new THREE.Vector2(torsoWidth * 0.96, 0.0),
      new THREE.Vector2(torsoWidth * 1.18, 0.07),
      new THREE.Vector2(torsoWidth * 1.24, 0.2),
      new THREE.Vector2(torsoWidth * 1.2, 0.36),
      new THREE.Vector2(torsoWidth * 1.04, 0.46),
      new THREE.Vector2(torsoWidth * 0.7, 0.5),
    ];

    // Left & right open-front bloused panels wrapping cleanly around back
    for (const side of [-1, 1]) {
      const startAng = side > 0 ? Math.PI * 0.14 : Math.PI * 0.98;
      const panelGeo = new THREE.LatheGeometry(bomberProfile, 22, startAng, Math.PI * 0.88);
      panelGeo.scale(1.04, 1.0, (torsoDepth / torsoWidth) * 1.28);
      regGeo(panelGeo);
      const panel = new THREE.Mesh(panelGeo, jacketMat);
      panel.position.set(0, 0.015, 0);
      panel.castShadow = true;
      torsoGroup.add(panel);

      // Clean white zipper edge trim along open front
      const zipGeo = new THREE.CapsuleGeometry(0.011, 0.42, 6, 10);
      regGeo(zipGeo);
      const zipEdge = new THREE.Mesh(zipGeo, whiteTrimMat);
      zipEdge.position.set(side * 0.072, 0.245, torsoDepth * 1.22);
      zipEdge.rotation.z = side * -0.05;
      torsoGroup.add(zipEdge);

      // Diagonal white front pocket welt (FRONT ONLY — never on back!)
      const pktGeo = new THREE.CapsuleGeometry(0.011, 0.095, 6, 10);
      regGeo(pktGeo);
      const pkt = new THREE.Mesh(pktGeo, whiteTrimMat);
      pkt.position.set(side * 0.155, 0.145, torsoDepth * 1.2);
      pkt.rotation.z = side * 0.32;
      pkt.rotation.y = side * 0.35;
      torsoGroup.add(pkt);
    }

    // Solid puffy back torso panel so no seam ever shows in rear view!
    const backGeo = new THREE.LatheGeometry(bomberProfile, 20, Math.PI * 0.65, Math.PI * 0.7);
    backGeo.scale(1.04, 1.0, (torsoDepth / torsoWidth) * 1.28);
    regGeo(backGeo);
    const backPanel = new THREE.Mesh(backGeo, jacketMat);
    backPanel.position.set(0, 0.015, 0);
    backPanel.castShadow = true;
    torsoGroup.add(backPanel);

    // Front-only varsity monogram patch ("B" on boy / "N" on girl)
    const patchTex = regTex(
      createMonogramPatchTexture(isBoyBlock ? "B" : "N", isBoyBlock ? "#1e1b4b" : "#c084fc", "#ffffff")
    );
    const patchMat = regMat(new THREE.MeshBasicMaterial({ map: patchTex, transparent: true }));
    const patchGeo = new THREE.PlaneGeometry(0.095, 0.095);
    regGeo(patchGeo);
    const patch = new THREE.Mesh(patchGeo, patchMat);
    patch.position.set(0.145, 0.32, torsoDepth * 1.29);
    patch.rotation.y = 0.32;
    torsoGroup.add(patch);

    // Tiny metallic zipper pull charm
    const pullMat = regMat(new THREE.MeshStandardMaterial({ color: "#e2e8f0", metalness: 0.92, roughness: 0.18 }));
    const pullGeo = new THREE.BoxGeometry(0.022, 0.06, 0.012);
    regGeo(pullGeo);
    const pull = new THREE.Mesh(pullGeo, pullMat);
    pull.position.set(-0.06, 0.0, torsoDepth * 1.28);
    torsoGroup.add(pull);

    // Cozy plump hoodie hood draped cleanly behind neck
    const hoodGeo = new THREE.SphereGeometry(0.18, 24, 18);
    hoodGeo.scale(1.22, 0.72, 0.94);
    regGeo(hoodGeo);
    const hood = new THREE.Mesh(hoodGeo, isBoyBlock ? whiteTrimMat : jacketMat);
    hood.position.set(0, 0.485, -0.09);
    hood.castShadow = true;
    torsoGroup.add(hood);

    // Ribbed varsity collar ring wrapping front neckline
    const colGeo = new THREE.TorusGeometry(0.118, 0.03, 12, 26);
    colGeo.rotateX(Math.PI / 2);
    regGeo(colGeo);
    const col = new THREE.Mesh(colGeo, isBoyBlock ? whiteTrimMat : jacketMat);
    col.position.set(0, 0.485, 0.01);
    torsoGroup.add(col);

    // Cute dangling white hoodie drawstrings
    for (const side of [-1, 1]) {
      const dsGeo = new THREE.CapsuleGeometry(0.01, 0.16, 6, 10);
      regGeo(dsGeo);
      const ds = new THREE.Mesh(dsGeo, whiteTrimMat);
      ds.position.set(side * 0.078, 0.37, torsoDepth * 1.27);
      ds.rotation.z = side * -0.05;
      torsoGroup.add(ds);
    }

    sleeveMat = isBoyBlock ? ribMat : jacketMat;
  }

  // Skirts, Dresses, Saree Drape, Lehenga & Anarkali
  let skirtGroup: THREE.Group | undefined;
  if (isSkirt || (hasDress && !(op.dress || "").includes("jumpsuit")) || hasIndian) {
    const isSaree = hasIndian && (op.indian || "").includes("saree");
    const isLehenga = hasIndian && (op.indian || "").includes("lehenga");
    const isAnarkali = hasIndian && (op.indian || "").includes("anarkali");
    const isKurti = hasIndian && ((op.indian || "").includes("kurti") || (op.indian || "").includes("kurta"));

    const sColor = hasIndian ? op.indianColor || "#9d174d" : hasDress ? op.dressColor || "#3b0764" : bottomHex;
    const sSec = hasIndian ? op.indianSecondary || "#fbbf24" : hasDress ? op.dressSecondary || "#fde68a" : "#ffffff";
    const sTex = regTex(
      createGarmentTexture(
        sColor,
        sSec,
        hasIndian ? op.indianPattern || "embroidered" : hasDress ? op.dressPattern || "floral" : op.bottomPattern || "plaid",
        hasIndian ? op.indianFabric || "silk" : hasDress ? op.dressFabric || "satin" : "cotton",
        hasIndian ? "zardozi" : "none"
      )
    );
    const sMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: sTex,
        side: THREE.DoubleSide,
        ...getFabricMaterialProps(hasIndian ? op.indianFabric || "silk" : "satin"),
        sheen: 0.4,
        sheenColor: new THREE.Color(sSec),
      })
    );

    const isLong = isSaree || isLehenga || isAnarkali || (op.bottom || "").includes("maxi") || (op.dress || "").includes("gown");
    const sLen = isKurti ? 0.36 : isLong ? 0.62 : (op.bottom || "").includes("midi") ? 0.42 : 0.25;
    const flare = isLehenga || isAnarkali ? 0.43 : isSaree ? 0.27 : isKurti ? 0.24 : 0.33;

    const skPts = [
      new THREE.Vector2(0.165 * widthMul, 0.09),
      new THREE.Vector2(0.2 * widthMul, 0.09 - sLen * 0.28),
      new THREE.Vector2(flare * 0.85, 0.09 - sLen * 0.66),
      new THREE.Vector2(flare, 0.09 - sLen),
    ];
    const skGeo = new THREE.LatheGeometry(skPts, 36);
    regGeo(skGeo);
    skirtGroup = new THREE.Group();
    const skMesh = new THREE.Mesh(skGeo, sMat);
    skMesh.castShadow = true;
    skirtGroup.add(skMesh);

    if (hasIndian) {
      const zariMat = regMat(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(sSec), metalness: 0.7, roughness: 0.28 })
      );
      const borderGeo = new THREE.TorusGeometry(flare - 0.004, 0.017, 8, 36);
      borderGeo.rotateX(Math.PI / 2);
      regGeo(borderGeo);
      const border = new THREE.Mesh(borderGeo, zariMat);
      border.position.set(0, 0.09 - sLen + 0.015, 0);
      skirtGroup.add(border);

      if (isSaree || isLehenga) {
        skirtGroup.add(
          createHairLock(
            [
              [-0.15, 0.48, 0.14],
              [-0.08, 0.34, 0.19],
              [0.08, 0.14, 0.17],
              [0.14, -0.05, 0.12],
            ],
            0.09,
            0.072,
            sMat,
            0.24
          )
        );
        skirtGroup.add(
          createHairLock(
            [
              [-0.15, 0.48, -0.08],
              [-0.19, 0.24, -0.19],
              [-0.2, -0.1, -0.22],
            ],
            0.095,
            0.078,
            sMat,
            0.22
          )
        );
      }
    }

    torsoGroup.add(skirtGroup);
  }

  // =========================================================================
  // PUFFY SEAMLESS ARMS, ROUNDED ELBOWS & BIGGER CUTE 5-FINGER HANDS
  // =========================================================================
  const buildArm = (side: "left" | "right"): { arm: THREE.Group; forearm: THREE.Group } => {
    const s = side === "left" ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(s * shoulderX, 0.42, 0);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.23, 0);
    arm.add(forearm);

    const longSleeve = hasOuter || hasIndian || op.sleeveStyle === "long";
    const upperMat = longSleeve ? sleeveMat : bodySkinMat;
    const uTop = longSleeve ? 0.104 : 0.058;
    const uBot = longSleeve ? 0.096 : 0.052;

    // Seamless puffy dropped shoulder dome tucked deeply inside jacket panel!
    const shGeo = new THREE.SphereGeometry(uTop * 1.12, 22, 18);
    regGeo(shGeo);
    const sh = new THREE.Mesh(shGeo, upperMat);
    sh.position.set(s * -0.025, 0.0, 0);
    sh.castShadow = true;
    arm.add(sh);

    const uGeo = new THREE.CylinderGeometry(uTop, uBot, 0.24, 22);
    regGeo(uGeo);
    const upper = new THREE.Mesh(uGeo, upperMat);
    upper.position.set(0, -0.115, 0);
    upper.castShadow = true;
    arm.add(upper);

    // Smooth rounded elbow joint sphere (ZERO dark gaps when waving or dancing!)
    const elbGeo = new THREE.SphereGeometry(uBot * 1.04, 20, 16);
    regGeo(elbGeo);
    const elb = new THREE.Mesh(elbGeo, upperMat);
    elb.position.set(0, -0.23, 0);
    arm.add(elb);

    if (hasOuter) {
      const stripeColor = gender === "male" ? "#62d8f8" : accentHex;
      const stripeMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(stripeColor), roughness: 0.55 }));
      const stripeGeo = new THREE.TorusGeometry(uBot * 1.02, 0.017, 8, 22);
      stripeGeo.rotateX(Math.PI / 2);
      regGeo(stripeGeo);
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(0, -0.1, 0);
      arm.add(stripe);
    }

    const fGeo = new THREE.CylinderGeometry(uBot * 1.02, longSleeve ? 0.078 : 0.048, 0.22, 22);
    regGeo(fGeo);
    const fMesh = new THREE.Mesh(fGeo, upperMat);
    fMesh.position.set(0, -0.11, 0);
    fMesh.castShadow = true;
    forearm.add(fMesh);

    if (hasOuter) {
      // Striped ribbed jacket cuff!
      const cuffBaseMat = regMat(
        new THREE.MeshStandardMaterial({ color: gender === "male" ? "#1e1b4b" : "#ede9fe", roughness: 0.72 })
      );
      const cuffStripeMat = regMat(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 }));
      const cuffGeo = new THREE.CylinderGeometry(0.08, 0.072, 0.068, 22);
      regGeo(cuffGeo);
      const cuff = new THREE.Mesh(cuffGeo, cuffBaseMat);
      cuff.position.set(0, -0.21, 0);
      forearm.add(cuff);
      const stGeo = new THREE.TorusGeometry(0.078, 0.008, 6, 22);
      stGeo.rotateX(Math.PI / 2);
      regGeo(stGeo);
      const st = new THREE.Mesh(stGeo, cuffStripeMat);
      st.position.set(0, -0.205, 0);
      forearm.add(st);
    }

    if ((op.accessories || []).includes("bangles-stack") || (hasIndian && gender === "female")) {
      const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.9, roughness: 0.18 }));
      for (let i = 0; i < 3; i++) {
        const bgGeo = new THREE.TorusGeometry(0.064, 0.009, 8, 20);
        bgGeo.rotateX(Math.PI / 2);
        regGeo(bgGeo);
        const bg = new THREE.Mesh(bgGeo, goldMat);
        bg.position.set(0, -0.19 - i * 0.015, 0);
        forearm.add(bg);
      }
    }

    const hand = buildCuteHand(side, bodySkinMat, regGeo);
    hand.position.set(0, -0.22, 0);
    forearm.add(hand);

    return { arm, forearm };
  };

  const leftArmBuilt = buildArm("left");
  const rightArmBuilt = buildArm("right");
  torsoGroup.add(leftArmBuilt.arm);
  torsoGroup.add(rightArmBuilt.arm);

  // Bag accessory
  const bagType = tw.bag || ((op.accessories || []).includes("mini-handbag") ? "mini" : (op.accessories || []).includes("structured-tote") ? "tote" : "none");
  if (bagType !== "none") {
    const bagMat = regMat(new THREE.MeshPhysicalMaterial({ color: bagType === "mini" ? "#ec4899" : "#92400e", roughness: 0.36, clearcoat: 0.35 }));
    const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.2 }));
    const bagG = new THREE.Group();
    const bGeo = new THREE.BoxGeometry(bagType === "mini" ? 0.14 : 0.18, bagType === "mini" ? 0.12 : 0.17, 0.08);
    regGeo(bGeo);
    const bMesh = new THREE.Mesh(bGeo, bagMat);
    bMesh.castShadow = true;
    bagG.add(bMesh);
    const sGeo = new THREE.TorusGeometry(0.11, 0.008, 6, 18, Math.PI);
    regGeo(sGeo);
    const strap = new THREE.Mesh(sGeo, goldMat);
    strap.position.set(0, 0.06, 0);
    bagG.add(strap);
    bagG.position.set(0.24, 0.05, 0.08);
    torsoGroup.add(bagG);
  }

  // =========================================================================
  // SHORT CUTE NECK & NECKLACE
  // =========================================================================
  const neckGeo = new THREE.CylinderGeometry(0.068, 0.078, 0.14, 22);
  regGeo(neckGeo);
  const neck = new THREE.Mesh(neckGeo, bodySkinMat);
  neck.position.set(0, 0.54, 0);
  neck.castShadow = true;
  torsoGroup.add(neck);

  const neckType =
    tw.necklace ||
    (hasIndian
      ? "pearls"
      : (op.accessories || []).includes("choker-set")
      ? "choker"
      : (op.accessories || []).includes("pearl-necklace")
      ? "pearls"
      : (op.accessories || []).includes("studio-chain")
      ? "chain"
      : "none");

  if (neckType === "choker") {
    const chMat = regMat(new THREE.MeshStandardMaterial({ color: "#151520", roughness: 0.38 }));
    const silMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.96, roughness: 0.12 }));
    const chGeo = new THREE.TorusGeometry(0.078, 0.012, 8, 24);
    chGeo.rotateX(Math.PI / 2);
    regGeo(chGeo);
    const ch = new THREE.Mesh(chGeo, chMat);
    ch.position.set(0, 0.545, 0);
    torsoGroup.add(ch);
    const ringGeo = new THREE.TorusGeometry(0.02, 0.005, 8, 16);
    regGeo(ringGeo);
    const charm = new THREE.Mesh(ringGeo, silMat);
    charm.position.set(0, 0.515, 0.08);
    torsoGroup.add(charm);
  } else if (neckType === "chain") {
    const silMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.96, roughness: 0.14 }));
    for (let i = 0; i < 15; i++) {
      const a = (i / 14) * Math.PI;
      const lkGeo = new THREE.TorusGeometry(0.016, 0.006, 6, 12);
      regGeo(lkGeo);
      const lk = new THREE.Mesh(lkGeo, silMat);
      lk.position.set(Math.cos(a) * 0.098, 0.492 - Math.sin(a) * 0.052, Math.sin(a) * 0.112 + 0.052);
      lk.rotation.y = a - Math.PI / 2;
      lk.rotation.x = i % 2 === 0 ? 0.35 : -0.35;
      torsoGroup.add(lk);
    }
  } else if (neckType === "pearls") {
    const pearlMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#fff8f1", roughness: 0.18, clearcoat: 1.0, sheen: 0.5 }));
    for (let i = 0; i < 15; i++) {
      const a = (i / 14) * Math.PI * 1.2 - Math.PI * 0.1;
      const pGeo = new THREE.SphereGeometry(0.015, 10, 8);
      regGeo(pGeo);
      const p = new THREE.Mesh(pGeo, pearlMat);
      p.position.set(Math.cos(a) * 0.102, 0.5 - Math.sin(a) * 0.04, Math.sin(a) * 0.102 + 0.015);
      torsoGroup.add(p);
    }
  }

  // =========================================================================
  // LARGE, ROUNDED, CHUBBY-CHEEKED STYLIZED HEAD (BIGGER ~1.07x RATIO!)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.58, 0);
  headGroup.scale.setScalar(1.07);
  torsoGroup.add(headGroup);

  const fWidthMul =
    (fp.faceShape === "round" ? 1.06 : fp.faceShape === "square" ? 1.03 : fp.faceShape === "heart" ? 0.99 : fp.faceShape === "diamond" ? 0.97 : 1.02) *
    (tw.faceWidth ?? 1);
  const fCheekMul = 1 + (tw.cheekPuff ?? 0.16) * 0.22;
  const headGeo = new THREE.SphereGeometry(0.35, 48, 36);
  headGeo.rotateY(-Math.PI / 2); // Align face center (u=0.5) toward +Z!
  headGeo.scale(1.08 * fWidthMul * fCheekMul, 0.94, 0.95);
  regGeo(headGeo);
  const headMesh = new THREE.Mesh(headGeo, faceSkinMat);
  headMesh.position.set(0, 0.31, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Cute Rounded Ears PEEKING OUT cleanly + Hoops / Jhumkas!
  const earringType =
    tw.earrings ||
    (hasIndian && gender === "female"
      ? "jhumkas"
      : (op.accessories || []).includes("jhumka-earrings")
      ? "jhumkas"
      : (op.accessories || []).includes("hoop-earrings")
      ? "hoops"
      : "none");

  for (const side of [-1, 1]) {
    const earG = new THREE.Group();
    earG.position.set(side * 0.375 * fWidthMul, 0.255, 0.015);
    const earGeo = new THREE.SphereGeometry(0.098, 22, 18);
    earGeo.scale(0.54, 0.94, 0.72);
    regGeo(earGeo);
    const ear = new THREE.Mesh(earGeo, bodySkinMat);
    ear.rotation.z = side * -0.18;
    ear.castShadow = true;
    earG.add(ear);

    const innerGeo = new THREE.SphereGeometry(0.058, 16, 12);
    innerGeo.scale(0.42, 0.74, 0.5);
    regGeo(innerGeo);
    const inner = new THREE.Mesh(innerGeo, earInnerMat);
    inner.position.set(side * 0.018, 0, 0.028);
    earG.add(inner);

    if (earringType === "hoops") {
      const hoopMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.96, roughness: 0.14 }));
      const hoopGeo = new THREE.TorusGeometry(0.044, 0.0085, 8, 22);
      regGeo(hoopGeo);
      const hoop = new THREE.Mesh(hoopGeo, hoopMat);
      hoop.position.set(side * 0.014, -0.095, 0.025);
      hoop.rotation.y = Math.PI / 2;
      earG.add(hoop);
    } else if (earringType === "jhumkas") {
      const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.18 }));
      const domeGeo = new THREE.ConeGeometry(0.038, 0.064, 14);
      regGeo(domeGeo);
      const bell = new THREE.Mesh(domeGeo, goldMat);
      bell.position.set(side * 0.016, -0.112, 0.02);
      earG.add(bell);
    }

    headGroup.add(earG);
  }

  // Soft glowing airbrushed rosy blush ovals flush on rounded cheeks!
  const blushTex = regTex(createSoftBlushTexture());
  for (const side of [-1, 1]) {
    const blushGeo = new THREE.PlaneGeometry(0.18, 0.125);
    regGeo(blushGeo);
    const blushMat = regMat(
      new THREE.MeshBasicMaterial({
        map: blushTex,
        transparent: true,
        opacity: gender === "female" ? 0.56 : 0.4,
        depthWrite: false,
      })
    );
    blushBoostMats.push(blushMat);
    const blushDisc = new THREE.Mesh(blushGeo, blushMat);
    blushDisc.position.set(side * 0.205 * fWidthMul, 0.22, 0.305);
    blushDisc.rotation.y = side * 0.54;
    headGroup.add(blushDisc);
  }

  // =========================================================================
  // HUGE, ROUNDED, CRISP, GLOSSY GEM EYES + SOFT ARCHED LASHES + FRIENDLY BROWS
  // =========================================================================
  const eyeTex = regTex(createGlossyIrisTexture(eyeHex));
  const eyeScale = (0.84 + (fp.eyeSize ?? 0.76) * 0.28) * (1 + (tw.eyeWide ?? 0) * 0.12);
  const eyeBaseMat = regMat(
    new THREE.MeshStandardMaterial({
      map: eyeTex,
      roughness: 0.08,
      metalness: 0.02,
      emissive: new THREE.Color(eyeHex),
      emissiveIntensity: 0.07,
    })
  );
  const corneaMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.12,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );
  const lashHex = new THREE.Color(hairHex).lerp(new THREE.Color("#0c0712"), 0.8);
  const lashMat = regMat(new THREE.MeshStandardMaterial({ color: lashHex, roughness: 0.35 }));
  const browMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hairHex).lerp(new THREE.Color("#3f2a24"), 0.45),
      roughness: 0.62,
    })
  );

  const buildEye = (side: "left" | "right") => {
    const s = side === "left" ? -1 : 1;
    const eyePivot = new THREE.Group();
    eyePivot.position.set(s * 0.132 * fWidthMul, 0.288, 0.292);
    eyePivot.rotation.y = s * 0.22;

    // Large rounded glossy gem eye dome
    const ballGeo = new THREE.SphereGeometry(0.088 * eyeScale, 32, 26);
    ballGeo.rotateY(-Math.PI / 2);
    ballGeo.scale(1.06, fp.eyeShape === "almond" ? 1.08 : 1.12, 0.36);
    regGeo(ballGeo);
    const ball = new THREE.Mesh(ballGeo, eyeBaseMat);
    eyePivot.add(ball);

    const corGeo = new THREE.SphereGeometry(0.09 * eyeScale, 24, 18);
    corGeo.scale(1.06, fp.eyeShape === "almond" ? 1.08 : 1.12, 0.4);
    regGeo(corGeo);
    const cor = new THREE.Mesh(corGeo, corneaMat);
    cor.position.z = 0.008;
    eyePivot.add(cor);

    // Smooth DOME-HUGGING upper eyelash arch (soft innocent curve, cute wing on girl!)
    const lThick = gender === "female" ? 0.0155 : 0.0105;
    const rx = 0.094 * eyeScale;
    const ry = 0.098 * eyeScale;
    const lashPts: [number, number, number][] =
      gender === "female"
        ? [
            [-rx * 0.86 * s, ry * 0.24, 0.022],
            [-rx * 0.44 * s, ry * 0.86, 0.036],
            [0.0, ry * 1.0, 0.04],
            [rx * 0.5 * s, ry * 0.88, 0.034],
            [rx * 0.96 * s, ry * 0.38, 0.02],
            [rx * 1.18 * s, ry * 0.52, 0.012],
          ]
        : [
            [-rx * 0.85 * s, ry * 0.28, 0.024],
            [-rx * 0.42 * s, ry * 0.88, 0.036],
            [0.0, ry * 0.98, 0.04],
            [rx * 0.44 * s, ry * 0.88, 0.036],
            [rx * 0.85 * s, ry * 0.28, 0.024],
          ];
    eyePivot.add(createHairLock(lashPts, lThick, lThick * 0.45, lashMat, 0.65, 18, 8));

    // Smooth skin eyelid cap pulled WAY back when open
    const lidGeo = new THREE.SphereGeometry(0.098 * eyeScale, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    lidGeo.scale(1.08, 1.12, 0.5);
    regGeo(lidGeo);
    const lid = new THREE.Mesh(lidGeo, bodySkinMat);
    lid.position.set(0, 0.036, -0.01);
    lid.rotation.x = -1.96;
    eyePivot.add(lid);

    // Friendly soft rounded eyebrows positioned cleanly above the eye arches!
    const bThick = fp.eyebrowStyle === "bold" || gender === "male" ? 0.0175 : 0.012;
    const browGeo = new THREE.CapsuleGeometry(bThick, 0.088, 8, 14);
    browGeo.rotateZ(Math.PI / 2);
    regGeo(browGeo);
    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(s * 0.132 * fWidthMul, 0.442, 0.296);
    brow.rotation.y = s * 0.2;
    brow.rotation.z = s * -0.04;
    headGroup.add(brow);

    headGroup.add(eyePivot);
    return { eyePivot, lid, brow };
  };

  const leftEyeBuilt = buildEye("left");
  const rightEyeBuilt = buildEye("right");

  // Cute tiny button nose
  const noseScale = 0.78 + (fp.noseSize ?? 0.3) * 0.42;
  const noseGeo = new THREE.SphereGeometry(0.027 * noseScale, 18, 14);
  noseGeo.scale(1.25, 0.82, 0.86);
  regGeo(noseGeo);
  const nose = new THREE.Mesh(noseGeo, earInnerMat);
  nose.position.set(0, 0.242, 0.338);
  headGroup.add(nose);

  // Adorable D-shaped smiling mouth!
  const { mouthGroup, mouthOpenGroup, mouthLine } = buildAdorableMouth(regGeo, regMat);
  headGroup.add(mouthGroup);

  // =========================================================================
  // GAPLESS, LUSH, SCULPTED 3D HAIR (OPEN FOREHEAD + SOFT SILKY LOCKS!)
  // =========================================================================
  const hairSwayGroup = new THREE.Group();
  headGroup.add(hairSwayGroup);

  const hStyle = hp.style || (gender === "female" ? "female_long_wave" : "male_textured");

  // High-positioned & BACKWARD-tilted scalp dome (NEGATIVE X rotates +Y toward -Z!)
  // -> keeps ENTIRE adorable forehead, dark brows & huge crisp gem eyes 100% OPEN!
  const hairShellMat = regMat(hairMat.clone());
  hairShellMat.side = THREE.DoubleSide;

  const scalpGeo = new THREE.SphereGeometry(0.366 * fWidthMul, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.48);
  scalpGeo.scale(1.07, 0.99, 1.03);
  regGeo(scalpGeo);
  const scalp = new THREE.Mesh(scalpGeo, hairShellMat);
  scalp.position.set(0, 0.378, -0.072);
  scalp.rotation.x = -0.36;
  scalp.castShadow = true;
  headGroup.add(scalp);

  // Soft pillowy crown volume high on top of skull (never dips across forehead!)
  const crownGeo = new THREE.SphereGeometry(0.315 * fWidthMul, 28, 20);
  crownGeo.scale(1.08, 0.58, 0.95);
  regGeo(crownGeo);
  const crownCap = new THREE.Mesh(crownGeo, hairMat);
  crownCap.position.set(0, 0.565, -0.078);
  crownCap.castShadow = true;
  headGroup.add(crownCap);

  const addLock = (
    pts: [number, number, number][],
    r0: number,
    r1: number,
    mat: THREE.Material = hairMat,
    sway = false,
    flat = 0.62
  ) => {
    const lock = createHairLock(pts, r0, r1, mat, flat);
    if (sway) hairSwayGroup.add(lock);
    else headGroup.add(lock);
    return lock;
  };

  if (hStyle === "male_textured" || hStyle === "pixie_short") {
    // TRUE REAR hemisphere nape shell (phi PI..2*PI = -Z back ONLY, zero cheek artifacts!)
    const napeGeo = new THREE.SphereGeometry(0.362 * fWidthMul, 28, 20, Math.PI, Math.PI, 0.15, Math.PI * 0.66);
    napeGeo.scale(1.06, 0.94, 1.04);
    regGeo(napeGeo);
    const nape = new THREE.Mesh(napeGeo, hairShellMat);
    nape.position.set(0, 0.33, -0.06);
    nape.castShadow = true;
    headGroup.add(nape);

    // Swept voluminous layered streetwear top & wispy forehead bangs ABOVE thick brows!
    const locks: { pts: [number, number, number][]; r0: number; r1: number; hi?: boolean }[] = [
      { pts: [[-0.1, 0.72, -0.06], [-0.02, 0.79, 0.08], [0.12, 0.73, 0.22]], r0: 0.135, r1: 0.055 },
      { pts: [[-0.2, 0.68, -0.04], [-0.14, 0.75, 0.12], [-0.02, 0.7, 0.26]], r0: 0.125, r1: 0.048 },
      { pts: [[0.08, 0.71, -0.06], [0.22, 0.72, 0.08], [0.32, 0.63, 0.18]], r0: 0.125, r1: 0.048 },
      // Soft S-curved parted fringe locks gently breaking up hairline right above brows!
      { pts: [[0.04, 0.68, 0.12], [0.06, 0.6, 0.31], [0.0, 0.495, 0.342]], r0: 0.088, r1: 0.024 },
      { pts: [[-0.03, 0.68, 0.12], [-0.14, 0.6, 0.31], [-0.21, 0.505, 0.3]], r0: 0.092, r1: 0.026 },
      { pts: [[0.1, 0.67, 0.1], [0.22, 0.59, 0.29], [0.3, 0.495, 0.25]], r0: 0.092, r1: 0.026 },
      { pts: [[-0.14, 0.66, 0.08], [-0.26, 0.58, 0.24], [-0.34, 0.475, 0.2]], r0: 0.086, r1: 0.026 },
      // Side temple hair tucked smoothly behind peeking rounded ears!
      { pts: [[-0.22, 0.61, 0.04], [-0.34, 0.52, 0.08], [-0.37, 0.38, -0.02]], r0: 0.105, r1: 0.045 },
      { pts: [[0.22, 0.61, 0.04], [0.34, 0.52, 0.08], [0.37, 0.38, -0.02]], r0: 0.105, r1: 0.045 },
      // Subtle cute purple highlight lock on left side-fringe!
      { pts: [[-0.17, 0.65, 0.08], [-0.29, 0.57, 0.2], [-0.35, 0.45, 0.14]], r0: 0.068, r1: 0.024, hi: true },
    ];
    for (const c of locks) {
      addLock(c.pts, c.r0, c.r1, c.hi ? hairHighlightMat : hairMat, false, 0.72);
    }
  } else if (hStyle === "ponytail") {
    addLock([[0, 0.65, 0.08], [-0.18, 0.59, 0.29], [-0.34, 0.43, 0.22]], 0.12, 0.04, hairMat);
    addLock([[0, 0.65, 0.08], [0.18, 0.59, 0.29], [0.34, 0.43, 0.22]], 0.12, 0.04, hairMat);
    addLock([[0, 0.6, -0.22], [0.05, 0.66, -0.42], [0.1, 0.38, -0.52], [0.08, -0.02, -0.45]], 0.16, 0.05, hairMat, true);
    addLock([[0, 0.6, -0.22], [0.08, 0.62, -0.45], [0.14, 0.28, -0.54]], 0.1, 0.036, hairHighlightMat, true);
    const scMat = regMat(new THREE.MeshStandardMaterial({ color: highlightHex, roughness: 0.55 }));
    const scGeo = new THREE.TorusGeometry(0.095, 0.032, 10, 22);
    regGeo(scGeo);
    const sc = new THREE.Mesh(scGeo, scMat);
    sc.position.set(0, 0.59, -0.29);
    sc.rotation.x = 0.5;
    headGroup.add(sc);
  } else if (hStyle === "bun_sleek") {
    addLock([[0, 0.65, 0.08], [-0.18, 0.59, 0.29], [-0.33, 0.4, 0.22]], 0.115, 0.036, hairMat);
    addLock([[0, 0.65, 0.08], [0.18, 0.59, 0.29], [0.33, 0.4, 0.22]], 0.115, 0.036, hairMat);
    const bunGeo = new THREE.SphereGeometry(0.185, 24, 20);
    regGeo(bunGeo);
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.position.set(0, 0.72, -0.15);
    bun.castShadow = true;
    headGroup.add(bun);
  } else if (hStyle === "braids") {
    addLock([[0, 0.65, 0.08], [-0.18, 0.59, 0.29], [-0.34, 0.42, 0.21]], 0.115, 0.036, hairMat);
    addLock([[0, 0.65, 0.08], [0.18, 0.59, 0.29], [0.34, 0.42, 0.21]], 0.115, 0.036, hairMat);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const bGeo = new THREE.SphereGeometry(0.07 - i * 0.005, 16, 12);
        bGeo.scale(1.1, 0.9, 0.85);
        regGeo(bGeo);
        const bead = new THREE.Mesh(bGeo, i === 2 ? hairHighlightMat : hairMat);
        bead.position.set(s * (0.29 + i * 0.008), 0.34 - i * 0.088, 0.07 + i * 0.025);
        bead.castShadow = true;
        hairSwayGroup.add(bead);
      }
    }
  } else if (hStyle === "bob_short") {
    hairSwayGroup.add(createLongBackHairShell(hairMat, regGeo));
    hairSwayGroup.scale.set(1, 0.62, 1);
    hairSwayGroup.position.y = 0.22;
    addLock([[-0.04, 0.66, 0.12], [-0.22, 0.58, 0.27], [-0.34, 0.38, 0.22]], 0.12, 0.045, hairMat);
    addLock([[0.04, 0.66, 0.12], [0.22, 0.58, 0.27], [0.34, 0.38, 0.22]], 0.12, 0.045, hairMat);
  } else if (hStyle === "curly_voluminous" || hStyle === "coily_crown") {
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      const ringR = i % 2 === 0 ? 0.37 : 0.28;
      const y = i % 2 === 0 ? 0.38 + Math.sin(ang * 3) * 0.08 : 0.56 + Math.cos(ang * 2) * 0.06;
      if (Math.sin(ang) > 0.55 && y < 0.5) continue;
      const pGeo = new THREE.SphereGeometry(0.125, 16, 14);
      regGeo(pGeo);
      const puff = new THREE.Mesh(pGeo, i % 5 === 0 ? hairHighlightMat : hairMat);
      puff.position.set(Math.cos(ang) * ringR, y, Math.sin(ang) * ringR * 0.88 - 0.06);
      puff.castShadow = true;
      hairSwayGroup.add(puff);
    }
  } else {
    // Signature SILKY LONG CENTER-PARTED FLOWING HAIR (GAPLESS shell + smooth face-framing curves!)
    hairSwayGroup.add(createLongBackHairShell(hairShellMat, regGeo));

    // Smooth center-parted crown swoops hugging the rounded skull tightly (zero rabbit-ear gaps!)
    addLock([[-0.015, 0.655, 0.02], [-0.17, 0.625, 0.18], [-0.34, 0.46, 0.1], [-0.39, 0.14, -0.08], [-0.36, -0.22, -0.14]], 0.128, 0.068, hairMat, false, 0.68);
    addLock([[0.015, 0.655, 0.02], [0.17, 0.625, 0.18], [0.34, 0.46, 0.1], [0.39, 0.14, -0.08], [0.36, -0.22, -0.14]], 0.128, 0.068, hairMat, false, 0.68);

    // Subtle soft violet sheen ribbons nestled smoothly INSIDE the side waves
    addLock([[-0.06, 0.625, 0.04], [-0.21, 0.565, 0.16], [-0.35, 0.36, 0.06], [-0.38, -0.02, -0.08]], 0.07, 0.036, hairHighlightMat, false, 0.58);
    addLock([[0.06, 0.625, 0.04], [0.21, 0.565, 0.16], [0.35, 0.36, 0.06], [0.38, -0.02, -0.08]], 0.07, 0.036, hairHighlightMat, false, 0.58);

    // Heart-shaped center-parted curtain arches revealing forehead organically (like reference girl!)
    addLock([[-0.012, 0.66, 0.14], [-0.12, 0.61, 0.29], [-0.28, 0.49, 0.26], [-0.35, 0.36, 0.18]], 0.105, 0.036, hairMat, false, 0.62);
    addLock([[0.012, 0.66, 0.14], [0.12, 0.61, 0.29], [0.28, 0.49, 0.26], [0.35, 0.36, 0.18]], 0.105, 0.036, hairMat, false, 0.62);
  }

  // =========================================================================
  // HEADGEAR & GLASSES
  // =========================================================================
  if (tw.glassesStyle && tw.glassesStyle !== "none") {
    const gColor =
      tw.glassesStyle === "gold" ? "#fbbf24" : tw.glassesStyle === "rose" ? "#f472b6" : tw.glassesStyle === "shades" ? "#181822" : "#38bdf8";
    const fMat = regMat(new THREE.MeshStandardMaterial({ color: gColor, metalness: 0.85, roughness: 0.18 }));
    const lMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: tw.glassesStyle === "shades" ? "#11111b" : tw.glassesStyle === "rose" ? "#fbcfe8" : "#e0f2fe",
        transparent: true,
        opacity: tw.glassesStyle === "shades" ? 0.86 : 0.24,
        roughness: 0.06,
        clearcoat: 0.9,
      })
    );
    const gg = new THREE.Group();
    for (const s of [-1, 1]) {
      const rGeo = new THREE.TorusGeometry(0.118, 0.012, 8, 28);
      regGeo(rGeo);
      const rim = new THREE.Mesh(rGeo, fMat);
      rim.position.set(s * 0.135 * fWidthMul, 0.305, 0.356);
      gg.add(rim);
      const lensGeo = new THREE.CircleGeometry(0.112, 24);
      regGeo(lensGeo);
      const lens = new THREE.Mesh(lensGeo, lMat);
      lens.position.set(s * 0.135 * fWidthMul, 0.305, 0.354);
      gg.add(lens);
    }
    const bridgeGeo = new THREE.BoxGeometry(0.06, 0.012, 0.012);
    regGeo(bridgeGeo);
    const bridge = new THREE.Mesh(bridgeGeo, fMat);
    bridge.position.set(0, 0.315, 0.362);
    gg.add(bridge);
    headGroup.add(gg);
  }

  if (tw.headphones || (op.accessories || []).includes("studio-headphones")) {
    const hpMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#a855f7", roughness: 0.34, clearcoat: 0.5 }));
    const padMat = regMat(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 }));
    const bandGeo = new THREE.TorusGeometry(0.415, 0.032, 10, 32, Math.PI);
    regGeo(bandGeo);
    const band = new THREE.Mesh(bandGeo, hpMat);
    band.position.set(0, 0.36, -0.01);
    headGroup.add(band);
    for (const s of [-1, 1]) {
      const cupGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.075, 22);
      cupGeo.rotateZ(Math.PI / 2);
      regGeo(cupGeo);
      const cup = new THREE.Mesh(cupGeo, hpMat);
      cup.position.set(s * 0.4, 0.27, 0.01);
      headGroup.add(cup);
      const pGeo = new THREE.TorusGeometry(0.098, 0.025, 8, 22);
      pGeo.rotateY(Math.PI / 2);
      regGeo(pGeo);
      const pad = new THREE.Mesh(pGeo, padMat);
      pad.position.set(s * 0.37, 0.27, 0.01);
      headGroup.add(pad);
    }
  }

  if (tw.headband || hp.accessory === "hairband" || (op.accessories || []).includes("silk-hairband")) {
    const hbMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#f9a8d4", roughness: 0.36, clearcoat: 0.35 }));
    const hbGeo = new THREE.TorusGeometry(0.385, 0.028, 10, 32, Math.PI * 1.1);
    regGeo(hbGeo);
    const hb = new THREE.Mesh(hbGeo, hbMat);
    hb.position.set(0, 0.38, 0.04);
    hb.rotation.z = -0.16;
    hb.rotation.x = 0.22;
    headGroup.add(hb);
  }

  if (tw.tiara || hp.accessory === "tiara") {
    const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.96, roughness: 0.12 }));
    const crownGeo = new THREE.TorusGeometry(0.24, 0.015, 8, 26, Math.PI);
    regGeo(crownGeo);
    const crown = new THREE.Mesh(crownGeo, goldMat);
    crown.position.set(0, 0.65, 0.08);
    crown.rotation.x = 0.38;
    headGroup.add(crown);
    for (let i = -2; i <= 2; i++) {
      const spGeo = new THREE.ConeGeometry(0.022, 0.08 - Math.abs(i) * 0.012, 8);
      regGeo(spGeo);
      const sp = new THREE.Mesh(spGeo, goldMat);
      sp.position.set(i * 0.075, 0.69 - Math.abs(i) * 0.015, 0.14 - Math.abs(i) * 0.02);
      headGroup.add(sp);
    }
  }

  const hatType = tw.hat || ((op.accessories || []).includes("bucket-hat") ? "bucket" : "none");
  if (hatType !== "none") {
    const hatMat = regMat(
      new THREE.MeshStandardMaterial({
        color: hatType === "beanie" ? "#ec4899" : hatType === "cap" ? "#3b82f6" : "#27273a",
        roughness: 0.72,
      })
    );
    const domeGeo = new THREE.SphereGeometry(0.41, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
    regGeo(domeGeo);
    const dome = new THREE.Mesh(domeGeo, hatMat);
    dome.position.set(0, 0.45, -0.02);
    headGroup.add(dome);
    if (hatType === "bucket") {
      const brimGeo = new THREE.CylinderGeometry(0.4, 0.5, 0.08, 32, 1, true);
      regGeo(brimGeo);
      const brim = new THREE.Mesh(brimGeo, hatMat);
      brim.position.set(0, 0.47, -0.01);
      headGroup.add(brim);
    } else if (hatType === "cap") {
      const visorGeo = new THREE.SphereGeometry(0.24, 20, 10);
      visorGeo.scale(1.0, 0.14, 1.15);
      regGeo(visorGeo);
      const visor = new THREE.Mesh(visorGeo, hatMat);
      visor.position.set(0, 0.46, 0.35);
      headGroup.add(visor);
    }
  }

  const hScale = bp.height ? 0.92 + bp.height * 0.11 : 1.0;
  bodyRoot.scale.setScalar(hScale);

  return {
    root,
    bodyRoot,
    torsoGroup,
    headGroup,
    hairSwayGroup,
    leftArm: leftArmBuilt.arm,
    leftForearm: leftArmBuilt.forearm,
    rightArm: rightArmBuilt.arm,
    rightForearm: rightArmBuilt.forearm,
    leftLeg: leftLegBuilt.leg,
    leftShin: leftLegBuilt.shin,
    rightLeg: rightLegBuilt.leg,
    rightShin: rightLegBuilt.shin,
    leftLid: leftEyeBuilt.lid,
    rightLid: rightEyeBuilt.lid,
    leftBrow: leftEyeBuilt.brow,
    rightBrow: rightEyeBuilt.brow,
    leftEye: leftEyeBuilt.eyePivot,
    rightEye: rightEyeBuilt.eyePivot,
    mouthGroup,
    mouthOpenGroup,
    mouthLine,
    blushBoostMats,
    skirtGroup,
    role: character.role,
    gender,
    pose: character.pose || "wave",
    expression: character.expression || "happy",
    baseScale: hScale,
    baseSmile: tw.smileAmount ?? 0.65,
    eyeGaze: tw.eyeGaze || "center",
    browOffset: (tw.browLift ?? 0) - (tw.browDown ?? 0),
    eyeWideOffset: tw.eyeWide ?? 0,
    texturesToDispose,
    materialsToDispose,
    geometriesToDispose,
  };
}

/**
 * Animates the refined stylized 3D rig each frame: breathing, bouncing, waving,
 * dancing, sitting, gentle hair sway, smooth blinks, 8+ facial expressions, and lip-sync!
 */
export function animateLegacyChibiRig(rig: StylizedRig, elapsed: number, isSpeaking: boolean) {
  const phase = elapsed + (rig.role === "buddy" ? 1.35 : 0);
  const breath = Math.sin(phase * 1.9);
  const sway = Math.sin(phase * 1.05);

  rig.bodyRoot.position.y = breath * 0.012;
  rig.bodyRoot.rotation.set(0, 0, 0);
  rig.torsoGroup.rotation.set(breath * 0.016, sway * 0.036, 0);
  rig.headGroup.rotation.set(Math.sin(phase * 1.15) * 0.028, Math.sin(phase * 0.72) * 0.06, sway * 0.032);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.leftShin.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.rightShin.rotation.set(0, 0, 0);

  // Subtle flowing back-hair sway (keeps top scalp locked cleanly!)
  rig.hairSwayGroup.rotation.z = sway * 0.032;
  rig.hairSwayGroup.rotation.x = Math.sin(phase * 1.7) * 0.014;

  if (rig.skirtGroup) {
    rig.skirtGroup.rotation.z = -sway * 0.028;
  }

  // Cheerful natural poses
  const p = rig.pose;
  if (p === "wave") {
    const waveRight = rig.role === "buddy";
    const activeArm = waveRight ? rig.rightArm : rig.leftArm;
    const activeFore = waveRight ? rig.rightForearm : rig.leftForearm;
    const restArm = waveRight ? rig.leftArm : rig.rightArm;
    const restFore = waveRight ? rig.leftForearm : rig.rightForearm;
    const ws = waveRight ? 1 : -1;

    activeArm.rotation.set(-0.24, ws * -0.15, ws * 1.72);
    activeFore.rotation.set(-0.18, 0, ws * (0.98 + Math.sin(phase * 4.6) * 0.18));
    restArm.rotation.set(0.05, 0, -ws * 0.2);
    restFore.rotation.set(-0.14, 0, -ws * 0.05);
    rig.headGroup.rotation.z += ws * -0.048;
  } else if (p === "sitting") {
    rig.bodyRoot.position.y = -0.25 + breath * 0.008;
    rig.leftLeg.rotation.set(-1.38, 0, -0.06);
    rig.leftShin.rotation.set(1.42, 0, 0);
    rig.rightLeg.rotation.set(-1.38, 0, 0.06);
    rig.rightShin.rotation.set(1.42, 0, 0);
    rig.leftArm.rotation.set(-0.35, 0, -0.22);
    rig.rightArm.rotation.set(-0.35, 0, 0.22);
    rig.leftForearm.rotation.set(-0.4, 0, 0.15);
    rig.rightForearm.rotation.set(-0.4, 0, -0.15);
  } else if (p === "dancing") {
    const beat = phase * 5.2;
    rig.bodyRoot.position.y = Math.abs(Math.sin(beat)) * 0.07;
    rig.bodyRoot.rotation.y = Math.sin(beat * 0.5) * 0.22;
    rig.torsoGroup.rotation.z = Math.sin(beat * 0.5) * 0.09;
    rig.leftArm.rotation.set(-0.3 + Math.sin(beat) * 0.5, 0, -1.2 - Math.cos(beat) * 0.35);
    rig.rightArm.rotation.set(-0.3 - Math.sin(beat) * 0.5, 0, 1.2 + Math.cos(beat) * 0.35);
    rig.leftForearm.rotation.set(-0.5, 0, -0.4);
    rig.rightForearm.rotation.set(-0.5, 0, 0.4);
    rig.headGroup.rotation.z = -Math.sin(beat * 0.5) * 0.14;
  } else if (p === "cheer") {
    rig.bodyRoot.position.y = Math.abs(Math.sin(phase * 4.4)) * 0.06;
    rig.leftArm.rotation.set(-0.2, 0, -2.4 + Math.sin(phase * 4.4) * 0.16);
    rig.rightArm.rotation.set(-0.2, 0, 2.4 - Math.sin(phase * 4.4) * 0.16);
    rig.leftForearm.rotation.set(0, 0, -0.2);
    rig.rightForearm.rotation.set(0, 0, 0.2);
  } else if (p === "confident" || p === "runway") {
    rig.torsoGroup.rotation.y = 0.12;
    rig.leftArm.rotation.set(0.1, 0, -0.78);
    rig.leftForearm.rotation.set(-0.55, 0, 1.05);
    rig.rightArm.rotation.set(0.06, 0, 0.22);
    rig.rightForearm.rotation.set(-0.18, 0, 0.08);
    rig.headGroup.rotation.y -= 0.08;
  } else if (p === "thinking") {
    rig.rightArm.rotation.set(-0.95, -0.35, 0.65);
    rig.rightForearm.rotation.set(-1.35, 0, -0.45);
    rig.leftArm.rotation.set(0.05, 0, -0.2);
    rig.leftForearm.rotation.set(-0.2, 0, 0.08);
    rig.headGroup.rotation.z = 0.14;
    rig.headGroup.rotation.x = 0.08;
  } else {
    rig.leftArm.rotation.set(0.04, 0, -0.22 + breath * 0.03);
    rig.rightArm.rotation.set(0.04, 0, 0.22 - breath * 0.03);
    rig.leftForearm.rotation.set(-0.12, 0, -0.04);
    rig.rightForearm.rotation.set(-0.12, 0, 0.04);
  }

  // Smooth natural blink curve
  const blinkCycle = phase % 4.3;
  let lidClose = blinkCycle > 4.1 ? Math.sin(((blinkCycle - 4.1) / 0.2) * Math.PI) : 0;

  // Expressive facial states
  const ex = rig.expression;
  let browTilt = 0;
  let browY = 0.442 + rig.browOffset * 0.035;
  // Extra soft rosy blush baseline for adorable warm look!
  let blushBoost = rig.gender === "female" ? 0.62 : 0.46;
  let showOpen = true;
  let mouthScaleX = 1.0;
  let mouthScaleY = 0.92;
  let lineFlip = false;

  if (ex === "laughing") {
    lidClose = 0.72;
    browY += 0.022;
    blushBoost = 0.46;
    mouthScaleX = 1.24;
    mouthScaleY = 1.22;
  } else if (ex === "shy") {
    blushBoost = 0.56;
    browTilt = 0.16;
    showOpen = false;
    mouthScaleX = 0.72;
    rig.headGroup.rotation.z += 0.09;
  } else if (ex === "angry") {
    browTilt = -0.32;
    browY -= 0.024;
    showOpen = false;
    lineFlip = true;
    blushBoost = 0.26;
  } else if (ex === "sleepy") {
    lidClose = 0.62;
    browTilt = 0.08;
    browY -= 0.014;
    showOpen = false;
    mouthScaleX = 0.52;
  } else if (ex === "surprised") {
    browY += 0.038;
    mouthScaleX = 0.6;
    mouthScaleY = 1.35;
    lidClose = 0;
  } else if (ex === "excited") {
    browY += 0.026;
    mouthScaleX = 1.2;
    mouthScaleY = 1.16;
    blushBoost = 0.38;
  } else if (ex === "sad") {
    browTilt = 0.26;
    browY -= 0.012;
    showOpen = false;
    lineFlip = true;
    blushBoost = 0.08;
  } else if (ex === "calm" || ex === "caring") {
    showOpen = false;
    blushBoost = 0.22;
    mouthScaleX = 0.85;
  } else if (ex === "playful") {
    browTilt = 0.08;
    rig.headGroup.rotation.z += 0.07;
    blushBoost = 0.34;
    mouthScaleX = 1.06;
  }

  // Eye gaze micro-motion
  const gazeX = rig.eyeGaze === "left" ? -0.14 : rig.eyeGaze === "right" ? 0.14 : Math.sin(phase * 0.55) * 0.035;
  const gazeY = rig.eyeGaze === "up" ? 0.08 : 0;
  rig.leftEye.rotation.y = -0.24 + gazeX;
  rig.rightEye.rotation.y = 0.24 + gazeX;
  rig.leftEye.rotation.x = -gazeY;
  rig.rightEye.rotation.x = -gazeY;

  // Apply eyelids & brows (wide open by default = -1.96!)
  const lidRot = THREE.MathUtils.lerp(-1.96, -0.04, Math.min(1, lidClose));
  rig.leftLid.rotation.x = lidRot;
  rig.rightLid.rotation.x = lidRot;
  rig.leftBrow.position.y = browY;
  rig.rightBrow.position.y = browY;
  rig.leftBrow.rotation.z = browTilt;
  rig.rightBrow.rotation.z = -browTilt;

  for (const bm of rig.blushBoostMats) {
    bm.opacity = blushBoost;
  }

  // Lip-sync when speaking!
  if (isSpeaking) {
    const talkWave = 0.48 + Math.abs(Math.sin(elapsed * 12.2)) * 0.92;
    rig.mouthOpenGroup.visible = true;
    rig.mouthLine.visible = false;
    rig.mouthGroup.scale.set(0.92 + Math.sin(elapsed * 8.4) * 0.14, talkWave, 1);
    rig.headGroup.rotation.x += Math.sin(elapsed * 7.2) * 0.028;
  } else {
    rig.mouthOpenGroup.visible = showOpen;
    rig.mouthLine.visible = !showOpen;
    rig.mouthLine.rotation.z = lineFlip ? Math.PI * 0.14 : Math.PI * 1.14;
    rig.mouthLine.position.y = lineFlip ? -0.014 : 0.014;
    rig.mouthGroup.scale.set(mouthScaleX, mouthScaleY, 1);
  }
}

export function disposeLegacyChibiRig(rig: StylizedRig) {
  rig.texturesToDispose.forEach((t) => t.dispose());
  rig.materialsToDispose.forEach((m) => m.dispose());
  rig.geometriesToDispose.forEach((g) => g.dispose());
}

/**
 * Exports the currently customized stylized 3D character as a real binary `.glb` file!
 */
export function exportCharacterToGLB(rig: StylizedRig, fileName = "buddyai-character.glb"): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      rig.root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: "model/gltf-binary" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fileName;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
          resolve();
        } else {
          reject(new Error("Unexpected GLTF export output."));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

export { createPastelStudioBackdrop };
