"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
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

interface LoadedHumanRig {
  root: THREE.Group;
  role: "avatar" | "buddy";
  morphMeshes: THREE.Mesh[];
  headBone?: THREE.Object3D;
  neckBone?: THREE.Object3D;
  spineBone?: THREE.Object3D;
  leftArmBone?: THREE.Object3D;
  rightArmBone?: THREE.Object3D;
  leftForeArmBone?: THREE.Object3D;
  rightForeArmBone?: THREE.Object3D;
  hairMaterials: THREE.MeshStandardMaterial[];
  topMaterials: THREE.MeshStandardMaterial[];
  bottomMaterials: THREE.MeshStandardMaterial[];
  shoeMaterials: THREE.MeshStandardMaterial[];
  glassesMeshes: THREE.Object3D[];
  headY: number;
  origColors: Map<THREE.MeshStandardMaterial, THREE.Color>;
}

const DEFAULT_MODEL_BY_ROLE = {
  avatar: "/models/brunette.glb",
  buddy: "/models/avaturn.glb",
};

function applyLiveCustomizations(rig: LoadedHumanRig, character: CharacterData) {
  // Helper: softly tint material toward chosen color while preserving texture richness
  const tint = (mats: THREE.MeshStandardMaterial[], hex: string | undefined, strength = 0.72) => {
    if (!hex) return;
    const target = new THREE.Color(hex);
    mats.forEach((mat) => {
      const base = rig.origColors.get(mat);
      if (base) {
        mat.color.copy(base).lerp(target, strength);
      } else {
        mat.color.copy(target);
      }
      mat.needsUpdate = true;
    });
  };

  // Hair tint (works cleanly on Avaturn & Ready Player Me hair meshes)
  if (character.hair_params?.color && character.hair_params.style !== "side_swept_ombre") {
    tint(rig.hairMaterials, character.hair_params.color, 0.55);
  } else {
    rig.hairMaterials.forEach((mat) => {
      const base = rig.origColors.get(mat);
      if (base) mat.color.copy(base);
    });
  }

  // Wardrobe color tinting
  const o = character.outfit_params;
  if (o.indian) tint(rig.topMaterials, o.indianColor || "#9d174d", 0.75);
  else if (o.dress) tint(rig.topMaterials, o.dressColor || "#3b0764", 0.75);
  else if (o.topColor) tint(rig.topMaterials, o.topColor, 0.6);

  if (o.bottomColor) tint(rig.bottomMaterials, o.bottomColor, 0.65);
  if (o.footwearColor) tint(rig.shoeMaterials, o.footwearColor, 0.65);

  // Glasses toggle (e.g. brunette.glb Wolf3D_Glasses)
  if (rig.glassesMeshes.length > 0) {
    const wantsGlasses = Boolean(
      o.accessories?.includes("wire-spectacles") || o.accessories?.includes("aviator-shades")
    );
    rig.glassesMeshes.forEach((g) => {
      g.visible = wantsGlasses;
    });
  }
}

