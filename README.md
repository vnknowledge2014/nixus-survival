# Nixus Survival — Linux & Nix Lab

Interactive bilingual (VI / EN) learning lab for **Linux Foundations**, **SRE & Kernel Internals**, **Nix Language & Store**, **Flakes**, **nix-darwin (macOS)**, and **NixOS**.

Live site: **https://vnknowledge2014.github.io/nixus-survival/**

## Highlights

- **10 Modules · 82 Interactive Lessons · 10 Quizzes:** Isometric SVG & interactive teardown diagrams paired with an immutable virtual Linux/Nix shell.
- **Browser Rust WASM Nix Evaluator:** Live Nix expression evaluator, AST viewer, and lazy-eval trace compiled to `wasm32-unknown-unknown`.
- **Real Linux VM Sandbox:** Client-side `v86` x86 emulator booting Buildroot Linux in the browser.
- **Client-Side SQLite + AI Tutor:** Local `sql.js` persistence with an optional Ollama Local/Cloud tutor and adaptive roadmap builder — runs purely as a static site with zero backend required.

## Local Development

```bash
npm install
npm run dev
```

## Verification & Static Build

```bash
npm run check && npm test && npm run build
```

Deployed automatically from `main` to GitHub Pages via `.github/workflows/deploy-pages.yml`.
