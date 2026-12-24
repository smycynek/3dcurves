/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { For, createEffect, createSignal, onCleanup, onSettled } from 'solid-js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Point } from './Point';
import { drawAxisArrow, drawCurveFromPoints, drawControlPoints, drawSamplePoint } from './drawUtil';
import {
  evaluateAtU,
  evaluateFourPointSpaceCurve,
  initialControlPoints,
  poly1,
  poly2,
  poly3,
  poly4,
} from './fourPointSpaceCurve';
import { version } from './version';
import { round4 } from './utility';

type Axis = 'x' | 'y' | 'z';
const AXES: Axis[] = ['x', 'y', 'z'];

const pointColors = ['#ff0000', '#0000ff', '#008000', '#800080'];
const pointColors3Js = pointColors.map((c) => parseInt(c.slice(1), 16));
const curveColor = 0x808080;

function App() {
  let canvas: HTMLCanvasElement | undefined;
  let container: HTMLDivElement | undefined;

  const resetPoints = () => {
    setBasicPoints([...initialControlPoints]);
    setUSample(0.5);
  };
  const [basicPoints, setBasicPoints] = createSignal<Point[]>([...initialControlPoints]);
  const [uSample, setUSample] = createSignal<number>(0.5);
  const [uSamplePoint, setUSamplePoint] = createSignal<Point>(new Point(0, 0, 0));

  const [epoly1, setEPoly1] = createSignal<number>(0);
  const [epoly2, setEPoly2] = createSignal<number>(0);
  const [epoly3, setEPoly3] = createSignal<number>(0);
  const [epoly4, setEPoly4] = createSignal<number>(0);

  const updatePointAtAxis = (index: number, axis: Axis, value: number) => {
    if (value < -10 || value > 10) return;
    if (Number.isNaN(value)) return;
    setBasicPoints((prev) =>
      prev.map((p, i) => {
        if (i !== index) return p;
        const next = new Point(p.x, p.y, p.z);
        next[axis] = value;
        return next;
      })
    );
  };

  const bumpPointAtAxis = (index: number, axis: Axis, delta: number) => {
    setBasicPoints((prev) =>
      prev.map((p, i) => {
        if (i !== index) return p;
        const next = new Point(p.x, p.y, p.z);
        if (next[axis] + delta < -10 || next[axis] + delta > 10) return next;
        next[axis] = Math.round((p[axis] + delta) * 10) / 10;
        return next;
      })
    );
  };

  const setPointPositionFromDrag = (index: number, x: number, y: number, z: number) => {
    const round = (v: number) => Math.round(v * 100) / 100;
    // Only adjust the point at a given index
    setBasicPoints((prev) =>
      prev.map((p, i) => (i === index ? new Point(round(x), round(y), round(z)) : p))
    );
  };

  let holdTimeoutId: ReturnType<typeof setTimeout> | undefined;
  let holdIntervalId: ReturnType<typeof setInterval> | undefined;

  const stopButtonHold = () => {
    if (holdTimeoutId !== undefined) {
      clearTimeout(holdTimeoutId);
      holdTimeoutId = undefined;
    }
    if (holdIntervalId !== undefined) {
      clearInterval(holdIntervalId);
      holdIntervalId = undefined;
    }
  };

  // We'd like the user to be able to hold a button down to continually increment a value, so we use timeouts
  // to do this.
  const startButtonHold = (index: number, axis: Axis, delta: number) => {
    const holdDelay = 400;
    const holdInterval = 120;
    stopButtonHold();
    bumpPointAtAxis(index, axis, delta);
    holdTimeoutId = setTimeout(() => {
      holdIntervalId = setInterval(() => bumpPointAtAxis(index, axis, delta), holdInterval);
    }, holdDelay);
  };

  onCleanup(stopButtonHold);

  const [scene, setScene] = createSignal<THREE.Scene | undefined>(undefined);
  const [draggingIndex, setDraggingIndex] = createSignal<number | null>(null);

  // draw curve tube and control points
  createEffect(
    () => {
      const currentScene = scene();
      return currentScene ? ([currentScene, basicPoints(), draggingIndex()] as const) : undefined;
    },
    (triple) => {
      if (!triple) return;
      const [currentScene, points, dragIndex] = triple;

      const resolvedPoints: Point[] = evaluateFourPointSpaceCurve(points);
      const curveObject = drawCurveFromPoints(currentScene, resolvedPoints, curveColor);
      const pointCloud = drawControlPoints(currentScene, points, pointColors3Js, dragIndex);

      return () => {
        currentScene.remove(curveObject);
        curveObject.geometry.dispose();
        (curveObject.material as THREE.Material).dispose();
        currentScene.remove(pointCloud);
        pointCloud.children.forEach((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            (child.material as THREE.Material).dispose();
          }
        });
      };
    }
  );

  // sample u param
  createEffect(
    () => {
      const currentScene = scene();
      return currentScene ? ([currentScene, basicPoints(), uSample()] as const) : undefined;
    },
    (triple) => {
      if (!triple) return;
      const [currentScene, points, u] = triple;

      const newSamplePoint = evaluateAtU(points, u);
      setUSamplePoint(newSamplePoint[0]);
      setEPoly1(newSamplePoint[1]);
      setEPoly2(newSamplePoint[2]);
      setEPoly3(newSamplePoint[3]);
      setEPoly4(newSamplePoint[4]);

      const samplePoint = drawSamplePoint(currentScene, newSamplePoint[0]);

      return () => {
        currentScene.remove(samplePoint);
        samplePoint.geometry.dispose();
        (samplePoint.material as THREE.Material).dispose();
      };
    }
  );

  // After dom is created
  onSettled(() => {
    // globals set in functions below
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const dragPoint = new THREE.Vector3();

    if (!canvas || !container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeeeeee);
    setScene(scene);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(3, 3, 3);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.GridHelper(8, 8, 0x000000, 0xcccccc));

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const origin = new THREE.Vector3(0, 0, 0);
    const axisDirections = [
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 1),
    ];
    for (const direction of axisDirections) {
      drawAxisArrow(scene, direction, origin);
    }

    const resize = () => {
      if (!container) return;
      const { clientWidth: width, clientHeight: height } = container;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const updatePointerFromEvent = (event: PointerEvent) => {
      const rect = canvas!.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onMouseOrTapPointerDown = (event: PointerEvent) => {
      updatePointerFromEvent(event);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster
        .intersectObjects(scene.children, true)
        .find((intersection) => intersection.object.userData.pointIndex !== undefined);
      if (!hit) return; // We are selecting empty canvas space, so just spin/zoom the camera.

      // We selected a control point, so adjust it
      setDraggingIndex(hit.object.userData.pointIndex as number);
      controls.enabled = false;

      const cameraDirection = new THREE.Vector3();
      camera.getWorldDirection(cameraDirection);
      dragPlane.setFromNormalAndCoplanarPoint(cameraDirection, hit.point);

      canvas!.setPointerCapture(event.pointerId);
    };

    const onMouseOrTapPointerMove = (event: PointerEvent) => {
      const index = draggingIndex();
      if (index === null) return;
      updatePointerFromEvent(event);
      raycaster.setFromCamera(pointer, camera);
      if (!raycaster.ray.intersectPlane(dragPlane, dragPoint)) return; // Just a canvas rotate/zoom
      // We are adjusting a control point, set it to the new drag position.
      setPointPositionFromDrag(index, dragPoint.x, dragPoint.y, dragPoint.z);
    };

    const stopDragging = (event: PointerEvent) => {
      if (draggingIndex() === null) return;
      setDraggingIndex(null);
      controls.enabled = true;
      canvas!.releasePointerCapture(event.pointerId);
    };

    canvas.addEventListener('pointerdown', onMouseOrTapPointerDown);
    canvas.addEventListener('pointermove', onMouseOrTapPointerMove);
    canvas.addEventListener('pointerup', stopDragging);
    canvas.addEventListener('pointercancel', stopDragging);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas!.removeEventListener('pointerdown', onMouseOrTapPointerDown);
      canvas!.removeEventListener('pointermove', onMouseOrTapPointerMove);
      canvas!.removeEventListener('pointerup', stopDragging);
      canvas!.removeEventListener('pointercancel', stopDragging);

      controls.dispose();
      renderer.dispose();
    };
  });

  return (
    <div>
      <header class="header">
        <h1 class="title about">4-point space curve</h1>
        <details class="about">
          <summary>
            Drag the colored points or use the number steppers to adjust their positions (more...)
          </summary>
          <p>
            Drag the range control to adjust a sample parameter and see it plotted as a small black
            point.
          </p>

          <p>
            This is another implementation of a curve from Mortensen's *Geometric Modeling* book.
            This time, we have a space curve, a curve that isn't bound to a single plane and is
            defined by four control points. The basis functions (below) are well documented, and
            evaluating from from u = 0 to u = 1 allows us to weight those control points to get a
            final plotted point.
          </p>
        </details>
      </header>
      <div class="container">
        <div id="pane2" ref={container} class="box scene-container">
          <canvas ref={canvas} class="scene-canvas" id="main-canvas"></canvas>
        </div>
        <div id="pane2" class="box">
          <details>
            <summary class="about">Control points</summary>

            <div class="point-controls">
              <For each={basicPoints()} keyed={false}>
                {(point, i) => (
                  <div class="point-row">
                    <span class="point-label" style={{ color: pointColors[i] }}>
                      P{i + 1}
                    </span>
                    {AXES.map((axis) => (
                      <label class="point-field">
                        {axis}
                        <span class="number-stepper">
                          <input
                            id={`point-${i}-${axis}`}
                            class="point-input"
                            type="number"
                            step="0.1"
                            value={point()[axis]}
                            onInput={(e) => {
                              if (e.currentTarget.valueAsNumber > 10) {
                                e.currentTarget.value = '10';
                              }
                              if (e.currentTarget.valueAsNumber < -10) {
                                e.currentTarget.value = '-10';
                              }
                              updatePointAtAxis(i, axis, e.currentTarget.valueAsNumber);
                            }}
                          />
                          <span class="stepper-buttons">
                            <button
                              type="button"
                              class="stepper-btn"
                              onPointerDown={(e) => {
                                e.preventDefault();
                                startButtonHold(i, axis, 0.1);
                              }}
                              onPointerUp={stopButtonHold}
                              onPointerLeave={stopButtonHold}
                              onPointerCancel={stopButtonHold}
                              onClick={(e) => {
                                if (e.detail === 0) bumpPointAtAxis(i, axis, 0.1);
                              }}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              class="stepper-btn"
                              onPointerDown={(e) => {
                                e.preventDefault();
                                startButtonHold(i, axis, -0.1);
                              }}
                              onPointerUp={stopButtonHold}
                              onPointerLeave={stopButtonHold}
                              onPointerCancel={stopButtonHold}
                              onClick={(e) => {
                                if (e.detail === 0) bumpPointAtAxis(i, axis, -0.1);
                              }}
                            >
                              −
                            </button>
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </For>
            </div>
          </details>

          <details open>
            <summary class="about">Blending functions</summary>
            <input
              type="range"
              min="0"
              max="1.00"
              step="0.0001"
              value={uSample()}
              onInput={(e) => setUSample(e.currentTarget.valueAsNumber)}
            />
            <div class="condensed">
              <p class="result">Evaluation at u={uSample()}</p>
              <p class="p1">
                g1({uSample()})={poly1.toString()} = {round4(epoly1())}
              </p>
              <p class="p2">
                g2({uSample()})={poly2.toString()} = {round4(epoly2())}
              </p>
              <p class="p3">
                g3({uSample()})={poly3.toString()} = {round4(epoly3())}
              </p>
              <p class="p4">
                g4({uSample()})={poly4.toString()} = {round4(epoly4())}
              </p>
              <p>--------</p>

              <p class="result"> p({uSample()}) = </p>
              <p class="p1">
                g1({uSample()})&sdot;{basicPoints()[0].toString()} +
              </p>

              <p class="p2">
                g2({uSample()})&sdot;{basicPoints()[1].toString()} +
              </p>

              <p class="p3">
                g3({uSample()})&sdot;{basicPoints()[2].toString()} +
              </p>

              <p class="p4">
                g4(
                {uSample()})&sdot;{basicPoints()[3].toString()}{' '}
              </p>
              <p class="result">= {uSamplePoint().toString()}</p>
            </div>
          </details>
        </div>
      </div>
      <button class="reset-button about" onClick={resetPoints}>
        Reset
      </button>
      <hr />
      <p class="about">version: {version}</p>
      <a class="about" href="https://github.com/smycynek/3dcurves">
        https://github.com/smycynek/3dcurves
      </a>
    </div>
  );
}

export default App;
