"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CharacterData, ExpressionType } from "@/lib/types";

export type CameraView = "front" | "side" | "back" | "face" | "full";

interface HumanAvatarViewerProps {
  character: CharacterData;
  buddyCharacter?: CharacterData | null;
  cameraView?: CameraView;
  isSpeaking?: boolean;
  heightClass?: string;
  showControls?: boolean;
}

interface AttachedGear {
  glasses: THREE.Group;
  glassesFrameMat: THREE.MeshStandardMaterial;
  glassesLensMat: THREE.MeshStandardMaterial;
  headphones: THREE.Group;
  headband: THREE.Group;
  tiara: THREE.Group;
}

interface HairOmbreUniforms {
  uRootColor: { value: THREE.Color };
  uTipColor: { value: THREE.Color };
  uOmbreStrength: { value: number };
  uHairMinY: { value: number };
  uHairMaxY: { value: number };
  uHairTime: { value: number };
}

interface LoadedHumanRig {
  root: THREE.Group;
  model: THREE.Object3D;
  baseScale: number;
  baseMinY: number;
  role: "avatar" | "buddy";
  morphMeshes: THREE.Mesh[];
  headBone?: THREE.Object3D;
  neckBone?: THREE.Object3D;
  spineBone?: THREE.Object3D;
  leftEyeBone?: THREE.Object3D;
  rightEyeBone?: THREE.Object3D;
  leftArmBone?: THREE.Object3D;
  rightArmBone?: THREE.Object3D;
  skinMaterials: THREE.MeshStandardMaterial[];
  eyeMaterials: THREE.MeshStandardMaterial[];
  lashMaterials: THREE.MeshStandardMaterial[];
  teethMaterials: THREE.MeshStandardMaterial[];
  hairMaterials: THREE.MeshStandardMaterial[];
  hairOmbreUniforms: HairOmbreUniforms[];
  topMaterials: THREE.MeshStandardMaterial[];
  bottomMaterials: THREE.MeshStandardMaterial[];
  shoeMaterials: THREE.MeshStandardMaterial[];
  builtInGlasses: THREE.Object3D[];
  attached?: AttachedGear;
  headY: number;
  origColors: Map<THREE.MeshStandardMaterial, THREE.Color>;
  origRoughness: Map<THREE.MeshStandardMaterial, number>;
  origHeadScale: THREE.Vector3;
  origSpineScale: THREE.Vector3;
  origLeftArmRot: THREE.Euler;
  origRightArmRot: THREE.Euler;
}

const DEFAULT_MODEL_BY_ROLE = {
  avatar: "/models/avaturn.glb",
  buddy: "/models/brunette.glb",
};

/**
 * Injects a smooth 3D vertical root-to-tip ombre gradient directly into the
 * real PBR hair shader (preserving individual hair strand alpha, normal maps,
 * and specular sheen from front, side, three-quarter, and back views!).
 */
function attachHairOmbreShader(
  mat: THREE.MeshStandardMaterial,
  minY: number,
  maxY: number
): HairOmbreUniforms {
  const uniforms: HairOmbreUniforms = {
    uRootColor: { value: new THREE.Color("#ccc8bc") },
    uTipColor: { value: new THREE.Color("#4a9e9b") },
    uOmbreStrength: { value: 0.0 },
    uHairMinY: { value: minY },
    uHairMaxY: { value: maxY },
    uHairTime: { value: 0.0 },
  };
  mat.customProgramCacheKey = () => "buddyai-hair-ombre-sway-v2";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRootColor = uniforms.uRootColor;
    shader.uniforms.uTipColor = uniforms.uTipColor;
    shader.uniforms.uOmbreStrength = uniforms.uOmbreStrength;
    shader.uniforms.uHairMinY = uniforms.uHairMinY;
    shader.uniforms.uHairMaxY = uniforms.uHairMaxY;
    shader.uniforms.uHairTime = uniforms.uHairTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uHairTime;
         uniform float uHairMinY;
         uniform float uHairMaxY;
         varying float vBuddyHairY;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vBuddyHairY = position.y;
         // Natural subtle sway weighted toward the lower hanging hair tips (scalp stays locked!)
         float hLen = max(0.05, uHairMaxY - uHairMinY);
         float tipWeight = pow(clamp((uHairMaxY - position.y) / hLen, 0.0, 1.0), 1.8);
         transformed.x += sin(uHairTime * 1.15 + position.y * 5.0 + position.z * 3.0) * 0.008 * tipWeight;
         transformed.z += cos(uHairTime * 0.85 + position.x * 4.5) * 0.005 * tipWeight;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform vec3 uRootColor;
         uniform vec3 uTipColor;
         uniform float uOmbreStrength;
         uniform float uHairMinY;
         uniform float uHairMaxY;
         varying float vBuddyHairY;`
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
         if (uOmbreStrength > 0.01) {
           float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
           float strandDetail = clamp(luma * 1.45 + 0.34, 0.25, 1.25);
           float hNorm = clamp((vBuddyHairY - uHairMinY) / max(0.05, uHairMaxY - uHairMinY), 0.0, 1.0);
           // Smooth ash-silver upper crown -> muted seafoam-teal lower waves
           float tipMask = smoothstep(0.62, 0.12, hNorm);
           vec3 ombreTint = mix(uRootColor, uTipColor, tipMask);
           vec3 recolored = ombreTint * strandDetail;
           diffuseColor.rgb = mix(diffuseColor.rgb, recolored, uOmbreStrength);
         }`
      );
  };
  mat.needsUpdate = true;
  return uniforms;
}

