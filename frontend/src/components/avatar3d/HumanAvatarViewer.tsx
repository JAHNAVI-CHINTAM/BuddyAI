"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CharacterData, FabricType, FaceParams } from "@/lib/types";
import {
  createFaceTexture,
  createGarmentTexture,
  createHairStrandTexture,
  createIrisTexture,
  getFabricMaterialProps,
} from "./procedural-textures";

export type CameraView = "front" | "side" | "back" | "face" | "full";

interface HumanAvatarViewerProps {
  character: CharacterData;
  buddyCharacter?: CharacterData | null;
  cameraView?: CameraView;
  isSpeaking?: boolean;
  heightClass?: string;
  showControls?: boolean;
}

/**
 * Creates a smooth vertex-sculpted human head geometry (64x48) with forehead,
 * eye socket hollows, sculpted cheekbones, softly tapered jawline/chin, and
 * natural nose bridge/tip projection — facing +Z with Canvas UV front centered.
 */
function createSculptedHeadGeometry(face: FaceParams): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.125, 64, 48);
  // Rotate so sphere UV center (u=0.5, originally at +X) faces +Z directly
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const shapeX =
    face.faceShape === "round"
      ? 1.05
      : face.faceShape === "square"
      ? 1.03
      : face.faceShape === "diamond"
      ? 0.96
      : face.faceShape === "heart"
      ? 1.0
      : 0.95;

  const jawPinch = face.faceShape === "heart" ? 0.24 : face.faceShape === "square" ? 0.04 : 0.16;
  const cheekFull = 0.012 + (face.cheeks - 0.5) * 0.012;
  const noseProj = 0.018 + (face.noseSize - 0.5) * 0.012;
  const chinLen = 0.01 + (face.chin - 0.5) * 0.014;

  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // Base human oval cranial proportions
    v.x *= shapeX;
    v.y *= 1.18;
    v.z *= 1.04;

    const nx = v.x / 0.125;
    const ny = v.y / 0.147;
    const nz = v.z / 0.13;

    // Gentle back-of-head cranial volume
    if (nz < 0 && ny > -0.2) {
      v.z -= 0.014 * Math.exp(-((ny - 0.25) ** 2) * 3.0) * (-nz);
    }

    // Taper lower face into realistic oval jawline & chin
    if (ny < 0.05 && nz > -0.25) {
      const t = Math.max(0, Math.min(1, (-ny + 0.05) / 1.05));
      v.x *= 1 - t * jawPinch;
      // Soft chin forward projection
      if (nz > 0.3) {
        const chinSpot = Math.exp(-((nx * 3.2) ** 2) - (((ny + 0.78) * 3.6) ** 2));
        v.y -= chinLen * chinSpot;
        v.z += 0.01 * chinSpot;
      }
      // Subtle mandibular jaw angle softening
      const jawAngle = Math.exp(-(((Math.abs(nx) - 0.65) * 3.2) ** 2) - (((ny + 0.42) * 3.0) ** 2));
      v.x += Math.sign(v.x) * (face.jawline - 0.5) * 0.014 * jawAngle;
    }

    // Front facial features (nz > 0.25)
    if (nz > 0.25) {
      // Soft eye sockets
      const eyeL = Math.exp(-(((nx + 0.36) * 4.6) ** 2) - (((ny - 0.12) * 5.8) ** 2));
      const eyeR = Math.exp(-(((nx - 0.36) * 4.6) ** 2) - (((ny - 0.12) * 5.8) ** 2));
      v.z -= 0.014 * (eyeL + eyeR);

      // Gentle brow ridge above eyes
      const brow = Math.exp(-(((Math.abs(nx) - 0.34) * 3.2) ** 2) - (((ny - 0.28) * 6.5) ** 2));
      v.z += 0.007 * brow;

      // Sculpted soft cheekbones
      const cheekL = Math.exp(-(((nx + 0.48) * 3.5) ** 2) - (((ny + 0.12) * 4.2) ** 2));
      const cheekR = Math.exp(-(((nx - 0.48) * 3.5) ** 2) - (((ny + 0.12) * 4.2) ** 2));
      v.z += cheekFull * (cheekL + cheekR);
      v.x += (cheekR - cheekL) * 0.005;

      // Natural nose bridge & soft tip
      const bridge = Math.exp(-((nx * 9.0) ** 2) - (((ny + 0.02) * 2.8) ** 2));
      const tip = Math.exp(-((nx * 6.8) ** 2) - (((ny + 0.22) * 6.8) ** 2));
      v.z += bridge * noseProj * 0.65 + tip * noseProj;

      // Delicate mouth cushion / philtrum flattening
      const mouthPad = Math.exp(-((nx * 4.2) ** 2) - (((ny + 0.48) * 6.2) ** 2));
      v.z += 0.006 * mouthPad;

      // Slightly flatten temples & side cheeks for studio portrait silhouette
      const temple = Math.exp(-(((Math.abs(nx) - 0.85) * 4.0) ** 2) - (((ny - 0.2) * 2.6) ** 2));
      v.x -= Math.sign(v.x) * 0.005 * temple;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates curved volumetric ribbon hair cards flowing naturally from the
 * crown/part over both shoulders (matches Character Creator 4 layered hair feel).
 */
function buildSideSweptOmbreHair(headGroup: THREE.Group, rootHex: string, tipHex: string, highlightStrength: number) {
  const strandTex = createHairStrandTexture(rootHex, tipHex, highlightStrength);
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: strandTex,
    roughness: 0.34,
    metalness: 0.04,
    sheen: 0.75,
    sheenColor: new THREE.Color("#f8fafc"),
    sheenRoughness: 0.42,
    side: THREE.DoubleSide,
  });

  // Fitted crown base (softly hugs skull top/back)
  const scalp = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  scalp.scale.set(1.01, 1.18, 1.07);
  scalp.position.set(0, 0.022, -0.014);
  headGroup.add(scalp);

  // Back fullness sheet curving past the neck & upper shoulders
  const backCurves: { pts: THREE.Vector3[]; rad: number }[] = [];
  for (let i = 0; i < 13; i++) {
    const t = (i / 12) * 2 - 1; // -1 left .. +1 right
    const x0 = t * 0.088;
    backCurves.push({
      rad: 0.036 + (1 - Math.abs(t)) * 0.01,
      pts: [
        new THREE.Vector3(x0 * 0.8, 0.145, -0.025),
        new THREE.Vector3(x0 * 1.12, 0.08, -0.105),
        new THREE.Vector3(x0 * 1.32, -0.06, -0.13),
        new THREE.Vector3(x0 * 1.48 + Math.sin(t * 2) * 0.018, -0.22, -0.095),
        new THREE.Vector3(x0 * 1.56, -0.34, -0.05),
      ],
    });
  }

  // Sweeping voluminous left-parted front wave + teal ombre tips framing cheeks
  const frontStrands: { pts: THREE.Vector3[]; rad: number }[] = [
    // Deep side-swept crown wave across top forehead
    {
      rad: 0.032,
      pts: [
        new THREE.Vector3(-0.075, 0.142, 0.02),
        new THREE.Vector3(-0.01, 0.172, 0.062),
        new THREE.Vector3(0.085, 0.138, 0.068),
        new THREE.Vector3(0.132, 0.02, 0.048),
        new THREE.Vector3(0.146, -0.14, 0.032),
        new THREE.Vector3(0.165, -0.28, 0.065),
      ],
    },
    {
      rad: 0.026,
      pts: [
        new THREE.Vector3(-0.05, 0.15, 0.045),
        new THREE.Vector3(0.04, 0.162, 0.086),
        new THREE.Vector3(0.118, 0.082, 0.08),
        new THREE.Vector3(0.132, -0.08, 0.068),
        new THREE.Vector3(0.148, -0.26, 0.088),
      ],
    },
    // Soft side tuck framing right cheek
    {
      rad: 0.028,
      pts: [
        new THREE.Vector3(-0.088, 0.128, 0.01),
        new THREE.Vector3(-0.128, 0.03, 0.022),
        new THREE.Vector3(-0.142, -0.11, 0.012),
        new THREE.Vector3(-0.158, -0.27, 0.045),
      ],
    },
    {
      rad: 0.022,
      pts: [
        new THREE.Vector3(-0.092, 0.115, 0.035),
        new THREE.Vector3(-0.116, 0.01, 0.058),
        new THREE.Vector3(-0.124, -0.14, 0.048),
        new THREE.Vector3(-0.135, -0.29, 0.082),
      ],
    },
    // Extra outer wispy teal-tipped layers
    {
      rad: 0.025,
      pts: [
        new THREE.Vector3(0.09, 0.12, -0.01),
        new THREE.Vector3(0.148, 0.02, -0.01),
        new THREE.Vector3(0.17, -0.13, 0.005),
        new THREE.Vector3(0.195, -0.29, 0.04),
      ],
    },
    {
      rad: 0.025,
      pts: [
        new THREE.Vector3(-0.09, 0.12, -0.015),
        new THREE.Vector3(-0.145, 0.01, -0.02),
        new THREE.Vector3(-0.168, -0.15, -0.01),
        new THREE.Vector3(-0.19, -0.3, 0.025),
      ],
    },
  ];

  [...backCurves, ...frontStrands].forEach(({ pts, rad }) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, rad, 10, false);
    // Remap UV V coordinate from 0 (root/top) -> 1 (tip/bottom) so ombre gradient flows cleanly!
    const uv = tubeGeo.attributes.uv as THREE.BufferAttribute;
    const pAttr = tubeGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) {
      const py = pAttr.getY(k);
      const normV = Math.max(0, Math.min(1, (0.17 - py) / 0.49));
      uv.setY(k, 1 - normV);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(tubeGeo, hairMat);
    mesh.scale.z = 0.72;
    mesh.castShadow = true;
    headGroup.add(mesh);
  });
}

