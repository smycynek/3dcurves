## 3d Curves

### 4 point space curve

This is another implementation of a curve from Mortensen's _Geometric Modeling_ book.

This time, we have a space curve, a curve that isn't bound to a single plane and is defined by four control points. The basis functions (below) are well documented,
and evaluating from from u = 0 to u = 1 allows us to weight those control points to get a final plotted point.

Copyright 2026 Steven Mycynek

version: 000126

## Installation

```bash
# Set up and debug

bun install
bun run dev

# Code styling

bun run lint
bun run format

# Deployment

bun run build
deploy.sh
```

### Live demo

https://stevenvictor.net/3dcurves
