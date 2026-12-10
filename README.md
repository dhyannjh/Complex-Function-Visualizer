# Complex Function Visualizer

**Try it online:** [dhyannjh.github.io/Complex-Function-Visualizer](https://dhyannjh.github.io/Complex-Function-Visualizer/)

Explore complex functions with two interactive 3D views. Enter an expression once and switch between a fixed-imaginary slice and a magnitude-and-phase surface.

| 4D Slice View | Magnitude & Phase View |
| :---: | :---: |
| <img width="1842" height="890" alt="4D slice view" src="https://github.com/user-attachments/assets/83871d61-2ba9-43b3-88cb-23eb399fc5c1" /> | <img width="1832" height="895" alt="Magnitude and phase view" src="https://github.com/user-attachments/assets/a30669dc-a147-48ed-bfc0-8ffb3d17be5e" /> |

## Features

- Plot supported complex expressions, with parser errors shown in the app while the last valid graph stays visible.
- Switch views while keeping the same function and shared workspace.
- Adjust the 4D slice with the `Im z` slider; set its real-input range and toggle the grid and swept surface.
- Adjust the magnitude-and-phase surface's sampling density.
- Evaluate the function at a chosen complex input and locate it with a red dot.
- Handle singularities and invalid samples without interrupting the rest of the plot.

## Views

- **4D slice:** Fixes `Im z`, varies `Re z`, and plots `(Re z, Re f(z), Im f(z))`. The translucent sheet shows slices across `Im z ∈ [-20, 20]`; output components are clipped to `[-10, 10]`. This is a 3D projection of the 4D graph, so different inputs may overlap.
- **Magnitude & phase:** Plots input `(Re z, Im z)` horizontally, output magnitude as height (capped at `8`), and output phase as color. Its input window is `[-2, 2] + i[-2, 2]`.

## Expressions

Use `z`, `i`, `pi`, `e`, arithmetic (`+`, `-`, `*`, `/`, `^`), parentheses, and implicit multiplication such as `2z`.

Available functions: `sin`, `cos`, `tan`, `sinh`, `cosh`, `tanh`, `asin`, `acos`, `atan`, `exp`, `ln`, `log`, `sqrt`, `abs`, `arg`, and `conj`. Powers and relevant functions use principal complex branches.

## Run and check locally

```bash
npm install
npm run dev
```

Vite prints the local URL. Run the project checks with:

```bash
npm test
npm run lint
npm run build
```

## Built with

React, TypeScript, Vite, Three.js, and the Node.js test runner. GitHub Actions builds and deploys the site to GitHub Pages when changes are pushed to `main`.