function buildCharacterGroup(character: CharacterData) {
  const root = new THREE.Group();
  const face = character.face_params;
  const body = character.body_params;
  const hair = character.hair_params;
  const makeup = character.makeup_params;
  const outfit = character.outfit_params;

  const skinColor = new THREE.Color(face.skinTone);
  // Subsurface-style physically shaded skin (gives soft porcelain/dewy CC4 sheen)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: Math.max(0.38, 0.56 - makeup.highlighter * 0.14),
    metalness: 0.0,
    sheen: 0.45,
    sheenColor: new THREE.Color("#ffd0c4"),
    sheenRoughness: 0.65,
  });

  const faceTex = createFaceTexture(face, makeup);
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: Math.max(0.34, 0.52 - makeup.highlighter * 0.14),
    metalness: 0.0,
    sheen: 0.48,
    sheenColor: new THREE.Color("#ffd2c7"),
    sheenRoughness: 0.6,
  });

  const bodyScale = body.height || 1;
  const buildMul =
    body.build === "curvy"
      ? { s: 0.96, w: 0.88, h: 1.18 }
      : body.build === "broad"
      ? { s: 1.16, w: 1.06, h: 1.04 }
      : body.build === "athletic"
      ? { s: 1.08, w: 0.92, h: 0.98 }
      : body.build === "slim"
      ? { s: 0.92, w: 0.84, h: 0.92 }
      : body.build === "petite"
      ? { s: 0.88, w: 0.84, h: 0.92 }
      : { s: 1.0, w: 0.95, h: 1.02 };

  const shoulderW = (0.175 + (body.shoulderWidth - 0.5) * 0.08) * buildMul.s;
  const waistW = (0.125 + (body.waistWidth - 0.5) * 0.07) * buildMul.w;
  const hipW = (0.165 + (body.hipWidth - 0.5) * 0.09) * buildMul.h;

  const makeGarmentMat = (
    c1: string,
    c2: string | undefined,
    pat: CharacterData["outfit_params"]["topPattern"],
    fab: FabricType = "cotton",
    emb: string = "none"
  ) => {
    const tex = createGarmentTexture(c1, c2 || "#f59e0b", pat || "solid", fab, emb);
    const props = getFabricMaterialProps(fab);
    return new THREE.MeshStandardMaterial({ map: tex, ...props, side: THREE.DoubleSide });
  };

  const hasIndian = Boolean(outfit.indian);
  const hasDress = Boolean(outfit.dress) && !hasIndian;
  const topMat = makeGarmentMat(outfit.topColor || "#f5ebe0", outfit.topSecondary, outfit.topPattern, outfit.topFabric, outfit.embroidery);
  const bottomMat = makeGarmentMat(outfit.bottomColor || "#334155", "#1e293b", outfit.bottomPattern || "solid", "denim");
  const dressMat = makeGarmentMat(outfit.dressColor || "#3b0764", outfit.dressSecondary || "#f59e0b", outfit.dressPattern || "solid", outfit.dressFabric || "silk", outfit.embroidery);
  const indianMat = makeGarmentMat(outfit.indianColor || "#9d174d", outfit.indianSecondary || "#f59e0b", outfit.indianPattern || "embroidered", outfit.indianFabric || "silk", "zardozi");
  const shoeMat = new THREE.MeshStandardMaterial({ color: outfit.footwearColor || "#27272a", roughness: 0.4, metalness: 0.15 });

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.set(1, bodyScale, 1);
  root.add(bodyGroup);

  // --- Legs & Footwear ---
  const legSpread = Math.min(0.115, hipW * 0.56);
  [-1, 1].forEach((side) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * legSpread, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * buildMul.h, 0.052, 0.42, 20), hasDress || hasIndian ? skinMat : bottomMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.4, 20), hasDress || hasIndian ? skinMat : bottomMat);
    shin.position.y = -0.6;
    shin.castShadow = true;
    legGroup.add(shin);

    const isHeel = outfit.footwear?.includes("heel");
    const isBoot = outfit.footwear?.includes("boot");
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.072, isHeel ? 0.045 : 0.058, 0.165), shoeMat);
    foot.position.set(0, -0.82, 0.04);
    foot.castShadow = true;
    legGroup.add(foot);
    if (isBoot) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.18, 16), shoeMat);
      shaft.position.set(0, -0.73, 0);
      legGroup.add(shaft);
    }
    if (outfit.footwear?.includes("sneaker")) {
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.025, 0.178), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.7 }));
      sole.position.set(0, -0.85, 0.04);
      legGroup.add(sole);
    }
    bodyGroup.add(legGroup);
  });

  // --- Pelvis / Hips ---
  const hips = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), hasIndian ? indianMat : hasDress ? dressMat : bottomMat);
  hips.scale.set(hipW, 0.13, hipW * 0.68);
  hips.position.y = 0.9;
  hips.castShadow = true;
  bodyGroup.add(hips);

  // --- Skirt / Dress / Indian Drape ---
  if (hasIndian || hasDress || outfit.bottom?.includes("skirt")) {
    const isLong = hasIndian || outfit.garmentLength === "maxi" || outfit.dress?.includes("gown") || outfit.dress?.includes("maxi") || outfit.bottom?.includes("maxi");
    const isMini = !isLong && (outfit.garmentLength === "mini" || outfit.dress?.includes("mini") || outfit.bottom?.includes("mini"));
    const skirtLen = isLong ? 0.82 : isMini ? 0.3 : 0.56;
    const flare = hasIndian ? hipW * 1.95 : outfit.dress?.includes("gown") ? hipW * 2.1 : hipW * 1.48;
    const skirtMat = hasIndian ? indianMat : hasDress ? dressMat : bottomMat;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(waistW * 1.08, flare, skirtLen, 36, 1, false), skirtMat);
    skirt.position.y = 0.96 - skirtLen / 2;
    skirt.castShadow = true;
    bodyGroup.add(skirt);

    if (hasIndian) {
      const palluMat = makeGarmentMat(outfit.indianSecondary || "#f59e0b", outfit.indianColor || "#9d174d", "embroidered", "silk", "zardozi");
      const pallu = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.95), palluMat);
      pallu.position.set(-0.07, 1.13, 0.115);
      pallu.rotation.set(-0.12, 0.15, -0.45);
      bodyGroup.add(pallu);
    }
  }

  // --- Torso / Shoulders / Clavicles ---
  const activeTorsoMat = hasIndian ? indianMat : hasDress ? dressMat : topMat;
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(shoulderW * 0.82, waistW, 0.28, 24), activeTorsoMat);
  waist.scale.set(1, 1, 0.66);
  waist.position.y = 1.11;
  waist.castShadow = true;
  bodyGroup.add(waist);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), activeTorsoMat);
  chest.scale.set(shoulderW * 0.92, 0.18, shoulderW * 0.6);
  chest.position.y = 1.29;
  chest.castShadow = true;
  bodyGroup.add(chest);

  // Bare collarbone / upper shoulder curve for tank/spaghetti strap tops (like reference!)
  if (outfit.sleeveStyle === "sleeveless" && !hasIndian && !hasDress) {
    const trap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, shoulderW * 0.86, 0.1, 24), skinMat);
    trap.scale.z = 0.56;
    trap.position.y = 1.4;
    bodyGroup.add(trap);

    // Delicate white spaghetti straps
    [-1, 1].forEach((side) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.085), topMat);
      strap.position.set(side * 0.088, 1.385, 0.01);
      bodyGroup.add(strap);
    });
  }

  if (outfit.outerwear) {
    const outMat = new THREE.MeshStandardMaterial({
      color: outfit.outerwearColor || "#27272a",
      roughness: outfit.outerwear.includes("leather") ? 0.3 : 0.72,
      metalness: outfit.outerwear.includes("leather") ? 0.25 : 0.05,
    });
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(shoulderW * 0.56, 0.48, 0.21), outMat);
      lapel.position.set(side * shoulderW * 0.48, 1.17, 0.01);
      lapel.castShadow = true;
      bodyGroup.add(lapel);
    });
  }

  // --- Arms & Hands ---
  const sleeveFactor =
    outfit.sleeveStyle === "sleeveless" ? 0 : outfit.sleeveStyle === "cap" ? 0.35 : outfit.sleeveStyle === "short" ? 0.55 : outfit.sleeveStyle === "elbow" ? 0.75 : 1.0;
  const armPivots: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderW + 0.02), 1.36, 0);
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 16), sleeveFactor >= 0.35 ? activeTorsoMat : skinMat);
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.28, 18), sleeveFactor >= 0.4 ? activeTorsoMat : skinMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.26, 18), sleeveFactor >= 0.9 ? activeTorsoMat : skinMat);
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    shoulder.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 14), skinMat);
    hand.scale.set(0.82, 1.25, 0.55);
    hand.position.y = -0.54;
    shoulder.add(hand);

    if (outfit.accessories?.includes("bangles-stack") || outfit.accessories?.includes("smart-watch")) {
      const bandColor = outfit.accessories.includes("bangles-stack") ? "#f59e0b" : "#cbd5e1";
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.007, 10, 20), new THREE.MeshStandardMaterial({ color: bandColor, metalness: 0.85, roughness: 0.2 }));
      band.position.y = -0.49;
      band.rotation.x = Math.PI / 2;
      shoulder.add(band);
    }
    if (side === 1 && (outfit.accessories?.includes("mini-handbag") || outfit.accessories?.includes("structured-tote"))) {
      const bagColor = outfit.accessories.includes("mini-handbag") ? "#ec4899" : "#7f5539";
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.06), new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.38, metalness: 0.15 }));
      bag.position.set(0.02, -0.66, 0.02);
      shoulder.add(bag);
    }
    bodyGroup.add(shoulder);
    armPivots.push(shoulder);
  });

  // --- Sculpted Neck ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.16, 24), skinMat);
  neck.position.y = 1.465;
  bodyGroup.add(neck);

  if (outfit.accessories?.includes("pearl-necklace") || outfit.accessories?.includes("choker-set")) {
    const isChoker = outfit.accessories.includes("choker-set");
    const neckRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, isChoker ? 0.011 : 0.006, 12, 32),
      new THREE.MeshStandardMaterial({ color: isChoker ? "#f59e0b" : "#f8fafc", metalness: isChoker ? 0.9 : 0.2, roughness: 0.18 })
    );
    neckRing.position.set(0, 1.43, 0.012);
    neckRing.rotation.x = Math.PI / 2 + 0.15;
    bodyGroup.add(neckRing);
  }

  // --- High-Detail Sculpted Head ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0);
  bodyGroup.add(headGroup);

  const skullGeo = createSculptedHeadGeometry(face);
  const skull = new THREE.Mesh(skullGeo, faceMat);
  skull.castShadow = true;
  headGroup.add(skull);

  // Subtle Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 14), skinMat);
    ear.scale.set(0.45, 1.2, 0.72);
    ear.position.set(side * 0.118, -0.008, -0.015);
    headGroup.add(ear);

    if (outfit.accessories?.includes("hoop-earrings") || outfit.accessories?.includes("jhumka-earrings")) {
      const gold = new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.18 });
      const earJewel = outfit.accessories.includes("jhumka-earrings")
        ? new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.032, 14), gold)
        : new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 18), gold);
      earJewel.position.set(side * 0.122, -0.042, -0.01);
      headGroup.add(earJewel);
    }
  });

  // Soft sculpted nostril wings (subtle realism instead of sharp cone!)
  [-1, 1].forEach((side) => {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), skinMat);
    ala.scale.set(1.1, 0.75, 0.9);
    ala.position.set(side * 0.0125, -0.029, 0.13);
    headGroup.add(ala);
  });

  // --- Photorealistic Layered Eyes (Iris Fiber Texture + Clearcoat Cornea + Dual Catchlights) ---
  const eyeScale = 0.88 + face.eyeSize * 0.34;
  const scleraMat = new THREE.MeshStandardMaterial({ color: "#f6f5f3", roughness: 0.14 });
  const irisTex = createIrisTexture(face.eyeColor);
  const irisMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const catchMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const browMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hair.color).lerp(new THREE.Color("#4a3a30"), 0.55),
    roughness: 0.88,
  });

  const eyelids: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.044, 0.02, 0.104);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0205 * eyeScale, 22, 16), scleraMat);
    sclera.scale.set(1.22, face.eyeShape === "round" ? 1.02 : 0.78, 0.58);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0128 * eyeScale, 28), irisMat);
    iris.position.set(0, 0, 0.0122);
    eyeGroup.add(iris);

    // Primary & secondary studio softbox catchlights
    const c1 = new THREE.Mesh(new THREE.CircleGeometry(0.0026, 12), catchMat);
    c1.position.set(0.004, 0.0045, 0.0132);
    eyeGroup.add(c1);
    const c2 = new THREE.Mesh(new THREE.CircleGeometry(0.0014, 10), catchMat);
    c2.position.set(-0.0038, -0.0035, 0.0132);
    eyeGroup.add(c2);

    // Soft upper lashline
    const lashLine = new THREE.Mesh(
      new THREE.TorusGeometry(0.0205 * eyeScale, 0.0018 + makeup.eyeliner * 0.0022, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#1c1512", roughness: 0.65 })
    );
    lashLine.position.set(0, 0.001, 0.009);
    lashLine.rotation.z = side * -0.04;
    eyeGroup.add(lashLine);

    // Subtle lower lashline shadow
    const lowerLine = new THREE.Mesh(
      new THREE.TorusGeometry(0.0195 * eyeScale, 0.0009, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#6b5046", roughness: 0.85 })
    );
    lowerLine.position.set(0, -0.001, 0.0085);
    lowerLine.rotation.z = Math.PI;
    eyeGroup.add(lowerLine);

    // Blinking upper eyelid
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0222 * eyeScale, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      skinMat
    );
    lid.scale.set(1.25, 0.82, 0.66);
    lid.rotation.x = -0.88; // naturally open almond lid
    eyeGroup.add(lid);
    eyelids.push(lid);

    headGroup.add(eyeGroup);

    // Soft natural feathered brow curve
    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.041, face.eyebrowStyle === "bold" ? 0.0075 : 0.0046, 0.006),
      browMat
    );
    brow.position.set(side * 0.045, 0.052, 0.111);
    brow.rotation.z = side * (face.eyebrowStyle === "arched" ? -0.14 : face.eyebrowStyle === "straight" ? -0.02 : -0.07);
    headGroup.add(brow);
  });

  // Glasses / Sunglasses
  if (outfit.accessories?.includes("wire-spectacles") || outfit.accessories?.includes("aviator-shades")) {
    const isShades = outfit.accessories.includes("aviator-shades");
    const frameMat = new THREE.MeshStandardMaterial({ color: isShades ? "#18181b" : "#d4af37", metalness: 0.85, roughness: 0.2 });
    const lensMat = new THREE.MeshStandardMaterial({ color: isShades ? "#0f172a" : "#e0f2fe", transparent: true, opacity: isShades ? 0.78 : 0.2, roughness: 0.08, metalness: 0.5 });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0028, 10, 24), frameMat);
      rim.position.set(side * 0.044, 0.02, 0.128);
      headGroup.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.027, 22), lensMat);
      lens.position.set(side * 0.044, 0.02, 0.128);
      headGroup.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0028, 0.0028), frameMat);
    bridge.position.set(0, 0.024, 0.129);
    headGroup.add(bridge);
  }

  // --- Soft Natural Sculpted Lips with Satin Gloss ---
  const lipColor = new THREE.Color(makeup.lipstickColor).lerp(skinColor, 1 - makeup.lipstickOpacity * 0.85);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: lipColor,
    roughness: Math.max(0.18, 0.5 - makeup.lipGloss * 0.28),
    clearcoat: makeup.lipGloss * 0.85,
    clearcoatRoughness: 0.2,
  });
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.068, 0.114);
  const lipScale = 0.88 + face.lipFullness * 0.34;
  // Cupid's bow upper lip (two softly joined arcs)
  [-1, 1].forEach((side) => {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.0125 * lipScale, 14, 12), lipMat);
    lobe.scale.set(1.25, 0.52, 0.55);
    lobe.position.set(side * 0.0085, 0.0038, 0);
    lobe.rotation.z = side * -0.14;
    mouthGroup.add(lobe);
  });
  // Full soft lower lip
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.019 * lipScale, 18, 14), lipMat);
  lowerLip.scale.set(1.28, 0.44, 0.52);
  lowerLip.position.set(0, -0.0048, -0.001);
  mouthGroup.add(lowerLip);
  // Subtle lip parting crease
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0018, 0.006), new THREE.MeshBasicMaterial({ color: "#5e2a2c" }));
  seam.position.set(0, -0.0005, 0.006);
  mouthGroup.add(seam);
  headGroup.add(mouthGroup);

  // --- Hair Systems (including CC4-inspired Volumetric Side-Swept Ombre!) ---
  if (hair.style === "side_swept_ombre" || hair.style === "wavy_long" || hair.style === "layered") {
    buildSideSweptOmbreHair(headGroup, hair.color, hair.highlightColor, hair.highlightStrength);
  } else {
    const strandTex = createHairStrandTexture(hair.color, hair.highlightColor, hair.highlightStrength);
    const hairMat = new THREE.MeshPhysicalMaterial({
      map: strandTex,
      roughness: 0.36,
      sheen: 0.65,
      sheenColor: new THREE.Color("#f8fafc"),
      side: THREE.DoubleSide,
    });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    cap.scale.set(1.01, 1.18, 1.07);
    cap.position.set(0, 0.02, -0.012);
    headGroup.add(cap);

    if (["straight_long", "bangs_medium"].includes(hair.style)) {
      const len = hair.style === "bangs_medium" ? 0.26 : 0.42;
      const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.145, len, 24), hairMat);
      backHair.position.set(0, -len / 2 + 0.03, -0.068);
      backHair.scale.z = 0.62;
      headGroup.add(backHair);
    } else if (hair.style === "curly_voluminous" || hair.style === "coily_crown") {
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(hair.style === "coily_crown" ? 0.062 : 0.052, 14, 12), hairMat);
        puff.position.set(Math.cos(angle) * 0.115, 0.05 + Math.sin(angle * 2) * 0.04, Math.sin(angle) * 0.085 - 0.025);
        headGroup.add(puff);
      }
    } else if (hair.style === "bun_sleek") {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 16), hairMat);
      bun.position.set(0, 0.155, -0.065);
      headGroup.add(bun);
    } else if (hair.style === "ponytail") {
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.022, 0.32, 14), hairMat);
      tail.position.set(0, -0.04, -0.155);
      tail.rotation.x = 0.25;
      headGroup.add(tail);
    } else if (hair.style === "braids") {
      [-1, 1].forEach((side) => {
        for (let seg = 0; seg < 6; seg++) {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.026 - seg * 0.002, 10, 10), hairMat);
          bead.position.set(side * 0.115, -0.01 - seg * 0.048, 0.02 - seg * 0.01);
          headGroup.add(bead);
        }
      });
    } else if (hair.style === "bob_short") {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.142, 0.19, 24), hairMat);
      bob.position.set(0, -0.05, -0.04);
      bob.scale.z = 0.85;
      headGroup.add(bob);
    }
  }

  // Hair Accessories / Headphones / Bucket Hat
  if (hair.accessory === "hairband" || outfit.accessories?.includes("silk-hairband")) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.012, 10, 28, Math.PI), new THREE.MeshStandardMaterial({ color: "#f9a8d4", roughness: 0.35 }));
    band.position.set(0, 0.055, 0.02);
    headGroup.add(band);
  }
  if (hair.accessory === "tiara") {
    const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.008, 10, 28, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.95, roughness: 0.15 }));
    tiara.position.set(0, 0.11, 0.03);
    tiara.rotation.set(0.35, 0, Math.PI * 0.1);
    headGroup.add(tiara);
  }
  if (outfit.accessories?.includes("studio-headphones")) {
    const hpMat = new THREE.MeshStandardMaterial({ color: "#6366f1", roughness: 0.3, metalness: 0.45 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.012, 12, 30, Math.PI), hpMat);
    arc.position.set(0, 0.03, 0);
    headGroup.add(arc);
    [-1, 1].forEach((side) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.032, 20), hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.142, 0.015, 0);
      headGroup.add(cup);
    });
  }
  if (outfit.accessories?.includes("bucket-hat")) {
    const hatMat = new THREE.MeshStandardMaterial({ color: "#27272a", roughness: 0.82 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.11, 24), hatMat);
    crown.position.set(0, 0.115, 0);
    headGroup.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.21, 0.04, 24, 1, true), hatMat);
    brim.position.set(0, 0.072, 0);
    headGroup.add(brim);
  }

  return { root, bodyGroup, headGroup, armPivots, mouthGroup, eyelids };
}

