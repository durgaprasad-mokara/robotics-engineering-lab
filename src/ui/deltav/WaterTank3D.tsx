'use client';
import { Html, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type * as THREE from 'three';

export interface WaterTank3DProps {
  levelPct: number;
  pumping: boolean;
  relayOn: boolean;
  sensorConnected: boolean;
  fault: string;
  exploded?: boolean;
  showLabels?: boolean;
  selectedId?: string | null;
  hiddenIds?: Record<string, boolean>;
  resetKey?: number;
  onSelect?: (id: string) => void;
}

function CameraReset({ resetKey }: { resetKey: number }) {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 3.2, 5.2);
    camera.lookAt(0, 0.8, 0);
  }, [resetKey, camera]);
  return null;
}

function TankScene({
  levelPct, pumping, relayOn, sensorConnected, fault,
  exploded = false, showLabels = true, selectedId = null, hiddenIds = {}, resetKey = 0, onSelect,
}: WaterTank3DProps) {
  const rotorRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (rotorRef.current && pumping) rotorRef.current.rotation.z += dt * 10;
    if (pulseRef.current && sensorConnected) {
      const s = 1 + ((Date.now() % 1000) / 1000) * 0.6;
      pulseRef.current.scale.set(s, 1, s);
    }
  });

  const waterHeight = Math.max(0.05, (levelPct / 100) * 2.2);
  const ex = exploded ? 0.65 : 0;

  const Label = ({ id, text }: { id: string; text: string }) =>
    showLabels ? (
      <Html distanceFactor={8} position={[0, 0.55, 0]}>
        <button
          onClick={(e) => { e.stopPropagation(); onSelect?.(id); }}
          style={{
            padding: '2px 6px',
            fontSize: 10,
            fontWeight: 700,
            borderRadius: 4,
            border: selectedId === id ? '1px solid #f97316' : '1px solid #475569',
            background: selectedId === id ? '#f97316' : 'rgba(15,23,42,0.9)',
            color: '#fff',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
          }}
        >
          {text}
        </button>
      </Html>
    ) : null;

  return (
    <>
      <CameraReset resetKey={resetKey} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 8, 5]} intensity={1.1} />

      {/* Base Bench */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[7.8, 0.2, 4.6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>

      {/* Water Tank */}
      {!hiddenIds.tank && (
        <group position={[1.4 + ex, 0, 0]} onClick={(e) => { e.stopPropagation(); onSelect?.('tank'); }}>
          <mesh position={[0, 1.3, 0]}>
            <cylinderGeometry args={[1.0, 1.0, 2.6, 28, 1, true]} />
            <meshStandardMaterial color={selectedId === 'tank' ? '#f97316' : '#64748b'} transparent opacity={0.35} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[1.02, 1.02, 0.08, 28]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <mesh position={[0, 0.06 + waterHeight / 2, 0]}>
            <cylinderGeometry args={[0.94, 0.94, waterHeight, 28]} />
            <meshStandardMaterial color={levelPct <= 25 ? '#f59e0b' : '#0ea5e9'} transparent opacity={0.78} />
          </mesh>
          <group position={[0, 2.65, 0]}><Label id="tank" text={`Water Tank (${levelPct}%)`} /></group>
        </group>
      )}

      {/* JSN-SR04T Ultrasonic Probe */}
      {!hiddenIds.sensor && (
        <group position={[1.4 + ex, 2.65 + ex * 0.7, 0]} onClick={(e) => { e.stopPropagation(); onSelect?.('sensor'); }}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.18, 0.22, 16]} />
            <meshStandardMaterial color={selectedId === 'sensor' ? '#f97316' : sensorConnected ? '#38bdf8' : '#ef4444'} />
          </mesh>
          {sensorConnected && (
            <mesh ref={pulseRef} position={[0, -0.2, 0]}>
              <ringGeometry args={[0.12, 0.18, 24]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.5} side={2} />
            </mesh>
          )}
          <Label id="sensor" text="JSN-SR04T" />
        </group>
      )}

      {/* Inlet & Outlet Pipes */}
      <mesh position={[0.25, 2.45 + ex * 0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 1.8, 12]} />
        <meshStandardMaterial color={pumping ? '#38bdf8' : '#64748b'} />
      </mesh>
      <mesh position={[2.6 + ex, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 0.6, 12]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* 12V DC Water Pump */}
      {!hiddenIds.pump && (
        <group position={[-0.7, 0.4 + ex * 0.3, 0]} onClick={(e) => { e.stopPropagation(); onSelect?.('pump'); }}>
          <mesh>
            <boxGeometry args={[0.7, 0.55, 0.55]} />
            <meshStandardMaterial color={selectedId === 'pump' ? '#f97316' : pumping ? '#16a34a' : '#334155'} />
          </mesh>
          <mesh ref={rotorRef} position={[0, 0, 0.3]}>
            <boxGeometry args={[0.32, 0.08, 0.06]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <Label id="pump" text={pumping ? '12V Pump (ON)' : '12V Pump (OFF)'} />
        </group>
      )}

      {/* 5V Relay Module */}
      {!hiddenIds.relay && (
        <group position={[-1.7 - ex * 0.3, 0.25 + ex * 0.2, 0.7 + ex * 0.4]} onClick={(e) => { e.stopPropagation(); onSelect?.('relay'); }}>
          <mesh>
            <boxGeometry args={[0.65, 0.28, 0.5]} />
            <meshStandardMaterial color={selectedId === 'relay' ? '#f97316' : '#1d4ed8'} />
          </mesh>
          <mesh position={[0.18, 0.16, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color={relayOn ? '#22c55e' : '#475569'} emissive={relayOn ? '#22c55e' : '#000'} />
          </mesh>
          <Label id="relay" text={relayOn ? '5V Relay (ON)' : '5V Relay'} />
        </group>
      )}

      {/* ESP32 DevKit */}
      {!hiddenIds.esp32 && (
        <group position={[-2.5 - ex * 0.6, 0.2 + ex * 0.3, -0.4]} onClick={(e) => { e.stopPropagation(); onSelect?.('esp32'); }}>
          <mesh>
            <boxGeometry args={[0.9, 0.18, 0.55]} />
            <meshStandardMaterial color={selectedId === 'esp32' ? '#f97316' : '#0f172a'} />
          </mesh>
          <mesh position={[-0.25, 0.11, 0]}>
            <sphereGeometry args={[0.05, 12, 12]} />
            <meshStandardMaterial color={fault !== 'NONE' ? '#ef4444' : '#38bdf8'} emissive={fault !== 'NONE' ? '#ef4444' : '#38bdf8'} />
          </mesh>
          <Label id="esp32" text="ESP32 DevKit V1" />
        </group>
      )}

      {/* 12V Regulated Power Supply */}
      {!hiddenIds.psu && (
        <group position={[-1.7 - ex * 0.3, 0.28, -1.0 - ex * 0.4]} onClick={(e) => { e.stopPropagation(); onSelect?.('psu'); }}>
          <mesh>
            <boxGeometry args={[0.75, 0.35, 0.55]} />
            <meshStandardMaterial color={selectedId === 'psu' ? '#f97316' : '#475569'} />
          </mesh>
          <Label id="psu" text="12V / 5V PSU" />
        </group>
      )}

      <OrbitControls enablePan enableZoom enableRotate />
    </>
  );
}

export default function WaterTank3D(props: WaterTank3DProps) {
  return (
    <div style={{ width: '100%', height: 360, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--ln)', background: '#0b1322', position: 'relative' }}>
      <Canvas camera={{ position: [0, 3.2, 5.2], fov: 45 }}>
        <TankScene {...props} />
      </Canvas>
      <div style={{ position: 'absolute', bottom: 6, left: 10, fontSize: 11, color: '#94a3b8', pointerEvents: 'none' }}>
        Approximate Educational 3D Assembly (drag to orbit, scroll to zoom, click labels to inspect) — not physical hardware
      </div>
    </div>
  );
}
