# Complex Function Visualizer

An interactive project for exploring complex-valued functions through mathematical computation and 3D visualization. The project currently includes a slice-based visualizer and a standalone expression parser playground.
<img width="1842" height="890" alt="Screenshot 2026-12-05 155057" src="https://github.com/user-attachments/assets/2b7977b4-eb97-4db8-91e8-1c92b715d9df" />

## Project goal

The final goal is **a downloadable desktop app that allows people to solve and evaluate complex problems and visualize complex functions in multiple different graphing techniques.**

## Current features

- Explore `z²`, `eᶻ`, and `1/z` in an interactive 3D slice view.
- Hold the imaginary input constant and move through its range from `-20` to `20` with a slider or numeric input.
- Set the real-input bounds; the initial range is `[-10, 10]`.
- Read the plotted coordinates as `(Re z, Re f(z), Im f(z))`.
- See the family of slices as a translucent swept surface. The displayed output window is `[-10, 10]` on each output axis, so the swept surface is clipped to that window.
- Use phase-based coloring on the current slice and identify undefined points where a function has a singularity.
- Parse and evaluate complex expressions in a terminal playground, independently from the visualizer UI.

## Run locally

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Vite prints a local URL in the terminal. Open it in a browser to use the visualizer.

## Try the expression parser

Run the interactive parser playground:

```bash
npm run parser:try
```

Enter a function expression, then the real and imaginary parts of an input `z`. Type `new` to enter another expression or `q` to quit.

Examples:

```text
z^2 + 1
sin(z) + 2i
exp(i*pi)
sqrt(z) / (z - 1)
```

The parser supports arithmetic (`+`, `-`, `*`, `/`, `^`), parentheses, unary signs, and implicit multiplication such as `2z`. Available names include `z`, `i`, `pi`, `e`, `sin`, `cos`, `tan`, `sinh`, `cosh`, `tanh`, `asin`, `acos`, `atan`, `exp`, `ln`, `log`, `sqrt`, `abs`, `arg`, and `conj`.

Non-integer powers and inverse functions use principal complex branches. `arg(z)` is undefined at zero; division by zero and other function-domain errors are reported by the playground.

## Project checks

```bash
npm test
npm run lint
npm run build
```

The test command runs the existing math tests, advanced function tests, and parser tests in separate labeled groups.

## How the slice view maps the graph

A complex function has input `z = x + iy` and output `f(z) = u + iv`. The current slice fixes `y` and varies `x`, displaying each sample at `(x, u, v)`. Moving the imaginary-input slider selects another curve. The translucent surface sweeps those curves across the configured imaginary-input range, while the output axes remain bounded to `[-10, 10]`.

This is a 3D projection of slices of the four-real-coordinate graph `(x, y, u, v)`, not a literal display of all four coordinates at once.

## Tech stack

- React and TypeScript
- Vite
- Three.js
- Node.js test runner

## Repository layout

```text
src/
  4D Slice Visualization/   Active 3D slice view and geometry
  math/                     Complex numbers, functions, and sampling
  parser/                   Tokenizer, expression parser, tests, and CLI
  visualization/3d/         Earlier magnitude-and-phase surface view
scripts/
  run-tests.mjs             Labeled test-suite runner
```
