import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { CharacterData, ExpressionType, PoseType } from "@/lib/types";
import { createGarmentTexture, getFabricMaterialProps, hexToRgb } from "./procedural-textures";
import {
  createDenimTexture,
  createGlossyIrisTexture,
  createPastelStudioBackdrop,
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
  mouthOpenMesh: THREE.Mesh;
  tongueMesh: THREE.Mesh;
  teethMesh: THREE.Mesh;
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
 * Helper to build a silky, smoothly tapered sculpted 3D hair lock along a 3D curve
 * (looks like designer-toy / Blender sculpted hair chunks instead of harsh tubes).
 */
function createHairLock(
  points: [number, number, number][],
  baseRadius: number,
  tipRadius: number,
  material: THREE.Material,
  flattenZ = 0.65,
  tubularSegments = 20,
  radialSegments = 10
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
    // Smooth organic plump belly near root-mid, graceful tapered point at tip
    const swell = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.65);
    const radius = THREE.MathUtils.lerp(baseRadius * (0.72 + 0.36 * swell), tipRadius, Math.pow(t, 1.45));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v) * flattenZ;
      const vx = p.x + radius * (cos * N.x + sin * B.x);
      const vy = p.y + radius * (cos * N.y + sin * B.y);
      const vz = p.z + radius * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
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
      indices.push(a, b, d);
      indices.push(b, c, d);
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
 * Cute 5-finger sculpted hand with rounded palm, thumb & tapered fingers
 * (looks adorable and expressive during waving, dancing & talking!).
 */
function buildCuteHand(
  side: "left" | "right",
  skinMat: THREE.Material,
  registerGeo: (g: THREE.BufferGeometry) => void
): THREE.Group {
  const s = side === "left" ? -1 : 1;
  const hand = new THREE.Group();

  const palmGeo = new THREE.SphereGeometry(0.056, 20, 16);
  palmGeo.scale(0.95, 1.05, 0.56);
  registerGeo(palmGeo);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.03, 0);
  palm.castShadow = true;
  hand.add(palm);

  // 4 soft rounded tapered fingers
  const fingerConfigs = [
    { x: -0.036 * s, len: 0.058, r: 0.014, ang: 0.2 * s },
    { x: -0.013 * s, len: 0.068, r: 0.0145, ang: 0.05 * s },
    { x: 0.012 * s, len: 0.064, r: 0.014, ang: -0.05 * s },
    { x: 0.034 * s, len: 0.05, r: 0.0125, ang: -0.18 * s },
  ];

  for (const fc of fingerConfigs) {
    const fGeo = new THREE.CapsuleGeometry(fc.r, fc.len, 6, 12);
    registerGeo(fGeo);
    const f = new THREE.Mesh(fGeo, skinMat);
    f.position.set(fc.x, -0.095, 0);
    f.rotation.z = fc.ang;
    f.castShadow = true;
    hand.add(f);
  }

  // Adorable thumb angled slightly forward & out
  const tGeo = new THREE.CapsuleGeometry(0.0155, 0.044, 6, 12);
  registerGeo(tGeo);
  const thumb = new THREE.Mesh(tGeo, skinMat);
  thumb.position.set(-0.056 * s, -0.045, 0.018);
  thumb.rotation.z = 0.65 * s;
  thumb.rotation.x = 0.25;
  thumb.castShadow = true;
  hand.add(thumb);

  return hand;
}