/**
 * Creates crisp 3D eyewear, studio headphones, satin headband, and tiara
 * mounted directly onto the loaded human's `Head` bone so they work on ALL
 * models (Avaturn, AvatarSDK, Brunette, and custom CC4/Blender .glb uploads!).
 */
function buildHeadGear(): AttachedGear {
  // Glasses
  const glasses = new THREE.Group();
  const glassesFrameMat = new THREE.MeshStandardMaterial({ color: "#18181b", metalness: 0.78, roughness: 0.22 });
  const glassesLensMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    transparent: true,
    opacity: 0.78,
    roughness: 0.08,
    metalness: 0.45,
  });
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.0026, 10, 26), glassesFrameMat);
    rim.position.set(side * 0.035, 0.018, 0.116);
    glasses.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0245, 22), glassesLensMat);
    lens.position.set(side * 0.035, 0.018, 0.116);
    glasses.add(lens);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.0032, 0.125), glassesFrameMat);
    temple.position.set(side * 0.062, 0.022, 0.056);
    glasses.add(temple);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.0028, 0.003), glassesFrameMat);
  bridge.position.set(0, 0.022, 0.117);
  glasses.add(bridge);
  glasses.visible = false;

  // Over-ear Studio Headphones
  const headphones = new THREE.Group();
  const hpBody = new THREE.MeshStandardMaterial({ color: "#6366f1", roughness: 0.28, metalness: 0.5 });
  const hpPad = new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.85 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.011, 12, 32, Math.PI), hpBody);
  arc.position.set(0, 0.045, 0.008);
  headphones.add(arc);
  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.028, 22), hpBody);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.112, 0.012, 0.008);
    headphones.add(cup);
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 10, 22), hpPad);
    pad.rotation.y = Math.PI / 2;
    pad.position.set(side * 0.098, 0.012, 0.008);
    headphones.add(pad);
  });
  headphones.visible = false;

  // Satin Headband
  const headband = new THREE.Group();
  const bandMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.104, 0.014, 12, 32, Math.PI),
    new THREE.MeshStandardMaterial({ color: "#f472b6", roughness: 0.35, metalness: 0.15 })
  );
  bandMesh.position.set(0, 0.058, 0.018);
  bandMesh.rotation.x = -0.18;
  headband.add(bandMesh);
  headband.visible = false;

  // Gold Tiara / Crown
  const tiara = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.94, roughness: 0.16 });
  const tiaraArc = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.006, 10, 28, Math.PI * 0.78), goldMat);
  tiaraArc.position.set(0, 0.118, 0.026);
  tiaraArc.rotation.set(0.35, 0, Math.PI * 0.11);
  tiara.add(tiaraArc);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), new THREE.MeshStandardMaterial({ color: "#ec4899", metalness: 0.4, roughness: 0.1 }));
  gem.position.set(0, 0.145, 0.072);
  tiara.add(gem);
  tiara.visible = false;

  return { glasses, glassesFrameMat, glassesLensMat, headphones, headband, tiara };
}

