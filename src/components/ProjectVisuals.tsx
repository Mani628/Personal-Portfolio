import React, { useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';

export const DocuMindVisual: React.FC = () => {
  const [routeMode, setRouteMode] = useState<'rag' | 'memory' | 'web'>('rag');

  const modeDetails = {
    rag: {
      routeLabel: 'Pinecone Hybrid Vector Index',
      metric: '+40% retrieval lift · top_k=8',
      desc: 'Semantic chunking + HuggingFace embeddings over PDFs and structured tables.',
    },
    memory: {
      routeLabel: 'Conversational + Long-Term Vector Memory',
      metric: 'Multi-turn context resolution',
      desc: 'Short-term session buffer paired with persistent tenant-scoped vector recall.',
    },
    web: {
      routeLabel: 'Real-Time Web Search Augmentation',
      metric: 'p95 < 1s streaming · ~50% cost drop',
      desc: 'Policy-driven fallback invoked only when local knowledge confidence is below threshold.',
    },
  }[routeMode];

  return (
    <div
      className="flex h-full flex-col justify-between rounded-xl border border-zinc-950/85 bg-zinc-50/90 p-5 dark:border-white/80 dark:bg-zinc-950/80"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          LangGraph Policy Router
        </span>
        <div className="flex items-center gap-1 rounded-md bg-zinc-200/70 p-0.5 dark:bg-zinc-900">
          {(
            [
              { id: 'rag', label: 'Vector RAG' },
              { id: 'memory', label: 'Memory' },
              { id: 'web', label: 'Web Search' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRouteMode(tab.id)}
              className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                routeMode === tab.id
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Pipeline Flow Diagram */}
      <div className="my-4">
        <svg
          viewBox="0 0 420 112"
          className="w-full h-auto"
          role="img"
          aria-label="DocuMind RAG and LangGraph routing diagram"
        >
          {/* Connection Paths */}
          <path
            d="M78 56 H122"
            stroke="#52525B"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <path
            d="M198 56 C214 56 218 22 238 22"
            fill="none"
            stroke={routeMode === 'rag' ? '#3B82F6' : '#3F3F46'}
            strokeWidth={routeMode === 'rag' ? '2' : '1.2'}
          />
          <path
            d="M198 56 H238"
            fill="none"
            stroke={routeMode === 'memory' ? '#3B82F6' : '#3F3F46'}
            strokeWidth={routeMode === 'memory' ? '2' : '1.2'}
          />
          <path
            d="M198 56 C214 56 218 90 238 90"
            fill="none"
            stroke={routeMode === 'web' ? '#3B82F6' : '#3F3F46'}
            strokeWidth={routeMode === 'web' ? '2' : '1.2'}
          />
          <path
            d="M322 22 C338 22 338 56 352 56"
            fill="none"
            stroke={routeMode === 'rag' ? '#3B82F6' : '#3F3F46'}
            strokeWidth={routeMode === 'rag' ? '2' : '1.2'}
          />
          <path
            d="M322 56 H352"
            fill="none"
            stroke={routeMode === 'memory' ? '#3B82F6' : '#3F3F46'}
            strokeWidth={routeMode === 'memory' ? '2' : '1.2'}
          />
          <path
            d="M322 90 C338 90 338 56 352 56"
            fill="none"
            stroke={routeMode === 'web' ? '#3B82F6' : '#3F3F46'}
            strokeWidth={routeMode === 'web' ? '2' : '1.2'}
          />

          {/* Node 1: Query */}
          <rect
            x="6"
            y="40"
            width="72"
            height="32"
            rx="5"
            className="fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700"
            strokeWidth="1.2"
          />
          <text
            x="42"
            y="60"
            textAnchor="middle"
            className="fill-zinc-800 dark:fill-zinc-200 font-mono text-[10px]"
          >
            FastAPI
          </text>

          {/* Node 2: Router */}
          <rect
            x="122"
            y="38"
            width="76"
            height="36"
            rx="5"
            className="fill-white stroke-blue-500/60 dark:fill-zinc-900"
            strokeWidth="1.5"
          />
          <text
            x="160"
            y="60"
            textAnchor="middle"
            className="fill-blue-600 dark:fill-blue-400 font-mono text-[10px]"
          >
            Policy Route
          </text>

          {/* Target Branch 1: Pinecone */}
          <rect
            x="238"
            y="8"
            width="84"
            height="28"
            rx="4"
            className={`stroke-1 ${
              routeMode === 'rag'
                ? 'fill-blue-500/10 stroke-blue-500'
                : 'fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-800'
            }`}
          />
          <text
            x="280"
            y="25"
            textAnchor="middle"
            className={`font-mono text-[9.5px] ${
              routeMode === 'rag'
                ? 'fill-blue-600 dark:fill-blue-300'
                : 'fill-zinc-500 dark:fill-zinc-400'
            }`}
          >
            Pinecone RAG
          </text>

          {/* Target Branch 2: Memory */}
          <rect
            x="238"
            y="42"
            width="84"
            height="28"
            rx="4"
            className={`stroke-1 ${
              routeMode === 'memory'
                ? 'fill-blue-500/10 stroke-blue-500'
                : 'fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-800'
            }`}
          />
          <text
            x="280"
            y="59"
            textAnchor="middle"
            className={`font-mono text-[9.5px] ${
              routeMode === 'memory'
                ? 'fill-blue-600 dark:fill-blue-300'
                : 'fill-zinc-500 dark:fill-zinc-400'
            }`}
          >
            Dual Memory
          </text>

          {/* Target Branch 3: Web Search */}
          <rect
            x="238"
            y="76"
            width="84"
            height="28"
            rx="4"
            className={`stroke-1 ${
              routeMode === 'web'
                ? 'fill-blue-500/10 stroke-blue-500'
                : 'fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-800'
            }`}
          />
          <text
            x="280"
            y="93"
            textAnchor="middle"
            className={`font-mono text-[9.5px] ${
              routeMode === 'web'
                ? 'fill-blue-600 dark:fill-blue-300'
                : 'fill-zinc-500 dark:fill-zinc-400'
            }`}
          >
            Web Search
          </text>

          {/* Node 4: LLM Gateway */}
          <rect
            x="352"
            y="38"
            width="62"
            height="36"
            rx="5"
            className="fill-zinc-900 dark:fill-zinc-100"
          />
          <text
            x="383"
            y="55"
            textAnchor="middle"
            className="fill-zinc-50 dark:fill-zinc-950 font-mono text-[9px]"
          >
            GPT-4
          </text>
          <text
            x="383"
            y="66"
            textAnchor="middle"
            className="fill-blue-400 dark:fill-blue-600 font-mono text-[8px]"
          >
            Gateway
          </text>
        </svg>
      </div>

      <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {modeDetails.routeLabel}
          </span>
          <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400 tabular-nums">
            {modeDetails.metric}
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {modeDetails.desc}
        </p>
      </div>
    </div>
  );
};

const GENOMIC_PRESETS = [
  {
    id: 'snv-1',
    label: 'chr17 · hg38',
    sequence: 'G A T C G T [A→G] C T A G C',
    evoScore: '0.89',
    classification: 'Pathogenic Candidate',
    clinvarStatus: 'ClinVar Match Verified',
  },
  {
    id: 'snv-2',
    label: 'chr7 · hg38',
    sequence: 'C T A A G C [C→T] G A T T A',
    evoScore: '0.14',
    classification: 'Benign Variant',
    clinvarStatus: 'ClinVar Concordant',
  },
  {
    id: 'snv-3',
    label: 'chr13 · hg38',
    sequence: 'T G C G A T [G→A] C C T G A',
    evoScore: '0.76',
    classification: 'Likely Pathogenic',
    clinvarStatus: 'UCSC + NCBI Enriched',
  },
];

export const VortexLiteVisual: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const current = GENOMIC_PRESETS[presetIdx];
  const scorePercent = Math.round(parseFloat(current.evoScore) * 100);

  return (
    <div
      className="flex h-full flex-col justify-between rounded-xl border border-zinc-950/85 bg-zinc-50/90 p-5 dark:border-white/80 dark:bg-zinc-950/80"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          Evo2 · Modal H100 Walkthrough
        </span>
        <div className="flex items-center gap-1 rounded-md bg-zinc-200/70 p-0.5 dark:bg-zinc-900">
          {GENOMIC_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setPresetIdx(idx)}
              className={`rounded px-2 py-1 font-mono text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                presetIdx === idx
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sequence & Scoring Strip */}
      <div className="my-4 space-y-3">
        <div className="rounded border border-zinc-200 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>hg38 Reference Window</span>
            <span className="font-mono">SNV Enriched</span>
          </div>
          <div className="mt-1.5 font-mono text-xs tracking-wide text-zinc-900 dark:text-zinc-100 tabular-nums">
            {current.sequence}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">
              Evo2 Pathogenicity Score
            </span>
            <span className="font-mono font-medium text-zinc-950 dark:text-zinc-50 tabular-nums">
              {current.evoScore} · {current.classification}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200 dark:bg-blue-500"
              style={{ width: `${scorePercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-zinc-200 pt-3 text-xs dark:border-zinc-800">
        <span className="text-zinc-500 dark:text-zinc-400">
          UCSC · NCBI · ClinVar
        </span>
        <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
          {current.clinvarStatus}
        </span>
      </div>
    </div>
  );
};

const SNEAKER_COLORS = [
  { id: 'obsidian', name: 'Obsidian', body: '#18181B', sole: '#E4E4E7', accent: '#3B82F6' },
  { id: 'cobalt', name: 'Cobalt', body: '#1D4ED8', sole: '#F4F4F5', accent: '#09090B' },
  { id: 'stone', name: 'Stone', body: '#71717A', sole: '#FAFAFA', accent: '#2563EB' },
];

export const NikeEcommerceVisual: React.FC = () => {
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState('UK 9');
  const [ordered, setOrdered] = useState(false);

  const activeColor = SNEAKER_COLORS[colorIdx];

  return (
    <div
      className="flex h-full flex-col justify-between rounded-xl border border-zinc-950/85 bg-zinc-50/90 p-5 dark:border-white/80 dark:bg-zinc-950/80"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          Interactive Product Slider
        </span>
        <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
          $165.00
        </span>
      </div>

      {/* Geometric Sneaker Silhouette SVG */}
      <div className="my-3 flex items-center justify-center rounded border border-zinc-200 bg-white py-3 dark:border-zinc-800 dark:bg-zinc-900/60">
        <svg
          viewBox="0 0 240 100"
          className="h-20 w-48 transition-all duration-200"
          role="img"
          aria-label={`Nike sneaker preview in ${activeColor.name}`}
        >
          {/* Midsole */}
          <path
            d="M28 74 C60 80 155 82 214 72 L210 62 C155 68 68 68 32 62 Z"
            fill={activeColor.sole}
            stroke="#52525B"
            strokeWidth="1.2"
          />
          {/* Upper */}
          <path
            d="M32 62 C36 42 52 28 72 24 L98 40 C118 46 146 42 164 34 C186 40 206 50 210 62 Z"
            fill={activeColor.body}
          />
          {/* Dynamic Swoosh Accent */}
          <path
            d="M74 52 C102 60 142 54 176 42 C145 58 106 66 70 57 Z"
            fill={activeColor.accent}
          />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        {/* Color Swatches */}
        <div className="flex items-center gap-2">
          {SNEAKER_COLORS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              aria-label={`Select ${c.name} colorway`}
              onClick={() => {
                setColorIdx(idx);
                setOrdered(false);
              }}
              className={`h-5 w-5 rounded-full border transition-transform ${
                colorIdx === idx
                  ? 'scale-110 border-blue-600 ring-2 ring-blue-500/30 dark:border-blue-400'
                  : 'border-zinc-400 dark:border-zinc-600'
              }`}
              style={{ backgroundColor: c.body }}
            />
          ))}
          <span className="ml-1 text-xs text-zinc-600 dark:text-zinc-400">
            {activeColor.name}
          </span>
        </div>

        {/* Size + Checkout Preview */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Select shoe size"
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setOrdered(false);
            }}
            className="rounded border border-zinc-300 bg-white px-2 py-1 font-mono text-[11px] text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            {['UK 7', 'UK 8', 'UK 9', 'UK 10'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOrdered((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {ordered ? (
              <>
                <Check className="h-3 w-3 text-emerald-400 dark:text-emerald-600" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3 w-3" />
                <span>Buy Now</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
