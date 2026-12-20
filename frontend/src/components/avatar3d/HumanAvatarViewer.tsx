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

export type CameraView = "front" | "side" | "back" | "face" | "full";

interface HumanAvatarViewerProps {
  character: CharacterData;
  buddyCharacter?: CharacterData | null;
  cameraView?: CameraView;
  isSpeaking?: boolean;
  heightClass?: string;
  showControls?: boolean;
}

export function HumanAvatarViewer({
  character,
  buddyCharacter = null,
  cameraView = "full",
  isSpeaking = false,
  heightClass = "h-[460px] sm:h-[540px]",
  showControls = true,
}: HumanAvatarViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const avatarRigRef = useRef<StylizedRig | null>(null);
  const buddyRigRef = useRef<StylizedRig | null>(null);
  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;

  const [view, setView] = useState<CameraView>(cameraView);
  const [liveExpr, setLiveExpr] = useState<ExpressionType | null>(null);
  const [exporting, setExporting] = useState(false);

  const isDuo = Boolean(buddyCharacter);

  // Sync cameraView prop smoothly
  useEffect(() => {
    setView(cameraView);
  }, [cameraView]);

  // Apply live expression override smoothly without rebuilding the mesh!
  useEffect(() => {
    if (avatarRigRef.current) {
      avatarRigRef.current.expression = liveExpr || character.expression;
    }
    if (buddyRigRef.current) {
      buddyRigRef.current.expression = buddyCharacter?.expression || character.expression;
    }
  }, [liveExpr, character.expression, buddyCharacter?.expression]);

  // Update pose instantly without rebuilding the mesh
  useEffect(() => {
    if (avatarRigRef.current) {
      avatarRigRef.current.pose = character.pose;
    }
    if (buddyRigRef.current && buddyCharacter) {
      buddyRigRef.current.pose = buddyCharacter.pose;
    }
  }, [character.pose, buddyCharacter]);

  // Initialize dreamy pastel pink / lavender / sky-blue studio scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Signature soft pastel gradient backdrop matching the reference image!
    const backdropTex = createPastelStudioBackdrop();
    scene.background = backdropTex;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 520;
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 60);
    camera.position.set(0, 1.38, isDuo ? 4.45 : 3.55);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Glossy studio IBL reflections so eyes, hair & vinyl skin gleam beautifully!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.65;

    // Pastel Studio 3-Point + Pink/Blue Rim Lighting
    const hemi = new THREE.HemisphereLight(0xfff5fb, 0xd8c8ff, 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7f2, 1.55);
    key.position.set(1.8, 3.6, 4.0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.bias = -0.0005;
    key.shadow.radius = 4;
    scene.add(key);

    // Warm pink left rim light (matches reference left glow!)
    const pinkRim = new THREE.PointLight(0xff7ec3, 3.8, 9);
    pinkRim.position.set(-2.6, 1.9, 1.2);
    scene.add(pinkRim);

    // Cool sky-blue right rim light (matches reference right glow!)
    const blueRim = new THREE.PointLight(0x6ee7ff, 3.8, 9);
    blueRim.position.set(2.6, 1.9, 1.2);
    scene.add(blueRim);

    // Soft glossy reflective pastel studio floor disc
    const floorGeo = new THREE.CircleGeometry(5.5, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf4edff,
      roughness: 0.34,
      metalness: 0.06,
      transparent: true,
      opacity: 0.72,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle glowing pink & cyan neon tube bars along back floor horizon
    const neonBarGeo = new THREE.CapsuleGeometry(0.045, 2.1, 6, 16);
    neonBarGeo.rotateZ(Math.PI / 2);
    const pinkBarMat = new THREE.MeshBasicMaterial({ color: 0xff80c8 });
    const cyanBarMat = new THREE.MeshBasicMaterial({ color: 0x70eaff });
    const pinkBar = new THREE.Mesh(neonBarGeo, pinkBarMat);
    pinkBar.position.set(-1.55, 0.06, -1.8);
    scene.add(pinkBar);
    const cyanBar = new THREE.Mesh(neonBarGeo, cyanBarMat);
    cyanBar.position.set(1.55, 0.06, -1.8);
    scene.add(cyanBar);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.45;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.target.set(0, 1.12, 0);
    controls.update();
    controlsRef.current = controls;

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (avatarRigRef.current) {
        animateStylizedRig(avatarRigRef.current, t, isSpeakingRef.current && !buddyRigRef.current);
      }
      if (buddyRigRef.current) {
        animateStylizedRig(buddyRigRef.current, t, isSpeakingRef.current);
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
      neonBarGeo.dispose();
      pinkBarMat.dispose();
      cyanBarMat.dispose();
      if (avatarRigRef.current) {
        disposeStylizedRig(avatarRigRef.current);
        avatarRigRef.current = null;
      }
      if (buddyRigRef.current) {
        disposeStylizedRig(buddyRigRef.current);
        buddyRigRef.current = null;
      }
      renderer.dispose();
    };
  }, [isDuo]);

  // Rebuild primary character whenever customization changes (super fast & clean disposal!)
  const charKey = JSON.stringify({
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
      disposeStylizedRig(avatarRigRef.current);
      avatarRigRef.current = null;
    }
    const rig = buildStylizedCharacter(character);
    rig.expression = liveExpr || character.expression;
    rig.pose = character.pose;
    rig.root.position.set(buddyCharacter ? -0.58 : 0, 0, 0);
    rig.root.rotation.y = buddyCharacter ? 0.14 : 0;
    scene.add(rig.root);
    avatarRigRef.current = rig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charKey, Boolean(buddyCharacter)]);

  // Rebuild buddy character in Duo view
  const buddyKey = buddyCharacter
    ? JSON.stringify({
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
      disposeStylizedRig(buddyRigRef.current);
      buddyRigRef.current = null;
    }
    if (!buddyCharacter) return;
    const rig = buildStylizedCharacter(buddyCharacter);
    rig.expression = buddyCharacter.expression;
    rig.pose = buddyCharacter.pose;
    rig.root.position.set(0.58, 0, 0);
    rig.root.rotation.y = -0.14;
    scene.add(rig.root);
    buddyRigRef.current = rig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddyKey]);

  // Move camera smoothly on view preset clicks
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (isDuo) {
      if (view === "face") {
        cam.position.set(0, 1.65, 2.95);
        ctrl.target.set(0, 1.54, 0);
      } else if (view === "side") {
        cam.position.set(3.8, 1.4, 1.4);
        ctrl.target.set(0, 1.08, 0);
      } else if (view === "back") {
        cam.position.set(0, 1.42, -4.3);
        ctrl.target.set(0, 1.08, 0);
      } else {
        cam.position.set(0, 1.38, 4.45);
        ctrl.target.set(0, 1.06, 0);
      }
    } else if (view === "face") {
      cam.position.set(0, 1.66, 2.08);
      ctrl.target.set(0, 1.62, 0);
    } else if (view === "side") {
      cam.position.set(3.2, 1.3, 0.2);
      ctrl.target.set(0, 1.08, 0);
    } else if (view === "back") {
      cam.position.set(0, 1.35, -3.5);
      ctrl.target.set(0, 1.08, 0);
    } else {
      cam.position.set(0, 1.32, 3.55);
      ctrl.target.set(0, 1.05, 0);
    }
    ctrl.update();
  }, [view, isDuo]);

  const handleExportGLB = async () => {
    const rig = avatarRigRef.current;
    if (!rig || exporting) return;
    setExporting(true);
    try {
      const safeName = (character.name || "buddyai-character").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await exportCharacterToGLB(rig, `${safeName}.glb`);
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
      className={`relative w-full ${heightClass} rounded-[2rem] overflow-hidden border border-pink-200/50 shadow-[0_24px_70px_-20px_rgba(168,85,247,0.45)]`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {showControls && (
        <>
          {/* Top-right Download .GLB button */}
          <button
            onClick={handleExportGLB}
            disabled={exporting}
            title="Download real 3D .GLB model"
            className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/75 hover:bg-white text-violet-950 border border-violet-200/70 px-3 py-1.5 text-[11px] font-bold shadow-sm backdrop-blur-md transition disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-pink-500" />
            {exporting ? "Exporting..." : ".GLB"}
          </button>

          {/* Bottom-left camera view switcher */}
          <div className="absolute bottom-3.5 left-3.5 flex flex-wrap gap-1 rounded-full bg-white/75 border border-violet-200/70 p-1 backdrop-blur-md shadow-sm">
            {(["front", "face", "side", "back", "full"] as CameraView[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize transition ${
                  view === v
                    ? "bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 text-white shadow"
                    : "text-violet-900/75 hover:text-violet-950 hover:bg-white/60"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Bottom-right live expression emoji strip */}
          <div className="hidden sm:flex absolute bottom-3.5 right-3.5 gap-1 rounded-full bg-white/75 border border-violet-200/70 p-1 backdrop-blur-md shadow-sm">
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
