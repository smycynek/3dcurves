import { round2f } from './utility';

export const formatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 });

export class Triple {
  public constructor(
    public x: number,
    public y: number,
    public z: number = 0
  ) {
    this.type = this.constructor.name;
  }
  public static fromArray(triple: number[]) {
    return new Triple(triple[0], triple[1], triple[2] || 0);
  }
  public toArray(): number[] {
    return [this.x, this.y, this.z];
  }

  public toString(): string {
    console.log(this.type);
    return `|${round2f(this.x)}, ${round2f(this.y)}, ${round2f(this.z)}|`;
  }

  private type: string;

  private static readonly ctorOf = (instance: Triple) =>
    instance.constructor as new (x: number, y: number, z: number) => Triple;

  public add(other: Triple): this {
    const Ctor = Triple.ctorOf(this);
    return new Ctor(this.x + other.x, this.y + other.y, this.z + other.z) as this;
  }
  public subtract(other: Triple): this {
    const Ctor = Triple.ctorOf(this);
    return new Ctor(this.x - other.x, this.y - other.y, this.z - other.z) as this;
  }
  public scale(scalar: number): this {
    const Ctor = Triple.ctorOf(this);
    return new Ctor(this.x * scalar, this.y * scalar, this.z * scalar) as this;
  }
}
