import React, { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, MeshDistortMaterial, Float } from '@react-three/drei';
import * as THREE from 'three';

// Component to handle mouse parallax and camera rotation
function CameraRig() {
  const { camera, pointer } = useThree();
  
  useFrame((state) => {
    // Smoothly interpolate camera position based on cursor pointer coordinate
    const targetX = pointer.x * 2.2;
    const targetY = pointer.y * 2.2;
    
    // Smooth lerp
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY + 0.2, 0.04);
    camera.lookAt(0, 0, 0);
  });
  
  return null;
}

// Procedural Nebula cloud with real-time wave physics responding to mouse
function Nebula({ count = 1000, color = "#00f2fe", speed = 0.03, radius = 6 }) {
  const pointsRef = useRef();
  
  // Store initial positions to calculate wave displacement relative to origin
  const [positions, colors, initialPositions] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const initPos = new Float32Array(count * 3);
    const baseColor = new THREE.Color(color);
    
    for (let i = 0; i < count; i++) {
      // Spherical distribution
      const theta = THREE.MathUtils.randFloat(0, Math.PI * 2);
      const phi = THREE.MathUtils.randFloat(0, Math.PI);
      const r = THREE.MathUtils.randFloat(radius * 0.4, radius * 1.4);
      
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      
      initPos[i * 3] = x;
      initPos[i * 3 + 1] = y;
      initPos[i * 3 + 2] = z;
      
      // Inject color variation (hue shifting)
      const tempColor = baseColor.clone();
      tempColor.offsetHSL(THREE.MathUtils.randFloat(-0.08, 0.08), 0.2, 0);
      col[i * 3] = tempColor.r;
      col[i * 3 + 1] = tempColor.g;
      col[i * 3 + 2] = tempColor.b;
    }
    
    return [pos, col, initPos];
  }, [count, color, radius]);

  // Track cursor position and simulate wave distortions
  useFrame((state) => {
    if (pointsRef.current) {
      const time = state.clock.getElapsedTime();
      const { pointer } = state;
      
      // Base rotation affected by mouse
      pointsRef.current.rotation.y = time * speed + pointer.x * 0.4;
      pointsRef.current.rotation.x = time * (speed * 0.3) + pointer.y * 0.4;
      
      const geometry = pointsRef.current.geometry;
      const positionAttr = geometry.attributes.position;
      const array = positionAttr.array;
      
      // Dynamic mouse pointer coordinates
      const mouseX = pointer.x;
      const mouseY = pointer.y;

      // Apply ripple/wave math in JS (fast and updated directly in attribute buffer)
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const initX = initialPositions[idx];
        const initY = initialPositions[idx + 1];
        const initZ = initialPositions[idx + 2];
        
        // Distance from center
        const dist = Math.sqrt(initX * initX + initY * initY + initZ * initZ);
        
        // Mouse force based on alignment with the coordinates
        const dot = initX * mouseX + initY * mouseY;
        
        // Dynamic Wave formula: sin(time * freq - dist * length + mouse_alignment) * amplitude
        const wave = Math.sin(time * 1.8 - dist * 0.9 + dot * 0.25) * 0.38;
        
        // Displace points outwards/inwards (like a breathing nebula wave)
        array[idx] = initX + (initX / dist) * wave;
        array[idx + 1] = initY + (initY / dist) * wave;
        array[idx + 2] = initZ + (initZ / dist) * wave * 0.5;
      }
      
      positionAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.065}
        vertexColors
        transparent
        opacity={0.38}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// Glowing Dream Orb Component
function DreamOrb({ isAnalyzing }) {
  const orbRef = useRef();
  const [hovered, setHovered] = useState(false);
  const [mouseDistort, setMouseDistort] = useState(0.3);
  const [mouseSpeed, setMouseSpeed] = useState(1.2);
  
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const { pointer } = state;
    
    if (orbRef.current) {
      // Constant rotation
      orbRef.current.rotation.y = time * 0.15;
      orbRef.current.rotation.z = time * 0.1;
      
      // Calculate cursor speed/distance to drive material morphing
      const dist = Math.sqrt(pointer.x * pointer.x + pointer.y * pointer.y);
      
      // Lerping material properties based on mouse distance
      const targetDistort = isAnalyzing ? 0.8 : (0.28 + dist * 0.35 + (hovered ? 0.15 : 0));
      const targetSpeed = isAnalyzing ? 4.5 : (1.0 + dist * 2.2 + (hovered ? 1.0 : 0));
      
      setMouseDistort((prev) => THREE.MathUtils.lerp(prev, targetDistort, 0.08));
      setMouseSpeed((prev) => THREE.MathUtils.lerp(prev, targetSpeed, 0.08));
      
      // Scale pulsing
      const baseScale = isAnalyzing ? 1.6 : 1.35;
      const pulse = Math.sin(time * (isAnalyzing ? 4.5 : 1.6)) * (isAnalyzing ? 0.15 : 0.06);
      const targetScale = baseScale + pulse + (hovered ? 0.15 : 0) + (dist * 0.08);
      
      orbRef.current.scale.x = THREE.MathUtils.lerp(orbRef.current.scale.x, targetScale, 0.08);
      orbRef.current.scale.y = THREE.MathUtils.lerp(orbRef.current.scale.y, targetScale, 0.08);
      orbRef.current.scale.z = THREE.MathUtils.lerp(orbRef.current.scale.z, targetScale, 0.08);
    }
  });

  return (
    <Float 
      speed={isAnalyzing ? 4.5 : 1.6} 
      rotationIntensity={isAnalyzing ? 1.5 : 0.7} 
      floatIntensity={isAnalyzing ? 2.2 : 0.9}
    >
      <mesh
        ref={orbRef}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        position={[0, 0, 0]}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <MeshDistortMaterial
          color={isAnalyzing ? "#ff0844" : (hovered ? "#00f2fe" : "#8a2be2")}
          distort={mouseDistort}
          speed={mouseSpeed}
          roughness={0.12}
          metalness={0.92}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
          bumpScale={0.05}
        />
      </mesh>
      
      {/* Dynamic light glowing inside the Orb */}
      <pointLight 
        color={isAnalyzing ? "#ff0844" : (hovered ? "#00f2fe" : "#b026ff")} 
        intensity={isAnalyzing ? 14 : 6} 
        distance={9} 
      />
    </Float>
  );
}