function getExpressionTargets(expression: ExpressionType): Record<string, number> {
  switch (expression) {
    case "happy":
      return { mouthSmileLeft: 0.78, mouthSmileRight: 0.78, cheekSquintLeft: 0.48, cheekSquintRight: 0.48, browOuterUpLeft: 0.22, browOuterUpRight: 0.22 };
    case "excited":
      return { mouthSmileLeft: 0.92, mouthSmileRight: 0.92, eyeWideLeft: 0.36, eyeWideRight: 0.36, browInnerUp: 0.45, browOuterUpLeft: 0.4, browOuterUpRight: 0.4, jawOpen: 0.16 };
    case "playful":
      return { mouthSmileLeft: 0.82, mouthSmileRight: 0.32, eyeSquintRight: 0.65, eyeBlinkRight: 0.5, browOuterUpLeft: 0.48 };
    case "caring":
      return { mouthSmileLeft: 0.36, mouthSmileRight: 0.36, browInnerUp: 0.42, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 };
    case "surprised":
      return { eyeWideLeft: 0.68, eyeWideRight: 0.68, browInnerUp: 0.75, browOuterUpLeft: 0.65, browOuterUpRight: 0.65, jawOpen: 0.36, mouthFunnel: 0.26 };
    case "calm":
      return { mouthSmileLeft: 0.14, mouthSmileRight: 0.14 };
    default:
      return { mouthSmileLeft: 0.46, mouthSmileRight: 0.46, cheekSquintLeft: 0.2, cheekSquintRight: 0.2 };
  }
}

