"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sky, Grid, Html } from "@react-three/drei";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGameStore } from "../store/useGameStore";

function useKeyboard() {
  const pressed = useRef<Set<string>>(new Set());
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => pressed.current.add(e.code);
    const onUp = (e: KeyboardEvent) => pressed.current.delete(e.code);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);
  return pressed;
}

function Plane({ onInit }: { onInit?: (group: THREE.Group) => void }) {
  const group = useRef<THREE.Group>(null!);
  const velocity = useRef(new THREE.Vector3(0, 0, -40));
  const angularVel = useRef(new THREE.Vector3()); // pitch(x), yaw(y), roll(z)
  const throttle = useRef(0.6); // 0..1
  const keys = useKeyboard();
  const setTelemetry = useGameStore((s) => s.setTelemetry);

  useEffect(() => {
    if (group.current && onInit) onInit(group.current);
  }, [onInit]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const k = keys.current;

    // Controls
    const pitchInput = (k.has("KeyW") ? 1 : 0) + (k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") ? 1 : 0) - (k.has("ArrowDown") ? 1 : 0);
    const yawInput = (k.has("KeyD") ? 1 : 0) + (k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) - (k.has("ArrowLeft") ? 1 : 0);
    const rollInput = (k.has("KeyE") ? 1 : 0) - (k.has("KeyQ") ? 1 : 0);
    const throttleUp = (k.has("ShiftLeft") || k.has("ShiftRight")) ? 1 : 0;
    const throttleDown = (k.has("Space")) ? 1 : 0;

    throttle.current = THREE.MathUtils.clamp(throttle.current + (throttleUp - throttleDown) * dt * 0.5, 0.05, 1.5);

    const maxTurnRate = 1.8; // rad/s
    angularVel.current.x = THREE.MathUtils.damp(angularVel.current.x, pitchInput * maxTurnRate, 6, dt);
    angularVel.current.y = THREE.MathUtils.damp(angularVel.current.y, yawInput * maxTurnRate, 6, dt);
    angularVel.current.z = THREE.MathUtils.damp(angularVel.current.z, -rollInput * maxTurnRate, 6, dt);

    // Apply rotation
    g.rotation.x += angularVel.current.x * dt;
    g.rotation.y += angularVel.current.y * dt;
    g.rotation.z += angularVel.current.z * dt;

    // Forward direction
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(g.quaternion).normalize();

    // Lift: simplistic - depends on forward speed and pitch
    const speedTarget = 40 + throttle.current * 120;
    const currentSpeed = velocity.current.length();
    const newSpeed = THREE.MathUtils.damp(currentSpeed, speedTarget, 1.5, dt);
    velocity.current.copy(forward).multiplyScalar(newSpeed);

    // Gravity and lift correction
    const gravity = new THREE.Vector3(0, -9.8, 0);
    const lift = new THREE.Vector3(0, newSpeed * 0.08, 0); // crude lift
    velocity.current.addScaledVector(gravity, dt).addScaledVector(lift, dt);

    // Move
    g.position.addScaledVector(velocity.current, dt);

    // Telemetry
    const headingDeg = (THREE.MathUtils.radToDeg(g.rotation.y) % 360 + 360) % 360;
    setTelemetry({ speed: newSpeed * 1.94384, altitude: g.position.y, headingDeg });
  });

  return (
    <group ref={group}>
      {/* Simple plane model */}
      <mesh castShadow>
        <cylinderGeometry args={[0.5, 0.8, 6, 16]} />
        <meshStandardMaterial color="#b9c6ff" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.2, 1]}>
        <boxGeometry args={[3.2, 0.1, 2]} />
        <meshStandardMaterial color="#a2b6ff" />
      </mesh>
      <mesh position={[0, -0.2, -2]}>
        <boxGeometry args={[0.1, 1.6, 2.6]} />
        <meshStandardMaterial color="#a2b6ff" />
      </mesh>
      <mesh position={[0, 0.2, -2.8]}>
        <boxGeometry args={[2.6, 0.1, 1.2]} />
        <meshStandardMaterial color="#a2b6ff" />
      </mesh>
    </group>
  );
}

