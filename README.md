# Complex Function Visualizer

An interactive TypeScript app for exploring complex functions with two complementary 3D views. Type a supported expression once, then switch between a fixed-imaginary-input slice and a magnitude-and-phase surface.


| 4D Slice View | 3D Magnitude Phase View |
| :---: | :---: |
| <img width="1842" height="890" alt="Screenshot 2026-12-05 155057" src="https://github.com/user-attachments/assets/83871d61-2ba9-43b3-88cb-23eb399fc5c1" />| <img width="1832" height="895" alt="Screenshot 2026-12-06 191411" src="https://github.com/user-attachments/assets/a30669dc-a147-48ed-bfc0-8ffb3d17be5e" />|

## Features

- Enter complex expressions in the app, such as `z^2 + 1`, `sin(z) + 2i`, `exp(i*pi)`, or `sqrt(z) / (z - 1)`.
- Switch between the **4D slice** and **Magnitude & phase** views with the view selector. Both views plot the same last-valid expression.
- Keep the expression, graph controls, and layout in one shared workspace while changing the 3D view.
- Use the `Im z` slider and numeric field to choose a slice in the 4D view. Set the real input range, initially `[-10, 10]`.
- Show or hide the 4D view's sparse reference grid and swept surface.
- Set the magnitude-and-phase view's sampling density from 5 to 40 samples per unit.
- See parser errors in the app. An invalid draft leaves the last valid plot visible.
- Handle singularities and invalid samples without stopping the rest of the plot.

## Visualization views

### 4D slice

A complex function maps `z = x + iy` to `f(z) = u + iv`. The view fixes `y = Im z`, varies `x`, and plots each sample at `(x, u, v)`, or `(Re z, Re f(z), Im f(z))`. The translucent swept surface shows the family of curves across `Im z ∈ [-20, 20]`. Its output components are clipped to `[-10, 10]`.

This is a projection of slices of the four-real-coordinate graph `(x, y, u, v)`, not a literal 4D graph. Different inputs can overlap in the 3D projection.

### Magnitude & phase

The input `(Re z, Im z)` sets the horizontal position. Output magnitude sets surface height, capped at `8`; output phase `arg(f(z))` sets color. This view samples the input region `[-2, 2] + i[-2, 2]`.

The imaginary-input slider, real bounds, grid toggle, and sweep toggle apply to the 4D slice. Sampling density applies to the magnitude-and-phase surface. Controls that do not apply to the selected view stay visible but are disabled.

## Expression syntax

The parser supports arithmetic (`+`, `-`, `*`, `/`, `^`), parentheses, unary signs, and implicit multiplication such as `2z`.

Available constants and functions:

```text
z, i, pi, e
sin, cos, tan, sinh, cosh, tanh
asin, acos, atan, exp, ln, log, sqrt
abs, arg, conj
```

Powers and relevant functions use principal complex branches. Domain errors such as division by zero and `arg(0)` are treated as invalid plot samples.

## Run locally

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Publish a public web app

This is a static web app and does not need a server or database. The GitHub Actions workflow in `.github/workflows/deploy.yml` runs lint, tests, and a production build, then publishes `dist` to GitHub Pages whenever changes are pushed to `main`.

To enable publishing, open the repository's **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. After the first successful workflow run, GitHub will show the public site URL in the Pages settings and in the deployment environment. For this repository it is expected to be `https://dhyannjh.github.io/Complex-Function-Visualizer/`.

If the first deployment reports that the Pages site was not found, the workflow can initialize it with a fine-grained personal access token. Create a token limited to this repository with **Pages: Read and write**, then add it under **Settings → Secrets and variables → Actions** as `PAGES_DEPLOY_TOKEN`. Do not put the token in the code or share it in chat. The workflow uses it only in the Pages setup step.

The workflow can also be started manually from the repository's **Actions** tab using **Build and deploy to GitHub Pages → Run workflow**.

Try the parser independently in a terminal:

```bash
npm run parser:try
```

Enter an expression and then real and imaginary parts for `z`. Type `new` to try another expression or `q` to quit.

## Project checks

```bash
npm test
npm run lint
npm run build
```

The test runner groups the math, advanced-function, parser, and slice-visualization tests.

## Tech stack

- React and TypeScript
- Vite
- Three.js
- Node.js test runner

## Repository layout

```text
src/
  4D Slice Visualization/   Slice curve and swept-surface geometry
  math/                     Complex numbers, functions, and sampling
  parser/                   Tokenizer, expression parser, tests, and CLI
  visualization/3d/         Magnitude-and-phase surface and scene guides
scripts/
  run-tests.mjs             Labeled test-suite runner
```

## Portfolio roadmap ideas

These are possible next steps; they are not part of the current implementation.

1. **Publish a polished demo.** Add current screenshots or a short recording, host the web app, and include a few example expressions with short explanations.
2. **Make results easier to reproduce.** Add shareable URLs or saved presets for an expression, view, bounds, slice position, and sampling density.
3. **Show engineering quality.** Add a continuous-integration workflow that runs tests, lint, and build on each change, and expand focused tests around view behavior and edge cases.
4. **Package the desktop app.** Once the web experience is stable, choose a desktop wrapper and provide a signed installer plus clear release instructions.
5. **Add a distinctive math feature.** Adaptive sampling near singularities or branch cuts, contour overlays, or an interactive point readout would demonstrate both mathematical care and product thinking.