function getExpressionTargets(expression: ExpressionType): Record<string, number> {
  switch (expression) {
    case "happy":
      return { mouthSmileLeft: 0.75, mouthSmileRight: 0.75, cheekSquintLeft: 0.45, cheekSquintRight: 0.45, browOuterUpLeft: 0.2, browOuterUpRight: 0.2 };
    case "excited":
      return { mouthSmileLeft: 0.9, mouthSmileRight: 0.9, eyeWideLeft: 0.35, eyeWideRight: 0.35, browInnerUp: 0.45, browOuterUpLeft: 0.4, browOuterUpRight: 0.4, jawOpen: 0.14 };
    case "playful":
      return { mouthSmileLeft: 0.78, mouthSmileRight: 0.35, eyeSquintRight: 0.42, browOuterUpLeft: 0.45 };
    case "caring":
      return { mouthSmileLeft: 0.32, mouthSmileRight: 0.32, browInnerUp: 0.36, eyeSquintLeft: 0.18, eyeSquintRight: 0.18 };
    case "surprised":
      return { eyeWideLeft: 0.65, eyeWideRight: 0.65, browInnerUp: 0.7, browOuterUpLeft: 0.6, browOuterUpRight: 0.6, jawOpen: 0.35, mouthFunnel: 0.25 };
    case "calm":
      return { mouthSmileLeft: 0.15, mouthSmileRight: 0.15 };
    default: // smile
      return { mouthSmileLeft: 0.45, mouthSmileRight: 0.45, cheekSquintLeft: 0.2, cheekSquintRight: 0.2 };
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

  const cameraTargetPos = useRef(new THREE.Vector3(0, 1.38, buddyCharacter ? 3.2 : 2.55));
  const controlsTarget = useRef(new THREE.Vector3(0, 1.0, 0));
  const headYRef = useRef(1.56);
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

  // Apply live hair/wardrobe/glasses customizations WITHOUT reloading the GLB mesh!
  useEffect(() => {
    rigsRef.current.forEach((rig) => {
      const targetChar = rig.role === "buddy" && buddyRef.current ? buddyRef.current : charRef.current;
      applyLiveCustomizations(rig, targetChar);
    });
  }, [
    character.hair_params,
    character.outfit_params,
    character.expression,
    character.pose,
    buddyCharacter?.hair_params,
    buddyCharacter?.outfit_params,
    buddyCharacter?.expression,
    buddyCharacter?.pose,
  ]);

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
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.42;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.copy(controlsTarget.current);

    // Character Creator 4 studio portrait lighting (clean balanced skin tones + subtle teal rim!)
    scene.add(new THREE.HemisphereLight(0xfaf8ff, 0x2a2c34, 1.15));

    const keyLight = new THREE.DirectionalLight(0xfff5ec, 2.05);
    keyLight.position.set(1.8, 2.8, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdcebff, 1.1);
    fillLight.position.set(-2.6, 2.0, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xa5ece8, 1.25);
    rimLight.position.set(-0.4, 2.6, -2.8);
    scene.add(rimLight);

    // Sleek studio floor pedestal
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(secondaryUrl ? 1.15 : 0.72, secondaryUrl ? 1.22 : 0.78, 0.05, 64),
      new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.45, metalness: 0.35, transparent: true, opacity: 0.65 })
    );
    stage.position.y = -0.025;
    stage.receiveShadow = true;
    scene.add(stage);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(secondaryUrl ? 1.16 : 0.73, 0.008, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x5cb3b0, transparent: true, opacity: 0.62 })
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

          // Normalize height to 1.72m grounded cleanly at y=0
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const scale = 1.72 / Math.max(0.01, size.y);
          model.scale.setScalar(scale);

          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= scaledBox.min.y;

          const root = new THREE.Group();
          root.position.set(spec.x, 0, 0);
          root.rotation.y = spec.rotY;
          root.add(model);

          const rig: LoadedHumanRig = {
            root,
            role: spec.data.role,
            morphMeshes: [],
            hairMaterials: [],
            topMaterials: [],
            bottomMaterials: [],
            shoeMaterials: [],
            glassesMeshes: [],
            headY: 1.54,
            origColors: new Map(),
          };

          const seenMats = new Set<THREE.MeshStandardMaterial>();
          model.traverse((obj) => {
            const lname = obj.name.toLowerCase();
            if (!rig.headBone && (lname === "head" || lname.endsWith(":head") || lname === "cc_base_head")) {
              rig.headBone = obj;
            }
            if (!rig.neckBone && (lname === "neck" || lname.endsWith(":neck") || lname === "cc_base_necktwist01")) {
              rig.neckBone = obj;
            }
            if (!rig.spineBone && (lname === "spine1" || lname === "spine2" || lname === "spine")) {
              rig.spineBone = obj;
            }
            if (!rig.leftArmBone && (lname === "leftarm" || lname === "leftupperarm")) rig.leftArmBone = obj;
            if (!rig.rightArmBone && (lname === "rightarm" || lname === "rightupperarm")) rig.rightArmBone = obj;
            if (!rig.leftForeArmBone && (lname === "leftforearm" || lname === "leftlowerarm")) rig.leftForeArmBone = obj;
            if (!rig.rightForeArmBone && (lname === "rightforearm" || lname === "rightlowerarm")) rig.rightForeArmBone = obj;

            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;

              if (lname.includes("glasses")) rig.glassesMeshes.push(mesh);

              if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
                rig.morphMeshes.push(mesh);
              }

              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((raw) => {
                const mat = raw as THREE.MeshStandardMaterial;
                if (!mat || seenMats.has(mat)) return;
                seenMats.add(mat);
                if (mat.color) rig.origColors.set(mat, mat.color.clone());
                const mname = (mat.name || "").toLowerCase();
                if (mname.includes("hair") || lname.includes("hair")) rig.hairMaterials.push(mat);
                else if (mname.includes("top") || mname.includes("look")) rig.topMaterials.push(mat);
                else if (mname.includes("bottom") || mname.includes("pant")) rig.bottomMaterials.push(mat);
                else if (mname.includes("shoe") || mname.includes("footwear")) rig.shoeMaterials.push(mat);
              });
            }
          });

          // Measure exact head bone world Y for crisp face close-up camera framing!
          root.updateMatrixWorld(true);
          if (rig.headBone) {
            const hp = new THREE.Vector3();
            rig.headBone.getWorldPosition(hp);
            if (hp.y > 1.0 && hp.y < 1.9) {
              rig.headY = hp.y + 0.04;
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
        camera.position.lerp(cameraTargetPos.current, 0.065);
        controls.target.lerp(controlsTarget.current, 0.065);
      }

      rigsRef.current.forEach((rig, idx) => {
        const activeChar = rig.role === "buddy" && buddyRef.current ? buddyRef.current : charRef.current;
        const phase = t + idx * 1.7;

        // Subtle realistic breathing & natural head sway
        if (rig.spineBone) {
          rig.spineBone.rotation.x = Math.sin(phase * 1.55) * 0.015;
        }
        if (rig.headBone) {
          rig.headBone.rotation.y = Math.sin(phase * 0.55) * 0.055;
          rig.headBone.rotation.x = Math.sin(phase * 0.78) * 0.02 + (isSpeakingRef.current ? Math.sin(t * 5.5) * 0.025 : 0);
        }

        // Subtle natural arm posing (keeps real rigged arms relaxed instead of stiff T-pose!)
        if (rig.leftArmBone) {
          rig.leftArmBone.rotation.z = activeChar.pose === "cheer" ? 1.9 : 1.18;
        }
        if (rig.rightArmBone) {
          rig.rightArmBone.rotation.z =
            activeChar.pose === "wave"
              ? -2.1 + Math.sin(phase * 4.0) * 0.16
              : activeChar.pose === "cheer"
              ? -1.9
              : -1.18;
        }

        // Real ARKit/Oculus facial blendshapes: expressions + blinking + voice lip-sync!
        const exprTargets = getExpressionTargets(activeChar.expression);
        const blink = phase % 4.3 > 4.14 ? 1.0 : 0.0;
        const speaking = isSpeakingRef.current && (rig.role === "buddy" || !buddyRef.current);
        const mouthWave = speaking ? Math.max(0.08, Math.abs(Math.sin(t * 13.5)) * 0.78) : 0.0;
        const mouthAlt = speaking ? Math.abs(Math.cos(t * 8.2)) * 0.35 : 0.0;

        rig.morphMeshes.forEach((mesh) => {
          const dict = mesh.morphTargetDictionary!;
          const inf = mesh.morphTargetInfluences!;

          // Gently lerp base expression morphs
          Object.entries(exprTargets).forEach(([name, goal]) => {
            if (dict[name] !== undefined) {
              inf[dict[name]] = THREE.MathUtils.lerp(inf[dict[name]], goal, 0.12);
            }
          });

          // Live blinking
          ["eyeBlinkLeft", "eyeBlinkRight", "eyesClosed"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = blink;
          });

          // Live voice lip-sync
          ["mouthOpen", "jawOpen", "viseme_aa"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = THREE.MathUtils.lerp(inf[dict[k]], mouthWave, 0.35);
          });
          ["viseme_O", "viseme_E", "mouthFunnel"].forEach((k) => {
            if (dict[k] !== undefined) inf[dict[k]] = THREE.MathUtils.lerp(inf[dict[k]], mouthAlt, 0.28);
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
      controls.dispose();
      renderer.dispose();
    };
    // Only reload GLB scenes when the actual model URL changes!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryUrl, secondaryUrl]);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-white/10 shadow-2xl`}
      style={{
        background: "radial-gradient(circle at 50% 35%, #4a4d54 0%, #2b2d32 54%, #181a1e 100%)",
      }}
    >
      <div ref={containerRef} className="relative h-full w-full cursor-grab active:cursor-grabbing" />

      {loadingCount > 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/30 backdrop-blur-sm">
          <div className="h-9 w-9 rounded-full border-2 border-teal-400 border-t-transparent animate-spin" />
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
