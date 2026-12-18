import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import * as THREE from 'three';

function createHeartGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -1.55);
  shape.bezierCurveTo(-0.4, -1.05, -1.75, -0.25, -1.75, 0.65);
  shape.bezierCurveTo(-1.75, 1.65, -0.55, 1.9, 0, 0.95);
  shape.bezierCurveTo(0.55, 1.9, 1.75, 1.65, 1.75, 0.65);
  shape.bezierCurveTo(1.75, -0.25, 0.4, -1.05, 0, -1.55);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    steps: 1,
    curveSegments: 64,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 6,
  });
  geometry.center();
  geometry.scale(1.25, 1.25, 1.25);
  return geometry;
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 170, 190, 0.8)');
  gradient.addColorStop(0.35, 'rgba(244, 133, 163, 0.32)');
  gradient.addColorStop(1, 'rgba(244, 133, 163, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export default function HeartScene() {
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 8.2);

    const world = new THREE.Group();
    world.rotation.set(-0.12, 0.28, -0.04);
    scene.add(world);

    const geometry = createHeartGeometry();
    const heartMaterial = new THREE.MeshPhysicalMaterial({
      color: '#ed6f91',
      emissive: '#7d1838',
      emissiveIntensity: 0.12,
      metalness: 0.04,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.16,
    });
    const heart = new THREE.Mesh(geometry, heartMaterial);
    world.add(heart);

    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: '#fff1f4',
      wireframe: true,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
    });
    const outline = new THREE.Mesh(geometry, outlineMaterial);
    outline.scale.setScalar(1.025);
    world.add(outline);

    const glowTexture = createGlowTexture();
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(7, 7, 1);
    glow.position.z = -1.5;
    scene.add(glow);

    scene.add(new THREE.AmbientLight('#fff2f4', 2.1));
    const keyLight = new THREE.DirectionalLight('#ffffff', 4.2);
    keyLight.position.set(-3, 4, 6);
    scene.add(keyLight);
    const pinkLight = new THREE.PointLight('#ff8fac', 22, 20);
    pinkLight.position.set(4, -1, 4);
    scene.add(pinkLight);
    const violetLight = new THREE.PointLight('#b7a0ff', 16, 20);
    violetLight.position.set(-4, 1, 2);
    scene.add(violetLight);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: '#c9879c',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const ringGeometry = new THREE.TorusGeometry(2.75, 0.012, 8, 180);
    const ringOne = new THREE.Mesh(ringGeometry, ringMaterial);
    ringOne.rotation.set(1.12, 0.15, 0.2);
    world.add(ringOne);

    const ringTwo = new THREE.Mesh(ringGeometry, ringMaterial.clone());
    ringTwo.material.opacity = 0.2;
    ringTwo.scale.setScalar(1.17);
    ringTwo.rotation.set(0.35, 1.02, -0.35);
    world.add(ringTwo);

    const satelliteMaterial = new THREE.MeshBasicMaterial({ color: '#d66b8b' });
    const satelliteGeometry = new THREE.SphereGeometry(0.055, 16, 16);
    const satelliteOne = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
    satelliteOne.position.set(2.75, 0, 0);
    ringOne.add(satelliteOne);
    const satelliteTwo = new THREE.Mesh(satelliteGeometry, satelliteMaterial.clone());
    satelliteTwo.material.color.set('#a58ac7');
    satelliteTwo.position.set(-2.75, 0, 0);
    ringTwo.add(satelliteTwo);

    let seed = 41;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const particlePositions = new Float32Array(100 * 3);
    for (let index = 0; index < 100; index += 1) {
      particlePositions[index * 3] = (random() - 0.5) * 9;
      particlePositions[index * 3 + 1] = (random() - 0.5) * 7;
      particlePositions[index * 3 + 2] = (random() - 0.5) * 4 - 1;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: '#c98298',
      size: 0.035,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    const miniHeartMaterial = new THREE.MeshPhysicalMaterial({
      color: '#f5a4b9',
      roughness: 0.3,
      clearcoat: 0.8,
    });
    const miniHearts = Array.from({ length: 5 }, (_, index) => {
      const miniHeart = new THREE.Mesh(geometry, miniHeartMaterial);
      const angle = (index / 5) * Math.PI * 2;
      const radius = 2.65 + (index % 2) * 0.35;
      miniHeart.scale.setScalar(0.075 + (index % 3) * 0.018);
      miniHeart.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, Math.sin(angle) * 0.8);
      miniHeart.rotation.set(angle * 0.3, angle * 0.5, angle);
      miniHeart.userData = { baseY: miniHeart.position.y, phase: angle, speed: 0.55 + index * 0.08 };
      world.add(miniHeart);
      return miniHeart;
    });

    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (event) => {
      const bounds = container.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      pointer.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    };
    const handlePointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (reduceMotion) renderer.render(scene, camera);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    const clock = new THREE.Clock();
    let animationFrame = null;
    let isVisible = true;
    const animate = () => {
      animationFrame = null;
      if (!isVisible || reduceMotion) return;
      const time = clock.getElapsedTime();
      world.rotation.y += (pointer.x * 0.42 + 0.28 + Math.sin(time * 0.42) * 0.1 - world.rotation.y) * 0.035;
      world.rotation.x += (-pointer.y * 0.24 - 0.12 + Math.sin(time * 0.55) * 0.045 - world.rotation.x) * 0.035;
      world.position.y = Math.sin(time * 1.15) * 0.11;
      const pulse = 1 + Math.sin(time * 2.1) * 0.022;
      heart.scale.setScalar(pulse);
      outline.scale.setScalar(1.025 * pulse);
      ringOne.rotation.z = time * 0.11;
      ringTwo.rotation.z = -time * 0.085;
      particles.rotation.y = time * 0.025;
      particles.rotation.x = Math.sin(time * 0.18) * 0.08;
      glowMaterial.opacity = 0.56 + Math.sin(time * 2.1) * 0.09;
      miniHearts.forEach((miniHeart) => {
        const { baseY, phase, speed } = miniHeart.userData;
        miniHeart.position.y = baseY + Math.sin(time * speed + phase) * 0.18;
        miniHeart.rotation.z += 0.002;
      });
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(animate);
    };

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (!isVisible && animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
      } else if (isVisible && animationFrame === null && !reduceMotion) {
        animate();
      }
    }, { rootMargin: '120px' });
    visibilityObserver.observe(container);

    if (reduceMotion) {
      renderer.render(scene, camera);
    } else {
      animate();
    }

    return () => {
      cancelAnimationFrame(animationFrame);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      geometry.dispose();
      heartMaterial.dispose();
      outlineMaterial.dispose();
      glowTexture.dispose();
      glowMaterial.dispose();
      ringGeometry.dispose();
      ringOne.material.dispose();
      ringTwo.material.dispose();
      satelliteGeometry.dispose();
      satelliteOne.material.dispose();
      satelliteTwo.material.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      miniHeartMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (failed) {
    return (
      <div className="heart-fallback" aria-hidden="true">
        <Heart fill="currentColor" strokeWidth={1} />
      </div>
    );
  }

  return <div className="heart-canvas" ref={containerRef} aria-hidden="true" />;
}