function Rings({ planeRef }: { planeRef: React.RefObject<THREE.Group> }) {
  const [cleared, setCleared] = useState<Set<number>>(new Set());
  const setRings = useGameStore((s) => s.setRings);

  const rings = useMemo(() => {
    const list: { position: THREE.Vector3; radius: number }[] = [];
    let z = -80;
    for (let i = 0; i < 20; i++) {
      const x = (Math.random() - 0.5) * 300;
      const y = Math.random() * 80 + 10;
      z -= 150 + Math.random() * 120;
      list.push({ position: new THREE.Vector3(x, y, z), radius: 12 });
    }
    return list;
  }, []);

  useEffect(() => {
    setRings(0, rings.length);
  }, [rings.length, setRings]);

  useFrame(() => {
    const plane = planeRef.current;
    if (!plane) return;
    rings.forEach((ring, idx) => {
      if (cleared.has(idx)) return;
      const d = plane.position.distanceTo(ring.position);
      if (d < ring.radius * 0.9) {
        setCleared((prev) => {
          const next = new Set(prev);
          next.add(idx);
          setRings(next.size, rings.length);
          return next;
        });
      }
    });
  });

  return (
    <group>
      {rings.map((ring, i) => (
        <group position={ring.position.toArray()} key={i}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[ring.radius, 0.6, 12, 64]} />
            <meshStandardMaterial color={cleared.has(i) ? "#22c55e" : "#f59e0b"} emissive={cleared.has(i) ? "#14532d" : "#78350f"} emissiveIntensity={0.8} />
          </mesh>
          {!cleared.has(i) && (
            <Html center distanceFactor={12} style={{ pointerEvents: "none" }}>
              <div style={{ fontSize: 12, opacity: 0.8 }}>Ring {i + 1}</div>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

function Scene() {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null!);
  const planeRef = useRef<THREE.Group>(null!);
  const [locked, setLocked] = useState(false);

  const onPlaneInit = (g: THREE.Group) => {
    planeRef.current = g;
  };

  useEffect(() => {
    const onClick = () => {
      const el = document.body as any;
      if (document.pointerLockElement) return;
      el.requestPointerLock?.();
    };
    const onPointerLockChange = () => setLocked(Boolean(document.pointerLockElement));
    window.addEventListener("click", onClick);
    document.addEventListener("pointerlockchange", onPointerLockChange);
    return () => {
      window.removeEventListener("click", onClick);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
    };
  }, []);

  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    if (!planeRef.current) return;
    // Mouse look when locked
    if (locked) {
      const movementX = (state.pointer.x * 0.0 + (state.events as any).controls?.movementX) || 0;
      const movementY = (state.pointer.y * 0.0 + (state.events as any).controls?.movementY) || 0;
      // Fallback: derive deltas from pointer lock events if available
      const dx = (document as any)._dx ?? 0;
      const dy = (document as any)._dy ?? 0;
      (document as any)._dx = 0;
      (document as any)._dy = 0;
      const yawDelta = ((movementX || dx) * -0.0025);
      const pitchDelta = ((movementY || dy) * -0.0025);
      planeRef.current.rotation.y += yawDelta;
      planeRef.current.rotation.x += pitchDelta;
    }

    // Chase camera
    const desired = new THREE.Vector3(0, 3.5, 10)
      .applyQuaternion(planeRef.current.quaternion)
      .add(planeRef.current.position);
    cam.position.lerp(desired, 1 - Math.pow(0.001, dt));
    cam.lookAt(planeRef.current.position);
  });

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        (document as any)._dx = ((document as any)._dx || 0) + e.movementX;
        (document as any)._dy = ((document as any)._dy || 0) + e.movementY;
      }
    };
    window.addEventListener("mousemove", onMouseMove);
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[50, 100, -10]} intensity={1.2} castShadow />
      <Sky turbidity={8} rayleigh={1.2} mieCoefficient={0.005} mieDirectionalG={0.8} sunPosition={[100, 20, 100]} />
      <fog attach="fog" args={["#88a3d6", 120, 1200]} />

      <Plane onInit={onPlaneInit} />
      <Rings planeRef={planeRef} />

      {/* Ground */}
      <group position={[0, -2, 0]}>
        <Grid infiniteGrid cellSize={20} sectionColor={"#2b3a69"} cellColor={"#1a2444"} fadeDistance={600} fadeStrength={1} position={[0, 0, 0]} args={[60, 60]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[4000, 4000]} />
          <meshStandardMaterial color="#0c122a" />
        </mesh>
      </group>
    </>
  );
}

export default function FlightScene() {
  return (
    <Canvas className="canvas-root" camera={{ position: [0, 3, 10], fov: 70 }} shadows>
      <Scene />
    </Canvas>
  );
}
