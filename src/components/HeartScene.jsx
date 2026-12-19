import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import * as THREE from 'three';

function createHeartShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -1.58);
  shape.bezierCurveTo(-0.32, -1.16, -1.68, -0.38, -1.68, 0.52);
  shape.bezierCurveTo(-1.68, 1.42, -0.82, 1.86, -0.28, 1.4);
  shape.bezierCurveTo(-0.12, 1.25, -0.04, 1.04, 0, 0.88);
  shape.bezierCurveTo(0.04, 1.04, 0.12, 1.25, 0.28, 1.4);
  shape.bezierCurveTo(0.82, 1.86, 1.68, 1.42, 1.68, 0.52);
  shape.bezierCurveTo(1.68, -0.38, 0.32, -1.16, 0, -1.58);
  return shape;
}

function createHeartGeometry({
  curveSegments = 28,
  bevelSegments = 2,
  depth = 0.58,
  scale = 1.18,
  outline = false,
} = {}) {
  const shape = createHeartShape();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.14,
    bevelSegments,
  });
  geometry.computeBoundingBox();
  const center = new THREE.Vector3();
  geometry.boundingBox.getCenter(center);
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(scale, scale, scale);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  if (outline) {
    const frontZ = geometry.boundingBox.max.z + 0.012;
    geometry.userData.outlinePoints = shape.getPoints(32).map((point) => new THREE.Vector3(
      (point.x - center.x) * scale,
      (point.y - center.y) * scale,
      frontZ,
    ));
  }
  return geometry;
}

