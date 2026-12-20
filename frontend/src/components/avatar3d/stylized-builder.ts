import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { CharacterData, ExpressionType, FaceParams, PoseType } from "@/lib/types";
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
  upperLipMesh: THREE.Mesh;
  lowerLipMesh: THREE.Mesh;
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
 * Smooth, organically tapered sculpted hair lock ribbon with rounded root & tip.
 */
function createHairLock(
  points: [number, number, number][],
  baseRadius: number,
  tipRadius: number,
  material: THREE.Material,
  flattenZ = 0.56,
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
    const rootPinch = Math.min(1, t * 4.5);
    const belly = 0.78 + 0.32 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.72);
    const radius = THREE.MathUtils.lerp(baseRadius * belly, tipRadius, Math.pow(t, 1.5)) * (0.48 + 0.52 * rootPinch);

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
 * Sculpts an anatomically balanced Bitmoji-style 3D human head:
 * rounded temples, soft cheeks, natural tapering jawline, cute rounded chin,
 * subtle brow/eye-band flatness so almond eyes sit flush, and graceful back cranium.
 */
function createSculptedHumanHeadGeo(
  face: FaceParams,
  faceWidthMul: number,
  cheekPuff: number,
  gender: "female" | "male"
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.215, 56, 42);
  geo.rotateY(-Math.PI / 2); // Align face UV center (u=0.5) toward +Z

  const pos = geo.attributes.position as THREE.BufferAttribute;
  // Friendly, balanced Bitmoji oval/heart face (NO narrow long egg chin!)
  const jawNarrow =
    face.faceShape === "heart"
      ? 0.16
      : face.faceShape === "diamond"
      ? 0.13
      : face.faceShape === "square"
      ? 0.04
      : face.faceShape === "round"
      ? 0.06
      : 0.11;
  const jawScale = gender === "male" ? jawNarrow * 0.72 : jawNarrow;
  const chinProj = 0.012 + (face.chin ?? 0.45) * 0.008;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / 0.215; // -1 chin .. +1 crown
    const nx = x / 0.215;
    const nz = z / 0.215;

    // Classic Bitmoji cute oval head ratio (slightly wider cheeks, gentle height)
    y *= 1.03;
    x *= 1.0 * faceWidthMul;
    z *= 0.96;

    // Soft rounded jawline & subtle chin
    if (ny < 0.0) {
      const t = Math.min(1, -ny);
      const taper = 1.0 - Math.pow(t, 1.45) * jawScale;
      x *= taper;
      if (nz > 0.15) {
        z += Math.pow(t, 1.8) * (1 - Math.abs(nx)) * chinProj;
      }
    }

    // Soft cute cheekbone fullness
    if (nz > 0.2 && ny > -0.35 && ny < 0.25) {
      const cheekEnv = Math.exp(-Math.pow((ny + 0.08) / 0.24, 2)) * Math.exp(-Math.pow((Math.abs(nx) - 0.56) / 0.3, 2));
      z += cheekEnv * (0.012 + cheekPuff * 0.018);
      x += Math.sign(x) * cheekEnv * (0.01 + cheekPuff * 0.016);
    }

    // Gently flatten eye socket band so almond eyes & eyelids sit flush
    if (nz > 0.5 && ny > -0.05 && ny < 0.3) {
      const eyeEnv = Math.exp(-Math.pow((ny - 0.1) / 0.16, 2)) * Math.exp(-Math.pow((Math.abs(nx) - 0.34) / 0.24, 2));
      z -= eyeEnv * 0.012;
    }

    // Fuller graceful back cranium
    if (nz < -0.1 && ny > -0.2) {
      z -= Math.sin(Math.min(1, -nz) * Math.PI * 0.5) * 0.022;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a stylized sculpted 3D human nose: subtle bridge, soft rounded tip,
 * and gentle nostril wings (alae) matching Snapchat Bitmoji style!
 */
function buildSculptedNose(
  noseSize: number,
  skinMat: THREE.Material,
  tintMat: THREE.Material,
  regGeo: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const noseG = new THREE.Group();
  const s = 0.68 + noseSize * 0.34;

  // Soft slender sloping bridge
  const bridgeGeo = new THREE.CapsuleGeometry(0.011 * s, 0.044, 8, 12);
  regGeo(bridgeGeo);
  const bridge = new THREE.Mesh(bridgeGeo, skinMat);
  bridge.position.set(0, 0.008, 0.006);
  bridge.rotation.x = -0.3;
  noseG.add(bridge);

  // Cute soft rounded nose tip
  const tipGeo = new THREE.SphereGeometry(0.0185 * s, 18, 14);
  tipGeo.scale(1.16, 0.82, 0.92);
  regGeo(tipGeo);
  const tip = new THREE.Mesh(tipGeo, tintMat);
  tip.position.set(0, -0.014, 0.018);
  noseG.add(tip);

  // Subtle soft nostril wings
  for (const side of [-1, 1]) {
    const alaGeo = new THREE.SphereGeometry(0.011 * s, 12, 10);
    alaGeo.scale(0.95, 0.68, 0.78);
    regGeo(alaGeo);
    const ala = new THREE.Mesh(alaGeo, tintMat);
    ala.position.set(side * 0.014 * s, -0.018, 0.01);
    noseG.add(ala);
  }

  return noseG;
}

/**
 * Builds sleek, natural, smiling Bitmoji-style 3D lips (flush, refined — never puffy duck lips!)
 * that part smoothly into a cheerful smiling cavity with white teeth & pink tongue.
 */
function buildSculptedLips(
  lipFullness: number,
  lipColorHex: string,
  lipGloss: number,
  regGeo: (g: THREE.BufferGeometry) => void,
  regMat: <T extends THREE.Material>(m: T) => T
): {
  mouthGroup: THREE.Group;
  mouthOpenGroup: THREE.Group;
  upperLipMesh: THREE.Mesh;
  lowerLipMesh: THREE.Mesh;
  mouthLine: THREE.Mesh;
} {
  const mouthGroup = new THREE.Group();
  const mouthOpenGroup = new THREE.Group();
  mouthGroup.add(mouthOpenGroup);

  // Sleek natural lip thickness!
  const lipThick = 0.0042 + lipFullness * 0.0028;
  const lipMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(lipColorHex),
      roughness: THREE.MathUtils.lerp(0.58, 0.28, lipGloss),
      clearcoat: lipGloss * 0.45,
      clearcoatRoughness: 0.28,
      sheen: 0.25,
      sheenColor: new THREE.Color("#ffdce6"),
    })
  );

  // Smiling upper lip arc with gentle Cupid's bow
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, 0.006, -0.008),
    new THREE.Vector3(-0.024, 0.008, 0.003),
    new THREE.Vector3(-0.008, 0.011, 0.006),
    new THREE.Vector3(0.0, 0.008, 0.007),
    new THREE.Vector3(0.008, 0.011, 0.006),
    new THREE.Vector3(0.024, 0.008, 0.003),
    new THREE.Vector3(0.048, 0.006, -0.008),
  ]);
  const upperGeo = new THREE.TubeGeometry(upperCurve, 22, lipThick * 0.85, 8, false);
  regGeo(upperGeo);
  const upperLipMesh = new THREE.Mesh(upperGeo, lipMat);
  mouthGroup.add(upperLipMesh);

  // Soft smiling lower lip arc
  const lowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, 0.004, -0.007),
    new THREE.Vector3(-0.02, -0.016, 0.004),
    new THREE.Vector3(0.0, -0.02, 0.006),
    new THREE.Vector3(0.02, -0.016, 0.004),
    new THREE.Vector3(0.044, 0.004, -0.007),
  ]);
  const lowerGeo = new THREE.TubeGeometry(lowerCurve, 20, lipThick * 1.08, 8, false);
  regGeo(lowerGeo);
  const lowerLipMesh = new THREE.Mesh(lowerGeo, lipMat);
  mouthGroup.add(lowerLipMesh);

  // Warm smiling open D-shaped mouth cavity cleanly INSIDE the smiling lips
  const dShape = new THREE.Shape();
  dShape.moveTo(-0.044, 0.007);
  dShape.quadraticCurveTo(0, 0.01, 0.044, 0.007);
  dShape.quadraticCurveTo(0.036, -0.022, 0, -0.024);
  dShape.quadraticCurveTo(-0.036, -0.022, -0.044, 0.007);
  const cavGeo = new THREE.ShapeGeometry(dShape, 18);
  regGeo(cavGeo);
  const cavMat = regMat(new THREE.MeshBasicMaterial({ color: "#80223b", side: THREE.DoubleSide }));
  const cav = new THREE.Mesh(cavGeo, cavMat);
  cav.position.set(0, 0.0, -0.001);
  mouthOpenGroup.add(cav);

  // Clean smiling upper teeth bar
  const tShape = new THREE.Shape();
  tShape.moveTo(-0.038, 0.006);
  tShape.quadraticCurveTo(0, 0.009, 0.038, 0.006);
  tShape.quadraticCurveTo(0, -0.004, -0.038, 0.006);
  const teethGeo = new THREE.ShapeGeometry(tShape, 14);
  regGeo(teethGeo);
  const teethMat = regMat(new THREE.MeshBasicMaterial({ color: "#fdfbf9", side: THREE.DoubleSide }));
  const teeth = new THREE.Mesh(teethGeo, teethMat);
  teeth.position.set(0, 0.0, 0.001);
  mouthOpenGroup.add(teeth);

  // Cute pink tongue cushion
  const tnShape = new THREE.Shape();
  tnShape.moveTo(-0.026, -0.013);
  tnShape.quadraticCurveTo(0, -0.005, 0.026, -0.013);
  tnShape.quadraticCurveTo(0.018, -0.023, 0, -0.023);
  tnShape.quadraticCurveTo(-0.018, -0.023, -0.026, -0.013);
  const tnGeo = new THREE.ShapeGeometry(tnShape, 14);
  regGeo(tnGeo);
  const tnMat = regMat(new THREE.MeshBasicMaterial({ color: "#ee7b96", side: THREE.DoubleSide }));
  const tn = new THREE.Mesh(tnGeo, tnMat);
  tn.position.set(0, 0.0, 0.002);
  mouthOpenGroup.add(tn);

  // Subtle soft closed smile curve
  const lineGeo = new THREE.TorusGeometry(0.042, 0.0032, 6, 20, Math.PI * 0.68);
  regGeo(lineGeo);
  const lineMat = regMat(new THREE.MeshStandardMaterial({ color: "#7f3848", roughness: 0.6 }));
  const mouthLine = new THREE.Mesh(lineGeo, lineMat);
  mouthLine.position.set(0, 0.006, 0.006);
  mouthLine.rotation.z = Math.PI * 1.16;
  mouthGroup.add(mouthLine);

  return { mouthGroup, mouthOpenGroup, upperLipMesh, lowerLipMesh, mouthLine };
}