export function HumanAvatarViewer({
  character,
  buddyCharacter = null,
  cameraView = "full",
  isSpeaking = false,
  heightClass = "h-[460px] sm:h-[540px]",
  showControls = false,
}: HumanAvatarViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<CameraView>(cameraView);
  const [glbError, setGlbError] = useState<string | null>(null);
  const cameraTargetPos = useRef(new THREE.Vector3(0, 1.38, buddyCharacter ? 3.55 : 2.85));
  const controlsTarget = useRef(new THREE.Vector3(0, 1.02, 0));
  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;

  useEffect(() => {
    setView(cameraView);
  }, [cameraView]);

  useEffect(() => {
    const zBase = buddyCharacter ? 3.45 : 2.85;
    switch (view) {
      case "front":
        cameraTargetPos.current.set(0, 1.25, zBase);
        controlsTarget.current.set(0, 1.02, 0);
        break;
      case "side":
        cameraTargetPos.current.set(zBase * 0.9, 1.25, 0.2);
        controlsTarget.current.set(0, 1.02, 0);
        break;
      case "back":
        cameraTargetPos.current.set(0, 1.25, -zBase);
        controlsTarget.current.set(0, 1.02, 0);
        break;
      case "face":
        cameraTargetPos.current.set(0, 1.63, 0.84);
        controlsTarget.current.set(0, 1.59, 0);
        break;
      default:
        cameraTargetPos.current.set(0.16, 1.28, zBase);
        controlsTarget.current.set(0, 1.0, 0);
        break;
    }
  }, [view, buddyCharacter]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setGlbError(null);

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.copy(cameraTargetPos.current);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.62;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.copy(controlsTarget.current);

    // Character Creator 4 inspired studio portrait lighting
    scene.add(new THREE.HemisphereLight(0xf6f4ff, 0x26282e, 0.9));

    const keyLight = new THREE.DirectionalLight(0xfff5ee, 2.25);
    keyLight.position.set(1.6, 3.0, 3.2);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdceeff, 0.95);
    fillLight.position.set(-2.6, 2.0, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x9bd7d4, 1.35);
    rimLight.position.set(-0.6, 2.6, -3.0);
    scene.add(rimLight);

    // Subtle dark charcoal studio pedestal
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(buddyCharacter ? 1.15 : 0.78, buddyCharacter ? 1.22 : 0.84, 0.06, 64),
      new THREE.MeshStandardMaterial({ color: 0x202227, roughness: 0.4, metalness: 0.35, transparent: true, opacity: 0.6 })
    );
    stage.position.y = -0.03;
    stage.receiveShadow = true;
    scene.add(stage);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(buddyCharacter ? 1.16 : 0.79, 0.008, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x5cb3b0, transparent: true, opacity: 0.6 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.004;
    scene.add(ring);

    const rigs: ReturnType<typeof buildCharacterGroup>[] = [];
    const morphMeshes: THREE.Mesh[] = [];

    if (character.external_glb_url) {
      const loader = new GLTFLoader();
      loader.load(
        character.external_glb_url,
        (gltf) => {
          const model = gltf.scene;
          // Auto-center & scale any CC4 / Blender / Ready Player Me / Avaturn .glb to 1.75m tall!
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const scale = 1.75 / Math.max(0.01, size.y);
          model.scale.setScalar(scale);
          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= scaledBox.min.y;

          model.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
                morphMeshes.push(mesh);
              }
            }
          });
          scene.add(model);
        },
        undefined,
        () => {
          setGlbError("Could not load .glb URL — showing built-in studio avatar instead.");
          const fallback = buildCharacterGroup(character);
          scene.add(fallback.root);
          rigs.push(fallback);
        }
      );
    } else {
      const mainRig = buildCharacterGroup(character);
      if (buddyCharacter) {
        mainRig.root.position.x = -0.46;
        mainRig.root.rotation.y = 0.16;
      }
      scene.add(mainRig.root);
      rigs.push(mainRig);
    }

    if (buddyCharacter) {
      const buddyRig = buildCharacterGroup(buddyCharacter);
      buddyRig.root.position.x = 0.46;
      buddyRig.root.rotation.y = -0.16;
      scene.add(buddyRig.root);
      rigs.push(buddyRig);
    }

    let isUserDragging = false;
    controls.addEventListener("start", () => { isUserDragging = true; });
    controls.addEventListener("end", () => { isUserDragging = false; });

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!isUserDragging && camera.position.distanceTo(cameraTargetPos.current) > 0.01) {
        camera.position.lerp(cameraTargetPos.current, 0.06);
        controls.target.lerp(controlsTarget.current, 0.06);
      }

      // Animate CC4 / ARKit / Ready Player Me .glb morph targets (lip-sync & blinking!)
      if (morphMeshes.length > 0) {
        const blink = t % 4.1 > 3.98 ? 1 : 0;
        const talk = isSpeakingRef.current ? Math.abs(Math.sin(t * 14)) * 0.72 : 0;
        morphMeshes.forEach((mesh) => {
          const dict = mesh.morphTargetDictionary!;
          const inf = mesh.morphTargetInfluences!;
          ["mouthOpen", "jawOpen", "viseme_aa", "V_Open"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = talk;
          });
          ["eyeBlinkLeft", "eyeBlinkRight", "Eye_Blink_L", "Eye_Blink_R"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = blink;
          });
        });
      }

      rigs.forEach((rig, idx) => {
        const activeChar = idx === 1 && buddyCharacter ? buddyCharacter : character;
        const phase = t + idx * 1.4;

        rig.bodyGroup.position.y = Math.sin(phase * 1.6) * 0.006;
        rig.headGroup.rotation.y = Math.sin(phase * 0.65) * 0.06;
        rig.headGroup.rotation.x = Math.sin(phase * 0.85) * 0.02;

        const [leftArm, rightArm] = rig.armPivots;
        if (activeChar.pose === "wave") {
          leftArm.rotation.z = 0.14;
          rightArm.rotation.z = -2.45 + Math.sin(phase * 4.2) * 0.22;
        } else if (activeChar.pose === "confident") {
          leftArm.rotation.z = 0.42;
          rightArm.rotation.z = -0.42;
        } else if (activeChar.pose === "thinking") {
          leftArm.rotation.z = 0.12;
          rightArm.rotation.x = -1.1;
          rightArm.rotation.z = -0.25;
        } else if (activeChar.pose === "cheer") {
          leftArm.rotation.z = 2.6 + Math.sin(phase * 5) * 0.15;
          rightArm.rotation.z = -2.6 - Math.sin(phase * 5) * 0.15;
        } else if (activeChar.pose === "runway") {
          leftArm.rotation.z = 0.22;
          rightArm.rotation.z = -0.3;
          rig.root.rotation.y = Math.sin(phase * 0.5) * 0.35;
        } else {
          leftArm.rotation.z = 0.12 + Math.sin(phase * 1.1) * 0.02;
          rightArm.rotation.z = -0.12 - Math.sin(phase * 1.1) * 0.02;
        }

        const blinkCycle = phase % 4.2;
        const lidAngle = blinkCycle > 4.02 ? 0.16 : -0.88;
        rig.eyelids.forEach((lid) => {
          lid.rotation.x = lidAngle;
        });

        if (isSpeakingRef.current && (idx === 0 || buddyCharacter)) {
          rig.mouthGroup.scale.y = 1.0 + Math.abs(Math.sin(t * 15)) * 1.1;
          rig.headGroup.rotation.x += Math.sin(t * 6) * 0.025;
        } else {
          rig.mouthGroup.scale.y = 1.0;
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [character, buddyCharacter]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-white/10 shadow-2xl`}
      style={{
        background: "radial-gradient(circle at 50% 38%, #474a50 0%, #2a2c31 52%, #191b1f 100%)",
      }}
    >
      <div ref={containerRef} className="relative h-full w-full cursor-grab active:cursor-grabbing" />

      {glbError && (
        <div className="absolute top-3 left-3 max-w-xs rounded-xl bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 text-[11px] text-amber-200 backdrop-blur-md">
          {glbError}
        </div>
      )}

      {showControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-md p-1">
          {(["front", "side", "back", "face", "full"] as CameraView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition ${
                view === v ? "bg-teal-500 text-white" : "text-white/75 hover:text-white"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-medium text-white/80 backdrop-blur-md">
        Drag to rotate • Scroll to zoom
      </div>
    </div>
  );
}