function createHeartInlayGeometry() {
  const shape = createHeartShape();
  const geometry = new THREE.ShapeGeometry(shape, 24);
  geometry.computeBoundingBox();
  const center = new THREE.Vector3();
  geometry.boundingBox.getCenter(center);
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(1.18, 1.18, 1.18);
  geometry.userData.outlinePoints = shape.getPoints(32).map((point) => new THREE.Vector3(
    (point.x - center.x) * 1.18,
    (point.y - center.y) * 1.18,
    0.018,
  ));
  return geometry;
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 220, 230, 0.95)');
  gradient.addColorStop(0.28, 'rgba(255, 170, 190, 0.58)');
  gradient.addColorStop(0.62, 'rgba(244, 133, 163, 0.16)');
  gradient.addColorStop(1, 'rgba(244, 133, 163, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSparkleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.2, 'rgba(255,235,242,0.9)');
  gradient.addColorStop(1, 'rgba(255,190,214,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  context.strokeStyle = 'rgba(255,255,255,0.9)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(32, 5);
  context.lineTo(32, 59);
  context.moveTo(5, 32);
  context.lineTo(59, 32);
  context.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeBeads(ring, geometry, material, count, radius, colors) {
  const beads = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    dummy.rotation.set(0, 0, angle);
    dummy.scale.setScalar(index === 0 ? 2.1 : index % 3 === 0 ? 1.15 : 0.72);
    dummy.updateMatrix();
    beads.setMatrixAt(index, dummy.matrix);
    beads.setColorAt(index, color.set(colors[index % colors.length]));
  }

  beads.instanceMatrix.needsUpdate = true;
  if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
  ring.add(beads);
  return beads;
}

export default function HeartScene() {
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    const compact = window.innerWidth < 700;
    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowPower && !compact,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return undefined;
    }

    const pixelRatioCap = lowPower ? 1 : compact ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 8.8);

    const world = new THREE.Group();
    world.rotation.set(-0.12, 0.28, -0.04);
    scene.add(world);

    const heartGroup = new THREE.Group();
    world.add(heartGroup);

    const geometry = createHeartGeometry({
      outline: true,
      curveSegments: lowPower ? 20 : 28,
      bevelSegments: lowPower ? 1 : 2,
    });
    const heartMaterial = lowPower
      ? new THREE.MeshPhongMaterial({
        color: '#ef7699',
        emissive: '#7d1838',
        emissiveIntensity: 0.1,
        specular: '#ffd7e1',
        shininess: 72,
      })
      : new THREE.MeshStandardMaterial({
        color: '#ef7699',
        emissive: '#7d1838',
        emissiveIntensity: 0.1,
        metalness: 0.08,
        roughness: 0.24,
      });
    const heart = new THREE.Mesh(geometry, heartMaterial);
    heartGroup.add(heart);

    // A clean rim reads as polished candy, without the visual noise of a wireframe overlay.
    const outlineGeometry = new THREE.BufferGeometry().setFromPoints(geometry.userData.outlinePoints);
    const outlineMaterial = new THREE.LineBasicMaterial({
      color: '#ffd7e1',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const outline = new THREE.LineLoop(outlineGeometry, outlineMaterial);
    outline.scale.setScalar(1.006);
    heartGroup.add(outline);

    const frontZ = geometry.boundingBox.max.z;
    const inlayGeometry = createHeartInlayGeometry();
    const inlayMaterial = new THREE.MeshBasicMaterial({
      color: '#ffc1d1',
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const inlay = new THREE.Mesh(inlayGeometry, inlayMaterial);
    inlay.scale.set(0.66, 0.66, 1);
    inlay.position.set(0, -0.02, frontZ + 0.035);
    inlay.renderOrder = 2;
    const inlayOutline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(inlayGeometry.userData.outlinePoints),
      outlineMaterial,
    );
    inlayOutline.scale.setScalar(1.015);
    inlayOutline.renderOrder = 3;
    inlay.add(inlayOutline);
    heartGroup.add(inlay);

    const highlightGeometry = new THREE.TorusGeometry(0.54, 0.022, 4, 24, Math.PI * 0.92);
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: '#fff7fa',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const highlight = new THREE.Mesh(highlightGeometry, highlightMaterial);
    highlight.position.set(-0.72, 0.72, frontZ + 0.13);
    highlight.rotation.z = 0.28;
    heartGroup.add(highlight);

    const glowTexture = createGlowTexture();
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: '#ffb4c8',
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(6.8, 6.8, 1);
    glow.position.z = -1.5;
    scene.add(glow);

    scene.add(new THREE.HemisphereLight('#fff4f8', '#8f5873', 2.15));
    const keyLight = new THREE.DirectionalLight('#ffffff', 3.5);
    keyLight.position.set(-3, 4, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#c9b8ff', 2.1);
    rimLight.position.set(4, 1, 3);
    scene.add(rimLight);

    const ringGeometry = new THREE.TorusGeometry(2.82, 0.014, 4, 96);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: '#d99aaf',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const ringOne = new THREE.Mesh(ringGeometry, ringMaterial);
    ringOne.rotation.set(1.12, 0.15, 0.2);
    world.add(ringOne);

    const ringTwo = new THREE.Mesh(ringGeometry, ringMaterial.clone());
    ringTwo.material.opacity = 0.22;
    ringTwo.scale.setScalar(1.17);
    ringTwo.rotation.set(0.35, 1.02, -0.35);
    world.add(ringTwo);

    const beadGeometry = new THREE.SphereGeometry(0.045, 6, 4);
    const beadMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    makeBeads(ringOne, beadGeometry, beadMaterial, 12, 2.82, ['#ffd0dc', '#f5bdcf', '#fff0f4']);
    makeBeads(ringTwo, beadGeometry, beadMaterial, 10, 2.82, ['#d4c2ff', '#f5bdcf', '#ffe2a8']);

    let seed = 41;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const particleCount = compact || lowPower ? 40 : 80;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const particlePalette = [new THREE.Color('#e8a2b8'), new THREE.Color('#c4b1e8'), new THREE.Color('#f5d39b')];
    for (let index = 0; index < particleCount; index += 1) {
      particlePositions[index * 3] = (random() - 0.5) * 9;
      particlePositions[index * 3 + 1] = (random() - 0.5) * 7;
      particlePositions[index * 3 + 2] = (random() - 0.5) * 4 - 1;
      const color = particlePalette[index % particlePalette.length];
      particleColors[index * 3] = color.r;
      particleColors[index * 3 + 1] = color.g;
      particleColors[index * 3 + 2] = color.b;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.075,
      map: glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    const sparkleTexture = createSparkleTexture();
    const sparkleCount = compact || lowPower ? 10 : 22;
    const sparklePositions = new Float32Array(sparkleCount * 3);
    const sparkleColors = new Float32Array(sparkleCount * 3);
    for (let index = 0; index < sparkleCount; index += 1) {
      const angle = (index / sparkleCount) * Math.PI * 2 + random() * 0.25;
      const radius = 2.25 + random() * 1.25;
      sparklePositions[index * 3] = Math.cos(angle) * radius;
      sparklePositions[index * 3 + 1] = Math.sin(angle) * radius;
      sparklePositions[index * 3 + 2] = (random() - 0.5) * 2;
      const color = particlePalette[(index + 1) % particlePalette.length];
      sparkleColors[index * 3] = color.r;
      sparkleColors[index * 3 + 1] = color.g;
      sparkleColors[index * 3 + 2] = color.b;
    }
    const sparkleGeometry = new THREE.BufferGeometry();
    sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
    sparkleGeometry.setAttribute('color', new THREE.BufferAttribute(sparkleColors, 3));
    const sparkleMaterial = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.24,
      map: sparkleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparkles = new THREE.Points(sparkleGeometry, sparkleMaterial);
    world.add(sparkles);

    // All orbiting mini hearts share one geometry and one draw call.
    const miniGeometry = createHeartGeometry({ curveSegments: lowPower ? 8 : 10, bevelSegments: 1, depth: 0.42 });
    const miniMaterial = new THREE.MeshLambertMaterial({
      color: '#ffffff',
      emissive: '#651d38',
      emissiveIntensity: 0.1,
    });
    const miniCount = compact || lowPower ? 5 : 7;
    const miniHearts = new THREE.InstancedMesh(miniGeometry, miniMaterial, miniCount);
    miniHearts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    miniHearts.frustumCulled = false;
    world.add(miniHearts);
    const miniData = Array.from({ length: miniCount }, (_, index) => {
      const phase = (index / miniCount) * Math.PI * 2;
      const color = particlePalette[index % particlePalette.length];
      miniHearts.setColorAt(index, color);
      return {
        phase,
        radius: 2.55 + (index % 2) * 0.38,
        z: Math.sin(phase) * 0.75,
        scale: 0.052 + (index % 3) * 0.012,
        speed: 0.42 + index * 0.045,
      };
    });
    if (miniHearts.instanceColor) miniHearts.instanceColor.needsUpdate = true;

    const dummy = new THREE.Object3D();
    const updateMiniHearts = (time) => {
      miniData.forEach((data, index) => {
        const angle = data.phase + time * data.speed * 0.22;
        const radius = data.radius + Math.sin(time * 0.55 + data.phase) * 0.08;
        dummy.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius + Math.sin(time * data.speed + data.phase) * 0.14,
          data.z + Math.sin(time * 0.7 + data.phase) * 0.16,
        );
        dummy.rotation.set(angle * 0.3 + time * 0.12, angle * 0.5, angle + time * 0.18);
        dummy.scale.setScalar(data.scale * (1 + Math.sin(time * 2 + data.phase) * 0.045));
        dummy.updateMatrix();
        miniHearts.setMatrixAt(index, dummy.matrix);
      });
      miniHearts.instanceMatrix.needsUpdate = true;
    };
    updateMiniHearts(0);

    const pointer = { x: 0, y: 0 };
    const pendingPointer = { x: 0, y: 0 };
    let pointerFrame = null;
    let pointerInside = false;
    const updatePointer = () => {
      pointerFrame = null;
      if (!pointerInside) return;
      const bounds = container.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      pointer.x = ((pendingPointer.x - bounds.left) / bounds.width - 0.5) * 2;
      pointer.y = ((pendingPointer.y - bounds.top) / bounds.height - 0.5) * 2;
    };
    const handlePointerMove = (event) => {
      pointerInside = true;
      pendingPointer.x = event.clientX;
      pendingPointer.y = event.clientY;
      if (pointerFrame === null) pointerFrame = requestAnimationFrame(updatePointer);
    };
    const handlePointerLeave = () => {
      pointerInside = false;
      pointer.x = 0;
      pointer.y = 0;
      if (pointerFrame !== null) {
        cancelAnimationFrame(pointerFrame);
        pointerFrame = null;
      }
    };
    if (window.matchMedia('(pointer: fine)').matches) {
      container.addEventListener('pointermove', handlePointerMove, { passive: true });
      container.addEventListener('pointerleave', handlePointerLeave);
    }

    let animationFrame = null;
    let isVisible = false;
    let previousTime = null;
    let lastRenderTime = -Infinity;
    let elapsed = 0;
    const frameInterval = lowPower ? 1000 / 30 : 0;

    const stopAnimation = () => {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      animationFrame = null;
      previousTime = null;
      lastRenderTime = -Infinity;
    };

    const animate = (now) => {
      animationFrame = null;
      if (!isVisible || document.hidden || reduceMotion) return;
      if (now - lastRenderTime < frameInterval) {
        animationFrame = requestAnimationFrame(animate);
        return;
      }

      const delta = previousTime === null ? 0 : Math.min((now - previousTime) / 1000, 0.1);
      previousTime = now;
      lastRenderTime = now;
      elapsed += delta;
      const time = elapsed;
      const easing = 1 - Math.exp(-delta * 5);

      world.rotation.y += (pointer.x * 0.42 + 0.28 + Math.sin(time * 0.42) * 0.1 - world.rotation.y) * easing;
      world.rotation.x += (-pointer.y * 0.24 - 0.12 + Math.sin(time * 0.55) * 0.045 - world.rotation.x) * easing;
      world.rotation.z = -0.04 + Math.sin(time * 0.3) * 0.018;
      world.position.y = Math.sin(time * 1.15) * 0.11;
      heartGroup.scale.setScalar(1 + Math.sin(time * 2.1) * 0.024);
      heartGroup.rotation.z = Math.sin(time * 0.7) * 0.012;
      ringOne.rotation.z = 0.2 + time * 0.11;
      ringTwo.rotation.z = -0.35 - time * 0.085;
      particles.rotation.y = time * 0.025;
      particles.rotation.x = Math.sin(time * 0.18) * 0.08;
      sparkles.rotation.y = time * 0.07;
      sparkles.rotation.z = Math.sin(time * 0.22) * 0.08;
      glowMaterial.opacity = 0.54 + Math.sin(time * 2.1) * 0.08;
      highlightMaterial.opacity = 0.54 + Math.sin(time * 1.7) * 0.1;
      inlayMaterial.opacity = 0.16 + Math.sin(time * 1.4) * 0.025;
      updateMiniHearts(time);
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (reduceMotion || !isVisible || document.hidden || animationFrame !== null) return;
      previousTime = null;
      animationFrame = requestAnimationFrame(animate);
    };

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.position.z = camera.aspect < 0.85 ? 9.6 : 8.8;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
      renderer.setSize(width, height, false);
      if (reduceMotion || !isVisible) renderer.render(scene, camera);
    };

    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(container);
    else window.addEventListener('resize', resize, { passive: true });
    resize();
    updateMiniHearts(0);
    renderer.render(scene, camera);

    const visibilityObserver = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) startAnimation();
        else stopAnimation();
      }, { rootMargin: '120px' })
      : null;
    if (visibilityObserver) visibilityObserver.observe(container);
    else isVisible = true;

    const handleDocumentVisibility = () => {
      if (document.hidden) stopAnimation();
      else startAnimation();
    };
    document.addEventListener('visibilitychange', handleDocumentVisibility);

    const handleContextLost = (event) => {
      event.preventDefault();
      stopAnimation();
      setFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    if (reduceMotion) renderer.render(scene, camera);
    else startAnimation();

    return () => {
      stopAnimation();
      if (pointerFrame !== null) cancelAnimationFrame(pointerFrame);
      if (visibilityObserver) visibilityObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleDocumentVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);

      const geometries = new Set();
      const materials = new Set();
      const textures = new Set([glowTexture, sparkleTexture]);
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (!object.material) return;
        const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
        objectMaterials.forEach((material) => {
          materials.add(material);
          Object.values(material).forEach((value) => {
            if (value?.isTexture) textures.add(value);
          });
        });
      });
      geometries.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
      textures.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [failed]);

  if (failed) {
    return (
      <div className="heart-fallback" aria-hidden="true">
        <Heart fill="currentColor" strokeWidth={1} />
      </div>
    );
  }

  return <div className="heart-canvas" ref={containerRef} aria-hidden="true" />;
}