/**
 * Builds properly proportioned stylized 3D human hands (sculpted palm, angled
 * wrist, thumb + 4 slim tapered fingers with soft natural curl!).
 */
function buildStylizedHand(
  side: "left" | "right",
  skinMat: THREE.Material,
  regGeo: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const s = side === "left" ? -1 : 1;
  const hand = new THREE.Group();

  const palmGeo = new THREE.SphereGeometry(0.044, 18, 14);
  palmGeo.scale(0.88, 1.15, 0.46);
  regGeo(palmGeo);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.032, 0);
  palm.castShadow = true;
  hand.add(palm);

  const fingers = [
    { x: -0.028 * s, y: -0.088, len: 0.048, r: 0.01, ang: 0.2 * s },
    { x: -0.01 * s, y: -0.098, len: 0.058, r: 0.0105, ang: 0.05 * s },
    { x: 0.009 * s, y: -0.096, len: 0.055, r: 0.01, ang: -0.04 * s },
    { x: 0.026 * s, y: -0.084, len: 0.042, r: 0.009, ang: -0.16 * s },
  ];
  for (const fc of fingers) {
    const fGeo = new THREE.CapsuleGeometry(fc.r, fc.len, 6, 10);
    regGeo(fGeo);
    const f = new THREE.Mesh(fGeo, skinMat);
    f.position.set(fc.x, fc.y, 0.003);
    f.rotation.z = fc.ang;
    f.castShadow = true;
    hand.add(f);
  }

  const tGeo = new THREE.CapsuleGeometry(0.011, 0.038, 6, 10);
  regGeo(tGeo);
  const thumb = new THREE.Mesh(tGeo, skinMat);
  thumb.position.set(-0.044 * s, -0.042, 0.012);
  thumb.rotation.z = 0.62 * s;
  thumb.rotation.x = 0.18;
  thumb.castShadow = true;
  hand.add(thumb);

  return hand;
}

/**
 * Builds sleek sculpted sneakers, ankle boots, heels, or golden juttis grounded at y = 0.
 */
function buildFootwear(
  type: string,
  colorHex: string,
  accentHex: string,
  regGeo: (g: THREE.BufferGeometry) => void,
  regMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const shoe = new THREE.Group();
  const isJutti = type.includes("jutti");
  const isBoot = type.includes("boot");
  const isHeel = type.includes("heel");

  const upperMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      roughness: isHeel ? 0.28 : 0.5,
      metalness: isHeel ? 0.45 : isJutti ? 0.22 : 0.02,
      clearcoat: 0.2,
    })
  );
  const soleMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBoot ? "#1e1b2e" : isHeel ? "#3f2e3a" : "#f8fafc"),
      roughness: 0.52,
    })
  );
  const trimMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.42,
      metalness: isJutti ? 0.55 : 0.05,
    })
  );

  const soleGeo = new THREE.CapsuleGeometry(0.058, 0.145, 8, 18);
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.scale(0.95, isHeel ? 0.24 : 0.44, 1.0);
  regGeo(soleGeo);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, isHeel ? 0.032 : 0.028, 0.052);
  sole.castShadow = true;
  shoe.add(sole);

  if (isHeel) {
    const heelGeo = new THREE.CylinderGeometry(0.016, 0.01, 0.068, 12);
    regGeo(heelGeo);
    const heel = new THREE.Mesh(heelGeo, upperMat);
    heel.position.set(0, 0.034, -0.04);
    shoe.add(heel);
  }

  const upperGeo = new THREE.SphereGeometry(0.062, 22, 16);
  upperGeo.scale(0.88, isBoot ? 0.92 : 0.58, isJutti ? 1.8 : 1.66);
  regGeo(upperGeo);
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.position.set(0, isBoot ? 0.088 : 0.064, 0.05);
  upper.castShadow = true;
  shoe.add(upper);

  if (isBoot) {
    const shaftGeo = new THREE.CylinderGeometry(0.06, 0.056, 0.2, 18);
    regGeo(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, upperMat);
    shaft.position.set(0, 0.15, -0.005);
    shaft.castShadow = true;
    shoe.add(shaft);
  } else {
    const collarGeo = new THREE.TorusGeometry(0.048, 0.011, 8, 20);
    collarGeo.rotateX(Math.PI / 2);
    regGeo(collarGeo);
    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.position.set(0, isHeel ? 0.065 : 0.095, 0.0);
    shoe.add(collar);
  }

  if (isJutti) {
    const curlGeo = new THREE.ConeGeometry(0.02, 0.048, 10);
    regGeo(curlGeo);
    const curl = new THREE.Mesh(curlGeo, trimMat);
    curl.position.set(0, 0.075, 0.17);
    curl.rotation.x = -0.7;
    shoe.add(curl);
  } else if (!isHeel) {
    const laceGeo = new THREE.BoxGeometry(0.054, 0.01, 0.014);
    regGeo(laceGeo);
    for (let i = 0; i < 3; i++) {
      const lace = new THREE.Mesh(laceGeo, trimMat);
      lace.position.set(0, 0.088 + i * 0.006, 0.04 + i * 0.025);
      lace.rotation.x = 0.25;
      shoe.add(lace);
    }
  }

  return shoe;
}

/**
 * Continuous sculpted back-hair shell hugging neck & shoulders cleanly (zero gaps!).
 */