function applyLiveCustomizations(rig: LoadedHumanRig, character: CharacterData) {
  const tw = character.studio_tweaks || {};
  const o = character.outfit_params;

  const tintMat = (mats: THREE.MeshStandardMaterial[], hex: string | null | undefined, strength: number) => {
    mats.forEach((mat) => {
      const base = rig.origColors.get(mat);
      if (!hex) {
        if (base) mat.color.copy(base);
      } else {
        const target = new THREE.Color(hex);
        if (base) mat.color.copy(base).lerp(target, strength);
        else mat.color.copy(target);
      }
      mat.needsUpdate = true;
    });
  };

  // 1. REAL Fair Skin tone tint + Korean dewy glow + subtle rosy warmth
  tintMat(rig.skinMaterials, tw.skinTint, tw.skinTint ? 0.42 : 0.0);
  if (tw.skinGlow !== undefined) {
    const glow = tw.skinGlow;
    const warmth = tw.skinWarmth ?? 0.25;
    rig.skinMaterials.forEach((mat) => {
      const baseR = rig.origRoughness.get(mat) ?? 0.55;
      // Pull matte glTF roughness (often 1.0) into natural satin-human skin range!
      const naturalBase = Math.min(baseR, 0.62);
      mat.roughness = THREE.MathUtils.clamp(naturalBase + (0.45 - glow) * 0.45, 0.28, 0.85);
      // Soft rose-peach subsurface warmth emulation
      mat.emissive.setRGB(0.14 * warmth, 0.06 * warmth, 0.065 * warmth);
      mat.emissiveIntensity = warmth > 0.01 ? 0.42 : 0.0;
      mat.envMapIntensity = 0.85 + glow * 0.5;
      mat.needsUpdate = true;
    });
  }

  // 2. REAL Eye color tint + glossy cornea reflection
  tintMat(rig.eyeMaterials, tw.eyeTint, 0.65);
  rig.eyeMaterials.forEach((mat) => {
    mat.roughness = 0.08;
    mat.metalness = 0.06;
    mat.envMapIntensity = 1.65;
    mat.needsUpdate = true;
  });

  // 3. REAL Eyelash darkness
  if (tw.eyelashDark !== undefined) {
    const shade = THREE.MathUtils.lerp(0.55, 0.04, tw.eyelashDark);
    rig.lashMaterials.forEach((mat) => {
      mat.color.setRGB(shade, shade, shade);
      mat.needsUpdate = true;
    });
  }

  // 4. REAL Teeth brightness
  if (tw.teethBright !== undefined) {
    const b = THREE.MathUtils.lerp(0.68, 1.0, tw.teethBright);
    rig.teethMaterials.forEach((mat) => {
      mat.color.setRGB(b, b, b * 0.98);
      mat.needsUpdate = true;
    });
  }

  // 5. REAL 3D Hair color, ash-silver → teal ombre gradient & silk shine!
  const rootHex = tw.hairTint ?? character.hair_params?.color ?? null;
  const tipHex = tw.hairTipTint ?? null;
  const ombreStrength = tw.hairOmbreStrength ?? (tipHex ? 0.88 : rootHex ? 0.72 : 0.0);

  if (rig.hairOmbreUniforms.length > 0 && ombreStrength > 0.01 && rootHex) {
    rig.hairOmbreUniforms.forEach((u) => {
      u.uRootColor.value.set(rootHex);
      u.uTipColor.value.set(tipHex || rootHex);
      u.uOmbreStrength.value = ombreStrength;
    });
    // Reset base mat color to white so shader controls exact ash/teal tones cleanly
    rig.hairMaterials.forEach((mat) => {
      mat.color.setHex(0xffffff);
    });
  } else {
    rig.hairOmbreUniforms.forEach((u) => {
      u.uOmbreStrength.value = 0.0;
    });
    tintMat(rig.hairMaterials, rootHex, 0.72);
  }
  if (tw.hairShine !== undefined) {
    const shine = tw.hairShine;
    rig.hairMaterials.forEach((mat) => {
      mat.roughness = THREE.MathUtils.lerp(0.88, 0.24, shine);
      mat.metalness = THREE.MathUtils.lerp(0.0, 0.22, shine);
      mat.envMapIntensity = 0.75 + shine * 0.9;
      mat.needsUpdate = true;
    });
  }

  // 6. REAL Outfit colors (top/dress, bottom, shoes)
  tintMat(rig.topMaterials, o.indian ? o.indianColor : o.dress ? o.dressColor : o.topColor, 0.78);
  tintMat(rig.bottomMaterials, o.bottomColor, 0.78);
  tintMat(rig.shoeMaterials, o.footwearColor, 0.78);

  // 7. REAL Height & Body Width scaling (feet stay planted exactly on floor!)
  const hMul = THREE.MathUtils.clamp(character.body_params?.height || 1.0, 0.86, 1.15);
  const wMul = THREE.MathUtils.clamp(tw.bodyWidth ?? 1.0, 0.84, 1.2);
  rig.model.scale.set(rig.baseScale * wMul, rig.baseScale * hMul, rig.baseScale * wMul);
  rig.model.position.y = -rig.baseMinY * rig.baseScale * hMul;

  // 8. REAL Head width (face slim/round) & Spine shoulder width
  if (rig.headBone) {
    const fw = THREE.MathUtils.clamp(tw.faceWidth ?? 1.0, 0.86, 1.16);
    rig.headBone.scale.set(rig.origHeadScale.x * fw, rig.origHeadScale.y, rig.origHeadScale.z);
  }
  if (rig.spineBone) {
    const sw = THREE.MathUtils.clamp(character.body_params?.shoulderWidth ? 0.82 + character.body_params.shoulderWidth * 0.36 : 1.0, 0.84, 1.2);
    rig.spineBone.scale.set(rig.origSpineScale.x * sw, rig.origSpineScale.y, rig.origSpineScale.z);
  }

  // 9. REAL 3D Glasses, Headphones, Headband & Tiara (mounted on Head bone for ALL models!)
  const gs = tw.glassesStyle || (o.accessories?.includes("aviator-shades") ? "shades" : o.accessories?.includes("wire-spectacles") ? "clear" : "none");
  if (rig.builtInGlasses.length > 0) {
    rig.builtInGlasses.forEach((g) => {
      g.visible = gs !== "none" && gs === "clear";
    });
  }
  if (rig.attached) {
    const showAttachedGlasses = gs !== "none" && !(rig.builtInGlasses.length > 0 && gs === "clear");
    rig.attached.glasses.visible = showAttachedGlasses;
    if (showAttachedGlasses) {
      if (gs === "shades") {
        rig.attached.glassesFrameMat.color.set("#111827");
        rig.attached.glassesLensMat.color.set("#0f172a");
        rig.attached.glassesLensMat.opacity = 0.86;
      } else if (gs === "gold") {
        rig.attached.glassesFrameMat.color.set("#fbbf24");
        rig.attached.glassesLensMat.color.set("#fef3c7");
        rig.attached.glassesLensMat.opacity = 0.25;
      } else if (gs === "rose") {
        rig.attached.glassesFrameMat.color.set("#ec4899");
        rig.attached.glassesLensMat.color.set("#f472b6");
        rig.attached.glassesLensMat.opacity = 0.48;
      } else {
        rig.attached.glassesFrameMat.color.set("#d4af37");
        rig.attached.glassesLensMat.color.set("#e0f2fe");
        rig.attached.glassesLensMat.opacity = 0.22;
      }
    }
    rig.attached.headphones.visible = Boolean(tw.headphones || o.accessories?.includes("studio-headphones"));
    rig.attached.headband.visible = Boolean(tw.headband || o.accessories?.includes("silk-hairband"));
    rig.attached.tiara.visible = Boolean(tw.tiara || character.hair_params?.accessory === "tiara");
  }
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
  const [loadingCount, setLoadingCount] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const cameraTargetPos = useRef(new THREE.Vector3(0, 1.38, buddyCharacter ? 3.2 : 2.5));
  const controlsTarget = useRef(new THREE.Vector3(0, 1.0, 0));
  const headYRef = useRef(1.54);
  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;

  const rigsRef = useRef<LoadedHumanRig[]>([]);
  const charRef = useRef(character);
  const buddyRef = useRef(buddyCharacter);
  charRef.current = character;
  buddyRef.current = buddyCharacter;

  useEffect(() => {
    setView(cameraView);
  }, [cameraView]);

  const updateCameraTarget = (v: CameraView, headY: number, isTwin: boolean) => {
    const zBase = isTwin ? 3.1 : 2.45;
    switch (v) {
      case "front":
        cameraTargetPos.current.set(0, 1.18, zBase);
        controlsTarget.current.set(0, 0.96, 0);
        break;
      case "side":
        cameraTargetPos.current.set(zBase * 0.92, 1.18, 0.15);
        controlsTarget.current.set(0, 0.96, 0);
        break;
      case "back":
        cameraTargetPos.current.set(0, 1.18, -zBase);
        controlsTarget.current.set(0, 0.96, 0);
        break;
      case "face":
        cameraTargetPos.current.set(0, headY + 0.02, isTwin ? 1.18 : 0.68);
        controlsTarget.current.set(0, headY - 0.02, 0);
        break;
      default:
        cameraTargetPos.current.set(0.14, 1.24, zBase);
        controlsTarget.current.set(0, 0.95, 0);
        break;
    }
  };

  useEffect(() => {
    updateCameraTarget(view, headYRef.current, Boolean(buddyCharacter));
  }, [view, buddyCharacter]);

  // Apply ALL live Snapchat-style customizations instantly without reloading GLB!
  useEffect(() => {
    rigsRef.current.forEach((rig) => {
      const targetChar = rig.role === "buddy" && buddyRef.current ? buddyRef.current : charRef.current;
      applyLiveCustomizations(rig, targetChar);
    });
  }, [character, buddyCharacter]);

  const primaryUrl = character.external_glb_url || DEFAULT_MODEL_BY_ROLE[character.role];
  const secondaryUrl = buddyCharacter
    ? buddyCharacter.external_glb_url || DEFAULT_MODEL_BY_ROLE[buddyCharacter.role]
    : null;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setLoadError(null);

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 50);
    updateCameraTarget(view, headYRef.current, Boolean(secondaryUrl));
    camera.position.copy(cameraTargetPos.current);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Real studio IBL reflections (RoomEnvironment -> PMREMGenerator) so eyes, hair & skin look photoreal!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.42;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.copy(controlsTarget.current);

    // Soft portrait studio key + cool fill + subtle teal hair rim lighting (CC4 style)
    scene.add(new THREE.HemisphereLight(0xfefaff, 0x2c2e36, 0.95));

    const keyLight = new THREE.DirectionalLight(0xfff6f0, 1.75);
    keyLight.position.set(1.4, 2.6, 3.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe4eeff, 0.95);
    fillLight.position.set(-2.5, 2.1, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x9ce3df, 1.35);
    rimLight.position.set(-0.6, 2.5, -2.8);
    scene.add(rimLight);

    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(secondaryUrl ? 1.15 : 0.72, secondaryUrl ? 1.22 : 0.78, 0.05, 64),
      new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.45, metalness: 0.35, transparent: true, opacity: 0.65 })
    );
    stage.position.y = -0.025;
    stage.receiveShadow = true;
    scene.add(stage);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(secondaryUrl ? 1.16 : 0.73, 0.008, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.58 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.003;
    scene.add(ring);

    const loader = new GLTFLoader();
    rigsRef.current = [];
    let cancelled = false;

    const specs: { url: string; x: number; rotY: number; data: CharacterData }[] = [
      { url: primaryUrl, x: secondaryUrl ? -0.44 : 0, rotY: secondaryUrl ? 0.16 : 0, data: character },
    ];
    if (secondaryUrl && buddyCharacter) {
      specs.push({ url: secondaryUrl, x: 0.44, rotY: -0.16, data: buddyCharacter });
    }

    setLoadingCount(specs.length);

    specs.forEach((spec) => {
      loader.load(
        spec.url,
        (gltf) => {
          if (cancelled) return;
          const model = gltf.scene;

          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const baseScale = 1.72 / Math.max(0.01, size.y);
          model.scale.setScalar(baseScale);

          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          const baseMinY = box.min.y;
          model.position.y -= scaledBox.min.y;

          const root = new THREE.Group();
          root.position.set(spec.x, 0, 0);
          root.rotation.y = spec.rotY;
          root.add(model);

          const rig: LoadedHumanRig = {
            root,
            model,
            baseScale,
            baseMinY,
            role: spec.data.role,
            morphMeshes: [],
            skinMaterials: [],
            eyeMaterials: [],
            lashMaterials: [],
            teethMaterials: [],
            hairMaterials: [],
            hairOmbreUniforms: [],
            topMaterials: [],
            bottomMaterials: [],
            shoeMaterials: [],
            builtInGlasses: [],
            headY: 1.54,
            origColors: new Map(),
            origRoughness: new Map(),
            origHeadScale: new THREE.Vector3(1, 1, 1),
            origSpineScale: new THREE.Vector3(1, 1, 1),
            origLeftArmRot: new THREE.Euler(),
            origRightArmRot: new THREE.Euler(),
          };

          const seenMats = new Set<THREE.MeshStandardMaterial>();
          model.traverse((obj) => {
            const lname = obj.name.toLowerCase();
            if (!rig.headBone && (lname === "head" || lname.endsWith(":head") || lname === "cc_base_head")) rig.headBone = obj;
            if (!rig.neckBone && (lname === "neck" || lname.endsWith(":neck") || lname === "cc_base_necktwist01")) rig.neckBone = obj;
            if (!rig.spineBone && (lname === "spine1" || lname === "spine2" || lname === "spine")) rig.spineBone = obj;
            if (!rig.leftEyeBone && (lname === "lefteye" || lname.endsWith(":lefteye"))) rig.leftEyeBone = obj;
            if (!rig.rightEyeBone && (lname === "righteye" || lname.endsWith(":righteye"))) rig.rightEyeBone = obj;
            if (!rig.leftArmBone && (lname === "leftarm" || lname === "leftupperarm")) rig.leftArmBone = obj;
            if (!rig.rightArmBone && (lname === "rightarm" || lname === "rightupperarm")) rig.rightArmBone = obj;

            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;

              if (lname.includes("glasses")) rig.builtInGlasses.push(mesh);
              if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) rig.morphMeshes.push(mesh);

              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((raw) => {
                const mat = raw as THREE.MeshStandardMaterial;
                if (!mat || seenMats.has(mat)) return;
                seenMats.add(mat);
                if (mat.color) rig.origColors.set(mat, mat.color.clone());
                if (typeof mat.roughness === "number") rig.origRoughness.set(mat, mat.roughness);
                const mname = (mat.name || "").toLowerCase();
                if (mname.includes("hair") || lname.includes("hair")) rig.hairMaterials.push(mat);
                else if (mname.includes("lash")) rig.lashMaterials.push(mat);
                else if (mname.includes("teeth")) rig.teethMaterials.push(mat);
                else if (mname.includes("eye") && !mname.includes("ao")) rig.eyeMaterials.push(mat);
                else if (mname.includes("skin") || mname === "head" || mname === "body" || mname === "avatarhead" || mname === "avatarbody") rig.skinMaterials.push(mat);
                else if (mname.includes("top") || mname.includes("look")) rig.topMaterials.push(mat);
                else if (mname.includes("bottom") || mname.includes("pant")) rig.bottomMaterials.push(mat);
                else if (mname.includes("shoe") || mname.includes("footwear")) rig.shoeMaterials.push(mat);
              });
            }
          });

          if (rig.headBone) {
            rig.origHeadScale.copy(rig.headBone.scale);
            // Attach real 3D glasses, headphones, headband & tiara to the Head bone!
            const gear = buildHeadGear();
            // Compensate scale if parent bone uses non-1 scale
            const wp = new THREE.Vector3();
            rig.headBone.getWorldScale(wp);
            const inv = 1 / Math.max(0.01, wp.y);
            Object.values([gear.glasses, gear.headphones, gear.headband, gear.tiara]).forEach((g) => {
              g.scale.setScalar(inv);
              rig.headBone!.add(g);
            });
            rig.attached = gear;
          }
          if (rig.spineBone) rig.origSpineScale.copy(rig.spineBone.scale);
          if (rig.leftArmBone) rig.origLeftArmRot.copy(rig.leftArmBone.rotation);
          if (rig.rightArmBone) rig.origRightArmRot.copy(rig.rightArmBone.rotation);

          // Measure exact local-space hair Y bounds (immune to height scaling & head tilt!)
          if (rig.hairMaterials.length > 0) {
            let hMin = Infinity;
            let hMax = -Infinity;
            model.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh && obj.name.toLowerCase().includes("hair")) {
                const geo = (obj as THREE.Mesh).geometry;
                geo.computeBoundingBox();
                if (geo.boundingBox) {
                  hMin = Math.min(hMin, geo.boundingBox.min.y);
                  hMax = Math.max(hMax, geo.boundingBox.max.y);
                }
              }
            });
            const safeMin = isFinite(hMin) ? hMin : 1.35;
            const safeMax = isFinite(hMax) ? hMax : 1.87;
            rig.hairMaterials.forEach((hmat) => {
              rig.hairOmbreUniforms.push(attachHairOmbreShader(hmat, safeMin, safeMax));
            });
          }

          root.updateMatrixWorld(true);
          if (rig.headBone) {
            const hp = new THREE.Vector3();
            rig.headBone.getWorldPosition(hp);
            if (hp.y > 0.9 && hp.y < 1.95) {
              rig.headY = hp.y + 0.05;
              if (spec.x <= 0) {
                headYRef.current = rig.headY;
                updateCameraTarget(view, headYRef.current, Boolean(secondaryUrl));
              }
            }
          }

          applyLiveCustomizations(rig, spec.data);
          scene.add(root);
          rigsRef.current.push(rig);
          setLoadingCount((c) => Math.max(0, c - 1));
        },
        undefined,
        () => {
          if (cancelled) return;
          setLoadError(`Could not load 3D model: ${spec.url}`);
          setLoadingCount((c) => Math.max(0, c - 1));
        }
      );
    });

    let isUserDragging = false;
    controls.addEventListener("start", () => { isUserDragging = true; });
    controls.addEventListener("end", () => { isUserDragging = false; });

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!isUserDragging && camera.position.distanceTo(cameraTargetPos.current) > 0.008) {
        camera.position.lerp(cameraTargetPos.current, 0.07);
        controls.target.lerp(controlsTarget.current, 0.07);
      }

      rigsRef.current.forEach((rig, idx) => {
        const activeChar = rig.role === "buddy" && buddyRef.current ? buddyRef.current : charRef.current;
        const tw = activeChar.studio_tweaks || {};
        const phase = t + idx * 1.7;

        // Breathing & head sway
        if (rig.spineBone) {
          rig.spineBone.rotation.x = Math.sin(phase * 1.55) * 0.015;
        }
        if (rig.headBone) {
          const tiltZ = activeChar.pose === "thinking" ? 0.14 : activeChar.pose === "confident" ? -0.06 : 0;
          rig.headBone.rotation.z = THREE.MathUtils.lerp(rig.headBone.rotation.z, tiltZ, 0.08);
          rig.headBone.rotation.y = Math.sin(phase * 0.55) * 0.06;
          rig.headBone.rotation.x = Math.sin(phase * 0.78) * 0.02 + (isSpeakingRef.current ? Math.sin(t * 5.5) * 0.025 : 0);
        }

        // REAL Eye Gaze rotation!
        const gazeX = tw.eyeGaze === "up" ? -0.2 : 0;
        const gazeY = tw.eyeGaze === "left" ? 0.25 : tw.eyeGaze === "right" ? -0.25 : 0;
        if (rig.leftEyeBone) {
          rig.leftEyeBone.rotation.x = THREE.MathUtils.lerp(rig.leftEyeBone.rotation.x, gazeX, 0.12);
          rig.leftEyeBone.rotation.y = THREE.MathUtils.lerp(rig.leftEyeBone.rotation.y, gazeY, 0.12);
        }
        if (rig.rightEyeBone) {
          rig.rightEyeBone.rotation.x = THREE.MathUtils.lerp(rig.rightEyeBone.rotation.x, gazeX, 0.12);
          rig.rightEyeBone.rotation.y = THREE.MathUtils.lerp(rig.rightEyeBone.rotation.y, gazeY, 0.12);
        }

        // REAL Skeletal Arm Poses
        if (rig.leftArmBone) {
          const lz = activeChar.pose === "cheer" ? -0.8 : activeChar.pose === "confident" ? 1.0 : 1.18;
          rig.leftArmBone.rotation.z = THREE.MathUtils.lerp(rig.leftArmBone.rotation.z, lz, 0.1);
        }
        if (rig.rightArmBone) {
          const rz =
            activeChar.pose === "wave"
              ? -2.0 + Math.sin(phase * 4.2) * 0.22
              : activeChar.pose === "cheer"
              ? 0.8
              : activeChar.pose === "confident"
              ? -1.0
              : -1.18;
          rig.rightArmBone.rotation.z = THREE.MathUtils.lerp(rig.rightArmBone.rotation.z, rz, 0.1);
        }

        // Merge base expression preset + EVERY live Snapchat-style ARKit morph slider!
        const targets: Record<string, number> = { ...getExpressionTargets(activeChar.expression) };
        if (tw.cheekPuff !== undefined) targets.cheekPuff = tw.cheekPuff;
        if (tw.jawForward !== undefined) targets.jawForward = tw.jawForward;
        if (tw.browLift !== undefined) {
          targets.browOuterUpLeft = Math.max(targets.browOuterUpLeft || 0, tw.browLift);
          targets.browOuterUpRight = Math.max(targets.browOuterUpRight || 0, tw.browLift);
          targets.browInnerUp = Math.max(targets.browInnerUp || 0, tw.browLift * 0.7);
        }
        if (tw.browDown !== undefined) {
          targets.browDownLeft = tw.browDown;
          targets.browDownRight = tw.browDown;
        }
        if (tw.eyeWide !== undefined) {
          targets.eyeWideLeft = Math.max(targets.eyeWideLeft || 0, tw.eyeWide);
          targets.eyeWideRight = Math.max(targets.eyeWideRight || 0, tw.eyeWide);
        }
        if (tw.eyeSquint !== undefined) {
          targets.eyeSquintLeft = Math.max(targets.eyeSquintLeft || 0, tw.eyeSquint);
          targets.eyeSquintRight = Math.max(targets.eyeSquintRight || 0, tw.eyeSquint);
        }
        if (tw.lipPout !== undefined) {
          targets.mouthPucker = tw.lipPout;
          targets.mouthShrugLower = tw.lipPout * 0.5;
        }
        if (tw.noseSneer !== undefined) {
          targets.noseSneerLeft = tw.noseSneer;
          targets.noseSneerRight = tw.noseSneer;
        }
        if (tw.smileAmount !== undefined) {
          targets.mouthSmileLeft = tw.smileAmount;
          targets.mouthSmileRight = tw.smileAmount;
          targets.cheekSquintLeft = tw.smileAmount * 0.55;
          targets.cheekSquintRight = tw.smileAmount * 0.55;
        }

        // Update subtle natural hair breeze shader uniform
        rig.hairOmbreUniforms.forEach((u) => {
          u.uHairTime.value = phase;
        });

        // Smooth natural blink curve (soft close & open instead of hard snap!)
        const blinkPhase = phase % 4.4;
        const blink =
          blinkPhase > 4.18
            ? Math.sin(((blinkPhase - 4.18) / 0.22) * Math.PI)
            : 0.0;
        const speaking = isSpeakingRef.current && (rig.role === "buddy" || !buddyRef.current);
        const mouthWave = speaking ? Math.max(0.08, Math.abs(Math.sin(t * 13.5)) * 0.78) : 0.0;
        const mouthAlt = speaking ? Math.abs(Math.cos(t * 8.2)) * 0.35 : 0.0;

        rig.morphMeshes.forEach((mesh) => {
          const dict = mesh.morphTargetDictionary!;
          const inf = mesh.morphTargetInfluences!;

          // Reset non-blink morphs softly toward 0 when slider resets!
          Object.keys(dict).forEach((k) => {
            if (k.includes("Blink") || k === "eyesClosed" || k === "mouthOpen" || k === "jawOpen" || k.startsWith("viseme_")) return;
            const goal = targets[k] ?? 0;
            inf[dict[k]] = THREE.MathUtils.lerp(inf[dict[k]], goal, 0.16);
          });

          ["eyeBlinkLeft", "eyeBlinkRight", "eyesClosed"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = Math.max(blink, targets[k] ?? 0);
          });

          ["mouthOpen", "jawOpen", "viseme_aa"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = THREE.MathUtils.lerp(inf[dict[k]], mouthWave || (targets[k] ?? 0), 0.35);
          });
          ["viseme_O", "viseme_E", "mouthFunnel"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = THREE.MathUtils.lerp(inf[dict[k]], mouthAlt || (targets[k] ?? 0), 0.28);
          });
        });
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
      cancelled = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      envTarget.dispose();
      controls.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryUrl, secondaryUrl]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-violet-300/15 shadow-2xl`}
      style={{
        background: "radial-gradient(circle at 50% 34%, #2d264a 0%, #19152c 55%, #0d0b19 100%)",
      }}
    >
      <div ref={containerRef} className="relative h-full w-full cursor-grab active:cursor-grabbing" />

      {loadingCount > 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/30 backdrop-blur-sm">
          <div className="h-9 w-9 rounded-full border-2 border-pink-400 border-t-transparent animate-spin" />
          <span className="text-xs font-semibold text-white/90">Loading realistic 3D human...</span>
        </div>
      )}

      {loadError && (
        <div className="absolute top-3 left-3 max-w-xs rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-1.5 text-[11px] text-rose-200 backdrop-blur-md">
          {loadError}
        </div>
      )}

      {showControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-black/50 border border-white/15 backdrop-blur-md p-1">
          {(["front", "side", "back", "face", "full"] as CameraView[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition ${
                view === v ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white" : "text-white/75 hover:text-white"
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