/**
 * Chunky stylized sneakers / boots / heels / embroidered juttis resting at y = 0.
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
  const isLoafer = type.includes("loafer");

  const upperMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: isHeel || isLoafer ? 0.28 : 0.45,
    metalness: isHeel ? 0.55 : isJutti ? 0.25 : 0.04,
    clearcoat: 0.35,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isBoot ? "#181822" : isHeel ? "#3f2e3a" : "#ffffff"),
    roughness: 0.5,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.35,
    metalness: isJutti ? 0.55 : 0.08,
  });
  regMat(upperMat);
  regMat(soleMat);
  regMat(trimMat);

  // Chunky midsole
  const soleGeo = new THREE.CapsuleGeometry(0.068, 0.11, 8, 18);
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.scale(1.08, isHeel ? 0.28 : 0.48, 1.0);
  regGeo(soleGeo);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, isHeel ? 0.042 : 0.036, 0.042);
  sole.castShadow = true;
  shoe.add(sole);

  if (isHeel) {
    const heelGeo = new THREE.CylinderGeometry(0.022, 0.014, 0.07, 12);
    regGeo(heelGeo);
    const heel = new THREE.Mesh(heelGeo, upperMat);
    heel.position.set(0, 0.035, -0.045);
    heel.castShadow = true;
    shoe.add(heel);
  }

  // Sculpted upper shoe dome
  const upperGeo = new THREE.SphereGeometry(0.074, 22, 16);
  upperGeo.scale(0.95, isBoot ? 0.95 : 0.66, isJutti ? 1.55 : 1.42);
  regGeo(upperGeo);
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.position.set(0, isBoot ? 0.1 : 0.078, 0.042);
  upper.castShadow = true;
  shoe.add(upper);

  if (isBoot) {
    const shaftGeo = new THREE.CylinderGeometry(0.076, 0.072, 0.18, 18);
    regGeo(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, upperMat);
    shaft.position.set(0, 0.16, -0.01);
    shaft.castShadow = true;
    shoe.add(shaft);
  } else {
    // Pastel accent stripe / collar
    const stripeGeo = new THREE.TorusGeometry(0.064, 0.012, 8, 20);
    stripeGeo.rotateX(Math.PI / 2);
    regGeo(stripeGeo);
    const stripe = new THREE.Mesh(stripeGeo, trimMat);
    stripe.position.set(0, isHeel ? 0.08 : 0.115, 0.0);
    shoe.add(stripe);
  }

  // Toe cap pop on chunky sneakers or curled golden tip on juttis
  if (isJutti) {
    const curlGeo = new THREE.ConeGeometry(0.024, 0.055, 10);
    regGeo(curlGeo);
    const curl = new THREE.Mesh(curlGeo, trimMat);
    curl.position.set(0, 0.095, 0.165);
    curl.rotation.x = -0.7;
    shoe.add(curl);
  } else if (!isHeel) {
    const laceGeo = new THREE.BoxGeometry(0.068, 0.012, 0.016);
    regGeo(laceGeo);
    for (let i = 0; i < 2; i++) {
      const lace = new THREE.Mesh(laceGeo, trimMat);
      lace.position.set(0, 0.112 + i * 0.012, 0.042 + i * 0.028);
      lace.rotation.x = 0.25;
      shoe.add(lace);
    }
  }

  return shoe;
}

/**
 * Builds the complete adorable stylized 3D BuddyAI character (male or female)
 * matching the glossy, expressive designer-toy aesthetic of the uploaded reference.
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

  const skinHex = tw.skinTint || fp.skinTone || (gender === "female" ? "#fde3d4" : "#fce0cf");
  const eyeHex = tw.eyeTint || fp.eyeColor || (gender === "female" ? "#6d28d9" : "#4f46e5");
  const hairHex = tw.hairTint || hp.color || (gender === "female" ? "#2a1e2e" : "#1c1a30");
  const highlightHex = tw.hairTipTint || hp.highlightColor || (gender === "female" ? "#a78bfa" : "#a855f7");
  const highlightStrength = tw.hairOmbreStrength ?? hp.highlightStrength ?? 0.4;
  const hairShine = tw.hairShine ?? 0.75;

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Soft velvet-peach stylized vinyl skin material
  const faceTex = regTex(createStylizedFaceTexture(skinHex, fp, mp, gender));
  const faceSkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      map: faceTex,
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.35,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color("#ffc6d9"),
      clearcoat: Math.min(0.25, (tw.skinGlow ?? 0.55) * 0.22),
      clearcoatRoughness: 0.6,
    })
  );
  const bodySkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinHex),
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.32,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color("#ffc6d9"),
      clearcoat: Math.min(0.2, (tw.skinGlow ?? 0.55) * 0.18),
      clearcoatRoughness: 0.62,
    })
  );
  const earInnerMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(skinHex).lerp(new THREE.Color("#f48fb1"), 0.38),
      roughness: 0.65,
    })
  );

  // Sculpted glossy hair materials (main + luminous accent highlight locks)
  const hairMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex),
      roughness: THREE.MathUtils.lerp(0.55, 0.24, hairShine),
      metalness: 0.06,
      clearcoat: 0.35 + hairShine * 0.4,
      clearcoatRoughness: 0.26,
      sheen: 0.5,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(highlightHex),
    })
  );
  const hairHighlightMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hairHex).lerp(new THREE.Color(highlightHex), Math.max(0.35, highlightStrength)),
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
      sheen: 0.6,
      sheenColor: new THREE.Color("#ffffff"),
    })
  );

  // Determine active clothing palette & type
  const hasIndian = Boolean(op.indian);
  const hasDress = Boolean(op.dress) && !hasIndian;
  const hasOuter = Boolean(op.outerwear) && !hasIndian && !hasDress;
  const isShorts = (op.bottom || "").includes("short");
  const isSkirt = (op.bottom || "").includes("skirt") && !hasIndian && !hasDress;
  const bottomHex = op.bottomColor || (gender === "female" ? "#333344" : "#5c7cb8");
  const topHex = op.topColor || "#ffffff";
  const outerHex = op.outerwearColor || (gender === "female" ? "#9d6bf2" : "#f9a8d4");
  const accentHex = op.accentColor || (gender === "female" ? "#67e8f9" : "#1e1b4b");
  const shoeHex = op.footwearColor || "#f8fafc";

  const widthMul = (bp.shoulderWidth ? 0.88 + bp.shoulderWidth * 0.26 : 1) * (tw.bodyWidth ?? 1);
  const torsoWidth = (gender === "male" ? 0.21 : 0.175) * widthMul;
  const torsoDepth = (gender === "male" ? 0.145 : 0.132) * widthMul;
  const hipX = gender === "male" ? 0.105 : 0.098;
  const shoulderX = (gender === "male" ? 0.258 : 0.224) * widthMul;

  // =========================================================================
  // LEGS & FOOTWEAR (grounded at y = 0)
  // =========================================================================
  const buildLeg = (side: "left" | "right"): { leg: THREE.Group; shin: THREE.Group } => {
    const s = side === "left" ? -1 : 1;
    const leg = new THREE.Group();
    leg.position.set(s * hipX, 0.68, 0);

    const shin = new THREE.Group();
    shin.position.set(0, -0.28, 0);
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
          roughness: 0.72,
          sheen: 0.2,
          sheenColor: new THREE.Color("#ffffff"),
        })
      );
    }

    const thighGeo = new THREE.CylinderGeometry(
      wearPants || isSharara ? 0.092 : 0.082,
      wearPants || isSharara ? 0.084 : 0.068,
      0.3,
      20
    );
    regGeo(thighGeo);
    const thigh = new THREE.Mesh(thighGeo, legMat);
    thigh.position.set(0, -0.14, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    // Cute shorts cuff right at thigh top
    if (isShorts) {
      const cuffMat = regMat(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.78 })
      );
      const shortLegGeo = new THREE.CylinderGeometry(0.098, 0.096, 0.14, 20);
      regGeo(shortLegGeo);
      const shortLeg = new THREE.Mesh(shortLegGeo, cuffMat);
      shortLeg.position.set(0, -0.055, 0);
      shortLeg.castShadow = true;
      leg.add(shortLeg);
      const hemMat = regMat(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex).offsetHSL(0, 0, 0.12), roughness: 0.7 })
      );
      const hemGeo = new THREE.TorusGeometry(0.097, 0.012, 8, 20);
      hemGeo.rotateX(Math.PI / 2);
      regGeo(hemGeo);
      const hem = new THREE.Mesh(hemGeo, hemMat);
      hem.position.set(0, -0.125, 0);
      leg.add(hem);
    }

    const calfGeo = new THREE.CylinderGeometry(
      wearPants || isSharara ? 0.084 : 0.066,
      wearPants || isSharara ? 0.072 : 0.052,
      0.3,
      20
    );
    regGeo(calfGeo);
    const calf = new THREE.Mesh(calfGeo, legMat);
    calf.position.set(0, -0.14, 0);
    calf.castShadow = true;
    shin.add(calf);

    // Sock cuff for sneakers/shorts look
    if ((isShorts || isSkirt) && !(op.footwear || "").includes("heel")) {
      const sockMat = regMat(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }));
      const sockGeo = new THREE.CylinderGeometry(0.056, 0.054, 0.08, 16);
      regGeo(sockGeo);
      const sock = new THREE.Mesh(sockGeo, sockMat);
      sock.position.set(0, -0.255, 0);
      shin.add(sock);
    }

    const shoe = buildFootwear(
      op.footwear || "chunky-sneakers",
      shoeHex,
      hasIndian ? op.indianSecondary || "#fbbf24" : outerHex,
      regGeo,
      regMat
    );
    shoe.position.set(0, -0.4, 0);
    shin.add(shoe);

    return { leg, shin };
  };

  const leftLegBuilt = buildLeg("left");
  const rightLegBuilt = buildLeg("right");
  bodyRoot.add(leftLegBuilt.leg);
  bodyRoot.add(rightLegBuilt.leg);

  // =========================================================================
  // TORSO, TOP, JACKET, SKIRT, DRESS & INDIAN COUTURE
  // =========================================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.72, 0);
  bodyRoot.add(torsoGroup);

  // Pelvis / Shorts Waistband / Belt
  if (isShorts || (!hasIndian && !hasDress && !isSkirt)) {
    const beltBaseMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.74 }));
    const hipGeo = new THREE.SphereGeometry(0.19, 24, 18);
    hipGeo.scale(widthMul * (gender === "female" ? 1.02 : 1.0), 0.56, 0.76);
    regGeo(hipGeo);
    const hip = new THREE.Mesh(hipGeo, beltBaseMat);
    hip.position.set(0, 0.01, 0);
    hip.castShadow = true;
    torsoGroup.add(hip);

    if (isShorts) {
      // Cute dark leather belt + silver buckle matching reference girl!
      const beltMat = regMat(new THREE.MeshStandardMaterial({ color: "#14141d", roughness: 0.32, metalness: 0.15 }));
      const beltGeo = new THREE.TorusGeometry(0.172 * widthMul, 0.018, 10, 28);
      beltGeo.rotateX(Math.PI / 2);
      beltGeo.scale(1.06, 0.82, 1.0);
      regGeo(beltGeo);
      const belt = new THREE.Mesh(beltGeo, beltMat);
      belt.position.set(0, 0.075, 0);
      torsoGroup.add(belt);

      const buckleMat = regMat(
        new THREE.MeshStandardMaterial({ color: "#e5e7eb", roughness: 0.18, metalness: 0.92 })
      );
      const buckleGeo = new THREE.BoxGeometry(0.058, 0.044, 0.02);
      regGeo(buckleGeo);
      const buckle = new THREE.Mesh(buckleGeo, buckleMat);
      buckle.position.set(0, 0.075, 0.148);
      torsoGroup.add(buckle);
    }
  }

  // Midriff / Inner core (shows cute belly strip if female cropped top!)
  const isCropped = gender === "female" && !hasIndian && !hasDress && (op.garmentLength === "cropped" || (op.top || "").includes("crop"));
  const innerSkinGeo = new THREE.CylinderGeometry(torsoWidth * 0.82, torsoWidth * 0.88, 0.42, 24);
  innerSkinGeo.scale(1.0, 1.0, torsoDepth / torsoWidth);
  regGeo(innerSkinGeo);
  const innerCore = new THREE.Mesh(innerSkinGeo, bodySkinMat);
  innerCore.position.set(0, 0.25, 0);
  torsoGroup.add(innerCore);

  // Inner Top (crop top / tee / choli / blouse)
  const innerTopColor = hasIndian
    ? op.indianColor || "#9d174d"
    : hasDress
    ? op.dressColor || "#3b0764"
    : topHex;
  const innerTopTex = regTex(
    createGarmentTexture(
      innerTopColor,
      hasIndian ? op.indianSecondary || "#fbbf24" : op.topSecondary || "#e9d5ff",
      hasIndian ? op.indianPattern || "embroidered" : op.topPattern || "solid",
      hasIndian ? op.indianFabric || "silk" : op.topFabric || "cotton",
      hasIndian ? "zardozi" : "none"
    )
  );
  const innerTopMat = regMat(
    new THREE.MeshPhysicalMaterial({
      map: innerTopTex,
      ...getFabricMaterialProps(hasIndian ? op.indianFabric || "silk" : op.topFabric || "cotton"),
      sheen: 0.28,
      sheenColor: new THREE.Color("#ffffff"),
    })
  );

  const topHeight = isCropped ? 0.25 : 0.42;
  const topY = isCropped ? 0.34 : 0.27;
  const topGeo = new THREE.CylinderGeometry(torsoWidth * 0.98, torsoWidth * 0.86, topHeight, 26);
  topGeo.scale(1.0, 1.0, (torsoDepth / torsoWidth) * 1.06);
  regGeo(topGeo);
  const innerTop = new THREE.Mesh(topGeo, innerTopMat);
  innerTop.position.set(0, topY, 0);
  innerTop.castShadow = true;
  torsoGroup.add(innerTop);

  // Rounded chest cap so shoulders transition smoothly without flat top cylinder
  const capGeo = new THREE.SphereGeometry(torsoWidth * 0.96, 24, 14);
  capGeo.scale(1.04, 0.46, (torsoDepth / torsoWidth) * 1.06);
  regGeo(capGeo);
  const topCap = new THREE.Mesh(capGeo, innerTopMat);
  topCap.position.set(0, topY + topHeight / 2 - 0.01, 0);
  torsoGroup.add(topCap);

  // Color-blocked zip-up bomber hoodie jacket (Signature look matching the reference!)
  let sleeveMat: THREE.Material = innerTopMat;
  if (hasOuter) {
    const isBoyBlock = gender === "male";
    const jacketTex = regTex(
      createStreetwearJacketTexture(
        outerHex,
        isBoyBlock ? "#67e8f9" : new THREE.Color(outerHex).offsetHSL(0.02, 0.06, -0.05).getStyle(),
        accentHex,
        isBoyBlock ? "B" : "N",
        isBoyBlock ? "colorblock" : "solid_rib"
      )
    );
    const jacketMat = regMat(
      new THREE.MeshPhysicalMaterial({
        map: jacketTex,
        roughness: 0.56,
        metalness: 0.04,
        sheen: 0.38,
        sheenColor: new THREE.Color("#f5d0fe"),
      })
    );
    const ribMat = regMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        roughness: 0.65,
      })
    );
    const whiteTrimMat = regMat(
      new THREE.MeshStandardMaterial({
        color: "#f8fafc",
        roughness: 0.5,
      })
    );

    // Open-front left & right sculpted bomber jacket panels so inner tee / crop top shines through!
    for (const side of [-1, 1]) {
      const panelGeo = new THREE.CylinderGeometry(
        torsoWidth * 1.18,
        torsoWidth * 1.14,
        0.46,
        22,
        1,
        false,
        side > 0 ? Math.PI * 0.1 : -Math.PI * 0.92,
        Math.PI * 0.82
      );
      panelGeo.scale(1.04, 1.0, (torsoDepth / torsoWidth) * 1.24);
      regGeo(panelGeo);
      const panel = new THREE.Mesh(panelGeo, jacketMat);
      panel.position.set(0, 0.25, 0);
      panel.castShadow = true;
      torsoGroup.add(panel);

      // Crisp metallic zipper edge strip along open front edge
      const zipGeo = new THREE.BoxGeometry(0.016, 0.44, 0.022);
      regGeo(zipGeo);
      const zipEdge = new THREE.Mesh(zipGeo, whiteTrimMat);
      zipEdge.position.set(side * 0.068, 0.25, torsoDepth * 1.16);
      zipEdge.rotation.y = side * 0.2;
      torsoGroup.add(zipEdge);
    }

    // Little silver zipper pull charm at bottom
    const pullMat = regMat(new THREE.MeshStandardMaterial({ color: "#e2e8f0", metalness: 0.95, roughness: 0.15 }));
    const pullGeo = new THREE.BoxGeometry(0.022, 0.058, 0.012);
    regGeo(pullGeo);
    const pull = new THREE.Mesh(pullGeo, pullMat);
    pull.position.set(-0.055, 0.0, torsoDepth * 1.22);
    torsoGroup.add(pull);

    // Back hoodie hood mound behind neck
    const hoodGeo = new THREE.SphereGeometry(0.165, 22, 16);
    hoodGeo.scale(1.18, 0.72, 0.92);
    regGeo(hoodGeo);
    const hood = new THREE.Mesh(hoodGeo, isBoyBlock ? whiteTrimMat : jacketMat);
    hood.position.set(0, 0.49, -0.095);
    hood.castShadow = true;
    torsoGroup.add(hood);

    // Cute dangling white hoodie drawstrings!
    for (const side of [-1, 1]) {
      const dsGeo = new THREE.CapsuleGeometry(0.01, 0.16, 4, 8);
      regGeo(dsGeo);
      const ds = new THREE.Mesh(dsGeo, whiteTrimMat);
      ds.position.set(side * 0.072, 0.38, torsoDepth * 1.24);
      ds.rotation.z = side * -0.06;
      torsoGroup.add(ds);
    }

    // Ribbed varsity collar ring
    const colGeo = new THREE.TorusGeometry(0.11, 0.028, 10, 24);
    colGeo.rotateX(Math.PI / 2);
    regGeo(colGeo);
    const col = new THREE.Mesh(colGeo, isBoyBlock ? ribMat : jacketMat);
    col.position.set(0, 0.49, 0.01);
    torsoGroup.add(col);

    sleeveMat = isBoyBlock ? ribMat : jacketMat;
  }

  // Skirts, Dresses, Saree Drape, Lehenga, Anarkali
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
    const sLen = isKurti ? 0.36 : isLong ? 0.64 : (op.bottom || "").includes("midi") ? 0.44 : 0.25;
    const flare = isLehenga || isAnarkali ? 0.42 : isSaree ? 0.26 : isKurti ? 0.23 : 0.32;

    const skPts = [
      new THREE.Vector2(0.16 * widthMul, 0.08),
      new THREE.Vector2(0.19 * widthMul, 0.08 - sLen * 0.28),
      new THREE.Vector2(flare * 0.85, 0.08 - sLen * 0.65),
      new THREE.Vector2(flare, 0.08 - sLen),
    ];
    const skGeo = new THREE.LatheGeometry(skPts, 36);
    regGeo(skGeo);
    skirtGroup = new THREE.Group();
    const skMesh = new THREE.Mesh(skGeo, sMat);
    skMesh.castShadow = true;
    skirtGroup.add(skMesh);

    // Rich golden zari hem border on Indian outfits!
    if (hasIndian) {
      const zariMat = regMat(
        new THREE.MeshStandardMaterial({ color: new THREE.Color(sSec), metalness: 0.72, roughness: 0.26 })
      );
      const borderGeo = new THREE.TorusGeometry(flare - 0.005, 0.016, 8, 36);
      borderGeo.rotateX(Math.PI / 2);
      regGeo(borderGeo);
      const border = new THREE.Mesh(borderGeo, zariMat);
      border.position.set(0, 0.08 - sLen + 0.015, 0);
      skirtGroup.add(border);

      // Flowing Saree Pallu / Lehenga Dupatta draped gracefully over left shoulder!
      if (isSaree || isLehenga) {
        const palluMesh = createHairLock(
          [
            [-0.14, 0.48, 0.14],
            [-0.08, 0.34, 0.19],
            [0.08, 0.14, 0.17],
            [0.14, -0.05, 0.12],
          ],
          0.085,
          0.068,
          sMat,
          0.24
        );
        skirtGroup.add(palluMesh);
        const palluBack = createHairLock(
          [
            [-0.14, 0.48, -0.08],
            [-0.18, 0.26, -0.18],
            [-0.2, -0.1, -0.2],
          ],
          0.09,
          0.075,
          sMat,
          0.22
        );
        skirtGroup.add(palluBack);
      }
    }

    torsoGroup.add(skirtGroup);
  }

  // =========================================================================
  // ARMS & CUTE 5-FINGER HANDS
  // =========================================================================
  const buildArm = (side: "left" | "right"): { arm: THREE.Group; forearm: THREE.Group } => {
    const s = side === "left" ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(s * shoulderX, 0.45, 0);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.24, 0);
    arm.add(forearm);

    const longSleeve = hasOuter || hasIndian || (op.sleeveStyle === "long");
    const upperMat = longSleeve ? sleeveMat : bodySkinMat;

    const uRadiusTop = longSleeve ? 0.084 : 0.056;
    const uRadiusBot = longSleeve ? 0.078 : 0.048;

    const capGeo = new THREE.SphereGeometry(uRadiusTop * 1.02, 18, 14);
    regGeo(capGeo);
    const cap = new THREE.Mesh(capGeo, upperMat);
    arm.add(cap);

    const uGeo = new THREE.CylinderGeometry(uRadiusTop, uRadiusBot, 0.24, 18);
    regGeo(uGeo);
    const upper = new THREE.Mesh(uGeo, upperMat);
    upper.position.set(0, -0.12, 0);
    upper.castShadow = true;
    arm.add(upper);

    // Optional teal/white athletic sleeve stripe like reference hoodie
    if (hasOuter) {
      const stripeMat = regMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex), roughness: 0.45 }));
      const stripeGeo = new THREE.TorusGeometry(uRadiusBot * 1.02, 0.016, 8, 18);
      stripeGeo.rotateX(Math.PI / 2);
      regGeo(stripeGeo);
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(0, -0.12, 0);
      arm.add(stripe);
    }

    const fGeo = new THREE.CylinderGeometry(uRadiusBot, longSleeve ? 0.068 : 0.042, 0.23, 18);
    regGeo(fGeo);
    const fMesh = new THREE.Mesh(fGeo, upperMat);
    fMesh.position.set(0, -0.115, 0);
    fMesh.castShadow = true;
    forearm.add(fMesh);

    if (hasOuter) {
      const cuffMat = regMat(
        new THREE.MeshStandardMaterial({ color: gender === "male" ? "#f8fafc" : "#ede9fe", roughness: 0.65 })
      );
      const cuffGeo = new THREE.TorusGeometry(0.069, 0.018, 8, 18);
      cuffGeo.rotateX(Math.PI / 2);
      regGeo(cuffGeo);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.set(0, -0.22, 0);
      forearm.add(cuff);
    }

    // Optional bridal gold bangles on wrist!
    if ((op.accessories || []).includes("bangles-stack") || (hasIndian && gender === "female")) {
      const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.9, roughness: 0.18 }));
      for (let i = 0; i < 3; i++) {
        const bgGeo = new THREE.TorusGeometry(0.056, 0.008, 8, 18);
        bgGeo.rotateX(Math.PI / 2);
        regGeo(bgGeo);
        const bg = new THREE.Mesh(bgGeo, goldMat);
        bg.position.set(0, -0.19 - i * 0.015, 0);
        forearm.add(bg);
      }
    }

    const hand = buildCuteHand(side, bodySkinMat, regGeo);
    hand.position.set(0, -0.23, 0);
    forearm.add(hand);

    return { arm, forearm };
  };

  const leftArmBuilt = buildArm("left");
  const rightArmBuilt = buildArm("right");
  torsoGroup.add(leftArmBuilt.arm);
  torsoGroup.add(rightArmBuilt.arm);

  // Cute Bag accessory on side!
  const bagType = tw.bag || ((op.accessories || []).includes("mini-handbag") ? "mini" : (op.accessories || []).includes("structured-tote") ? "tote" : "none");
  if (bagType !== "none") {
    const bagMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: bagType === "mini" ? "#ec4899" : "#92400e",
        roughness: 0.32,
        clearcoat: 0.5,
      })
    );
    const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.2 }));
    const bagG = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(bagType === "mini" ? 0.14 : 0.18, bagType === "mini" ? 0.12 : 0.17, 0.08);
    regGeo(bodyGeo);
    const bMesh = new THREE.Mesh(bodyGeo, bagMat);
    bMesh.castShadow = true;
    bagG.add(bMesh);
    const strapGeo = new THREE.TorusGeometry(0.11, 0.008, 6, 18, Math.PI);
    regGeo(strapGeo);
    const strap = new THREE.Mesh(strapGeo, goldMat);
    strap.position.set(0, 0.06, 0);
    bagG.add(strap);
    bagG.position.set(0.24, 0.05, 0.08);
    torsoGroup.add(bagG);
  }

  // =========================================================================
  // NECK & NECKLACE (Choker pendant / Chunky silver chain / Pearls)
  // =========================================================================
  const neckGeo = new THREE.CylinderGeometry(0.064, 0.072, 0.18, 20);
  regGeo(neckGeo);
  const neck = new THREE.Mesh(neckGeo, bodySkinMat);
  neck.position.set(0, 0.56, 0);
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
    const chGeo = new THREE.TorusGeometry(0.074, 0.011, 8, 24);
    chGeo.rotateX(Math.PI / 2);
    regGeo(chGeo);
    const ch = new THREE.Mesh(chGeo, chMat);
    ch.position.set(0, 0.56, 0);
    torsoGroup.add(ch);
    const ringGeo = new THREE.TorusGeometry(0.018, 0.0045, 8, 16);
    regGeo(ringGeo);
    const charm = new THREE.Mesh(ringGeo, silMat);
    charm.position.set(0, 0.535, 0.076);
    torsoGroup.add(charm);
  } else if (neckType === "chain") {
    const silMat = regMat(new THREE.MeshStandardMaterial({ color: "#e2e8f0", metalness: 0.96, roughness: 0.15 }));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 1.15 - Math.PI * 0.075;
      const lkGeo = new THREE.TorusGeometry(0.014, 0.0055, 6, 12);
      regGeo(lkGeo);
      const lk = new THREE.Mesh(lkGeo, silMat);
      lk.position.set(Math.cos(a) * 0.095, 0.495 - Math.sin(a) * 0.055, Math.sin(a) * 0.095 + 0.015);
      lk.rotation.y = a;
      lk.rotation.x = i % 2 === 0 ? 0.4 : -0.4;
      torsoGroup.add(lk);
    }
  } else if (neckType === "pearls") {
    const pearlMat = regMat(
      new THREE.MeshPhysicalMaterial({ color: "#fff8f1", roughness: 0.18, clearcoat: 1.0, sheen: 0.5 })
    );
    for (let i = 0; i < 15; i++) {
      const a = (i / 14) * Math.PI * 1.2 - Math.PI * 0.1;
      const pGeo = new THREE.SphereGeometry(0.014, 10, 8);
      regGeo(pGeo);
      const p = new THREE.Mesh(pGeo, pearlMat);
      p.position.set(Math.cos(a) * 0.096, 0.515 - Math.sin(a) * 0.04, Math.sin(a) * 0.096 + 0.012);
      torsoGroup.add(p);
    }
  }

  // =========================================================================
  // ADORABLE OVERSIZED STYLIZED HEAD, EARS, GLOSSY EYES, BROWS, NOSE & MOUTH
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.63, 0);
  torsoGroup.add(headGroup);

  const fWidthMul =
    (fp.faceShape === "round" ? 1.06 : fp.faceShape === "square" ? 1.04 : fp.faceShape === "heart" ? 0.99 : fp.faceShape === "diamond" ? 0.96 : 1.0) *
    (tw.faceWidth ?? 1);
  const fCheekMul = 1 + (tw.cheekPuff ?? 0.12) * 0.25;
  const headGeo = new THREE.SphereGeometry(0.335, 42, 34);
  headGeo.rotateY(-Math.PI / 2); // Align painted face center (u=0.5) straight forward (+Z)!
  headGeo.scale(1.06 * fWidthMul * fCheekMul, 0.95, 0.96);
  regGeo(headGeo);
  const headMesh = new THREE.Mesh(headGeo, faceSkinMat);
  headMesh.position.set(0, 0.31, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Cute Rounded Ears + Optional Hoop / Jhumka Earrings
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
    earG.position.set(side * 0.34 * fWidthMul, 0.27, -0.01);
    const earGeo = new THREE.SphereGeometry(0.088, 20, 16);
    earGeo.scale(0.55, 0.96, 0.72);
    regGeo(earGeo);
    const ear = new THREE.Mesh(earGeo, bodySkinMat);
    ear.rotation.z = side * -0.14;
    ear.castShadow = true;
    earG.add(ear);

    const innerGeo = new THREE.SphereGeometry(0.052, 14, 12);
    innerGeo.scale(0.45, 0.78, 0.52);
    regGeo(innerGeo);
    const inner = new THREE.Mesh(innerGeo, earInnerMat);
    inner.position.set(side * 0.016, 0, 0.025);
    earG.add(inner);

    if (earringType === "hoops") {
      const hoopMat = regMat(new THREE.MeshStandardMaterial({ color: "#e5e7eb", metalness: 0.96, roughness: 0.14 }));
      const hoopGeo = new THREE.TorusGeometry(0.042, 0.008, 8, 20);
      regGeo(hoopGeo);
      const hoop = new THREE.Mesh(hoopGeo, hoopMat);
      hoop.position.set(side * 0.01, -0.095, 0.01);
      hoop.rotation.y = Math.PI / 2;
      earG.add(hoop);
    } else if (earringType === "jhumkas") {
      const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.18 }));
      const domeGeo = new THREE.ConeGeometry(0.036, 0.06, 14);
      regGeo(domeGeo);
      const bell = new THREE.Mesh(domeGeo, goldMat);
      bell.position.set(side * 0.015, -0.108, 0.01);
      earG.add(bell);
    }

    headGroup.add(earG);
  }

  // Extra cute soft glowing blush overlays (intensify on "shy" & "laughing" expressions!)
  for (const side of [-1, 1]) {
    const blushGeo = new THREE.CircleGeometry(0.072, 20);
    regGeo(blushGeo);
    const blushMat = regMat(
      new THREE.MeshBasicMaterial({
        color: "#ff7aa8",
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    blushBoostMats.push(blushMat);
    const blushDisc = new THREE.Mesh(blushGeo, blushMat);
    blushDisc.position.set(side * 0.19, 0.21, 0.285);
    blushDisc.rotation.y = side * 0.45;
    headGroup.add(blushDisc);
  }

  // BIG GLOSSY EXPRESSIVE EYES (matching the gorgeous sparkle eyes in the reference!)
  const eyeTex = regTex(createGlossyIrisTexture(eyeHex));
  const eyeScale = (0.86 + (fp.eyeSize ?? 0.72) * 0.34) * (1 + (tw.eyeWide ?? 0) * 0.18);
  const eyeBaseMat = regMat(
    new THREE.MeshStandardMaterial({
      map: eyeTex,
      roughness: 0.08,
      metalness: 0.04,
      emissive: new THREE.Color(eyeHex),
      emissiveIntensity: 0.08,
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
  const lashHex = new THREE.Color(hairHex).lerp(new THREE.Color("#0e0914"), 0.72);
  const lashMat = regMat(
    new THREE.MeshStandardMaterial({
      color: lashHex,
      roughness: 0.35,
    })
  );
  const browMat = regMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hairHex).lerp(new THREE.Color("#2b1e20"), 0.35),
      roughness: 0.58,
    })
  );

  const buildEye = (side: "left" | "right") => {
    const s = side === "left" ? -1 : 1;
    const eyePivot = new THREE.Group();
    eyePivot.position.set(s * 0.132 * fWidthMul, 0.292, 0.278);
    eyePivot.rotation.y = s * 0.28;

    const ballGeo = new THREE.SphereGeometry(0.086 * eyeScale, 28, 24);
    ballGeo.rotateY(-Math.PI / 2); // Align iris front (u=0.5) toward +Z!
    ballGeo.scale(1.02, fp.eyeShape === "almond" ? 1.04 : 1.12, 0.42);
    regGeo(ballGeo);
    const ball = new THREE.Mesh(ballGeo, eyeBaseMat);
    eyePivot.add(ball);

    // Glossy sparkle cornea dome right over the iris
    const corGeo = new THREE.SphereGeometry(0.088 * eyeScale, 24, 18);
    corGeo.scale(1.02, 1.08, 0.46);
    regGeo(corGeo);
    const cor = new THREE.Mesh(corGeo, corneaMat);
    cor.position.z = 0.008;
    eyePivot.add(cor);

    // Sculpted curved upper eyelash arch (thicker winged lash for female!)
    const lashThick = gender === "female" ? 0.0155 : 0.01;
    const lashPts: [number, number, number][] =
      gender === "female"
        ? [
            [-0.082 * s * eyeScale, 0.032 * eyeScale, 0.034],
            [-0.02 * s * eyeScale, 0.088 * eyeScale, 0.044],
            [0.055 * s * eyeScale, 0.074 * eyeScale, 0.04],
            [0.105 * s * eyeScale, 0.05 * eyeScale, 0.026],
          ]
        : [
            [-0.078 * s * eyeScale, 0.038 * eyeScale, 0.036],
            [0, 0.084 * eyeScale, 0.044],
            [0.082 * s * eyeScale, 0.036 * eyeScale, 0.034],
          ];
    const lash = createHairLock(lashPts, lashThick, lashThick * 0.45, lashMat, 0.65, 14, 8);
    eyePivot.add(lash);

    // Smooth skin eyelid cap for natural blinking & sleepy/laughing expressions
    const lidGeo = new THREE.SphereGeometry(0.095 * eyeScale, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    lidGeo.scale(1.08, 1.08, 0.56);
    regGeo(lidGeo);
    const lid = new THREE.Mesh(lidGeo, bodySkinMat);
    lid.position.set(0, 0.015, 0.004);
    lid.rotation.x = -1.15; // open by default
    eyePivot.add(lid);

    // Soft sculpted 3D Eyebrow
    const browGeo = new THREE.CapsuleGeometry(
      fp.eyebrowStyle === "bold" || gender === "male" ? 0.0175 : 0.0125,
      0.092,
      6,
      12
    );
    browGeo.rotateZ(Math.PI / 2);
    regGeo(browGeo);
    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(s * 0.132 * fWidthMul, 0.422, 0.285);
    brow.rotation.y = s * 0.24;
    headGroup.add(brow);

    headGroup.add(eyePivot);
    return { eyePivot, lid, brow };
  };

  const leftEyeBuilt = buildEye("left");
  const rightEyeBuilt = buildEye("right");

  // Tiny Cute Button Nose
  const noseScale = 0.78 + (fp.noseSize ?? 0.32) * 0.45;
  const noseGeo = new THREE.SphereGeometry(0.028 * noseScale, 16, 12);
  noseGeo.scale(1.22, 0.85, 0.85);
  regGeo(noseGeo);
  const nose = new THREE.Mesh(noseGeo, earInnerMat);
  nose.position.set(0, 0.232, 0.326);
  headGroup.add(nose);

  // Expressive Animated Mouth (smiling cavity, cute pink tongue, crisp upper teeth, neutral smile line)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.145, 0.296);
  mouthGroup.rotation.x = 0.16;
  headGroup.add(mouthGroup);

  const cavityMat = regMat(new THREE.MeshStandardMaterial({ color: "#7f1d32", roughness: 0.75 }));
  const openGeo = new THREE.SphereGeometry(0.056, 20, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  openGeo.scale(1.18, 0.9, 0.42);
  regGeo(openGeo);
  const mouthOpenMesh = new THREE.Mesh(openGeo, cavityMat);
  mouthOpenMesh.position.set(0, 0.015, -0.004);
  mouthGroup.add(mouthOpenMesh);

  const tongueMat = regMat(new THREE.MeshStandardMaterial({ color: "#fb7185", roughness: 0.55 }));
  const tongueGeo = new THREE.SphereGeometry(0.036, 14, 10);
  tongueGeo.scale(1.1, 0.55, 0.52);
  regGeo(tongueGeo);
  const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
  tongueMesh.position.set(0, -0.014, 0.006);
  mouthGroup.add(tongueMesh);

  const teethMat = regMat(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.22 }));
  const teethGeo = new THREE.BoxGeometry(0.088, 0.016, 0.012);
  regGeo(teethGeo);
  const teethMesh = new THREE.Mesh(teethGeo, teethMat);
  teethMesh.position.set(0, 0.012, 0.012);
  mouthGroup.add(teethMesh);

  // Soft curved closed lip line (visible when shy/calm/sad/angry)
  const lineMat = regMat(new THREE.MeshStandardMaterial({ color: "#b55269", roughness: 0.48 }));
  const lineGeo = new THREE.TorusGeometry(0.044, 0.0075, 8, 18, Math.PI * 0.72);
  regGeo(lineGeo);
  const mouthLine = new THREE.Mesh(lineGeo, lineMat);
  mouthLine.position.set(0, 0.016, 0.012);
  mouthLine.rotation.z = Math.PI * 1.14;
  mouthLine.visible = false;
  mouthGroup.add(mouthLine);

  // =========================================================================
  // VOLUMINOUS SCULPTED 3D HAIR (matching the chunky silky locks in reference!)
  // =========================================================================
  const hairSwayGroup = new THREE.Group();
  headGroup.add(hairSwayGroup);

  const hStyle = hp.style || (gender === "female" ? "female_long_wave" : "male_textured");

  // Smooth base scalp dome (ensures ZERO bald gaps from any camera angle!)
  const scalpGeo = new THREE.SphereGeometry(0.352 * fWidthMul, 34, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
  scalpGeo.scale(1.06, 0.99, 1.02);
  regGeo(scalpGeo);
  const scalp = new THREE.Mesh(scalpGeo, hairMat);
  scalp.position.set(0, 0.34, -0.025);
  scalp.rotation.x = -0.32;
  scalp.castShadow = true;
  headGroup.add(scalp);

  const addLock = (
    pts: [number, number, number][],
    r0: number,
    r1: number,
    mat: THREE.Material = hairMat,
    sway = false,
    flat = 0.65
  ) => {
    const lock = createHairLock(pts, r0, r1, mat, flat);
    if (sway) hairSwayGroup.add(lock);
    else headGroup.add(lock);
    return lock;
  };

  if (hStyle === "male_textured" || hStyle === "pixie_short") {
    // Voluminous swept layered streetwear cut with purple accent streak (just like reference boy!)
    const crownLocks: { pts: [number, number, number][]; r0: number; r1: number; hi?: boolean }[] = [
      { pts: [[0, 0.67, 0.05], [-0.1, 0.65, 0.22], [-0.18, 0.52, 0.33]], r0: 0.11, r1: 0.032 },
      { pts: [[0.04, 0.69, 0.02], [0.14, 0.66, 0.2], [0.22, 0.54, 0.31]], r0: 0.11, r1: 0.03 },
      { pts: [[-0.08, 0.68, 0.02], [-0.24, 0.62, 0.15], [-0.33, 0.45, 0.23]], r0: 0.105, r1: 0.028 },
      { pts: [[0.08, 0.68, 0.02], [0.25, 0.62, 0.16], [0.34, 0.46, 0.22]], r0: 0.105, r1: 0.028 },
      // Fluffy center-front parted wispy bangs
      { pts: [[0.02, 0.63, 0.2], [0.06, 0.53, 0.33], [0.01, 0.42, 0.36]], r0: 0.085, r1: 0.02 },
      { pts: [[-0.05, 0.63, 0.18], [-0.14, 0.52, 0.32], [-0.24, 0.39, 0.31]], r0: 0.085, r1: 0.022 },
      // Signature highlight streak on front-left fringe!
      { pts: [[-0.14, 0.61, 0.18], [-0.27, 0.52, 0.28], [-0.35, 0.37, 0.25]], r0: 0.072, r1: 0.022, hi: true },
      { pts: [[0.14, 0.62, 0.16], [0.27, 0.52, 0.27], [0.35, 0.39, 0.23]], r0: 0.075, r1: 0.024 },
      // Top voluminous swept crest
      { pts: [[-0.1, 0.69, -0.04], [-0.04, 0.74, 0.1], [0.08, 0.69, 0.24]], r0: 0.11, r1: 0.045 },
      { pts: [[0.06, 0.71, -0.08], [0.16, 0.71, 0.06], [0.26, 0.62, 0.18]], r0: 0.1, r1: 0.04 },
      // Lush back hair layers
      { pts: [[0, 0.64, -0.22], [0, 0.42, -0.34], [0, 0.18, -0.3]], r0: 0.16, r1: 0.08 },
      { pts: [[-0.16, 0.59, -0.2], [-0.22, 0.36, -0.31], [-0.2, 0.16, -0.26]], r0: 0.13, r1: 0.06 },
      { pts: [[0.16, 0.59, -0.2], [0.22, 0.36, -0.31], [0.2, 0.16, -0.26]], r0: 0.13, r1: 0.06 },
    ];
    for (const c of crownLocks) {
      addLock(c.pts, c.r0, c.r1, c.hi ? hairHighlightMat : hairMat, false, 0.68);
    }
  } else if (hStyle === "ponytail") {
    // High bouncy glossy ponytail + parted bangs!
    addLock([[0, 0.63, 0.06], [-0.14, 0.58, 0.28], [-0.31, 0.42, 0.25]], 0.1, 0.032, hairMat);
    addLock([[0, 0.63, 0.06], [0.14, 0.58, 0.28], [0.31, 0.42, 0.25]], 0.1, 0.032, hairMat);
    addLock([[0, 0.6, -0.22], [0.06, 0.66, -0.42], [0.12, 0.4, -0.52], [0.08, 0.02, -0.46]], 0.15, 0.04, hairMat, true);
    addLock([[0, 0.6, -0.22], [0.09, 0.62, -0.45], [0.16, 0.28, -0.54]], 0.095, 0.03, hairHighlightMat, true);
    const scMat = regMat(new THREE.MeshStandardMaterial({ color: highlightHex, roughness: 0.45 }));
    const scGeo = new THREE.TorusGeometry(0.09, 0.03, 10, 20);
    regGeo(scGeo);
    const sc = new THREE.Mesh(scGeo, scMat);
    sc.position.set(0, 0.59, -0.28);
    sc.rotation.x = 0.5;
    headGroup.add(sc);
  } else if (hStyle === "bun_sleek") {
    // Cute rounded high top bun + delicate side bangs
    addLock([[0, 0.63, 0.08], [-0.14, 0.58, 0.29], [-0.3, 0.36, 0.24]], 0.095, 0.028, hairMat);
    addLock([[0, 0.63, 0.08], [0.14, 0.58, 0.29], [0.3, 0.36, 0.24]], 0.095, 0.028, hairMat);
    const bunGeo = new THREE.SphereGeometry(0.18, 24, 20);
    regGeo(bunGeo);
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.position.set(0, 0.72, -0.14);
    bun.castShadow = true;
    headGroup.add(bun);
  } else if (hStyle === "braids") {
    // Twin glossy sculpted braids draped forward!
    addLock([[0, 0.64, 0.05], [-0.16, 0.58, 0.26], [-0.32, 0.4, 0.23]], 0.1, 0.03, hairMat);
    addLock([[0, 0.64, 0.05], [0.16, 0.58, 0.26], [0.32, 0.4, 0.23]], 0.1, 0.03, hairMat);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const beadGeo = new THREE.SphereGeometry(0.068 - i * 0.005, 16, 12);
        beadGeo.scale(1.1, 0.9, 0.85);
        regGeo(beadGeo);
        const bead = new THREE.Mesh(beadGeo, i === 2 ? hairHighlightMat : hairMat);
        bead.position.set(s * (0.28 + i * 0.008), 0.34 - i * 0.088, 0.08 + i * 0.028);
        bead.castShadow = true;
        hairSwayGroup.add(bead);
      }
    }
  } else if (hStyle === "bob_short") {
    // Sleek chin-length rounded bob with glossy bangs
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.14;
      addLock([[x * 0.8, 0.6, -0.1], [x * 1.15, 0.42, -0.26], [x * 0.95, 0.09, -0.18]], 0.12, 0.065, hairMat, true);
    }
    addLock([[-0.08, 0.64, 0.12], [-0.26, 0.52, 0.24], [-0.36, 0.22, 0.2], [-0.28, 0.06, 0.18]], 0.11, 0.045, hairMat);
    addLock([[0.08, 0.64, 0.12], [0.26, 0.52, 0.24], [0.36, 0.22, 0.2], [0.28, 0.06, 0.18]], 0.11, 0.045, hairMat);
    addLock([[0, 0.64, 0.16], [-0.08, 0.5, 0.34], [-0.14, 0.42, 0.34]], 0.078, 0.026, hairHighlightMat);
  } else if (hStyle === "curly_voluminous" || hStyle === "coily_crown") {
    // Adorable bouncy voluminous cloud curls!
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const ringR = i % 2 === 0 ? 0.36 : 0.28;
      const y = i % 2 === 0 ? 0.36 + Math.sin(ang * 3) * 0.1 : 0.54 + Math.cos(ang * 2) * 0.06;
      if (Math.sin(ang) > 0.6 && y < 0.46) continue; // keep face clear
      const pGeo = new THREE.SphereGeometry(0.115, 16, 14);
      regGeo(pGeo);
      const puff = new THREE.Mesh(pGeo, i % 5 === 0 ? hairHighlightMat : hairMat);
      puff.position.set(Math.cos(ang) * ringR, y, Math.sin(ang) * ringR * 0.9 - 0.04);
      puff.castShadow = true;
      hairSwayGroup.add(puff);
    }
  } else {
    // Signature SILKY LONG CENTER-PARTED FLOWING WAVES (just like reference girl!)
    // Front lush side-swept curtains framing rounded cheeks
    addLock([[-0.02, 0.66, 0.08], [-0.17, 0.6, 0.26], [-0.33, 0.44, 0.24], [-0.37, 0.14, 0.16], [-0.34, -0.18, 0.04]], 0.12, 0.055, hairMat, false, 0.62);
    addLock([[0.02, 0.66, 0.08], [0.17, 0.6, 0.26], [0.33, 0.44, 0.24], [0.37, 0.14, 0.16], [0.34, -0.18, 0.04]], 0.12, 0.055, hairMat, false, 0.62);
    // Subtle glossy violet/lavender sheen highlight ribbons!
    addLock([[-0.06, 0.66, 0.06], [-0.21, 0.58, 0.25], [-0.35, 0.36, 0.21], [-0.38, -0.02, 0.1]], 0.072, 0.032, hairHighlightMat, false, 0.55);
    addLock([[0.06, 0.66, 0.06], [0.21, 0.58, 0.25], [0.35, 0.36, 0.21], [0.38, -0.02, 0.1]], 0.072, 0.032, hairHighlightMat, false, 0.55);

    // Side-parted soft sweep locks
    addLock([[-0.01, 0.65, 0.16], [-0.14, 0.54, 0.33], [-0.28, 0.34, 0.28]], 0.082, 0.028, hairMat);
    addLock([[0.01, 0.65, 0.16], [0.14, 0.54, 0.33], [0.28, 0.34, 0.28]], 0.082, 0.028, hairMat);

    // Cascading thick flowing back waves (attached to hairSwayGroup so they gently sway!)
    const backOffsets = [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3];
    for (let i = 0; i < backOffsets.length; i++) {
      const bx = backOffsets[i];
      addLock(
        [
          [bx * 0.85, 0.6, -0.1],
          [bx * 1.12, 0.38, -0.32],
          [bx * 1.24, 0.02, -0.34],
          [bx * 1.1, -0.36, -0.26],
        ],
        0.135,
        0.06,
        i === 1 || i === 4 ? hairHighlightMat : hairMat,
        true,
        0.6
      );
    }
  }

  // =========================================================================
  // HEADGEAR & GLASSES (every toggle visibly works!)
  // =========================================================================
  if (tw.glassesStyle && tw.glassesStyle !== "none") {
    const gColor =
      tw.glassesStyle === "gold" ? "#fbbf24" : tw.glassesStyle === "rose" ? "#f472b6" : tw.glassesStyle === "shades" ? "#181822" : "#38bdf8";
    const fMat = regMat(new THREE.MeshStandardMaterial({ color: gColor, metalness: 0.85, roughness: 0.18 }));
    const lMat = regMat(
      new THREE.MeshPhysicalMaterial({
        color: tw.glassesStyle === "shades" ? "#11111b" : tw.glassesStyle === "rose" ? "#fbcfe8" : "#e0f2fe",
        transparent: true,
        opacity: tw.glassesStyle === "shades" ? 0.86 : 0.28,
        roughness: 0.05,
        clearcoat: 1.0,
      })
    );
    const gg = new THREE.Group();
    for (const s of [-1, 1]) {
      const rGeo = new THREE.TorusGeometry(0.112, 0.012, 8, 28);
      regGeo(rGeo);
      const rim = new THREE.Mesh(rGeo, fMat);
      rim.position.set(s * 0.132 * fWidthMul, 0.295, 0.345);
      gg.add(rim);
      const lensGeo = new THREE.CircleGeometry(0.106, 24);
      regGeo(lensGeo);
      const lens = new THREE.Mesh(lensGeo, lMat);
      lens.position.set(s * 0.132 * fWidthMul, 0.295, 0.344);
      gg.add(lens);
    }
    const bridgeGeo = new THREE.BoxGeometry(0.06, 0.012, 0.012);
    regGeo(bridgeGeo);
    const bridge = new THREE.Mesh(bridgeGeo, fMat);
    bridge.position.set(0, 0.305, 0.352);
    gg.add(bridge);
    headGroup.add(gg);
  }

  if (tw.headphones || (op.accessories || []).includes("studio-headphones")) {
    const hpMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#a855f7", roughness: 0.28, clearcoat: 0.7 }));
    const padMat = regMat(new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.55 }));
    const bandGeo = new THREE.TorusGeometry(0.39, 0.032, 10, 32, Math.PI);
    regGeo(bandGeo);
    const band = new THREE.Mesh(bandGeo, hpMat);
    band.position.set(0, 0.36, 0);
    headGroup.add(band);
    for (const s of [-1, 1]) {
      const cupGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.075, 22);
      cupGeo.rotateZ(Math.PI / 2);
      regGeo(cupGeo);
      const cup = new THREE.Mesh(cupGeo, hpMat);
      cup.position.set(s * 0.38, 0.28, 0);
      headGroup.add(cup);
      const pGeo = new THREE.TorusGeometry(0.095, 0.025, 8, 22);
      pGeo.rotateY(Math.PI / 2);
      regGeo(pGeo);
      const pad = new THREE.Mesh(pGeo, padMat);
      pad.position.set(s * 0.35, 0.28, 0);
      headGroup.add(pad);
    }
  }

  if (tw.headband || hp.accessory === "hairband" || (op.accessories || []).includes("silk-hairband")) {
    const hbMat = regMat(new THREE.MeshPhysicalMaterial({ color: "#f9a8d4", roughness: 0.3, clearcoat: 0.5 }));
    const hbGeo = new THREE.TorusGeometry(0.365, 0.028, 10, 32, Math.PI * 1.1);
    regGeo(hbGeo);
    const hb = new THREE.Mesh(hbGeo, hbMat);
    hb.position.set(0, 0.36, 0.05);
    hb.rotation.z = -0.16;
    hb.rotation.x = 0.2;
    headGroup.add(hb);
  }

  if (tw.tiara || hp.accessory === "tiara") {
    const goldMat = regMat(new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.96, roughness: 0.12 }));
    const crownGeo = new THREE.TorusGeometry(0.24, 0.015, 8, 26, Math.PI);
    regGeo(crownGeo);
    const crown = new THREE.Mesh(crownGeo, goldMat);
    crown.position.set(0, 0.62, 0.08);
    crown.rotation.x = 0.38;
    headGroup.add(crown);
    for (let i = -2; i <= 2; i++) {
      const spGeo = new THREE.ConeGeometry(0.022, 0.08 - Math.abs(i) * 0.012, 8);
      regGeo(spGeo);
      const sp = new THREE.Mesh(spGeo, goldMat);
      sp.position.set(i * 0.075, 0.66 - Math.abs(i) * 0.015, 0.14 - Math.abs(i) * 0.02);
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
    const domeGeo = new THREE.SphereGeometry(0.39, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
    regGeo(domeGeo);
    const dome = new THREE.Mesh(domeGeo, hatMat);
    dome.position.set(0, 0.44, -0.02);
    headGroup.add(dome);
    if (hatType === "bucket") {
      const brimGeo = new THREE.CylinderGeometry(0.38, 0.48, 0.08, 32, 1, true);
      regGeo(brimGeo);
      const brim = new THREE.Mesh(brimGeo, hatMat);
      brim.position.set(0, 0.46, -0.01);
      headGroup.add(brim);
    } else if (hatType === "cap") {
      const visorGeo = new THREE.SphereGeometry(0.24, 20, 10);
      visorGeo.scale(1.0, 0.14, 1.15);
      regGeo(visorGeo);
      const visor = new THREE.Mesh(visorGeo, hatMat);
      visor.position.set(0, 0.45, 0.34);
      headGroup.add(visor);
    }
  }

  // Grounding & Height scale
  const hScale = bp.height ? 0.92 + bp.height * 0.12 : 1.0;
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
    mouthOpenMesh,
    tongueMesh,
    teethMesh,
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
 * Animates the stylized 3D rig each frame: breathing, bouncing, waving, dancing,
 * sitting, gentle hair sway, smooth blinks, all 8+ facial expressions, and voice lip-sync!
 */
