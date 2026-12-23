import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  OrbitControls,
  useAnimations,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

import img from "../../../public/models/mizu.glb";
// Put your character model here: public/models/mizu.glb
const MIZU_MODEL_URL = {img};

const COLORS = {
  background: "#f8f5fa",
  disc: "#26084d",
  ring: "#a020f0",
  glow: "#d8a5ff",
};

function normalizeCharacter(sourceScene, targetHeight = 3.55) {
  const character = clone(sourceScene);
  character.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(character);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);

  // Normalize different GLB export scales and place the feet at local y=0.
  const scale = size.y > 0 ? targetHeight / size.y : 1;
  character.scale.multiplyScalar(scale);
  character.position.set(
    -center.x * scale,
    -bounds.min.y * scale,
    -center.z * scale
  );

  character.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    if (object.material) {
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach((material) => {
        material.needsUpdate = true;
      });
    }
  });

  return character;
}

function findMorphIndex(dictionary, candidates) {
  if (!dictionary) return undefined;
  const entries = Object.entries(dictionary);
  for (const candidate of candidates) {
    const found = entries.find(([name]) => name.toLowerCase() === candidate.toLowerCase());
    if (found) return found[1];
  }
  return undefined;
}

function MizuCharacter({ state = "idle", audioLevel = 0, blinking = false }) {
  const rootRef = useRef();
  const blinkRef = useRef(0);
  const blinkTimerRef = useRef(2.5);
  const { scene, animations } = useGLTF(MIZU_MODEL_URL);
  const model = useMemo(() => normalizeCharacter(scene), [scene]);
  const { actions, names } = useAnimations(animations, rootRef);

  // Play a matching animation clip if the GLB contains one.
  useEffect(() => {
    const statePatterns = {
      idle: /idle|breath|stand/i,
      listening: /listen|attentive|hear/i,
      thinking: /think|wonder|look/i,
      speaking: /speak|talk|chat/i,
      happy: /happy|joy|smile|celebrat/i,
    };
    const pattern = statePatterns[state] || statePatterns.idle;
    const selectedName = names.find((name) => pattern.test(name)) ||
      (state !== "idle" ? names.find((name) => /idle|breath|stand/i.test(name)) : names[0]);

    Object.values(actions).forEach((action) => action?.fadeOut(0.18));
    if (selectedName && actions[selectedName]) {
      const action = actions[selectedName];
      action.reset().fadeIn(0.22).play();
    }

    return () => {
      if (selectedName && actions[selectedName]) actions[selectedName].fadeOut(0.15);
    };
  }, [state, actions, names]);

  useFrame((frame, delta) => {
    const time = frame.clock.elapsedTime;
    const isThinking = state === "thinking";
    const isHappy = state === "happy";
    const isListening = state === "listening";

    // Gentle idle motion remains active even when the GLB has no animation clips.
    if (rootRef.current) {
      rootRef.current.position.y = -1.78 + Math.sin(time * 1.45) * 0.018;
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        isThinking ? 0.10 : isListening ? -0.045 : Math.sin(time * 0.45) * 0.018,
        3.5,
        delta
      );
      rootRef.current.rotation.z = THREE.MathUtils.damp(
        rootRef.current.rotation.z,
        isHappy ? -0.025 : 0,
        3.5,
        delta
      );
    }

    // Automatic blink. A blink morph target must exist in the GLB for eyelids to move.
    blinkTimerRef.current -= delta;
    if (blinkTimerRef.current <= 0) {
      blinkRef.current = 1;
      blinkTimerRef.current = 2.4 + Math.random() * 2.8;
    }
    blinkRef.current = THREE.MathUtils.damp(blinkRef.current, 0, 17, delta);
    const blinkValue = blinking ? 1 : blinkRef.current;

    model.traverse((object) => {
      if (!object.isMesh || !object.morphTargetDictionary || !object.morphTargetInfluences) return;
      const dictionary = object.morphTargetDictionary;
      const influences = object.morphTargetInfluences;

      const blinkIndex = findMorphIndex(dictionary, [
        "Blink", "EyeBlink", "Eye_Blink", "Blink_L", "Blink_R", "eyeBlinkLeft", "eyeBlinkRight",
      ]);
      const mouthIndex = findMorphIndex(dictionary, [
        "MouthOpen", "Mouth_Open", "JawOpen", "jawOpen", "viseme_aa", "Aah",
      ]);
      const smileIndex = findMorphIndex(dictionary, ["Smile", "smile", "MouthSmile"]);

      if (blinkIndex !== undefined) influences[blinkIndex] = blinkValue;
      if (mouthIndex !== undefined) {
        const level = THREE.MathUtils.clamp(Number(audioLevel) || 0, 0, 1);
        influences[mouthIndex] = state === "speaking"
          ? Math.min(1, 0.12 + level * 0.88)
          : 0;
      }
      if (smileIndex !== undefined) influences[smileIndex] = isHappy ? 0.85 : 0.12;
    });
  });

  return (
    <group ref={rootRef} position={[0, -1.78, 0]}>
      <primitive object={model} />
    </group>
  );
}

function PurpleBackground() {
  return (
    <group position={[0, 0, -1.3]}>
      <mesh>
        <circleGeometry args={[2.05, 128]} />
        <meshBasicMaterial color={COLORS.disc} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <ringGeometry args={[2.02, 2.10, 128]} />
        <meshBasicMaterial color={COLORS.ring} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <ringGeometry args={[1.99, 2.02, 128]} />
        <meshBasicMaterial color={COLORS.glow} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Scene({ state, audioLevel, blinking }) {
  return (
    <>
      <color attach="background" args={[COLORS.background]} />
      <ambientLight intensity={1.35} />
      <directionalLight position={[3, 5, 5]} intensity={2.2} color="#fff1e8" castShadow />
      <pointLight position={[-3, 2, 3]} intensity={18} color="#d8b4fe" />
      <pointLight position={[3, -1, 2]} intensity={12} color="#9333ea" />
      <PurpleBackground />
      <Suspense fallback={null}>
        <MizuCharacter state={state} audioLevel={audioLevel} blinking={blinking} />
        <Environment preset="studio" />
        <ContactShadows position={[0, -1.82, 0]} opacity={0.28} scale={4.5} blur={2.2} />
      </Suspense>
    </>
  );
}

export default function Mizu3D({
  state = "idle",
  audioLevel = 0,
  blinking = false,
  interactive = false,
  className = "",
  style = {},
}) {
  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        minHeight: 320,
        borderRadius: 20,
        overflow: "hidden",
        background: COLORS.background,
        ...style,
      }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.05, 6.3], fov: 38 }}
        gl={{ antialias: true, alpha: false }}
      >
        <Scene state={state} audioLevel={audioLevel} blinking={blinking} />
        {interactive && (
          <OrbitControls
            enablePan={false}
            enableZoom
            minDistance={4.4}
            maxDistance={8}
            target={[0, 0, 0]}
          />
        )}
      </Canvas>
    </div>
  );
}

useGLTF.preload(MIZU_MODEL_URL);
