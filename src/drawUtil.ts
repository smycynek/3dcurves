import { Point } from './Point';
import * as THREE from 'three';

export function drawCurveFromPoints(
  scene: THREE.Scene,
  points: Point[],
  color: number
): THREE.Mesh {
  const tPoints = points.map((p) => new THREE.Vector3(p.x, p.y, p.z));

  // It's a little odd to calculate a Catmull rom curve from points that were already calculated from
  // another curve tessellation, but it works well for drawing tubes.
  const curve = new THREE.CatmullRomCurve3(tPoints);

  // Thin cylinders (a tube) instead of a screen-space line, so apparent
  // thickness gives a perspective cue for distance from the camera.
  const tubeCount = 16;
  const tubeRadius = 0.0125;
  const tubeSegments = 250;
  const tubePlotOfCurveGeometry = new THREE.TubeGeometry(
    curve,
    tubeSegments,
    tubeRadius,
    tubeCount,
    false
  );
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.6,
    metalness: 0.1,
    transparent: false,
    opacity: 0.8,
  });
  const tubePlotOfCurveMesh = new THREE.Mesh(tubePlotOfCurveGeometry, material);
  scene.add(tubePlotOfCurveMesh);
  return tubePlotOfCurveMesh;
}

function createSphere(
  point: Point,
  color: number,
  transparent: boolean,
  radius: number,
  highlighted: boolean = false
): THREE.Mesh {
  const segments = 32;
  const geometry = new THREE.SphereGeometry(radius, segments, segments);
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.5,
    transparent: transparent,
    opacity: transparent ? 0.75 : 1.0,
    emissive: highlighted ? 0x999999 : 0x000000,
    emissiveIntensity: highlighted ? 1.0 : 0,
  });
  const sphere = new THREE.Mesh(geometry, material);
  sphere.position.set(point.x, point.y, point.z);
  return sphere;
}

function createBox(point: Point, color: number, width: number): THREE.Mesh {
  const geometry = new THREE.BoxGeometry(width, width, width);
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.0,
    metalness: 1.0,
  });
  const box = new THREE.Mesh(geometry, material);
  box.position.set(point.x, point.y, point.z);
  return box;
}

export function drawControlPoints(
  scene: THREE.Scene,
  points: Point[],
  colors: number[],
  draggingIndex: number | null = null
): THREE.Group {
  const group = new THREE.Group();
  points.forEach((p, idx) => {
    const sphere = createSphere(p, colors[idx], false, 0.15, idx === draggingIndex);
    sphere.position.set(p.x, p.y, p.z);
    sphere.userData.pointIndex = idx;
    group.add(sphere);
  });
  scene.add(group);
  return group;
}

export function drawSamplePoint(scene: THREE.Scene, point: Point): THREE.Mesh {
  const grey = 0x666666;
  const box = createBox(point, grey, 0.08);
  scene.add(box);
  return box;
}

export function drawAxisArrow(
  scene: THREE.Scene,
  direction: THREE.Vector3,
  origin: THREE.Vector3
): THREE.Group {
  const length = 2;
  const headLength = 0.3;
  const headWidth = 0.15;
  const shaftWidth = 0.03;

  const scale = 0.7;
  const scaledHeadLength = headLength * scale;
  const scaledHeadWidth = headWidth * scale;
  const shaftLength = length - scaledHeadLength;

  const axisColor = 0x8b4513;
  const axisMaterial = new THREE.MeshStandardMaterial({
    color: axisColor,
    roughness: 0.7,
    metalness: 0.1,
    transparent: true,
    opacity: 0.7,
  });

  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(shaftWidth, shaftLength, shaftWidth),
    axisMaterial
  );
  shaft.position.y = shaftLength / 2;

  // 4 sided cone is a pyramid
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(scaledHeadWidth, scaledHeadLength, 4),
    axisMaterial
  );
  head.position.y = shaftLength + scaledHeadLength / 2;

  const group = new THREE.Group();
  group.add(shaft, head);

  const normalizedDirection = direction.clone().normalize();
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalizedDirection);
  group.position.copy(origin);

  scene.add(group);
  return group;
}