function createLongBackHairShell(
  hairMat: THREE.Material,
  regGeo: (g: THREE.BufferGeometry) => void,
  lengthY = -0.52,
  flareWidth = 0.27
): THREE.Mesh {
  const segU = 36;
  const segV = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const y = THREE.MathUtils.lerp(0.22, lengthY, v);
    const widthCurve = 0.21 + Math.sin(v * Math.PI * 0.85) * 0.055 + v * (flareWidth - 0.21);
    const depthCurve = 0.21 + Math.sin(v * Math.PI * 0.72) * 0.04;
    const backOffsetZ = -0.04 - Math.sin(v * Math.PI * 0.6) * 0.06 - v * 0.045;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const angle = THREE.MathUtils.lerp(Math.PI * 0.9, Math.PI * 2.1, u);
      const wave = Math.sin(u * Math.PI * 10) * 0.01 * Math.sin(v * Math.PI * 0.9);
      const taperTop = v < 0.16 ? THREE.MathUtils.lerp(0.76, 1.0, v / 0.16) : 1.0;
      const x = Math.cos(angle) * (widthCurve + wave) * taperTop;
      const z = Math.sin(angle) * (depthCurve + wave * 0.8) * taperTop + backOffsetZ;
      positions.push(x, y, z);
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
 * Builds an original BuddyAI Snapchat Bitmoji-style 3D human avatar:
 * - ~1:4.55 stylized human head-to-body ratio
 * - Sculpted anatomical face, jawline, nose bridge/tip/alae & 3D Cupid's-bow lips
 * - Natural almond stylized eyes, crisp sclera, curved upper/lower lids & tapered brows
 * - Graceful neck, sculpted shoulders/waist/hips, natural legs & 5-finger hands
 * - Gapless sculpted hair & fitted western/streetwear/Indian couture outfits
 */
export function buildStylizedCharacter(character: CharacterData): StylizedRig {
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

  const rawSkin = tw.skinTint || fp.skinTone || (gender === "female" ? "#f4c9af" : "#efc0a2");
  const skinHex =
    rawSkin.toLowerCase() === "#fde3d4" ? "#f4c9af" : rawSkin.toLowerCase() === "#fce0cf" ? "#efc0a2" : rawSkin;
  const eyeHex = tw.eyeTint || fp.eyeColor || (gender === "female" ? "#5b3b8c" : "#3d4f8a");
  const hairHex = tw.hairTint || hp.color || (gender === "female" ? "#2d1f26" : "#1d1b28");
  const highlightHex = tw.hairTipTint || hp.highlightColor || (gender === "female" ? "#7e57c2" : "#6c5ce7");
  const highlightStrength = tw.hairOmbreStrength ?? hp.highlightStrength ?? 0.28;
  const hairShine = tw.hairShine ?? 0.56;

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Smooth natural stylized human skin (warm satin matte — NOT glossy plastic!)
  const faceTex = regTex(createStylizedFaceTexture(skinHex, fp, mp, gender));
  const faceSkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      map: faceTex,
      roughness: 0.68,
      metalness: 0.0,
      sheen: 0.22,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color("#f8c4c8"),
      clearcoat: 0.02,
    })
  );
  const bodySkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinHex),
      roughness: 0.66,
      metalness: 0.0,
      sheen: 0.2,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color("#f8c4c8"),
    })
  );
  const skinTintMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(skinHex).lerp(new THREE.Color("#dc8a8a"), 0.22),
      roughness: 0.66,
    })
  );

  // Satin sculpted hair material (soft natural highlight ribbons, zero harsh glare!)
  const hairMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex),
      roughness: THREE.MathUtils.lerp(0.62, 0.4, hairShine),
      metalness: 0.02,
      clearcoat: 0.08 + hairShine * 0.1,
      clearcoatRoughness: 0.52,
      sheen: 0.48,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(highlightHex).lerp(new THREE.Color("#ffffff"), 0.35),
    })
  );
  const hairShellMat = regMat(hairMat.clone());
  hairShellMat.side = THREE.DoubleSide;
  const hairHighlightMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex).lerp(new THREE.Color(highlightHex), Math.max(0.28, highlightStrength * 0.72)),
      roughness: 0.44,
      metalness: 0.03,
      clearcoat: 0.14,
      clearcoatRoughness: 0.48,
      sheen: 0.55,
      sheenColor: new THREE.Color("#f3e8ff"),
    })
  );

  // Clothing selection
  const hasIndian = Boolean(op.indian);
  const hasDress = Boolean(op.dress) && !hasIndian;
  const hasOuter = Boolean(op.outerwear) && !hasIndian && !hasDress;
  const isShorts = (op.bottom || "").includes("short");
  const isSkirt = (op.bottom || "").includes("skirt") && !hasIndian && !hasDress;
  const bottomHex = op.bottomColor || (gender === "female" ? "#2c2b3a" : "#44649c");
  const topHex = op.topColor || "#ffffff";
  const outerHex = op.outerwearColor || (gender === "female" ? "#7e57c2" : "#e898be");
  const accentHex = op.accentColor || (gender === "female" ? "#5eead4" : "#1e1b4b");
  const shoeHex = op.footwearColor || "#f8fafc";

  const buildMul =
    bp.build === "petite"
      ? 0.9
      : bp.build === "slim"
      ? 0.94
      : bp.build === "athletic"
      ? 1.04
      : bp.build === "curvy"
      ? 1.08
      : bp.build === "broad"
      ? 1.12
      : 1.0;
  const widthMul = buildMul * (tw.bodyWidth ?? 1);
  const hipX = gender === "female" ? 0.095 * widthMul : 0.098 * widthMul;
  const shoulderX = (gender === "male" ? 0.244 : 0.21) * widthMul;

  // =========================================================================
  // NATURAL STYLIZED HUMAN LEGS (hip y=1.0 -> knee y=0.56 -> ankle y=0.12)
  // =========================================================================
  const buildLeg = (side: "left" | "right"): { leg: THREE.Group; shin: THREE.Group } => {
    const s = side === "left" ? -1 : 1;
    const leg = new THREE.Group();
    leg.position.set(s * hipX, 1.0, 0);

    const shin = new THREE.Group();
    shin.position.set(0, -0.44, 0);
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
          sheen: 0.16,
          sheenColor: new THREE.Color("#dbeafe"),
        })
      );
    }

    const rThigh = (wearPants || isSharara ? 0.088 : gender === "female" ? 0.076 : 0.08) * widthMul;
    const rKnee = (wearPants || isSharara ? 0.078 : 0.062) * widthMul;
    const rAnkle = wearPants || isSharara ? 0.068 : 0.044;

    const thighGeo = new THREE.CylinderGeometry(rThigh, rKnee, 0.45, 22);
    regGeo(thighGeo);
    const thigh = new THREE.Mesh(thighGeo, legMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const kneeGeo = new THREE.SphereGeometry(rKnee, 18, 14);
    regGeo(kneeGeo);
    const knee = new THREE.Mesh(kneeGeo, legMat);
    knee.position.set(0, -0.44, 0);
    leg.add(knee);

    if (isShorts) {
      const sMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.78 }));
      const shGeo = new THREE.CylinderGeometry(rThigh * 1.16, rThigh * 1.08, 0.21, 22);
      regGeo(shGeo);
      const shortLeg = new THREE.Mesh(shGeo, sMat);
      shortLeg.position.set(0, -0.09, 0);
      shortLeg.castShadow = true;
      leg.add(shortLeg);

      const cuffMat = regMat(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex).offsetHSL(0, 0, 0.14), roughness: 0.72 })
      );
      const cuffGeo = new THREE.TorusGeometry(rThigh * 1.08, 0.011, 8, 22);
      cuffGeo.rotateX(Math.PI / 2);
      regGeo(cuffGeo);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.set(0, -0.195, 0);
      leg.add(cuff);
    }

    const calfGeo = new THREE.CylinderGeometry(rKnee * 1.04, rAnkle, 0.44, 22);
    regGeo(calfGeo);
    const calf = new THREE.Mesh(calfGeo, legMat);
    calf.position.set(0, -0.22, 0);
    calf.castShadow = true;
    shin.add(calf);

    if ((isShorts || isSkirt) && !(op.footwear || "").includes("heel")) {
      const sockMat = regMat(new THREE.MeshStandardMaterial({ color: "#fafafb", roughness: 0.88 }));
      const sockGeo = new THREE.CylinderGeometry(0.052, 0.048, 0.1, 18);
      regGeo(sockGeo);
      const sock = new THREE.Mesh(sockGeo, sockMat);
      sock.position.set(0, -0.37, 0);
      shin.add(sock);
    }

    const shoe = buildFootwear(
      op.footwear || "chunky-sneakers",
      shoeHex,
      hasIndian ? op.indianSecondary || "#fbbf24" : outerHex,
      regGeo,
      regMat
    );
    shoe.position.set(0, -0.56, 0);
    shin.add(shoe);

    return { leg, shin };
  };

  const leftLegBuilt = buildLeg("left");
  const rightLegBuilt = buildLeg("right");
  bodyRoot.add(leftLegBuilt.leg);
  bodyRoot.add(rightLegBuilt.leg);

  // =========================================================================
  // ANATOMICALLY SCULPTED STYLIZED HUMAN TORSO (hips -> waist -> chest -> shoulders)
  // =========================================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.98, 0);
  bodyRoot.add(torsoGroup);

  const hipR = (gender === "female" ? 0.175 : 0.165) * widthMul;
  const waistR = (gender === "female" ? 0.132 : 0.155) * widthMul;
  const chestR = (gender === "female" ? 0.164 : 0.198) * widthMul;
  const shTopR = (gender === "female" ? 0.174 : 0.21) * widthMul;

  // Pelvis / Shorts waistband
  if (isShorts || (!hasIndian && !hasDress && !isSkirt)) {
    const hipMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.78 }));
    const hipGeo = new THREE.SphereGeometry(hipR * 1.04, 28, 20);
    hipGeo.scale(1.04, 0.62, 0.72);
    regGeo(hipGeo);
    const hip = new THREE.Mesh(hipGeo, hipMat);
    hip.position.set(0, 0.03, 0);
    hip.castShadow = true;
    torsoGroup.add(hip);

    if (isShorts) {
      const beltMat = regMat(new THREE.MeshStandardMaterial({ color: "#15151f", roughness: 0.36, metalness: 0.14 }));
      const beltGeo = new THREE.TorusGeometry(waistR * 1.24, 0.017, 10, 28);
      beltGeo.rotateX(Math.PI / 2);
      beltGeo.scale(1.02, 0.74, 1.0);
      regGeo(beltGeo);
      const belt = new THREE.Mesh(beltGeo, beltMat);
      belt.position.set(0, 0.12, 0);
      torsoGroup.add(belt);

      const bMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.92, roughness: 0.18 }));
      const bGeo = new THREE.TorusGeometry(0.024, 0.0055, 8, 4);
      bGeo.rotateZ(Math.PI / 4);
      bGeo.scale(1.2, 0.85, 1);
      regGeo(bGeo);
      const buckle = new THREE.Mesh(bGeo, bMat);
      buckle.position.set(0, 0.12, 0.118);
      torsoGroup.add(buckle);
    }
  }

  // Sculpted skin waist & chest core (shows tasteful midriff on crop tops!)
  const torsoPts = [
    new THREE.Vector2(hipR * 0.9, 0.04),
    new THREE.Vector2(waistR, 0.2),
    new THREE.Vector2(chestR * 0.96, 0.42),
    new THREE.Vector2(shTopR * 0.95, 0.56),
    new THREE.Vector2(0.072, 0.62),
  ];
  const coreGeo = new THREE.LatheGeometry(torsoPts, 28);
  coreGeo.scale(1.0, 1.0, 0.68);
  regGeo(coreGeo);
  const innerCore = new THREE.Mesh(coreGeo, bodySkinMat);
  innerCore.castShadow = true;
  torsoGroup.add(innerCore);

  // Fitted inner top (tee / crop top / blouse / choli)
  const isCropped = gender === "female" && !hasIndian && !hasDress && (op.garmentLength === "cropped" || (op.top || "").includes("crop"));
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
      sheen: 0.22,
      sheenColor: new THREE.Color("#ffffff"),
    })
  );

  const topPts = isCropped
    ? [
        new THREE.Vector2(waistR * 1.08, 0.28),
        new THREE.Vector2(chestR * 1.05, 0.43),
        new THREE.Vector2(shTopR * 1.04, 0.56),
        new THREE.Vector2(0.088, 0.6),
      ]
    : [
        new THREE.Vector2(hipR * 0.98, 0.08),
        new THREE.Vector2(waistR * 1.12, 0.22),
        new THREE.Vector2(chestR * 1.06, 0.43),
        new THREE.Vector2(shTopR * 1.05, 0.56),
        new THREE.Vector2(0.088, 0.6),
      ];
  const topGeo = new THREE.LatheGeometry(topPts, 30);
  topGeo.scale(1.0, 1.0, 0.72);
  regGeo(topGeo);
  const innerTop = new THREE.Mesh(topGeo, innerTopMat);
  innerTop.castShadow = true;
  torsoGroup.add(innerTop);

  // Tailored zip-up hoodie / bomber jacket
  let sleeveMat: THREE.Material = innerTopMat;
  if (hasOuter) {
    const isBoyBlock = gender === "male";
    const jacketTex = regTex(
      createStreetwearJacketTexture(
        outerHex,
        isBoyBlock ? "#62d8f8" : new THREE.Color(outerHex).offsetHSL(0.02, 0.04, -0.06).getStyle(),
        accentHex,
        isBoyBlock ? "colorblock" : "solid_rib"
      )
    );
    const jacketMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: jacketTex,
        roughness: 0.64,
        metalness: 0.02,
        sheen: 0.36,
        sheenColor: new THREE.Color("#f5d0fe"),
      })
    );
    const ribMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex), roughness: 0.74 }));
    const whiteTrimMat = regMat(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.58 }));

    const jPts = [
      new THREE.Vector2(hipR * 1.05, 0.07),
      new THREE.Vector2(waistR * 1.38, 0.22),
      new THREE.Vector2(chestR * 1.18, 0.43),
      new THREE.Vector2(shTopR * 1.14, 0.56),
      new THREE.Vector2(0.115, 0.61),
    ];

    for (const side of [-1, 1]) {
      const startAng = side > 0 ? Math.PI * 0.14 : Math.PI * 0.98;
      const pGeo = new THREE.LatheGeometry(jPts, 22, startAng, Math.PI * 0.88);
      pGeo.scale(1.03, 1.0, 0.76);
      regGeo(pGeo);
      const panel = new THREE.Mesh(pGeo, jacketMat);
      panel.castShadow = true;
      torsoGroup.add(panel);

      // Front zipper trim
      const zipGeo = new THREE.CapsuleGeometry(0.0085, 0.48, 6, 10);
      regGeo(zipGeo);
      const zip = new THREE.Mesh(zipGeo, whiteTrimMat);
      zip.position.set(side * 0.068, 0.34, chestR * 0.84);
      zip.rotation.z = side * -0.04;
      torsoGroup.add(zip);

      // Front-only diagonal pocket welt
      const pktGeo = new THREE.CapsuleGeometry(0.009, 0.095, 6, 10);
      regGeo(pktGeo);
      const pkt = new THREE.Mesh(pktGeo, whiteTrimMat);
      pkt.position.set(side * 0.125, 0.21, chestR * 0.78);
      pkt.rotation.z = side * 0.3;
      pkt.rotation.y = side * 0.32;
      torsoGroup.add(pkt);
    }

    // Solid seamless back panel
    const bGeo = new THREE.LatheGeometry(jPts, 22, Math.PI * 0.65, Math.PI * 0.7);
    bGeo.scale(1.03, 1.0, 0.76);
    regGeo(bGeo);
    const bPanel = new THREE.Mesh(bGeo, jacketMat);
    bPanel.castShadow = true;
    torsoGroup.add(bPanel);

    // Front-only varsity monogram patch
    const patchTex = regTex(createMonogramPatchTexture(isBoyBlock ? "B" : "N", isBoyBlock ? "#1e1b4b" : "#9333ea", "#ffffff"));
    const patchMat = regMat(new THREE.MeshBasicMaterial({ map: patchTex, transparent: true }));
    const patchGeo = new THREE.PlaneGeometry(0.082, 0.082);
    regGeo(patchGeo);
    const patch = new THREE.Mesh(patchGeo, patchMat);
    patch.position.set(0.118, 0.42, chestR * 0.85);
    patch.rotation.y = 0.28;
    torsoGroup.add(patch);

    // Cozy hood draped neatly behind collar
    const hoodGeo = new THREE.SphereGeometry(0.145, 22, 16);
    hoodGeo.scale(1.18, 0.68, 0.92);
    regGeo(hoodGeo);
    const hood = new THREE.Mesh(hoodGeo, isBoyBlock ? whiteTrimMat : jacketMat);
    hood.position.set(0, 0.59, -0.088);
    torsoGroup.add(hood);

    const colGeo = new THREE.TorusGeometry(0.095, 0.022, 10, 24);
    colGeo.rotateX(Math.PI / 2);
    regGeo(colGeo);
    const col = new THREE.Mesh(colGeo, isBoyBlock ? whiteTrimMat : jacketMat);
    col.position.set(0, 0.6, 0.0);
    torsoGroup.add(col);

    for (const side of [-1, 1]) {
      const dsGeo = new THREE.CapsuleGeometry(0.008, 0.16, 6, 8);
      regGeo(dsGeo);
      const ds = new THREE.Mesh(dsGeo, whiteTrimMat);
      ds.position.set(side * 0.068, 0.49, chestR * 0.82);
      torsoGroup.add(ds);
    }

    sleeveMat = isBoyBlock ? ribMat : jacketMat;
  }

  // Skirts, Dresses, Saree, Lehenga, Anarkali, Kurti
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
        sheen: 0.36,
        sheenColor: new THREE.Color(sSec),
      })
    );

    const isLong = isSaree || isLehenga || isAnarkali || (op.bottom || "").includes("maxi") || (op.dress || "").includes("gown");
    const sLen = isKurti ? 0.44 : isLong ? 0.86 : (op.bottom || "").includes("midi") ? 0.56 : 0.32;
    const flare = isLehenga || isAnarkali ? 0.42 : isSaree ? 0.25 : isKurti ? 0.22 : 0.29;

    const skPts = [
      new THREE.Vector2(waistR * 1.18, 0.14),
      new THREE.Vector2(hipR * 1.12, 0.14 - sLen * 0.22),
      new THREE.Vector2(flare * 0.86, 0.14 - sLen * 0.65),
      new THREE.Vector2(flare, 0.14 - sLen),
    ];
    const skGeo = new THREE.LatheGeometry(skPts, 36);
    regGeo(skGeo);
    skirtGroup = new THREE.Group();
    const skMesh = new THREE.Mesh(skGeo, sMat);
    skMesh.castShadow = true;
    skirtGroup.add(skMesh);

    if (hasIndian) {
      const zariMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(sSec), metalness: 0.7, roughness: 0.28 }));
      const bGeo = new THREE.TorusGeometry(flare - 0.004, 0.016, 8, 36);
      bGeo.rotateX(Math.PI / 2);
      regGeo(bGeo);
      const border = new THREE.Mesh(bGeo, zariMat);
      border.position.set(0, 0.14 - sLen + 0.015, 0);
      skirtGroup.add(border);

      if (isSaree || isLehenga) {
        skirtGroup.add(
          createHairLock(
            [
              [-0.14, 0.58, 0.1],
              [-0.08, 0.38, 0.14],
              [0.08, 0.14, 0.14],
              [0.14, -0.06, 0.12],
            ],
            0.075,
            0.058,
            sMat,
            0.22
          )
        );
        skirtGroup.add(
          createHairLock(
            [
              [-0.14, 0.58, -0.08],
              [-0.17, 0.28, -0.15],
              [-0.18, -0.12, -0.18],
            ],
            0.08,
            0.065,
            sMat,
            0.2
          )
        );
      }
    }

    torsoGroup.add(skirtGroup);
  }

  // =========================================================================
  // BALANCED STYLIZED HUMAN ARMS & HANDS
  // =========================================================================
  const buildArm = (side: "left" | "right"): { arm: THREE.Group; forearm: THREE.Group } => {
    const s = side === "left" ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(s * shoulderX, 0.55, 0);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.29, 0);
    arm.add(forearm);

    const longSleeve = hasOuter || hasIndian || op.sleeveStyle === "long";
    const upperMat = longSleeve ? sleeveMat : bodySkinMat;
    const uTop = longSleeve ? 0.074 : 0.048;
    const uBot = longSleeve ? 0.064 : 0.042;

    const shGeo = new THREE.SphereGeometry(uTop * 1.1, 20, 16);
    regGeo(shGeo);
    const sh = new THREE.Mesh(shGeo, upperMat);
    sh.position.set(s * -0.018, 0, 0);
    sh.castShadow = true;
    arm.add(sh);

    const uGeo = new THREE.CylinderGeometry(uTop, uBot, 0.3, 20);
    regGeo(uGeo);
    const upper = new THREE.Mesh(uGeo, upperMat);
    upper.position.set(0, -0.145, 0);
    upper.castShadow = true;
    arm.add(upper);

    const elbGeo = new THREE.SphereGeometry(uBot * 1.04, 18, 14);
    regGeo(elbGeo);
    const elbMesh = new THREE.Mesh(elbGeo, upperMat);
    elbMesh.position.set(0, -0.29, 0);
    arm.add(elbMesh);

    if (hasOuter) {
      const stripeMat = regMat(
        new THREE.MeshStandardMaterial({ color: gender === "male" ? "#62d8f8" : accentHex, roughness: 0.55 })
      );
      const stGeo = new THREE.TorusGeometry(uBot * 1.02, 0.013, 8, 20);
      stGeo.rotateX(Math.PI / 2);
      regGeo(stGeo);
      const st = new THREE.Mesh(stGeo, stripeMat);
      st.position.set(0, -0.13, 0);
      arm.add(st);
    }

    const fGeo = new THREE.CylinderGeometry(uBot * 1.02, longSleeve ? 0.054 : 0.036, 0.27, 20);
    regGeo(fGeo);
    const fMesh = new THREE.Mesh(fGeo, upperMat);
    fMesh.position.set(0, -0.135, 0);
    fMesh.castShadow = true;
    forearm.add(fMesh);

    if (hasOuter) {
      const cuffMat = regMat(
        new THREE.MeshStandardMaterial({ color: gender === "male" ? "#1e1b4b" : "#ede9fe", roughness: 0.72 })
      );
      const cuffGeo = new THREE.CylinderGeometry(0.056, 0.05, 0.055, 20);
      regGeo(cuffGeo);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.set(0, -0.255, 0);
      forearm.add(cuff);
    }

    if ((op.accessories || []).includes("bangles-stack") || (hasIndian && gender === "female")) {
      const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.9, roughness: 0.18 }));
      for (let i = 0; i < 3; i++) {
        const bgGeo = new THREE.TorusGeometry(0.048, 0.007, 8, 18);
        bgGeo.rotateX(Math.PI / 2);
        regGeo(bgGeo);
        const bg = new THREE.Mesh(bgGeo, goldMat);
        bg.position.set(0, -0.23 - i * 0.013, 0);
        forearm.add(bg);
      }
    }

    const hand = buildStylizedHand(side, bodySkinMat, regGeo);
    hand.position.set(0, -0.265, 0);
    forearm.add(hand);

    return { arm, forearm };
  };

  const leftArmBuilt = buildArm("left");
  const rightArmBuilt = buildArm("right");
  torsoGroup.add(leftArmBuilt.arm);
  torsoGroup.add(rightArmBuilt.arm);

  // Cute handbag / tote
  const bagType = tw.bag || ((op.accessories || []).includes("mini-handbag") ? "mini" : (op.accessories || []).includes("structured-tote") ? "tote" : "none");
  if (bagType !== "none") {
    const bagMat = regMat(new THREE.MeshPhysicalMaterial({ color: bagType === "mini" ? "#ec4899" : "#92400e", roughness: 0.36, clearcoat: 0.35 }));
    const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.2 }));
    const bagG = new THREE.Group();
    const bGeo = new THREE.BoxGeometry(bagType === "mini" ? 0.13 : 0.17, bagType === "mini" ? 0.11 : 0.16, 0.07);
    regGeo(bGeo);
    bagG.add(new THREE.Mesh(bGeo, bagMat));
    const sGeo = new THREE.TorusGeometry(0.1, 0.007, 6, 18, Math.PI);
    regGeo(sGeo);
    const strap = new THREE.Mesh(sGeo, goldMat);
    strap.position.set(0, 0.055, 0);
    bagG.add(strap);
    bagG.position.set(0.22, 0.08, 0.07);
    torsoGroup.add(bagG);
  }

  // =========================================================================
  // GRACEFUL NECK & NECKLACES
  // =========================================================================
  const neckR = gender === "male" ? 0.062 : 0.053;
  const neckGeo = new THREE.CylinderGeometry(neckR * 0.94, neckR * 1.12, 0.19, 22);
  regGeo(neckGeo);
  const neck = new THREE.Mesh(neckGeo, bodySkinMat);
  neck.position.set(0, 0.65, 0);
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
    const chGeo = new THREE.TorusGeometry(neckR * 1.08, 0.009, 8, 24);
    chGeo.rotateX(Math.PI / 2);
    regGeo(chGeo);
    const ch = new THREE.Mesh(chGeo, chMat);
    ch.position.set(0, 0.665, 0);
    torsoGroup.add(ch);
    const cGeo = new THREE.TorusGeometry(0.014, 0.0038, 8, 16);
    regGeo(cGeo);
    const charm = new THREE.Mesh(cGeo, silMat);
    charm.position.set(0, 0.642, neckR * 1.15);
    torsoGroup.add(charm);
  } else if (neckType === "chain") {
    const silMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.96, roughness: 0.14 }));
    for (let i = 0; i < 14; i++) {
      const a = (i / 13) * Math.PI;
      const lkGeo = new THREE.TorusGeometry(0.012, 0.0045, 6, 12);
      regGeo(lkGeo);
      const lk = new THREE.Mesh(lkGeo, silMat);
      lk.position.set(Math.cos(a) * 0.088, 0.59 - Math.sin(a) * 0.048, Math.sin(a) * 0.095 + 0.036);
      lk.rotation.y = a - Math.PI / 2;
      lk.rotation.x = i % 2 === 0 ? 0.35 : -0.35;
      torsoGroup.add(lk);
    }
  } else if (neckType === "pearls") {
    const pearlMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#fff8f1", roughness: 0.18, clearcoat: 1.0 }));
    for (let i = 0; i < 15; i++) {
      const a = (i / 14) * Math.PI;
      const pGeo = new THREE.SphereGeometry(0.011, 10, 8);
      regGeo(pGeo);
      const p = new THREE.Mesh(pGeo, pearlMat);
      p.position.set(Math.cos(a) * 0.09, 0.605 - Math.sin(a) * 0.036, Math.sin(a) * 0.092 + 0.02);
      torsoGroup.add(p);
    }
  }

  // =========================================================================
  // SCULPTED SNAPCHAT BITMOJI-STYLE HUMAN HEAD (~1:3.65 MAGIC PROPORTION!)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0.0);
  headGroup.scale.setScalar(1.22);
  torsoGroup.add(headGroup);

  const fWidthMul = tw.faceWidth ?? 1.0;
  const headGeo = createSculptedHumanHeadGeo(fp, fWidthMul, tw.cheekPuff ?? 0.25, gender);
  regGeo(headGeo);
  const headMesh = new THREE.Mesh(headGeo, faceSkinMat);
  headMesh.position.set(0, 0.02, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Proportioned stylized human ears + hoops/jhumkas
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
    earG.position.set(side * 0.194 * fWidthMul, 0.01, -0.022);
    const eGeo = new THREE.SphereGeometry(0.056, 18, 14);
    eGeo.scale(0.38, 0.86, 0.56);
    regGeo(eGeo);
    const ear = new THREE.Mesh(eGeo, bodySkinMat);
    ear.rotation.z = side * -0.14;
    earG.add(ear);

    const innerGeo = new THREE.SphereGeometry(0.032, 12, 10);
    innerGeo.scale(0.34, 0.65, 0.42);
    regGeo(innerGeo);
    const inner = new THREE.Mesh(innerGeo, skinTintMat);
    inner.position.set(side * 0.008, 0, 0.012);
    earG.add(inner);

    if (earringType === "hoops") {
      const hoopMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.96, roughness: 0.14 }));
      const hoopGeo = new THREE.TorusGeometry(0.026, 0.0045, 8, 20);
      regGeo(hoopGeo);
      const hoop = new THREE.Mesh(hoopGeo, hoopMat);
      hoop.position.set(side * 0.008, -0.056, 0.012);
      hoop.rotation.y = Math.PI / 2;
      earG.add(hoop);
    } else if (earringType === "jhumkas") {
      const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.18 }));
      const domeGeo = new THREE.ConeGeometry(0.024, 0.042, 14);
      regGeo(domeGeo);
      const bell = new THREE.Mesh(domeGeo, goldMat);
      bell.position.set(side * 0.01, -0.068, 0.01);
      earG.add(bell);
    }
    headGroup.add(earG);
  }

  // Subtle airbrushed cheek warmth (soft & natural — never loud doll stickers!)
  const blushTex = regTex(createSoftBlushTexture());
  for (const side of [-1, 1]) {
    const blushGeo = new THREE.PlaneGeometry(0.095, 0.06);
    regGeo(blushGeo);
    const blushMat = regMat(
      new THREE.MeshBasicMaterial({
        map: blushTex,
        transparent: true,
        opacity: gender === "female" ? 0.34 : 0.18,
        depthWrite: false,
      })
    );
    blushBoostMats.push(blushMat);
    const bd = new THREE.Mesh(blushGeo, blushMat);
    bd.position.set(side * 0.105 * fWidthMul, -0.035, 0.172);
    bd.rotation.y = side * 0.56;
    headGroup.add(bd);
  }

  // =========================================================================
  // BIG, FRIENDLY, OPEN BITMOJI-STYLE ALMOND EYES, LIDS, LASHES & BROWS
  // =========================================================================
  const eyeTex = regTex(createGlossyIrisTexture(eyeHex));
  const eyeScale = (1.06 + (fp.eyeSize ?? 0.62) * 0.26) * (1 + (tw.eyeWide ?? 0) * 0.1);
  const eyeBaseMat = regMat(
    new THREE.MeshStandardMaterial({
      map: eyeTex,
      roughness: 0.08,
      metalness: 0.02,
      emissive: new THREE.Color(eyeHex),
      emissiveIntensity: 0.06,
    })
  );
  const corneaMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.14,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );
  const lashHex = new THREE.Color(hairHex).lerp(new THREE.Color("#0e0a12"), 0.72);
  const lashMat = regMat(new THREE.MeshStandardMaterial({ color: lashHex, roughness: 0.42 }));
  const browMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hairHex).lerp(new THREE.Color("#3b2820"), 0.42),
      roughness: 0.65,
    })
  );

  const buildEye = (side: "left" | "right") => {
    const s = side === "left" ? -1 : 1;
    const eyePivot = new THREE.Group();
    eyePivot.position.set(s * 0.078 * fWidthMul, 0.024, 0.178);
    eyePivot.rotation.y = s * 0.18;

    // Big friendly open stylized human eye
    const ballGeo = new THREE.SphereGeometry(0.044 * eyeScale, 28, 22);
    ballGeo.rotateY(-Math.PI / 2);
    ballGeo.scale(1.16, fp.eyeShape === "round" ? 1.06 : 1.0, 0.5);
    regGeo(ballGeo);
    eyePivot.add(new THREE.Mesh(ballGeo, eyeBaseMat));

    const corGeo = new THREE.SphereGeometry(0.045 * eyeScale, 22, 16);
    corGeo.scale(1.16, fp.eyeShape === "round" ? 1.06 : 1.0, 0.52);
    regGeo(corGeo);
    const cor = new THREE.Mesh(corGeo, corneaMat);
    cor.position.z = 0.002;
    eyePivot.add(cor);

    // Sculpted upper eyelash & crease arch (delicate wing flick on female!)
    const rx = 0.052 * eyeScale;
    const ry = 0.044 * eyeScale;
    const lThick = gender === "female" ? 0.0076 : 0.0048;
    const lashPts: [number, number, number][] =
      gender === "female"
        ? [
            [-rx * 0.88 * s, ry * 0.08, 0.016],
            [-rx * 0.42 * s, ry * 0.86, 0.026],
            [0, ry * 0.99, 0.028],
            [rx * 0.52 * s, ry * 0.84, 0.024],
            [rx * 0.98 * s, ry * 0.28, 0.016],
            [rx * 1.18 * s, ry * 0.46, 0.01],
          ]
        : [
            [-rx * 0.86 * s, ry * 0.14, 0.018],
            [-rx * 0.4 * s, ry * 0.84, 0.026],
            [0, ry * 0.96, 0.028],
            [rx * 0.44 * s, ry * 0.84, 0.026],
            [rx * 0.88 * s, ry * 0.18, 0.018],
          ];
    eyePivot.add(createHairLock(lashPts, lThick, lThick * 0.42, lashMat, 0.65, 16, 8));

    // Smooth youthful under-eye (removed harsh skinTint tube that read like under-eye creases!)

    // Smooth skin eyelid dome pulled safely back when open (rotates down to blink!)
    const lidGeo = new THREE.SphereGeometry(0.052 * eyeScale, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    lidGeo.scale(1.16, 1.04, 0.58);
    regGeo(lidGeo);
    const lid = new THREE.Mesh(lidGeo, bodySkinMat);
    lid.position.set(0, 0.02, -0.006);
    lid.rotation.x = -1.96;
    eyePivot.add(lid);

    // Fuller, soft expressive sculpted human eyebrow framing open eye cleanly!
    const archY = fp.eyebrowStyle === "arched" ? 0.015 : fp.eyebrowStyle === "straight" ? 0.004 : 0.01;
    const bThick = fp.eyebrowStyle === "bold" || gender === "male" ? 0.0135 : 0.0098;
    const browPts: [number, number, number][] = [
      [-0.04 * s, 0.0, 0.008],
      [-0.006 * s, archY * 0.9, 0.012],
      [0.02 * s, archY, 0.006],
      [0.048 * s, -0.004, -0.008],
    ];
    const brow = createHairLock(browPts, bThick, bThick * 0.44, browMat, 0.54, 14, 8);
    brow.position.set(s * 0.078 * fWidthMul, 0.098, 0.178);
    brow.rotation.y = s * 0.18;
    headGroup.add(brow);

    headGroup.add(eyePivot);
    return { eyePivot, lid, brow };
  };

  const leftEyeBuilt = buildEye("left");
  const rightEyeBuilt = buildEye("right");

  // Sculpted 3D human nose (bridge + tip + nostril wings!)
  const nose = buildSculptedNose(fp.noseSize ?? 0.44, bodySkinMat, skinTintMat, regGeo);
  nose.position.set(0, -0.012, 0.2);
  headGroup.add(nose);

  // Beautiful sleek smiling 3D human lips & mouth cavity!
  const lipHex = gender === "female" ? mp.lipstickColor || "#d47684" : "#c57a7e";
  const lipGloss = gender === "female" ? mp.lipGloss ?? 0.35 : 0.1;
  const { mouthGroup, mouthOpenGroup, upperLipMesh, lowerLipMesh, mouthLine } = buildSculptedLips(
    fp.lipFullness ?? 0.5,
    lipHex,
    lipGloss,
    regGeo,
    regMat
  );
  mouthGroup.position.set(0, -0.082, 0.196);
  mouthGroup.rotation.x = 0.08;
  headGroup.add(mouthGroup);

  // =========================================================================
  // GAPLESS, SCULPTED, BITMOJI-STYLE 3D HAIRSTYLES
  // =========================================================================
  const hairSwayGroup = new THREE.Group();
  headGroup.add(hairSwayGroup);

  const hStyle = hp.style || (gender === "female" ? "female_long_wave" : "male_textured");

  // High cranium scalp cap tucked neatly along natural human hairline!
  const scalpGeo = new THREE.SphereGeometry(0.218 * fWidthMul, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.5);
  scalpGeo.scale(0.95, 1.09, 0.99);
  regGeo(scalpGeo);
  const scalp = new THREE.Mesh(scalpGeo, hairShellMat);
  scalp.position.set(0, 0.068, -0.032);
  scalp.rotation.x = -0.34;
  scalp.castShadow = true;
  headGroup.add(scalp);

  const crownGeo = new THREE.SphereGeometry(0.195 * fWidthMul, 26, 18);
  crownGeo.scale(0.96, 0.58, 0.95);
  regGeo(crownGeo);
  const crownCap = new THREE.Mesh(crownGeo, hairMat);
  crownCap.position.set(0, 0.175, -0.042);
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
    // Solid rear hemisphere nape shell (ZERO gaps in back/side!)
    const napeGeo = new THREE.SphereGeometry(0.218 * fWidthMul, 28, 20, Math.PI, Math.PI, 0.14, Math.PI * 0.66);
    napeGeo.scale(0.95, 1.06, 0.98);
    regGeo(napeGeo);
    const nape = new THREE.Mesh(napeGeo, hairShellMat);
    nape.position.set(0, 0.042, -0.03);
    headGroup.add(nape);

    // Modern clean Bitmoji-style swept textured quiff + natural side taper!
    const locks: { pts: [number, number, number][]; r0: number; r1: number; hi?: boolean }[] = [
      { pts: [[-0.08, 0.25, -0.06], [-0.02, 0.3, 0.04], [0.06, 0.26, 0.14]], r0: 0.088, r1: 0.04 },
      { pts: [[-0.14, 0.22, -0.04], [-0.09, 0.28, 0.07], [-0.01, 0.24, 0.17]], r0: 0.082, r1: 0.036 },
      { pts: [[0.06, 0.24, -0.05], [0.14, 0.25, 0.05], [0.19, 0.18, 0.13]], r0: 0.078, r1: 0.034 },
      // Natural textured fringe locks gently softening hairline above brows
      { pts: [[0.02, 0.24, 0.08], [0.04, 0.2, 0.18], [0.01, 0.145, 0.2]], r0: 0.052, r1: 0.018 },
      { pts: [[-0.03, 0.24, 0.07], [-0.1, 0.2, 0.18], [-0.15, 0.145, 0.18]], r0: 0.054, r1: 0.02 },
      { pts: [[0.07, 0.23, 0.07], [0.13, 0.19, 0.17], [0.18, 0.135, 0.14]], r0: 0.052, r1: 0.02 },
      // Clean temple sideburns behind ears
      { pts: [[-0.16, 0.16, 0.02], [-0.2, 0.09, 0.01], [-0.2, 0.02, -0.04]], r0: 0.048, r1: 0.02 },
      { pts: [[0.16, 0.16, 0.02], [0.2, 0.09, 0.01], [0.2, 0.02, -0.04]], r0: 0.048, r1: 0.02 },
      // Subtle highlight accent streak
      { pts: [[-0.11, 0.22, 0.06], [-0.17, 0.18, 0.13], [-0.2, 0.11, 0.1]], r0: 0.044, r1: 0.018, hi: true },
    ];
    for (const c of locks) addLock(c.pts, c.r0, c.r1, c.hi ? hairHighlightMat : hairMat, false, 0.68);
  } else if (hStyle === "ponytail") {
    addLock([[0, 0.23, 0.06], [-0.12, 0.19, 0.18], [-0.19, 0.08, 0.11]], 0.068, 0.024, hairMat);
    addLock([[0, 0.23, 0.06], [0.12, 0.19, 0.18], [0.19, 0.08, 0.11]], 0.068, 0.024, hairMat);
    addLock([[0, 0.19, -0.18], [0.04, 0.22, -0.32], [0.06, -0.02, -0.36], [0.04, -0.32, -0.28]], 0.095, 0.032, hairMat, true);
    const scMat = regMat(new THREE.MeshStandardMaterial({ color: highlightHex, roughness: 0.55 }));
    const scGeo = new THREE.TorusGeometry(0.058, 0.019, 10, 20);
    regGeo(scGeo);
    const sc = new THREE.Mesh(scGeo, scMat);
    sc.position.set(0, 0.18, -0.21);
    sc.rotation.x = 0.45;
    headGroup.add(sc);
  } else if (hStyle === "bun_sleek") {
    addLock([[0, 0.23, 0.06], [-0.12, 0.19, 0.18], [-0.19, 0.08, 0.1]], 0.065, 0.022, hairMat);
    addLock([[0, 0.23, 0.06], [0.12, 0.19, 0.18], [0.19, 0.08, 0.1]], 0.065, 0.022, hairMat);
    const bunGeo = new THREE.SphereGeometry(0.115, 22, 18);
    regGeo(bunGeo);
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.position.set(0, 0.27, -0.14);
    headGroup.add(bun);
  } else if (hStyle === "braids") {
    addLock([[0, 0.23, 0.05], [-0.12, 0.19, 0.17], [-0.19, 0.08, 0.09]], 0.065, 0.022, hairMat);
    addLock([[0, 0.23, 0.05], [0.12, 0.19, 0.17], [0.19, 0.08, 0.09]], 0.065, 0.022, hairMat);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const bGeo = new THREE.SphereGeometry(0.044 - i * 0.003, 14, 10);
        bGeo.scale(1.08, 0.92, 0.85);
        regGeo(bGeo);
        const bead = new THREE.Mesh(bGeo, i === 2 ? hairHighlightMat : hairMat);
        bead.position.set(s * (0.185 + i * 0.006), 0.02 - i * 0.065, 0.02 + i * 0.018);
        hairSwayGroup.add(bead);
      }
    }
  } else if (hStyle === "bob_short") {
    hairSwayGroup.add(createLongBackHairShell(hairShellMat, regGeo, -0.18, 0.23));
    addLock([[-0.01, 0.25, 0.04], [-0.12, 0.21, 0.16], [-0.21, 0.04, 0.07], [-0.19, -0.14, 0.02]], 0.072, 0.032, hairMat);
    addLock([[0.01, 0.25, 0.04], [0.12, 0.21, 0.16], [0.21, 0.04, 0.07], [0.19, -0.14, 0.02]], 0.072, 0.032, hairMat);
  } else if (hStyle === "curly_voluminous" || hStyle === "coily_crown") {
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const ringR = i % 2 === 0 ? 0.23 : 0.18;
      const y = i % 2 === 0 ? 0.08 + Math.sin(ang * 3) * 0.07 : 0.2 + Math.cos(ang * 2) * 0.04;
      if (Math.sin(ang) > 0.55 && y < 0.16) continue;
      const pGeo = new THREE.SphereGeometry(0.082, 16, 12);
      regGeo(pGeo);
      const puff = new THREE.Mesh(pGeo, i % 5 === 0 ? hairHighlightMat : hairMat);
      puff.position.set(Math.cos(ang) * ringR, y, Math.sin(ang) * ringR * 0.9 - 0.045);
      hairSwayGroup.add(puff);
    }
  } else {
    // Signature silky Bitmoji-style long center-parted flowing hair!
    hairSwayGroup.add(createLongBackHairShell(hairShellMat, regGeo, -0.5, 0.26));

    // Smooth center-parted crown swoops flowing over temples & past shoulders!
    addLock([[-0.01, 0.25, 0.02], [-0.11, 0.22, 0.13], [-0.215, 0.08, 0.07], [-0.235, -0.16, -0.02], [-0.22, -0.44, -0.08]], 0.078, 0.042, hairMat);
    addLock([[0.01, 0.25, 0.02], [0.11, 0.22, 0.13], [0.215, 0.08, 0.07], [0.235, -0.16, -0.02], [0.22, -0.44, -0.08]], 0.078, 0.042, hairMat);

    // Subtle soft highlight ribbons tucked inside side waves
    addLock([[-0.03, 0.23, 0.04], [-0.13, 0.19, 0.13], [-0.22, 0.02, 0.05], [-0.23, -0.26, -0.05]], 0.044, 0.024, hairHighlightMat);
    addLock([[0.03, 0.23, 0.04], [0.13, 0.19, 0.13], [0.22, 0.02, 0.05], [0.23, -0.26, -0.05]], 0.044, 0.024, hairHighlightMat);

    // Soft heart-shaped center-parted bangs framing forehead organically
    addLock([[-0.008, 0.25, 0.09], [-0.085, 0.21, 0.185], [-0.175, 0.13, 0.155], [-0.21, 0.05, 0.1]], 0.056, 0.022, hairMat);
    addLock([[0.008, 0.25, 0.09], [0.085, 0.21, 0.185], [0.175, 0.13, 0.155], [0.21, 0.05, 0.1]], 0.056, 0.022, hairMat);
  }

  // Headgear & Glasses
  if (tw.glassesStyle && tw.glassesStyle !== "none") {
    const gColor =
      tw.glassesStyle === "gold" ? "#fbbf24" : tw.glassesStyle === "rose" ? "#f472b6" : tw.glassesStyle === "shades" ? "#181822" : "#38bdf8";
    const fMat = regMat(new THREE.MeshStandardMaterial({ color: gColor, metalness: 0.85, roughness: 0.18 }));
    const lMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: tw.glassesStyle === "shades" ? "#11111b" : tw.glassesStyle === "rose" ? "#fbcfe8" : "#e0f2fe",
        transparent: true,
        opacity: tw.glassesStyle === "shades" ? 0.86 : 0.22,
        roughness: 0.06,
        clearcoat: 0.9,
      })
    );
    const gg = new THREE.Group();
    for (const s of [-1, 1]) {
      const rGeo = new THREE.TorusGeometry(0.058, 0.006, 8, 26);
      regGeo(rGeo);
      const rim = new THREE.Mesh(rGeo, fMat);
      rim.position.set(s * 0.072 * fWidthMul, 0.042, 0.215);
      gg.add(rim);
      const lensGeo = new THREE.CircleGeometry(0.055, 22);
      regGeo(lensGeo);
      const lens = new THREE.Mesh(lensGeo, lMat);
      lens.position.set(s * 0.072 * fWidthMul, 0.042, 0.214);
      gg.add(lens);
    }
    const bridgeGeo = new THREE.BoxGeometry(0.032, 0.006, 0.006);
    regGeo(bridgeGeo);
    const bridge = new THREE.Mesh(bridgeGeo, fMat);
    bridge.position.set(0, 0.048, 0.22);
    gg.add(bridge);
    headGroup.add(gg);
  }

  if (tw.headphones || (op.accessories || []).includes("studio-headphones")) {
    const hpMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#8b5cf6", roughness: 0.34, clearcoat: 0.5 }));
    const padMat = regMat(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 }));
    const bandGeo = new THREE.TorusGeometry(0.245, 0.02, 10, 30, Math.PI);
    regGeo(bandGeo);
    const band = new THREE.Mesh(bandGeo, hpMat);
    band.position.set(0, 0.075, -0.015);
    headGroup.add(band);
    for (const s of [-1, 1]) {
      const cGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.048, 20);
      cGeo.rotateZ(Math.PI / 2);
      regGeo(cGeo);
      const cup = new THREE.Mesh(cGeo, hpMat);
      cup.position.set(s * 0.23, 0.02, -0.015);
      headGroup.add(cup);
      const pGeo = new THREE.TorusGeometry(0.058, 0.016, 8, 20);
      pGeo.rotateY(Math.PI / 2);
      regGeo(pGeo);
      const pad = new THREE.Mesh(pGeo, padMat);
      pad.position.set(s * 0.21, 0.02, -0.015);
      headGroup.add(pad);
    }
  }

  if (tw.headband || hp.accessory === "hairband" || (op.accessories || []).includes("silk-hairband")) {
    const hbMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#f9a8d4", roughness: 0.38 }));
    const hbGeo = new THREE.TorusGeometry(0.228, 0.017, 10, 30, Math.PI * 1.1);
    regGeo(hbGeo);
    const hb = new THREE.Mesh(hbGeo, hbMat);
    hb.position.set(0, 0.085, 0.015);
    hb.rotation.z = -0.16;
    hb.rotation.x = 0.22;
    headGroup.add(hb);
  }

  if (tw.tiara || hp.accessory === "tiara") {
    const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.96, roughness: 0.12 }));
    const crGeo = new THREE.TorusGeometry(0.15, 0.01, 8, 26, Math.PI);
    regGeo(crGeo);
    const cr = new THREE.Mesh(crGeo, goldMat);
    cr.position.set(0, 0.25, 0.04);
    cr.rotation.x = 0.38;
    headGroup.add(cr);
  }

  const hatType = tw.hat || ((op.accessories || []).includes("bucket-hat") ? "bucket" : "none");
  if (hatType !== "none") {
    const hatMat = regMat(
      new THREE.MeshStandardMaterial({
        color: hatType === "beanie" ? "#ec4899" : hatType === "cap" ? "#3b82f6" : "#27273a",
        roughness: 0.72,
      })
    );
    const domeGeo = new THREE.SphereGeometry(0.245, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
    regGeo(domeGeo);
    const dome = new THREE.Mesh(domeGeo, hatMat);
    dome.position.set(0, 0.115, -0.02);
    headGroup.add(dome);
    if (hatType === "bucket") {
      const brimGeo = new THREE.CylinderGeometry(0.235, 0.3, 0.052, 30, 1, true);
      regGeo(brimGeo);
      const brim = new THREE.Mesh(brimGeo, hatMat);
      brim.position.set(0, 0.125, -0.015);
      headGroup.add(brim);
    } else if (hatType === "cap") {
      const visorGeo = new THREE.SphereGeometry(0.145, 18, 10);
      visorGeo.scale(1.0, 0.14, 1.18);
      regGeo(visorGeo);
      const visor = new THREE.Mesh(visorGeo, hatMat);
      visor.position.set(0, 0.12, 0.21);
      headGroup.add(visor);
    }
  }

  const hScale = bp.height ? 0.94 + bp.height * 0.1 : 1.0;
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
    upperLipMesh,
    lowerLipMesh,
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
 * Full Bitmoji-style animation engine: breathing, blinking, smiling, laughing,
 * talking (lip-sync), waving, WALKING, dancing, thinking, confident, cheer, sitting!
 */
export function animateStylizedRig(rig: StylizedRig, elapsed: number, isSpeaking: boolean) {
  const phase = elapsed + (rig.role === "buddy" ? 1.4 : 0);
  const breath = Math.sin(phase * 1.9);
  const sway = Math.sin(phase * 1.05);

  rig.bodyRoot.position.y = breath * 0.01;
  rig.bodyRoot.rotation.set(0, 0, 0);
  rig.torsoGroup.rotation.set(breath * 0.014, sway * 0.032, 0);
  rig.headGroup.rotation.set(Math.sin(phase * 1.1) * 0.024, Math.sin(phase * 0.72) * 0.055, sway * 0.026);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.leftShin.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.rightShin.rotation.set(0, 0, 0);

  rig.hairSwayGroup.rotation.z = sway * 0.025;
  rig.hairSwayGroup.rotation.x = Math.sin(phase * 1.6) * 0.012;
  if (rig.skirtGroup) rig.skirtGroup.rotation.z = -sway * 0.022;

  const p = rig.pose;
  if (p === "walking") {
    const stride = phase * 4.4;
    const swing = Math.sin(stride);
    rig.bodyRoot.position.y = Math.abs(Math.cos(stride)) * 0.045;
    rig.torsoGroup.rotation.y = swing * 0.14;
    rig.leftLeg.rotation.x = swing * 0.42;
    rig.rightLeg.rotation.x = -swing * 0.42;
    rig.leftShin.rotation.x = Math.max(0, -swing) * 0.42;
    rig.rightShin.rotation.x = Math.max(0, swing) * 0.42;
    rig.leftArm.rotation.set(-swing * 0.38, 0, -0.14);
    rig.rightArm.rotation.set(swing * 0.38, 0, 0.14);
    rig.leftForearm.rotation.set(-0.22, 0, 0);
    rig.rightForearm.rotation.set(-0.22, 0, 0);
  } else if (p === "wave") {
    const waveRight = rig.role === "buddy";
    const activeArm = waveRight ? rig.rightArm : rig.leftArm;
    const activeFore = waveRight ? rig.rightForearm : rig.leftForearm;
    const restArm = waveRight ? rig.leftArm : rig.rightArm;
    const restFore = waveRight ? rig.leftForearm : rig.rightForearm;
    const ws = waveRight ? 1 : -1;

    activeArm.rotation.set(-0.22, ws * -0.12, ws * 1.55);
    activeFore.rotation.set(-0.18, 0, ws * (1.05 + Math.sin(phase * 4.6) * 0.18));
    restArm.rotation.set(0.05, 0, -ws * 0.16);
    restFore.rotation.set(-0.12, 0, -ws * 0.04);
    rig.headGroup.rotation.z += ws * -0.04;
  } else if (p === "sitting") {
    rig.bodyRoot.position.y = -0.38 + breath * 0.008;
    rig.leftLeg.rotation.set(-1.38, 0, -0.06);
    rig.leftShin.rotation.set(1.42, 0, 0);
    rig.rightLeg.rotation.set(-1.38, 0, 0.06);
    rig.rightShin.rotation.set(1.42, 0, 0);
    rig.leftArm.rotation.set(-0.35, 0, -0.2);
    rig.rightArm.rotation.set(-0.35, 0, 0.2);
    rig.leftForearm.rotation.set(-0.4, 0, 0.12);
    rig.rightForearm.rotation.set(-0.4, 0, -0.12);
  } else if (p === "dancing") {
    const beat = phase * 5.0;
    rig.bodyRoot.position.y = Math.abs(Math.sin(beat)) * 0.06;
    rig.bodyRoot.rotation.y = Math.sin(beat * 0.5) * 0.22;
    rig.torsoGroup.rotation.z = Math.sin(beat * 0.5) * 0.08;
    rig.leftArm.rotation.set(-0.3 + Math.sin(beat) * 0.45, 0, -1.1 - Math.cos(beat) * 0.35);
    rig.rightArm.rotation.set(-0.3 - Math.sin(beat) * 0.45, 0, 1.1 + Math.cos(beat) * 0.35);
    rig.leftForearm.rotation.set(-0.5, 0, -0.35);
    rig.rightForearm.rotation.set(-0.5, 0, 0.35);
    rig.headGroup.rotation.z = -Math.sin(beat * 0.5) * 0.1;
  } else if (p === "cheer") {
    rig.bodyRoot.position.y = Math.abs(Math.sin(phase * 4.4)) * 0.05;
    rig.leftArm.rotation.set(-0.2, 0, -2.35 + Math.sin(phase * 4.4) * 0.15);
    rig.rightArm.rotation.set(-0.2, 0, 2.35 - Math.sin(phase * 4.4) * 0.15);
    rig.leftForearm.rotation.set(0, 0, -0.16);
    rig.rightForearm.rotation.set(0, 0, 0.16);
  } else if (p === "confident" || p === "runway") {
    rig.torsoGroup.rotation.y = 0.12;
    rig.leftArm.rotation.set(0.1, 0, -0.72);
    rig.leftForearm.rotation.set(-0.5, 0, 1.0);
    rig.rightArm.rotation.set(0.05, 0, 0.16);
    rig.rightForearm.rotation.set(-0.14, 0, 0.06);
    rig.headGroup.rotation.y -= 0.08;
  } else if (p === "thinking") {
    rig.rightArm.rotation.set(-0.98, -0.32, 0.62);
    rig.rightForearm.rotation.set(-1.38, 0, -0.45);
    rig.leftArm.rotation.set(0.04, 0, -0.16);
    rig.leftForearm.rotation.set(-0.16, 0, 0.06);
    rig.headGroup.rotation.z = 0.12;
    rig.headGroup.rotation.x = 0.06;
  } else {
    rig.leftArm.rotation.set(0.04, 0, -0.15 + breath * 0.02);
    rig.rightArm.rotation.set(0.04, 0, 0.15 - breath * 0.02);
    rig.leftForearm.rotation.set(-0.12, 0, -0.02);
    rig.rightForearm.rotation.set(-0.12, 0, 0.02);
  }

  // Smooth human blink
  const blinkCycle = phase % 4.4;
  let lidClose = blinkCycle > 4.2 ? Math.sin(((blinkCycle - 4.2) / 0.2) * Math.PI) : 0;

  const ex = rig.expression;
  let browTilt = 0;
  let browY = 0.098 + rig.browOffset * 0.02;
  let blushBoost = rig.gender === "female" ? 0.34 : 0.18;
  let showOpen = true;
  let mouthScaleX = 1.0;
  let mouthScaleY = 0.9;
  let lineFlip = false;

  if (ex === "laughing") {
    lidClose = 0.68;
    browY += 0.012;
    blushBoost = 0.44;
    mouthScaleX = 1.24;
    mouthScaleY = 1.25;
  } else if (ex === "shy") {
    blushBoost = 0.56;
    browTilt = 0.14;
    showOpen = false;
    mouthScaleX = 0.78;
    rig.headGroup.rotation.z += 0.08;
  } else if (ex === "angry") {
    browTilt = -0.3;
    browY -= 0.015;
    showOpen = false;
    lineFlip = true;
  } else if (ex === "sleepy") {
    lidClose = 0.6;
    browY -= 0.008;
    showOpen = false;
    mouthScaleX = 0.6;
  } else if (ex === "surprised") {
    browY += 0.024;
    mouthScaleX = 0.65;
    mouthScaleY = 1.35;
    lidClose = 0;
  } else if (ex === "excited") {
    browY += 0.018;
    mouthScaleX = 1.18;
    mouthScaleY = 1.14;
    blushBoost = 0.4;
  } else if (ex === "sad") {
    browTilt = 0.26;
    browY -= 0.008;
    showOpen = false;
    lineFlip = true;
    blushBoost = 0.08;
  } else if (ex === "calm" || ex === "caring" || ex === "smile") {
    showOpen = false;
    mouthScaleX = 0.95;
  } else if (ex === "playful") {
    browTilt = 0.08;
    rig.headGroup.rotation.z += 0.06;
    blushBoost = 0.36;
  }

  const gazeX = rig.eyeGaze === "left" ? -0.1 : rig.eyeGaze === "right" ? 0.1 : Math.sin(phase * 0.55) * 0.03;
  const gazeY = rig.eyeGaze === "up" ? 0.06 : 0;
  rig.leftEye.rotation.y = -0.18 + gazeX;
  rig.rightEye.rotation.y = 0.18 + gazeX;
  rig.leftEye.rotation.x = -gazeY;
  rig.rightEye.rotation.x = -gazeY;

  const lidRot = THREE.MathUtils.lerp(-1.96, -0.06, Math.min(1, lidClose));
  rig.leftLid.rotation.x = lidRot;
  rig.rightLid.rotation.x = lidRot;
  rig.leftBrow.position.y = browY;
  rig.rightBrow.position.y = browY;
  rig.leftBrow.rotation.z = browTilt;
  rig.rightBrow.rotation.z = -browTilt;

  for (const bm of rig.blushBoostMats) bm.opacity = blushBoost;

  if (isSpeaking) {
    const talkWave = 0.55 + Math.abs(Math.sin(elapsed * 12.2)) * 0.85;
    rig.mouthOpenGroup.visible = true;
    rig.mouthLine.visible = false;
    rig.upperLipMesh.position.y = 0.004 * talkWave;
    rig.lowerLipMesh.position.y = -0.012 * talkWave;
    rig.mouthOpenGroup.scale.set(0.95 + Math.sin(elapsed * 8.4) * 0.12, talkWave, 1);
    rig.headGroup.rotation.x += Math.sin(elapsed * 7.2) * 0.02;
  } else {
    rig.mouthOpenGroup.visible = showOpen;
    rig.mouthLine.visible = !showOpen;
    rig.upperLipMesh.position.y = showOpen ? 0.004 : 0;
    rig.lowerLipMesh.position.y = showOpen ? -0.012 : 0;
    rig.mouthLine.rotation.z = lineFlip ? Math.PI * 0.16 : Math.PI * 1.16;
    rig.mouthLine.position.y = lineFlip ? -0.01 : 0.004;
    rig.mouthGroup.scale.set(mouthScaleX, mouthScaleY, 1);
  }
}

export function disposeStylizedRig(rig: StylizedRig) {
  rig.texturesToDispose.forEach((t) => t.dispose());
  rig.materialsToDispose.forEach((m) => m.dispose());
  rig.geometriesToDispose.forEach((g) => g.dispose());
}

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