export function animateStylizedRig(rig: StylizedRig, elapsed: number, isSpeaking: boolean) {
  const phase = elapsed + (rig.role === "buddy" ? 1.4 : 0);
  const breath = Math.sin(phase * 1.9);
  const sway = Math.sin(phase * 1.05);

  // Smooth baseline resets
  rig.bodyRoot.position.y = breath * 0.014;
  rig.bodyRoot.rotation.set(0, 0, 0);
  rig.torsoGroup.rotation.set(breath * 0.018, sway * 0.04, 0);
  rig.headGroup.rotation.set(Math.sin(phase * 1.2) * 0.032, Math.sin(phase * 0.72) * 0.07, sway * 0.035);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.leftShin.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.rightShin.rotation.set(0, 0, 0);

  // Natural flowing hair sway
  rig.hairSwayGroup.rotation.z = sway * 0.055;
  rig.hairSwayGroup.rotation.x = Math.sin(phase * 1.7) * 0.025 + 0.015;

  if (rig.skirtGroup) {
    rig.skirtGroup.rotation.z = -sway * 0.03;
  }

  // Animated Poses (exact cheerful wave from the reference image!)
  const p = rig.pose;
  if (p === "wave") {
    const waveRight = rig.role === "buddy";
    const activeArm = waveRight ? rig.rightArm : rig.leftArm;
    const activeFore = waveRight ? rig.rightForearm : rig.leftForearm;
    const restArm = waveRight ? rig.leftArm : rig.rightArm;
    const restFore = waveRight ? rig.leftForearm : rig.rightForearm;
    const ws = waveRight ? 1 : -1;

    activeArm.rotation.set(-0.22, ws * -0.18, ws * 1.98);
    activeFore.rotation.set(-0.18, 0, ws * (0.62 + Math.sin(phase * 4.8) * 0.24));
    restArm.rotation.set(0.05, 0, -ws * 0.24);
    restFore.rotation.set(-0.12, 0, -ws * 0.05);
    rig.headGroup.rotation.z += ws * -0.055;
  } else if (p === "sitting") {
    rig.bodyRoot.position.y = -0.25 + breath * 0.008;
    rig.leftLeg.rotation.set(-1.38, 0, -0.06);
    rig.leftShin.rotation.set(1.42, 0, 0);
    rig.rightLeg.rotation.set(-1.38, 0, 0.06);
    rig.rightShin.rotation.set(1.42, 0, 0);
    rig.leftArm.rotation.set(-0.35, 0, -0.25);
    rig.rightArm.rotation.set(-0.35, 0, 0.25);
    rig.leftForearm.rotation.set(-0.4, 0, 0.15);
    rig.rightForearm.rotation.set(-0.4, 0, -0.15);
  } else if (p === "dancing") {
    const beat = phase * 5.2;
    rig.bodyRoot.position.y = Math.abs(Math.sin(beat)) * 0.08;
    rig.bodyRoot.rotation.y = Math.sin(beat * 0.5) * 0.24;
    rig.torsoGroup.rotation.z = Math.sin(beat * 0.5) * 0.1;
    rig.leftArm.rotation.set(-0.3 + Math.sin(beat) * 0.55, 0, -1.25 - Math.cos(beat) * 0.4);
    rig.rightArm.rotation.set(-0.3 - Math.sin(beat) * 0.55, 0, 1.25 + Math.cos(beat) * 0.4);
    rig.leftForearm.rotation.set(-0.5, 0, -0.4);
    rig.rightForearm.rotation.set(-0.5, 0, 0.4);
    rig.headGroup.rotation.z = -Math.sin(beat * 0.5) * 0.16;
  } else if (p === "cheer") {
    const hop = Math.abs(Math.sin(phase * 4.4)) * 0.06;
    rig.bodyRoot.position.y = hop;
    rig.leftArm.rotation.set(-0.2, 0, -2.55 + Math.sin(phase * 4.4) * 0.18);
    rig.rightArm.rotation.set(-0.2, 0, 2.55 - Math.sin(phase * 4.4) * 0.18);
    rig.leftForearm.rotation.set(0, 0, -0.2);
    rig.rightForearm.rotation.set(0, 0, 0.2);
  } else if (p === "confident" || p === "runway") {
    rig.torsoGroup.rotation.y = 0.12;
    rig.leftArm.rotation.set(0.1, 0, -0.78);
    rig.leftForearm.rotation.set(-0.55, 0, 1.05);
    rig.rightArm.rotation.set(0.06, 0, 0.25);
    rig.rightForearm.rotation.set(-0.18, 0, 0.08);
    rig.headGroup.rotation.y -= 0.08;
  } else if (p === "thinking") {
    rig.rightArm.rotation.set(-0.95, -0.35, 0.65);
    rig.rightForearm.rotation.set(-1.35, 0, -0.45);
    rig.leftArm.rotation.set(0.05, 0, -0.24);
    rig.leftForearm.rotation.set(-0.2, 0, 0.08);
    rig.headGroup.rotation.z = 0.14;
    rig.headGroup.rotation.x = 0.08;
  } else {
    // standing / relaxed / custom cute idle
    rig.leftArm.rotation.set(0.04, 0, -0.26 + breath * 0.03);
    rig.rightArm.rotation.set(0.04, 0, 0.26 - breath * 0.03);
    rig.leftForearm.rotation.set(-0.12, 0, -0.04);
    rig.rightForearm.rotation.set(-0.12, 0, 0.04);
  }

  // Smooth blink curve (soft close & open!)
  const blinkCycle = phase % 4.2;
  let lidClose = blinkCycle > 4.0 ? Math.sin(((blinkCycle - 4.0) / 0.2) * Math.PI) : 0;

  // All 8 requested expressions + legacy aliases
  const ex = rig.expression;
  let browTilt = 0;
  let browY = 0.422 + rig.browOffset * 0.035;
  let blushBoost = 0.08;
  let showOpen = true;
  let mouthScaleX = 1.0;
  let mouthScaleY = 0.9;
  let lineFlip = false;

  if (ex === "laughing") {
    lidClose = 0.78;
    browY += 0.02;
    blushBoost = 0.34;
    mouthScaleX = 1.24;
    mouthScaleY = 1.28;
  } else if (ex === "shy") {
    blushBoost = 0.56;
    browTilt = 0.16;
    browY += 0.006;
    showOpen = false;
    mouthScaleX = 0.68;
    rig.headGroup.rotation.z += 0.1;
  } else if (ex === "angry") {
    browTilt = -0.34;
    browY -= 0.025;
    showOpen = false;
    lineFlip = true;
    blushBoost = 0.24;
  } else if (ex === "sleepy") {
    lidClose = 0.66;
    browTilt = 0.1;
    browY -= 0.015;
    showOpen = false;
    mouthScaleX = 0.52;
  } else if (ex === "surprised") {
    browY += 0.042;
    mouthScaleX = 0.62;
    mouthScaleY = 1.38;
    lidClose = 0;
  } else if (ex === "excited") {
    browY += 0.028;
    mouthScaleX = 1.22;
    mouthScaleY = 1.18;
    blushBoost = 0.28;
  } else if (ex === "sad") {
    browTilt = 0.28;
    browY -= 0.012;
    showOpen = false;
    lineFlip = true;
    blushBoost = 0.05;
  } else if (ex === "calm" || ex === "caring") {
    showOpen = false;
    blushBoost = 0.16;
    mouthScaleX = 0.85;
  } else if (ex === "playful") {
    browTilt = 0.08;
    rig.headGroup.rotation.z += 0.08;
    blushBoost = 0.26;
    mouthScaleX = 1.08;
  }

  // Eye gaze micro-motion
  const gazeX = rig.eyeGaze === "left" ? -0.14 : rig.eyeGaze === "right" ? 0.14 : Math.sin(phase * 0.6) * 0.04;
  const gazeY = rig.eyeGaze === "up" ? 0.08 : 0;
  rig.leftEye.rotation.y = -0.28 + gazeX;
  rig.rightEye.rotation.y = 0.28 + gazeX;
  rig.leftEye.rotation.x = -gazeY;
  rig.rightEye.rotation.x = -gazeY;

  // Apply eyelid close & eyebrows
  const lidRot = THREE.MathUtils.lerp(-1.15, -0.04, Math.min(1, lidClose));
  rig.leftLid.rotation.x = lidRot;
  rig.rightLid.rotation.x = lidRot;
  rig.leftBrow.position.y = browY;
  rig.rightBrow.position.y = browY;
  rig.leftBrow.rotation.z = browTilt;
  rig.rightBrow.rotation.z = -browTilt;

  // Apply cute rosy blush boost
  for (const bm of rig.blushBoostMats) {
    bm.opacity = blushBoost;
  }

  // Voice lip-sync animates mouth & playful head bob!
  if (isSpeaking) {
    const talkWave = 0.45 + Math.abs(Math.sin(elapsed * 12.2)) * 0.95;
    rig.mouthOpenMesh.visible = true;
    rig.tongueMesh.visible = true;
    rig.teethMesh.visible = true;
    rig.mouthLine.visible = false;
    rig.mouthGroup.scale.set(0.9 + Math.sin(elapsed * 8.4) * 0.16, talkWave, 1);
    rig.headGroup.rotation.x += Math.sin(elapsed * 7.2) * 0.032;
  } else {
    rig.mouthOpenMesh.visible = showOpen;
    rig.tongueMesh.visible = showOpen;
    rig.teethMesh.visible = showOpen;
    rig.mouthLine.visible = !showOpen;
    rig.mouthLine.rotation.z = lineFlip ? Math.PI * 0.14 : Math.PI * 1.14;
    rig.mouthLine.position.y = lineFlip ? -0.014 : 0.016;
    rig.mouthGroup.scale.set(mouthScaleX, mouthScaleY, 1);
  }
}

export function disposeStylizedRig(rig: StylizedRig) {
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
