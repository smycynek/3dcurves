import { Triple } from './Triple';
import { round2f } from './utility';

/*
This class is simple enough that we barely need it, and we could enhance it further,
but it's mostly just to conveniently accept, display, and extract point data.
*/
export class Point extends Triple {
  public toString(): string {
    return `(${round2f(this.x)}, ${round2f(this.y)}, ${round2f(this.z)})`;
  }

  public distanceTo(other: Triple): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dz = this.z - other.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
}
