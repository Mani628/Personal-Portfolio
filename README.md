# K Mani Balan — AI & Backend Engineer Portfolio

Personal engineering portfolio for **K Mani Balan** ([GitHub @Mani628](https://github.com/Mani628)), focused on production LLM systems, Hybrid RAG pipelines, LangGraph multi-agent orchestration, and low-latency FastAPI microservices.

## Features

- **Light-First Dual Scenic Hero**: Opens on a crisp white canvas with the sunlit lakeside pavilion backdrop, and toggles cleanly to the twilight lantern-lake sanctuary in Dark Mode via WebGL2 shaders and 2D Canvas particles.
- **Bidirectional View Transitions**: Expanding liquid-river wipe from Light to Dark and reverse receding reveal from Dark to Light.
- **Interactive Hero Portrait & Preloader**: Word-by-word preloader curtain (replayable via navbar identity) and an interactive orbital rim flash revealing the original courtyard portrait.
- **Engineering Showcases & Live Visuals**: Interactive project breakdowns, architecture modals, `Cmd/Ctrl + K` command palette, embedded resume PDF inspector, and contact modal.
- **Spring-Physics Dock & Acoustic Feedback**: Magnification dock with optional Web Audio chimes.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Graphics & Audio**: Custom WebGL2 GLSL shaders, 2D Canvas particle layers, CSS View Transitions API, Web Audio API
- **Container & Serving**: Multi-stage Docker build with Nginx

## Project Structure

```text
.
├── .github/workflows/
│   └── deploy-pages.yml          # Auto-deploy workflow for GitHub Pages
├── public/
│   ├── favicon.ico
│   └── assets/aistudio/          # Hero portraits & resume PDF
├── src/
│   ├── assets/images/            # Light & dark hero backdrop artwork
│   ├── components/               # Modular UI, modals, WebGL & Canvas layers
│   ├── data/
│   │   └── portfolioData.ts      # Typed profile, projects, experience & notes
│   ├── utils/
│   │   └── soundEffects.ts       # Optional Web Audio feedback synthesizer
│   ├── App.tsx                   # Root layout, theme transitions & modal state
│   ├── index.css                 # Tailwind v4 setup & keyframe animations
│   └── main.tsx                  # React entry point
├── Dockerfile                    # Production Node build + Nginx image
├── docker-compose.yml            # Single-command container runner on port 3000
├── netlify.toml                  # Free *.netlify.app deploy configuration
├── nginx.conf                    # Static asset caching & SPA fallback rules
├── vercel.json                   # Free *.vercel.app deploy configuration
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Getting Started

### Local Development (Node.js)

```bash
npm install --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Typecheck & Production Build

```bash
npm run lint
npm run build
npm run preview
```

## Deploy to Free Non-AI-Studio Domains

Once pushed to GitHub (`https://github.com/Mani628`), you can deploy the static site on any free custom domain provider:

1. **GitHub Pages (`https://mani628.github.io`)**
   - Create a repo named `Mani628.github.io` (or any project repo) on GitHub.
   - Push to `main`, then enable **Settings -> Pages -> Source: GitHub Actions**.
   - The included `.github/workflows/deploy-pages.yml` builds and publishes automatically.
2. **Vercel (`https://k-mani-balan.vercel.app`)**
   - Import the GitHub repo at [vercel.com/new](https://vercel.com/new) — `vercel.json` is preconfigured.
3. **Netlify (`https://k-mani-balan.netlify.app`)**
   - Import the GitHub repo at [app.netlify.com](https://app.netlify.com) — `netlify.toml` is preconfigured.
4. **Cloudflare Pages (`https://k-mani-balan.pages.dev`)**
   - Connect the GitHub repo with build command `npm run build` and output directory `dist`.

## Author

- **GitHub**: [https://github.com/Mani628](https://github.com/Mani628)
- **Email**: `manibalan47485@gmail.com`
