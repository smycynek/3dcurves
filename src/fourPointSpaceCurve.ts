import { Point } from './Point';
import { PowerAscendingPolynomial } from './PowerAscendingPolynomial';

export const initialControlPoints = [
  new Point(0, 0, -1),
  new Point(0.5, 0.5, 1),
  new Point(1, 2, -1),
  new Point(2, 2, 1),
];

export const poly1 = new PowerAscendingPolynomial([1, -5.5, 9, -4.5]);
export const poly2 = new PowerAscendingPolynomial([0, 9, -22.5, 13.5]);
export const poly3 = new PowerAscendingPolynomial([0, -4.5, 18, -13.5]);
export const poly4 = new PowerAscendingPolynomial([0, 1, -4.5, 4.5]);

export function evaluateFourPointSpaceCurve(controlPoints: Point[]): Point[] {
  const resolvedPoints: Point[] = [];
  for (let u = 0; u <= 1.0; u += 0.0001) {
    const pf = evaluateAtU(controlPoints, u);
    resolvedPoints.push(pf[0]);
  }
  return resolvedPoints;
}

export function evaluateAtU(
  controlPoints: Point[],
  u: number
): [Point, number, number, number, number] {
  const ePoly1 = poly1.evaluate(u);
  const ePoly2 = poly2.evaluate(u);
  const ePoly3 = poly3.evaluate(u);
  const ePoly4 = poly4.evaluate(u);

  const pf = controlPoints[0]
    .scale(ePoly1)
    .add(controlPoints[1].scale(ePoly2))
    .add(controlPoints[2].scale(ePoly3))
    .add(controlPoints[3].scale(ePoly4));
  return [pf, ePoly1, ePoly2, ePoly3, ePoly4];
}