// Glowing Moon in the distance
function DistantMoon() {
  const moonRef = useRef();
  
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    const { pointer } = state;
    
    if (moonRef.current) {
      // Moon slowly rotates
      moonRef.current.rotation.y = time * 0.02;
      
      // Floating wave motion responding to mouse (slowed for luxury look)
      moonRef.current.position.x = 4.5 + pointer.x * 0.6;
      moonRef.current.position.y = 2.5 + pointer.y * 0.6 + Math.sin(time * 0.4) * 0.22;
    }
  });

  return (
    <mesh ref={moonRef} position={[4.5, 2.5, -4.5]}>
      <sphereGeometry args={[0.55, 32, 32]} />
      <meshStandardMaterial
        color="#c7d2fe"
        emissive="#4338ca"
        emissiveIntensity={0.7}
        roughness={0.9}
      />
      <pointLight color="#818cf8" intensity={2.5} distance={7} />
    </mesh>
  );
}

export default function ThreeBackdrop({ isAnalyzing = false }) {
  return (
    <div className="three-canvas">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 75 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={["#010106"]} />
        <fog attach="fog" args={["#010106", 4, 15]} />
        
        <ambientLight intensity={0.4} />
        
        {/* Colorful cinematic point lighting */}
        <pointLight position={[-6, 4, 2]} color="#00f2fe" intensity={2.0} />
        <pointLight position={[6, -4, 2]} color="#ff0844" intensity={1.5} />
        <pointLight position={[0, 5, -2]} color="#6a0dad" intensity={2.8} />
        
        {/* Animated R3F Scene Elements - Density reduced by ~20% */}
        <Stars 
          radius={70} 
          depth={40} 
          count={3600} 
          factor={4.5} 
          saturation={0.5} 
          fade 
          speed={isAnalyzing ? 3.5 : 1.5} 
        />
        
        <Nebula count={720} color="#00f2fe" speed={isAnalyzing ? 0.095 : 0.016} radius={5} />
        <Nebula count={880} color="#6a0dad" speed={isAnalyzing ? -0.075 : -0.013} radius={6} />
        
        <DistantMoon />
        
        <DreamOrb isAnalyzing={isAnalyzing} />
        
        <CameraRig />
      </Canvas>
    </div>
  );
}
