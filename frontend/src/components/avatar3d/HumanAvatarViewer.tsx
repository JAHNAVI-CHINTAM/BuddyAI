"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Download } from "lucide-react";
import type { CharacterData, ExpressionType } from "@/lib/types";
import {
  animateStylizedRig,
  buildStylizedCharacter,
  createPastelStudioBackdrop,
  disposeStylizedRig,
  exportCharacterToGLB,
  type StylizedRig,
} from "./stylized-builder";
import {
  animateLegacyChibiRig,
  buildLegacyChibiCharacter,
  disposeLegacyChibiRig,
  type StylizedRig as LegacyRig,
} from "./stylized-legacy";

export type CameraView = "front" | "side" | "back" | "face" | "full" | "three_quarter";

interface HumanAvatarViewerProps {
  character: CharacterData;
  buddyCharacter?: CharacterData | null;
  cameraView?: CameraView;
  isSpeaking?: boolean;
  heightClass?: string;
  showControls?: boolean;
  engineVersion?: "bitmoji" | "legacy";
}

type AnyRig = StylizedRig | LegacyRig;

export function HumanAvatarViewer({
  character,
  buddyCharacter = null,
  cameraView = "full",
  isSpeaking = false,
  heightClass = "h-[460px] sm:h-[540px]",
  showControls = true,
  engineVersion = "bitmoji",
}: HumanAvatarViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const avatarRigRef = useRef<AnyRig | null>(null);
  const buddyRigRef = useRef<AnyRig | null>(null);
  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;

  const [view, setView] = useState<CameraView>(cameraView);
  const [liveExpr, setLiveExpr] = useState<ExpressionType | null>(null);
  const [exporting, setExporting] = useState(false);

  const isDuo = Boolean(buddyCharacter);
  const isLegacy = engineVersion === "legacy";

  useEffect(() => {
    setView(cameraView);
  }, [cameraView]);

  useEffect(() => {
    if (avatarRigRef.current) avatarRigRef.current.expression = liveExpr || character.expression;
    if (buddyRigRef.current) buddyRigRef.current.expression = buddyCharacter?.expression || character.expression;
  }, [liveExpr, character.expression, buddyCharacter?.expression]);

  useEffect(() => {
    if (avatarRigRef.current) avatarRigRef.current.pose = character.pose;
    if (buddyRigRef.current && buddyCharacter) buddyRigRef.current.pose = buddyCharacter.pose;
  }, [character.pose, buddyCharacter]);

  // Initialize crisp dimensional studio portrait scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const backdropTex = createPastelStudioBackdrop();
    scene.background = backdropTex;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 520;
    const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 60);
    camera.position.set(0, 1.38, isDuo ? 4.8 : 4.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.28;

    // Studio 3-point portrait lighting (sculpts cheeks, nose bridge, lips & hair cleanly!)
    const hemi = new THREE.HemisphereLight(0xfff8fc, 0xd4c6ec, 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4ea, 1.45);
    key.position.set(2.2, 3.5, 4.0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 5;
    scene.add(key);

    // Soft cool fill on opposite side for soft jawline definition
    const fill = new THREE.DirectionalLight(0xe4eeff, 0.5);
    fill.position.set(-2.8, 2.0, 2.5);
    scene.add(fill);

    // Subtle pastel rim lights behind shoulders to separate hair cleanly from cyclorama
    const pinkRim = new THREE.PointLight(0xff9cc8, 1.5, 10);
    pinkRim.position.set(-2.6, 2.2, -1.5);
    scene.add(pinkRim);
    const blueRim = new THREE.PointLight(0x9ce8ff, 1.5, 10);
    blueRim.position.set(2.6, 2.2, -1.5);
    scene.add(blueRim);

    // Soft grounded studio floor disc
    const floorGeo = new THREE.CircleGeometry(5.5, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeae2f8,
      roughness: 0.62,
      metalness: 0.02,
      transparent: true,
      opacity: 0.65,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.95;
    controls.maxDistance = 7.0;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.target.set(0, 1.15, 0);
    controls.update();
    controlsRef.current = controls;

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (avatarRigRef.current) {
        if (isLegacy) animateLegacyChibiRig(avatarRigRef.current as LegacyRig, t, isSpeakingRef.current && !buddyRigRef.current);
        else animateStylizedRig(avatarRigRef.current as StylizedRig, t, isSpeakingRef.current && !buddyRigRef.current);
      }
      if (buddyRigRef.current) {
        if (isLegacy) animateLegacyChibiRig(buddyRigRef.current as LegacyRig, t, isSpeakingRef.current);
        else animateStylizedRig(buddyRigRef.current as StylizedRig, t, isSpeakingRef.current);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 520;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      backdropTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      if (avatarRigRef.current) {
        if (isLegacy) disposeLegacyChibiRig(avatarRigRef.current as LegacyRig);
        else disposeStylizedRig(avatarRigRef.current as StylizedRig);
        avatarRigRef.current = null;
      }
      if (buddyRigRef.current) {
        if (isLegacy) disposeLegacyChibiRig(buddyRigRef.current as LegacyRig);
        else disposeStylizedRig(buddyRigRef.current as StylizedRig);
        buddyRigRef.current = null;
      }
      renderer.dispose();
    };
  }, [isDuo, isLegacy]);

  const charKey = JSON.stringify({
    engineVersion,
    role: character.role,
    gender: character.gender,
    face: character.face_params,
    body: character.body_params,
    hair: character.hair_params,
    makeup: character.makeup_params,
    outfit: character.outfit_params,
    tweaks: character.studio_tweaks,
  });

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (avatarRigRef.current) {
      scene.remove(avatarRigRef.current.root);
      if (isLegacy) disposeLegacyChibiRig(avatarRigRef.current as LegacyRig);
      else disposeStylizedRig(avatarRigRef.current as StylizedRig);
      avatarRigRef.current = null;
    }
    const rig = isLegacy ? buildLegacyChibiCharacter(character) : buildStylizedCharacter(character);
    rig.expression = liveExpr || character.expression;
    rig.pose = character.pose;
    rig.root.position.set(buddyCharacter ? (isLegacy ? -0.52 : -0.46) : 0, 0, 0);
    rig.root.rotation.y = buddyCharacter ? 0.1 : 0;
    scene.add(rig.root);
    avatarRigRef.current = rig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charKey, Boolean(buddyCharacter)]);

  const buddyKey = buddyCharacter
    ? JSON.stringify({
        engineVersion,
        role: buddyCharacter.role,
        gender: buddyCharacter.gender,
        face: buddyCharacter.face_params,
        body: buddyCharacter.body_params,
        hair: buddyCharacter.hair_params,
        makeup: buddyCharacter.makeup_params,
        outfit: buddyCharacter.outfit_params,
        tweaks: buddyCharacter.studio_tweaks,
      })
    : "";

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (buddyRigRef.current) {
      scene.remove(buddyRigRef.current.root);
      if (isLegacy) disposeLegacyChibiRig(buddyRigRef.current as LegacyRig);
      else disposeStylizedRig(buddyRigRef.current as StylizedRig);
      buddyRigRef.current = null;
    }
    if (!buddyCharacter) return;
    const rig = isLegacy ? buildLegacyChibiCharacter(buddyCharacter) : buildStylizedCharacter(buddyCharacter);
    rig.expression = buddyCharacter.expression;
    rig.pose = buddyCharacter.pose;
    rig.root.position.set(isLegacy ? 0.52 : 0.46, 0, 0);
    rig.root.rotation.y = -0.1;
    scene.add(rig.root);
    buddyRigRef.current = rig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddyKey]);

  // Smooth camera presets adapted to stylized human (~2.28 tall) vs legacy chibi
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const headY = isLegacy ? 1.56 : 1.96;
    if (isDuo) {
      if (view === "face") {
        cam.position.set(0, headY + 0.04, isLegacy ? 3.55 : 2.35);
        ctrl.target.set(0, headY - 0.04, 0);
      } else if (view === "three_quarter") {
        cam.position.set(2.35, 1.48, 4.15);
        ctrl.target.set(0, 1.15, 0);
      } else if (view === "side") {
        cam.position.set(4.5, 1.35, 0.35);
        ctrl.target.set(0, 1.15, 0);
      } else if (view === "back") {
        cam.position.set(0, 1.42, -5.0);
        ctrl.target.set(0, 1.15, 0);
      } else {
        cam.position.set(0, 1.38, 4.95);
        ctrl.target.set(0, 1.15, 0);
      }
    } else if (view === "face") {
      cam.position.set(0, headY + 0.02, isLegacy ? 2.32 : 1.56);
      ctrl.target.set(0, headY - 0.04, 0);
    } else if (view === "three_quarter") {
      cam.position.set(2.05, 1.4, 4.15);
      ctrl.target.set(0, 1.18, 0);
    } else if (view === "side") {
      cam.position.set(4.15, 1.32, 0.15);
      ctrl.target.set(0, 1.18, 0);
    } else if (view === "back") {
      cam.position.set(0, 1.34, -4.65);
      ctrl.target.set(0, 1.18, 0);
    } else {
      cam.position.set(0, 1.36, 4.9);
      ctrl.target.set(0, 1.18, 0);
    }
    ctrl.update();
  }, [view, isDuo, isLegacy]);

  const handleExportGLB = async () => {
    const rig = avatarRigRef.current;
    if (!rig || exporting) return;
    setExporting(true);
    try {
      const safeName = (character.name || "buddyai-character").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await exportCharacterToGLB(rig as StylizedRig, `${safeName}.glb`);
    } catch (e) {
      console.error("GLB export failed:", e);
    } finally {
      setExporting(false);
    }
  };

  const quickExprs: { id: ExpressionType; emoji: string }[] = [
    { id: "happy", emoji: "😊" },
    { id: "shy", emoji: "🤭" },
    { id: "laughing", emoji: "😄" },
    { id: "excited", emoji: "🤩" },
    { id: "surprised", emoji: "😲" },
    { id: "sleepy", emoji: "😴" },
  ];

  return (
    <div
      className={`relative w-full ${heightClass} rounded-[2rem] overflow-hidden border border-pink-200/50 shadow-[0_24px_70px_-20px_rgba(168,85,247,0.4)]`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {showControls && (
        <>
          <button
            onClick={handleExportGLB}
            disabled={exporting}
            title="Download real 3D .GLB model"
            className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/80 hover:bg-white text-violet-950 border border-violet-200/70 px-3 py-1.5 text-[11px] font-bold shadow-sm backdrop-blur-md transition disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-pink-500" />
            {exporting ? "Exporting..." : ".GLB"}
          </button>

          <div className="absolute bottom-3.5 left-3.5 flex flex-wrap gap-1 rounded-full bg-white/80 border border-violet-200/70 p-1 backdrop-blur-md shadow-sm">
            {(["front", "three_quarter", "face", "side", "back", "full"] as CameraView[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize transition ${
                  view === v
                    ? "bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 text-white shadow"
                    : "text-violet-900/75 hover:text-violet-950 hover:bg-white/60"
                }`}
              >
                {v === "three_quarter" ? "3/4" : v}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex absolute bottom-3.5 right-3.5 gap-1 rounded-full bg-white/80 border border-violet-200/70 p-1 backdrop-blur-md shadow-sm">
            {quickExprs.map((ex) => {
              const active = (liveExpr || character.expression) === ex.id;
              return (
                <button
                  key={ex.id}
                  onClick={() => setLiveExpr(ex.id)}
                  title={`Expression: ${ex.id}`}
                  className={`h-7 w-7 rounded-full text-sm transition flex items-center justify-center ${
                    active ? "bg-gradient-to-br from-pink-400 to-violet-500 scale-110 shadow" : "hover:bg-white/70"
                  }`}
                >
                  {ex.emoji}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
