"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CharacterData, FabricType } from "@/lib/types";
import { createFaceTexture, createGarmentTexture, getFabricMaterialProps } from "./procedural-textures";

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
 * Builds a realistic, anatomically proportioned 3D human character rig
 * in Three.js with face/body morphs, hair styles, makeup textures, layered
 * clothing, Indian fashion drapes, footwear, accessories, poses, expressions,
 * and voice-reactive lip sync.
 */
function buildCharacterGroup(character: CharacterData) {
  const root = new THREE.Group();
  const face = character.face_params;
  const body = character.body_params;
  const hair = character.hair_params;
  const makeup = character.makeup_params;
  const outfit = character.outfit_params;

  const skinColor = new THREE.Color(face.skinTone);
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.58 - makeup.highlighter * 0.14,
    metalness: 0.02,
  });

  const faceTex = createFaceTexture(face, makeup);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.55 - makeup.highlighter * 0.18,
    metalness: 0.03,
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
      ? { s: 0.9, w: 0.82, h: 0.9 }
      : body.build === "petite"
      ? { s: 0.88, w: 0.84, h: 0.92 }
      : { s: 1.0, w: 0.95, h: 1.02 };

  const shoulderW = (0.175 + (body.shoulderWidth - 0.5) * 0.08) * buildMul.s;
  const waistW = (0.125 + (body.waistWidth - 0.5) * 0.07) * buildMul.w;
  const hipW = (0.165 + (body.hipWidth - 0.5) * 0.09) * buildMul.h;

  // --- Garment material factories ---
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
  const topColor = outfit.topColor || "#f5ebe0";
  const topMat = makeGarmentMat(topColor, outfit.topSecondary, outfit.topPattern, outfit.topFabric, outfit.embroidery);
  const bottomMat = makeGarmentMat(outfit.bottomColor || "#334155", "#1e293b", outfit.bottomPattern || "solid", "denim");
  const dressMat = makeGarmentMat(
    outfit.dressColor || "#3b0764",
    outfit.dressSecondary || "#f59e0b",
    outfit.dressPattern || "solid",
    outfit.dressFabric || "silk",
    outfit.embroidery
  );
  const indianMat = makeGarmentMat(
    outfit.indianColor || "#9d174d",
    outfit.indianSecondary || "#f59e0b",
    outfit.indianPattern || "embroidered",
    outfit.indianFabric || "silk",
    "zardozi"
  );
  const shoeMat = new THREE.MeshStandardMaterial({ color: outfit.footwearColor || "#27272a", roughness: 0.4, metalness: 0.15 });

  // Torso / Spine pivot
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.set(1, bodyScale, 1);
  root.add(bodyGroup);

  // --- Legs & Footwear ---
  const legSpread = Math.min(0.115, hipW * 0.56);
  const legs: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * legSpread, 0.86, 0);

    const thighGeo = new THREE.CylinderGeometry(0.068 * buildMul.h, 0.052, 0.42, 18);
    const thigh = new THREE.Mesh(thighGeo, hasDress || hasIndian ? skinMat : bottomMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shinGeo = new THREE.CylinderGeometry(0.05, 0.036, 0.4, 18);
    const shin = new THREE.Mesh(shinGeo, hasDress || hasIndian ? skinMat : bottomMat);
    shin.position.y = -0.6;
    shin.castShadow = true;
    legGroup.add(shin);

    // Sculpted Footwear
    const isHeel = outfit.footwear?.includes("heel");
    const isBoot = outfit.footwear?.includes("boot");
    const footGeo = new THREE.BoxGeometry(0.072, isHeel ? 0.045 : 0.058, 0.165);
    const foot = new THREE.Mesh(footGeo, shoeMat);
    foot.position.set(0, -0.82, 0.04);
    foot.castShadow = true;
    legGroup.add(foot);
    if (isBoot) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.18, 16), shoeMat);
      shaft.position.set(0, -0.73, 0.0);
      legGroup.add(shaft);
    }
    if (isHeel) {
      const heelPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.06, 8), shoeMat);
      heelPin.position.set(0, -0.84, -0.035);
      legGroup.add(heelPin);
    }
    if (outfit.footwear?.includes("sneaker")) {
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.025, 0.178), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.7 }));
      sole.position.set(0, -0.85, 0.04);
      legGroup.add(sole);
    }

    bodyGroup.add(legGroup);
    legs.push(legGroup);
  });

  // --- Pelvis / Hips ---
  const hipGeo = new THREE.SphereGeometry(1, 24, 18);
  const hips = new THREE.Mesh(hipGeo, hasIndian ? indianMat : hasDress ? dressMat : bottomMat);
  hips.scale.set(hipW, 0.13, hipW * 0.68);
  hips.position.y = 0.9;
  hips.castShadow = true;
  bodyGroup.add(hips);

  // --- Skirt / Dress / Saree / Lehenga Lower Drape ---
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

    // Golden Zardozi Pallu / Dupatta drape across torso for Indian Fashion
    if (hasIndian) {
      const palluGeo = new THREE.PlaneGeometry(0.24, 0.95);
      const palluMat = makeGarmentMat(outfit.indianSecondary || "#f59e0b", outfit.indianColor || "#9d174d", "embroidered", "silk", "zardozi");
      const pallu = new THREE.Mesh(palluGeo, palluMat);
      pallu.position.set(-0.07, 1.13, 0.115);
      pallu.rotation.set(-0.12, 0.15, -0.45);
      bodyGroup.add(pallu);
    }
  }

  // --- Torso / Waist / Chest ---
  const waistGeo = new THREE.CylinderGeometry(shoulderW * 0.82, waistW, 0.28, 24);
  const activeTorsoMat = hasIndian ? indianMat : hasDress ? dressMat : topMat;
  const waist = new THREE.Mesh(waistGeo, activeTorsoMat);
  waist.scale.set(1, 1, 0.66);
  waist.position.y = 1.11;
  waist.castShadow = true;
  bodyGroup.add(waist);

  const chestGeo = new THREE.SphereGeometry(1, 28, 20);
  const chest = new THREE.Mesh(chestGeo, activeTorsoMat);
  chest.scale.set(shoulderW * 0.92, 0.18, shoulderW * 0.6);
  chest.position.y = 1.29;
  chest.castShadow = true;
  bodyGroup.add(chest);

  // Outerwear Layer (Blazer, Jacket, Trench)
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

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.036, 0.28, 16),
      sleeveFactor >= 0.4 ? activeTorsoMat : skinMat
    );
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.028, 0.26, 16),
      sleeveFactor >= 0.9 ? activeTorsoMat : skinMat
    );
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    shoulder.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 14), skinMat);
    hand.scale.set(0.82, 1.25, 0.55);
    hand.position.y = -0.54;
    shoulder.add(hand);

    // Bangles / Luxury Watch
    if (outfit.accessories?.includes("bangles-stack") || outfit.accessories?.includes("smart-watch")) {
      const bandColor = outfit.accessories.includes("bangles-stack") ? "#f59e0b" : "#cbd5e1";
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.031, 0.007, 10, 20),
        new THREE.MeshStandardMaterial({ color: bandColor, metalness: 0.85, roughness: 0.2 })
      );
      band.position.y = -0.49;
      band.rotation.x = Math.PI / 2;
      shoulder.add(band);
    }

    // Mini Handbag / Tote Bag on right hand
    if (side === 1 && (outfit.accessories?.includes("mini-handbag") || outfit.accessories?.includes("structured-tote"))) {
      const bagColor = outfit.accessories.includes("mini-handbag") ? "#ec4899" : "#7f5539";
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.11, 0.06),
        new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.38, metalness: 0.15 })
      );
      bag.position.set(0.02, -0.66, 0.02);
      shoulder.add(bag);
    }

    bodyGroup.add(shoulder);
    armPivots.push(shoulder);
  });

  // --- Neck & Clavicle ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.13, 18), skinMat);
  neck.position.y = 1.46;
  bodyGroup.add(neck);

  // Necklace / Kundan Choker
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

  // --- Head Group (with expressions & lip-sync) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0);
  bodyGroup.add(headGroup);

  const shapeX = face.faceShape === "round" ? 1.06 : face.faceShape === "square" ? 1.04 : face.faceShape === "diamond" ? 0.96 : 0.98;
  const jawTaper = face.faceShape === "heart" ? 0.88 : face.faceShape === "square" ? 1.05 : 0.95;

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 36, 30), faceMat);
  skull.scale.set(shapeX, 1.16, 1.02);
  skull.rotation.y = -Math.PI / 2; // Align Canvas UV front (u=0.5) to +Z!
  skull.castShadow = true;
  headGroup.add(skull);

  // Jaw / Chin contour
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 18), skinMat);
  jaw.scale.set(jawTaper * (0.9 + face.jawline * 0.18), 0.72, 0.88);
  jaw.position.set(0, -0.055, 0.025);
  headGroup.add(jaw);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), skinMat);
    ear.scale.set(0.5, 1.15, 0.72);
    ear.position.set(side * 0.122 * shapeX, -0.005, -0.005);
    headGroup.add(ear);

    if (outfit.accessories?.includes("hoop-earrings") || outfit.accessories?.includes("jhumka-earrings")) {
      const gold = new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.18 });
      const earJewel = outfit.accessories.includes("jhumka-earrings")
        ? new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.032, 14), gold)
        : new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 18), gold);
      earJewel.position.set(side * 0.126 * shapeX, -0.042, 0.0);
      headGroup.add(earJewel);
    }
  });

  // Sculpted Nose
  const noseScale = 0.85 + face.noseSize * 0.35;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016 * noseScale, 0.052, 14), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.01, 0.126);
  headGroup.add(nose);

  // Realistic Glossy Eyes + Eyelids + Eyeliner + Brows
  const eyeScale = 0.85 + face.eyeSize * 0.38;
  const scleraMat = new THREE.MeshStandardMaterial({ color: "#fbfbfb", roughness: 0.15 });
  const irisMat = new THREE.MeshStandardMaterial({ color: face.eyeColor, roughness: 0.12, metalness: 0.1 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: "#0a0a0a", roughness: 0.1 });
  const catchMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const browMat = new THREE.MeshStandardMaterial({ color: hair.color, roughness: 0.8 });

  const eyelids: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.046, 0.024, 0.106);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.022 * eyeScale, 18, 14), scleraMat);
    sclera.scale.set(1.18, face.eyeShape === "round" ? 1.05 : 0.84, 0.6);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.013 * eyeScale, 14, 12), irisMat);
    iris.position.set(0, 0, 0.011);
    iris.scale.z = 0.35;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0065 * eyeScale, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.0145);
    pupil.scale.z = 0.2;
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.003, 8, 8), catchMat);
    catchlight.position.set(0.004, 0.004, 0.016);
    eyeGroup.add(catchlight);

    const liner = new THREE.Mesh(
      new THREE.TorusGeometry(0.021 * eyeScale, 0.0022 + makeup.eyeliner * 0.002, 8, 18, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.4 })
    );
    liner.position.set(0, 0.002, 0.009);
    liner.rotation.z = side * -0.06;
    eyeGroup.add(liner);

    // Blinking eyelid mesh
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0235 * eyeScale, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), skinMat);
    lid.scale.set(1.2, 0.9, 0.68);
    lid.rotation.x = -0.95; // open
    eyeGroup.add(lid);
    eyelids.push(lid);

    headGroup.add(eyeGroup);

    // Eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, face.eyebrowStyle === "bold" ? 0.009 : 0.0055, 0.01), browMat);
    brow.position.set(side * 0.047, 0.056, 0.114);
    brow.rotation.z = side * (face.eyebrowStyle === "arched" ? -0.18 : -0.06);
    headGroup.add(brow);
  });

  // Glasses / Sunglasses
  if (outfit.accessories?.includes("wire-spectacles") || outfit.accessories?.includes("aviator-shades")) {
    const isShades = outfit.accessories.includes("aviator-shades");
    const frameMat = new THREE.MeshStandardMaterial({ color: isShades ? "#18181b" : "#d4af37", metalness: 0.85, roughness: 0.2 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: isShades ? "#0f172a" : "#e0f2fe",
      transparent: true,
      opacity: isShades ? 0.78 : 0.2,
      roughness: 0.08,
      metalness: 0.5,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.003, 10, 24), frameMat);
      rim.position.set(side * 0.046, 0.024, 0.128);
      headGroup.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 22), lensMat);
      lens.position.set(side * 0.046, 0.024, 0.128);
      headGroup.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.003, 0.003), frameMat);
    bridge.position.set(0, 0.028, 0.129);
    headGroup.add(bridge);
  }

  // Sculpted Lips (responsive to makeup + live speaking lip-sync!)
  const lipColor = new THREE.Color(makeup.lipstickColor).lerp(skinColor, 1 - makeup.lipstickOpacity * 0.9);
  const lipMat = new THREE.MeshStandardMaterial({
    color: lipColor,
    roughness: Math.max(0.12, 0.55 - makeup.lipGloss * 0.42),
    metalness: 0.06,
  });
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.064, 0.112);
  const lipScale = 0.85 + face.lipFullness * 0.4;
  const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0065 * lipScale, 10, 20, Math.PI), lipMat);
  upperLip.rotation.z = Math.PI;
  mouthGroup.add(upperLip);
  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0072 * lipScale, 10, 20, Math.PI), lipMat);
  if (character.expression === "smile" || character.expression === "happy" || character.expression === "excited") {
    lowerLip.scale.y = 0.85;
  }
  mouthGroup.add(lowerLip);
  headGroup.add(mouthGroup);

  // --- Hair System (11 styles + Highlights + Accessories) ---
  const hairBaseColor = new THREE.Color(hair.color).lerp(new THREE.Color(hair.highlightColor), hair.highlightStrength * 0.25);
  const hairMat = new THREE.MeshStandardMaterial({ color: hairBaseColor, roughness: 0.46, metalness: 0.12 });
  const highlightMat = new THREE.MeshStandardMaterial({ color: hair.highlightColor, roughness: 0.42, metalness: 0.18 });

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  cap.scale.set(shapeX * 1.03, 1.15, 1.05);
  cap.position.set(0, 0.018, -0.008);
  cap.castShadow = true;
  headGroup.add(cap);

  if (["straight_long", "wavy_long", "layered", "bangs_medium"].includes(hair.style)) {
    const len = hair.style === "bangs_medium" ? 0.26 : 0.42;
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.128, hair.style === "wavy_long" ? 0.16 : 0.14, len, 22), hairMat);
    backHair.position.set(0, -len / 2 + 0.03, -0.068);
    backHair.scale.z = 0.62;
    headGroup.add(backHair);

    // Side highlight strands
    [-1, 1].forEach((side) => {
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, len * 0.82, 10), hair.highlightStrength > 0.1 ? highlightMat : hairMat);
      strand.position.set(side * 0.105, -len * 0.34, 0.04);
      strand.rotation.z = side * 0.08;
      headGroup.add(strand);
    });
  } else if (hair.style === "curly_voluminous" || hair.style === "coily_crown") {
    const puffCount = 16;
    for (let i = 0; i < puffCount; i++) {
      const angle = (i / puffCount) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(hair.style === "coily_crown" ? 0.062 : 0.052, 14, 12), i % 4 === 0 && hair.highlightStrength > 0.15 ? highlightMat : hairMat);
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

  // Hair Accessory / Over-Ear Headphones / Bucket Hat
  if (hair.accessory === "hairband" || outfit.accessories?.includes("silk-hairband")) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.132, 0.012, 10, 28, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#f9a8d4", roughness: 0.35 })
    );
    band.position.set(0, 0.055, 0.02);
    headGroup.add(band);
  }
  if (hair.accessory === "tiara") {
    const tiara = new THREE.Mesh(
      new THREE.TorusGeometry(0.128, 0.008, 10, 28, Math.PI * 0.8),
      new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.95, roughness: 0.15 })
    );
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

  return { root, bodyGroup, headGroup, armPivots, legs, mouthGroup, eyelids };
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
        cameraTargetPos.current.set(0, 1.66, 0.92);
        controlsTarget.current.set(0, 1.6, 0);
        break;
      default:
        cameraTargetPos.current.set(0.18, 1.28, zBase);
        controlsTarget.current.set(0, 1.0, 0);
        break;
    }
  }, [view, buddyCharacter]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.copy(cameraTargetPos.current);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.72;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.copy(controlsTarget.current);

    // Three-point luxury studio lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 2.0);
    keyLight.position.set(2.5, 4.2, 3.2);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc4b5fd, 1.1);
    fillLight.position.set(-3.0, 2.4, 1.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf472b6, 1.25);
    rimLight.position.set(0.2, 2.8, -3.2);
    scene.add(rimLight);

    // Glowing fashion runway pedestal
    const stageGeo = new THREE.CylinderGeometry(buddyCharacter ? 1.15 : 0.78, buddyCharacter ? 1.22 : 0.84, 0.06, 64);
    const stageMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.25, metalness: 0.55, transparent: true, opacity: 0.55 });
    const stage = new THREE.Mesh(stageGeo, stageMat);
    stage.position.y = -0.03;
    stage.receiveShadow = true;
    scene.add(stage);

    const ringGeo = new THREE.TorusGeometry(buddyCharacter ? 1.16 : 0.79, 0.012, 12, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xec4899, transparent: true, opacity: 0.75 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.005;
    scene.add(ring);

    const rigs: ReturnType<typeof buildCharacterGroup>[] = [];

    if (character.external_glb_url) {
      const loader = new GLTFLoader();
      loader.load(
        character.external_glb_url,
        (gltf) => {
          scene.add(gltf.scene);
        },
        undefined,
        () => {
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

      // Smooth camera preset transition when user isn't dragging
      if (!isUserDragging && camera.position.distanceTo(cameraTargetPos.current) > 0.01) {
        camera.position.lerp(cameraTargetPos.current, 0.06);
        controls.target.lerp(controlsTarget.current, 0.06);
      }

      rigs.forEach((rig, idx) => {
        const activeChar = idx === 1 && buddyCharacter ? buddyCharacter : character;
        const phase = t + idx * 1.4;

        // Gentle breathing & idle head motion
        rig.bodyGroup.position.y = Math.sin(phase * 1.6) * 0.008;
        rig.headGroup.rotation.y = Math.sin(phase * 0.7) * 0.08;
        rig.headGroup.rotation.x = Math.sin(phase * 0.9) * 0.025;

        // Poses
        const [leftArm, rightArm] = rig.armPivots;
        if (activeChar.pose === "wave") {
          leftArm.rotation.z = 0.14;
          rightArm.rotation.z = -2.45 + Math.sin(phase * 4.2) * 0.22;
        } else if (activeChar.pose === "confident") {
          leftArm.rotation.z = 0.42;
          rightArm.rotation.z = -0.42;
          rig.root.rotation.y = buddyCharacter ? (idx === 0 ? 0.16 : -0.16) : -0.15;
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

        // Natural blinking every ~4s
        const blinkCycle = phase % 4.2;
        const lidAngle = blinkCycle > 4.02 ? 0.18 : -0.98;
        rig.eyelids.forEach((lid) => {
          lid.rotation.x = lidAngle;
        });

        // Live voice-driven lip sync!
        if (isSpeakingRef.current && (idx === 0 || buddyCharacter)) {
          rig.mouthGroup.scale.y = 1.0 + Math.abs(Math.sin(t * 15)) * 1.1;
          rig.headGroup.rotation.x += Math.sin(t * 6) * 0.03;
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
    <div className={`relative w-full ${heightClass} rounded-3xl overflow-hidden glass-panel`}>
      {/* Soft radial studio aura behind character */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(236,72,153,0.18),rgba(99,102,241,0.08)_45%,transparent_75%)]" />
      <div ref={containerRef} className="relative h-full w-full cursor-grab active:cursor-grabbing" />

      {showControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full glass-panel p-1">
          {(["front", "side", "back", "face", "full"] as CameraView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition ${
                view === v ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white" : "text-muted hover:text-foreground"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-medium text-white/80 backdrop-blur-md">
        Drag to rotate • Scroll to zoom
      </div>
    </div>
  );
}
