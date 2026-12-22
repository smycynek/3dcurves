export function round2(v: number): number {
  return (Math.round(v * 100) / 100).toFixed(2) as unknown as number;
}

export function round4(v: number): number {
  return (Math.round(v * 10000) / 10000).toFixed(4) as unknown as number;
}


export function round2f(v: number | undefined): string {
  if (v === undefined) {
    return '';
  }
  const r = round2(v);
  const absString = String(Math.abs(r).toFixed(2)).padStart(3, '0');
  if (r >= 0) {
    return '+' + absString;
  }
  return '-' + absString;
}
