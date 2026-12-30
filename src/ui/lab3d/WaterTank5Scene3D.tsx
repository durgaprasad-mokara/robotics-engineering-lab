'use client';
import { Html, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { FiveTankSystemState } from '@/engine/lab3d/waterTank5Sim';

export type SceneViewMode =
  | 'physical'
  | 'wiring'
  | 'network'
  | 'dataflow'
  | 'cloud'
  | 'dashboard';

interface Props {
  state: FiveTankSystemState;
  selectedTankId: string;
  viewMode: SceneViewMode;
  onSelectTank: (id: string) => void;
}

function SignalPulse({ from, to, active, color }: { from: [number, number, number]; to: [number, number, number]; active: boolean; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    if (!active) {
      ref.current.visible = false;
      return;
    }
    ref.current.visible = true;
    const t = (clock.getElapsedTime() * 0.7) % 1;
    ref.current.position.set(
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * 0.35,
      from[2] + (to[2] - from[2]) * t,
    );
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.09, 12, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
    </mesh>
  );
}

export default function WaterTank5Scene3D({ state, selectedTankId, viewMode, onSelectTank }: Props) {
  const showGateway = viewMode !== 'physical';
  const showCloud = viewMode === 'dataflow' || viewMode === 'cloud' || viewMode === 'network';

  return (
    <div style={{ width: '100%', height: 390, background: '#070d18', borderRadius: 8, border: '1px solid var(--ln)', overflow: 'hidden' }}>
      <Canvas camera={{ position: [0, 4.4, 8.2], fov: 46 }}>
        <ambientLight intensity={0.65} />
        <directionalLight position={[6, 10, 5]} intensity={1.1} />
        <OrbitControls enableDamping dampingFactor={0.08} />

        {/* Ground Pad */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
          <planeGeometry args={[14, 7]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <gridHelper args={[14, 14, '#1e293b', '#172033']} position={[0, -1.19, 0]} />

        {/* 5 Water Tanks + Radar Sensors + Field Nodes */}
        {state.tanks.map((tank, idx) => {
          const x = (idx - 2) * 2.15;
          const selected = tank.tankId === selectedTankId;
          const alarmHigh = tank.levelPercent >= state.highAlarmPct;
          const alarmLow = tank.levelPercent <= state.lowAlarmPct;
          const waterH = Math.max(0.08, (tank.levelPercent / 100) * 1.9);
          const waterColor = alarmHigh ? '#ef4444' : alarmLow ? '#f59e0b' : '#38bdf8';

          return (
            <group key={tank.tankId} position={[x, 0, -0.8]} onClick={() => onSelectTank(tank.tankId)}>
              {/* Tank Shell */}
              <mesh position={[0, -0.2, 0]}>
                <cylinderGeometry args={[0.68, 0.68, 2.0, 24]} />
                <meshStandardMaterial color={selected ? '#60a5fa' : '#334155'} transparent opacity={0.28} />
              </mesh>

              {/* Water Fill */}
              <mesh position={[0, -1.2 + waterH / 2, 0]}>
                <cylinderGeometry args={[0.63, 0.63, waterH, 24]} />
                <meshStandardMaterial color={waterColor} transparent opacity={0.82} />
              </mesh>

              {/* Radar Sensor Mounted on Top */}
              <mesh position={[0, 0.92, 0]}>
                <cylinderGeometry args={[0.16, 0.12, 0.24, 16]} />
                <meshStandardMaterial color="#ff7a3d" />
              </mesh>

              {/* Radar Measurement Beam Cone */}
              <mesh position={[0, 0.4, 0]}>
                <coneGeometry args={[0.35, 0.85, 16, 1, true]} />
                <meshStandardMaterial color="#38bdf8" transparent opacity={0.18} wireframe />
              </mesh>

              {/* Field Telemetry Node (RS485-LN / RAK3172) */}
              <mesh position={[0, -0.85, 0.95]}>
                <boxGeometry args={[0.45, 0.3, 0.22]} />
                <meshStandardMaterial color={tank.online ? '#22c55e' : '#ef4444'} />
              </mesh>

              {/* Animated Signal Pulse to Gateway */}
              <SignalPulse
                from={[0, -0.7, 0.95]}
                to={[-x, -0.2, 2.5]}
                active={state.running && tank.online && state.gatewayOnline}
                color="#6fd08c"
              />

              <Html position={[0, 1.38, 0]} center>
                <div
                  style={{
                    background: selected ? '#1d4ed8' : 'rgba(11,19,34,0.88)',
                    border: `1px solid ${selected ? '#93c5fd' : '#334155'}`,
                    borderRadius: 5,
                    padding: '2px 7px',
                    fontSize: 11,
                    color: '#f8fafc',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  <strong>{tank.label}</strong>: {tank.levelPercent}%
                </div>
              </Html>
            </group>
          );
        })}

        {/* RAK7268V2 LoRaWAN Gateway */}
        {showGateway && (
          <group position={[0, -0.5, 1.8]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[1.1, 0.28, 0.65]} />
              <meshStandardMaterial color={state.gatewayOnline ? '#1d4ed8' : '#7f1d1d'} />
            </mesh>
            {/* LoRa Antenna */}
            <mesh position={[0.38, 0.45, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.7, 10]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
            <Html position={[0, 0.95, 0]} center>
              <div style={{ background: '#0f172a', border: '1px solid #3b82f6', borderRadius: 5, padding: '2px 8px', fontSize: 11, color: '#93c5fd', whiteSpace: 'nowrap' }}>
                RAK7268V2 Gateway ({state.regionalBand}) · {state.gatewayOnline ? 'ONLINE' : 'OFFLINE'}
              </div>
            </Html>
          </group>
        )}

        {/* Cloud & MQTT Broker Node */}
        {showCloud && (
          <group position={[3.6, 0.9, 1.8]}>
            <mesh>
              <icosahedronGeometry args={[0.48, 1]} />
              <meshStandardMaterial color={state.mqttConnected ? '#0ea5e9' : '#64748b'} wireframe />
            </mesh>
            <SignalPulse
              from={[-3.6, -1.4, 0]}
              to={[0, 0, 0]}
              active={state.running && state.gatewayOnline && state.mqttConnected}
              color="#38bdf8"
            />
            <Html position={[0, 0.75, 0]} center>
              <div style={{ background: '#0f172a', border: '1px solid #38bdf8', borderRadius: 5, padding: '2px 8px', fontSize: 11, color: '#e0f2fe', whiteSpace: 'nowrap' }}>
                ChirpStack → MQTT → Cloud DB
              </div>
            </Html>
          </group>
        )}
      </Canvas>
    </div>
  );
}
