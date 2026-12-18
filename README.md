# K Mani Balan — AI & Backend Engineer Portfolio

Personal engineering portfolio for **K Mani Balan** ([GitHub @Mani628](https://github.com/Mani628)), focused on production LLM systems, Hybrid RAG pipelines, LangGraph multi-agent orchestration, and low-latency FastAPI microservices.

## Features

- **Dual Light / Dark Scenic Hero**: WebGL2 animated lakeside pavilion (Light) and twilight lantern-lake sanctuary (Dark) backdrops with floating particles and reduced-motion fallbacks.
- **Bidirectional View Transitions**: Expanding liquid-river wipe from Light to Dark and reverse receding reveal from Dark to Light.
- **Interactive Hero Portrait & Preloader**: Animated word-by-word preloader curtain, replayable via navbar identity, and an interactive orbital rim flash revealing the original courtyard portrait.
- **Engineering Showcases & Live Visuals**: Interactive project breakdowns, architecture modals, keyboard-accessible `Cmd/Ctrl + K` command palette, embedded resume PDF inspector, and contact modal.
- **Spring-Physics Dock & Acoustic Feedback**: Magnification dock with optional, toggleable Web Audio chimes.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Graphics & Audio**: Custom WebGL2 GLSL shaders, 2D Canvas particle layers, CSS View Transitions API, Web Audio API
- **Container & Serving**: Multi-stage Docker build with Nginx

## Project Structure

```text
.
├── public/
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
├── nginx.conf                    # Static asset caching & SPA fallback rules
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

### Docker

```bash
docker compose up -d --build
```

The containerized app serves at [http://localhost:3000](http://localhost:3000). On Windows, `./run-portfolio.ps1` automatically uses Docker when available or falls back to local Node.js.

## Author

- **GitHub**: [https://github.com/Mani628](https://github.com/Mani628)
- **Email**: `manibalan47485@gmail.com`
