# Interactive Japanese Koi Fish Experience

A fluid, tranquil, and visually polished interactive Japanese Koi Fish (Kohaku variety) experience built with HTML5 Canvas 2D and modern Vanilla JavaScript.

https://mansiwadile11.github.io/interactive-koi-fish/

## ✨ Experience Overview

- **Fluid Kinematics**: An articulated 22-segment spine physics engine with real-time inverse/forward kinematics, natural angular momentum, damping, and speed-adaptive swimming undulation.
- **Organic Anatomy**: A top-down illustrated Kohaku koi featuring a 3D cylindrical pearlescent white body, authentic multi-lobed vermilion-to-orange *Hi* markings that flex organically with the spine, swept pectoral fins that bank into turns, a continuous undulating dorsal fin, delicate barbel whiskers, eyes with specular highlights, and a multi-layered gossamer caudal (tail) fin with lagging cloth-like physics.
- **Deep Aquatic Atmosphere**: Deep navy and dark teal underwater gradient, subtle moving light caustics shimmer, floating suspended micro-motes, rising bubbles with specular reflections, and an underwater drop shadow cast on deeper water layers.
- **Intuitive Touch & Mouse Interaction**: Unified Pointer Events support for desktop cursors and mobile multi-touch. Smooth spring-interpolated translucent circular indicator with gentle glow, expanding refractive multi-ring water ripples, and peaceful autonomous wandering when idle.

---

## 🎨 Color Palette

| Name | Hex Code | Purpose |
| :--- | :--- | :--- |
| **Deep Navy** | `#071421` / `#05111B` | Deep abyssal background perimeter & shadows |
| **Dark Blue** | `#092536` | Mid-depth water gradient |
| **Deep Teal** | `#0B3540` / `#0E3B47` | Luminous pond core illumination |
| **Water Highlight** | `#1B5260` | Caustic light ribbons & bubble glow |
| **Soft White** | `#F5F2E9` / `#FFFFFF` | Pearlescent koi skin & ripple crests |
| **Koi Orange** | `#F47735` / `#EB4D26` | Kohaku *Hi* markings & fin accents |

---

## 📂 File Architecture

```
Fish Shooting/
├── index.html          # Main HTML entry with responsive viewport & instruction prompt
├── README.md           # Documentation & technical specifications
└── src/
    ├── styles.css      # Fullscreen reset, touch-action: none, responsive typography
    ├── main.js         # Application orchestrator, high-DPI scaling & animation loop
    ├── fish.js         # Articulated koi fish kinematics, fin banking & skin rendering
    ├── water.js        # Background gradient, caustics, bubbles, particles & ripples
    ├── interaction.js  # Unified pointer events & translucent target indicator
    └── bundle.js       # Standalone distribution build (enables direct file:// opening)
```

---

## 🚀 How to Run

### Option 1: Direct File Launch (No Server Needed)
Simply double-click `index.html` in your file explorer, or open it in any browser (Chrome, Edge, Safari, Firefox). The included fallback bundle automatically detects `file://` execution and boots immediately without CORS limitations.

### Option 2: Local HTTP Server (Recommended for Development)
Run any local server in the project directory:

```bash
# Using Python 3
python -m http.server 8000
```

Then visit:
```
http://localhost:8000
```

---

## 📱 Mobile & Responsive Support

- **Touch & Drag**: Touch anywhere or drag your finger continuously across the screen; the koi smoothly steers and swims towards your finger.
- **Scroll Prevention**: Configured with `touch-action: none` and `overscroll-behavior: none` to prevent accidental page zooming or pull-to-refresh gestures.
- **Adaptive Sizing**: Proportional scaling keeps the koi perfectly proportioned on phones, tablets, and 4K desktop screens.
- **Accessibility**: Detects `prefers-reduced-motion` to tone down caustics and particle speeds for users who prefer calmer animations.
