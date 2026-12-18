export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'ai-backend' | 'fullstack';
  categoryLabel: string;
  timeframe: string;
  context: string;
  summary: string;
  impactMetric: string;
  stack: string[];
  architectureStages: {
    stage: string;
    detail: string;
  }[];
  outcomes: string[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  projectTitle: string;
  period: string;
  location: string;
  highlights: {
    text: string;
    emphasis?: string;
  }[];
  stack: string[];
}

export interface SkillItem {
  name: string;
  logoId: string;
  category: 'languages' | 'ai-rag' | 'backend-cloud' | 'fundamentals';
}

export interface EngineeringNote {
  id: string;
  title: string;
  topic: string;
  readTime: string;
  systemRef: string;
  summary: string;
  sections: {
    heading: string;
    body: string;
    codeSnippet?: string;
  }[];
}

export const PROFILE = {
  name: 'K Mani Balan',
  headlineRoles: [
    'AI & Backend Engineer',
    'RAG Systems Architect',
    'LLM Inference Engineer',
  ],
  location: 'Bangalore, Karnataka, India',
  email: 'manibalan47485@gmail.com',
  phone: '+91 63615 09514',
  phoneRaw: '+916361509514',
  linkedin: 'https://www.linkedin.com/in/k-mani-balan-5970a919b',
  resumePath: `${import.meta.env.BASE_URL}assets/aistudio/K_Mani_Balan_Backend_Engineer_Resume_7ea595a9.pdf`,
  summary:
    'AI & Backend Engineer specializing in production-grade LLM applications, Hybrid RAG systems, FastAPI microservices, agent orchestration, vector databases, and low-latency AI inference for scalable intelligent platforms.',
  metrics: [
    {
      value: '~40%',
      label: 'Retrieval Accuracy Gain',
      context: 'Hybrid RAG & semantic chunking on Pinecone',
    },
    {
      value: '< 1s',
      label: 'p95 Gateway Latency',
      context: 'Controlled GPT-4-class streaming & routing',
    },
    {
      value: '~50%',
      label: 'Lower Inference Cost',
      context: 'Request routing & prompt management',
    },
    {
      value: 'H100',
      label: 'Serverless GPU Inference',
      context: 'Evo2 genomic scoring on Modal GPUs',
    },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'documind',
    title: 'DocuMind',
    subtitle: 'Real-Time Multimodal RAG AI Platform',
    category: 'ai-backend',
    categoryLabel: 'Production AI Platform',
    timeframe: 'Feb 2025 – Aug 2025',
    context: 'Seaker Systems Private Limited · Kochi, India',
    summary:
      'Multi-tenant enterprise AI platform built with FastAPI, LangGraph, and microservices, combining Hybrid RAG over PDFs, text, and structured data with policy-driven agent routing and a controlled LLM inference gateway.',
    impactMetric: '~40% higher retrieval accuracy · sub-second p95 · ~50% lower inference cost',
    stack: [
      'FastAPI',
      'LangGraph',
      'Pinecone Vector DB',
      'HuggingFace Embeddings',
      'GPT-4 Inference Gateway',
      'RESTful Microservices',
    ],
    architectureStages: [
      {
        stage: '01. Ingestion & Semantic Chunking',
        detail:
          'RESTful ingestion endpoints parse PDFs, plain text, and structured tables into semantically bounded chunks, generating dense vectors via HuggingFace Embeddings and indexing directly into Pinecone namespaces.',
      },
      {
        stage: '02. Dual-Tier Memory & Hybrid Retrieval',
        detail:
          'Combines short-term conversational window memory with long-term vector recall across multi-turn sessions, improving retrieval relevance by ~40% over naive fixed-length chunking.',
      },
      {
        stage: '03. Policy-Driven LangGraph Routing',
        detail:
          'Intent-aware routing graph dynamically selects between Pinecone knowledge retrieval, long-term memory recall, or real-time web search depending on query confidence and policy constraints.',
      },
      {
        stage: '04. Controlled Inference Gateway',
        detail:
          'Unified gateway handles model request routing, token streaming, and versioned prompt templates for GPT-4-class LLMs—delivering sub-second p95 time-to-first-token and ~50% lower inference spend.',
      },
    ],
    outcomes: [
      'Architected multi-tenant FastAPI microservices for document ingestion, vector indexing, and conversational retrieval.',
      'Improved retrieval accuracy by ~40% using Hybrid RAG, semantic chunking, and HuggingFace + Pinecone.',
      'Achieved sub-second p95 latency and ~50% lower inference cost via controlled LLM gateway routing and streaming.',
    ],
  },
  {
    id: 'vortex-lite',
    title: 'Vortex Lite',
    subtitle: 'AI Platform for Real-Time Genomic Variant Scoring',
    category: 'ai-backend',
    categoryLabel: 'Scientific AI Pipeline',
    timeframe: 'Jul 2023 – Jan 2025',
    context: 'Rishabh Software · Vadodara, Gujarat',
    summary:
      'High-throughput bioinformatics inference platform deploying the Evo2 foundation model on serverless Modal H100 GPUs for real-time SNV pathogenicity prediction, enriched with hg38, UCSC, NCBI, and ClinVar validation.',
    impactMetric: 'Real-time H100 SNV scoring · automated ClinVar validation',
    stack: [
      'Python',
      'Modal H100 GPUs',
      'Evo2 Foundation Model',
      'hg38 / UCSC / NCBI APIs',
      'ClinVar Validation',
      'REST APIs & React UI',
    ],
    architectureStages: [
      {
        stage: '01. Reference Sequence Enrichment',
        detail:
          'Custom genomic pipeline validates coordinates against hg38 human genome assemblies and queries UCSC and NCBI APIs to enrich single nucleotide variants (SNVs) with flanking context.',
      },
      {
        stage: '02. Serverless H100 Inference',
        detail:
          'Deploys the Evo2 foundation model on Modal H100 serverless GPUs, scaling dynamically for low-latency, high-throughput SNV pathogenicity scoring without idle GPU overhead.',
      },
      {
        stage: '03. ClinVar Automated Benchmarking',
        detail:
          'Automated validation workflows compare AI-generated pathogenicity predictions against curated ClinVar clinical annotations to surface calibration drift and improve interpretability.',
      },
      {
        stage: '04. Interactive Analysis API',
        detail:
          'Exposes clean RESTful services for variant submission, sequence lookup, and inference results, powering an interactive React clinical research interface.',
      },
    ],
    outcomes: [
      'Deployed Evo2 foundation model on Modal H100 serverless GPUs for real-time SNV pathogenicity prediction.',
      'Integrated hg38 genome assemblies alongside UCSC and NCBI APIs for reference sequence validation.',
      'Built automated ClinVar comparison pipelines to strengthen model interpretability and evaluation accuracy.',
    ],
  },
  {
    id: 'nike-ecommerce',
    title: 'Nike Storefront',
    subtitle: 'Interactive Product Showcase & Checkout Experience',
    category: 'fullstack',
    categoryLabel: 'Frontend Architecture',
    timeframe: 'Interactive Commerce Project',
    context: 'JavaScript · Component State · Responsive UI',
    summary:
      'Responsive e-commerce product showcase engineered around an interactive multi-angle image slider, live colorway switching, size selection state, and an integrated purchase checkout modal.',
    impactMetric: 'Live variant switching · instant modal checkout flow',
    stack: [
      'JavaScript',
      'Responsive Layout',
      'Product Slider',
      'Variant State Management',
      'Checkout Modal',
    ],
    architectureStages: [
      {
        stage: '01. Responsive Product Slider',
        detail:
          'Smooth multi-product gallery allowing users to browse footwear silhouettes and inspect synchronized titles, pricing, and product photography.',
      },
      {
        stage: '02. Live Color & Size Variants',
        detail:
          'Interactive colorway swatches and size selectors update displayed product imagery, active SKU state, and pricing context in real time.',
      },
      {
        stage: '03. Integrated Purchase Modal',
        detail:
          'Direct "Buy Now" trigger opens an inline checkout dialog summarizing selected colorway, size, and payment confirmation without leaving the product flow.',
      },
    ],
    outcomes: [
      'Implemented a responsive product slider displaying curated product models and metadata.',
      'Enabled dynamic color and size selection synchronized with live product state.',
      'Integrated a seamless "Buy Now" modal checkout workflow for order completion.',
    ],
  },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'seaker-systems',
    company: 'Seaker Systems Private Limited',
    role: 'IOT Software Engineer',
    projectTitle: 'DocuMind — Real-Time Multimodal RAG AI Platform',
    period: '02/2025 – 08/2025',
    location: 'Kochi, India',
    highlights: [
      {
        text: 'Architected a production-grade AI platform using FastAPI, LangGraph, and microservices, enabling multi-tenant, low-latency LLM workflows and intelligent agent orchestration.',
      },
      {
        text: 'Built a Hybrid RAG pipeline for PDFs, text, and structured data using HuggingFace Embeddings, Pinecone Vector Database, and semantic chunking, improving retrieval accuracy by ~40%.',
        emphasis: '~40% retrieval accuracy improvement',
      },
      {
        text: 'Implemented short-term conversational memory and long-term vector memory to support context-aware, multi-turn interactions across AI-powered workflows.',
      },
      {
        text: 'Designed policy-driven agent routing to dynamically orchestrate knowledge retrieval, memory recall, and real-time web search based on user intent.',
      },
      {
        text: 'Integrated GPT-4-class LLMs through a controlled inference gateway, implementing request routing, response streaming, and prompt management, achieving sub-second p95 latency and ~50% lower inference cost.',
        emphasis: 'sub-second p95 latency · ~50% lower cost',
      },
      {
        text: 'Developed RESTful APIs for document ingestion, embedding generation, vector indexing, and AI-powered conversational retrieval, exposing scalable backend services for client applications.',
      },
    ],
    stack: [
      'FastAPI',
      'LangGraph',
      'Pinecone Vector DB',
      'HuggingFace Embeddings',
      'Hybrid RAG',
      'Microservices',
      'REST API',
    ],
  },
  {
    id: 'rishabh-software',
    company: 'Rishabh Software',
    role: 'IOT Engineer',
    projectTitle: 'Vortex Lite — AI Platform for Real-Time Genomic Variant Scoring',
    period: '07/2023 – 01/2025',
    location: 'Vadodara, Gujarat',
    highlights: [
      {
        text: 'Designed and implemented the backend and AI inference pipeline, deploying the Evo2 foundation model on Modal H100 serverless GPUs for real-time SNV pathogenicity prediction with high-throughput inference.',
        emphasis: 'Evo2 on Modal H100 GPUs',
      },
      {
        text: 'Built a genomic data processing pipeline, integrating hg38 genome assemblies, UCSC, and NCBI APIs to enrich variant annotation, supporting custom SNV analysis and reference sequence validation.',
      },
      {
        text: 'Developed ClinVar validation workflows for automated comparison of AI-generated predictions against curated clinical annotations, improving model interpretability, prediction reliability, and evaluation accuracy.',
        emphasis: 'ClinVar validation workflows',
      },
      {
        text: 'Developed RESTful APIs for variant analysis, genomic data retrieval, and AI inference services, enabling scalable backend integration while supporting a React interface for interactive analysis.',
      },
    ],
    stack: [
      'Python',
      'Modal H100',
      'Evo2',
      'REST API',
      'hg38 / UCSC / NCBI',
      'ClinVar',
      'React',
    ],
  },
];

export const SKILLS: SkillItem[] = [
  // Languages
  { name: 'Python', logoId: 'python', category: 'languages' },
  { name: 'Rust', logoId: 'rust', category: 'languages' },
  { name: 'C++', logoId: 'cpp', category: 'languages' },
  { name: 'C', logoId: 'c', category: 'languages' },
  { name: 'SQL', logoId: 'sql', category: 'languages' },
  { name: 'JavaScript', logoId: 'javascript', category: 'languages' },

  // AI / RAG & Frameworks
  { name: 'FastAPI', logoId: 'fastapi', category: 'ai-rag' },
  { name: 'LangGraph', logoId: 'langgraph', category: 'ai-rag' },
  { name: 'Pinecone', logoId: 'pinecone', category: 'ai-rag' },
  { name: 'HuggingFace', logoId: 'huggingface', category: 'ai-rag' },
  { name: 'Hybrid RAG', logoId: 'rag', category: 'ai-rag' },
  { name: 'SQLAlchemy', logoId: 'sqlalchemy', category: 'ai-rag' },
  { name: 'Flask', logoId: 'flask', category: 'ai-rag' },
  { name: 'Streamlit', logoId: 'streamlit', category: 'ai-rag' },
  { name: 'REST APIs', logoId: 'rest', category: 'ai-rag' },

  // Cloud & Infrastructure
  { name: 'AWS', logoId: 'aws', category: 'backend-cloud' },
  { name: 'Microsoft Azure', logoId: 'azure', category: 'backend-cloud' },
  { name: 'Docker', logoId: 'docker', category: 'backend-cloud' },
  { name: 'Microservices', logoId: 'microservices', category: 'backend-cloud' },
  { name: 'Event-Driven', logoId: 'events', category: 'backend-cloud' },
  { name: 'Edge-to-Cloud & OTA', logoId: 'edge', category: 'backend-cloud' },
  { name: 'CI/CD Pipelines', logoId: 'cicd', category: 'backend-cloud' },

  // Fundamentals
  { name: 'DSA & Algorithms', logoId: 'dsa', category: 'fundamentals' },
  { name: 'Software Architecture', logoId: 'microservices', category: 'fundamentals' },
  { name: 'Edge Security', logoId: 'security', category: 'fundamentals' },
];

export const ENGINEERING_NOTES: EngineeringNote[] = [
  {
    id: 'hybrid-rag-semantic-chunking',
    title: 'Hybrid RAG & Semantic Chunking for Multi-Format Ingestion',
    topic: 'Retrieval Architecture',
    readTime: '4 min read',
    systemRef: 'DocuMind · Seaker Systems',
    summary:
      'How combining semantic boundary chunking, HuggingFace embeddings, and Pinecone metadata filtering raised retrieval accuracy by ~40% across PDFs and structured tables.',
    sections: [
      {
        heading: 'Why Fixed-Size Token Windows Fail on Technical PDFs',
        body: 'Splitting documents strictly every 512 tokens severs table headers from rows and splits clause definitions mid-sentence. In DocuMind, moving to semantic chunking aligned split points with embedding cosine drops across adjacent sentences while preserving table row context.',
      },
      {
        heading: 'Dual Memory: Conversational Window + Vector Recall',
        body: 'Multi-turn enterprise queries frequently refer to entities introduced three turns earlier. Pairing a fast short-term turn buffer with long-term Pinecone vector memory allowed the LangGraph agent to resolve coreferences accurately without bloating the prompt window.',
        codeSnippet: `async def retrieve_context(query: str, tenant_id: str, session_id: str):
    short_term = await memory_store.recent_turns(session_id, limit=6)
    dense_vec = embedder.encode(query)
    hits = pinecone_index.query(
        vector=dense_vec,
        namespace=tenant_id,
        top_k=8,
        include_metadata=True,
    )
    return merge_and_rerank(short_term, hits.matches)`,
      },
    ],
  },
  {
    id: 'controlled-llm-gateway',
    title: 'Cutting Inference Cost by ~50% with a Controlled LLM Gateway',
    topic: 'Inference Engineering',
    readTime: '3 min read',
    systemRef: 'DocuMind · FastAPI + LangGraph',
    summary:
      'Routing policies, SSE token streaming, and prompt versioning strategies used to keep p95 latency sub-second while cutting GPT-4-class inference spend in half.',
    sections: [
      {
        heading: 'Policy-Driven Intent Routing Before Model Invocation',
        body: 'Not every user query needs a heavyweight reasoning pass or external web search. By classifying intent at the LangGraph router edge, deterministic memory lookups and direct vector answers bypass unnecessary synthesis hops.',
      },
      {
        heading: 'Streaming Gateway & Prompt Governance',
        body: 'Centralizing prompt templates, token budgets, and SSE response streaming behind a single FastAPI gateway reduced time-to-first-byte below 1 second at p95 and prevented redundant context stuffing across client applications.',
        codeSnippet: `route = policy_router.classify(intent=user_query, history=short_term)
if route == "VECTOR_ONLY":
    stream = gateway.stream(model="fast-tier", context=top_chunks)
elif route == "WEB_AUGMENTED":
    web_ctx = await search_tool.fetch(user_query)
    stream = gateway.stream(model="reasoning-tier", context=[top_chunks, web_ctx])`,
      },
    ],
  },
  {
    id: 'serverless-h100-genomics',
    title: 'Serving Evo2 on Serverless H100 GPUs with ClinVar Validation',
    topic: 'Scientific Inference',
    readTime: '4 min read',
    systemRef: 'Vortex Lite · Rishabh Software',
    summary:
      'Designing a high-throughput genomic variant scoring pipeline connecting hg38/UCSC/NCBI enrichment, Modal H100 containers, and automated ClinVar benchmarking.',
    sections: [
      {
        heading: 'Enriching SNV Coordinates Against hg38, UCSC & NCBI',
        body: 'Foundation sequence models require clean, validated reference windows around a target single nucleotide variant. The Vortex Lite ingestion layer normalizes incoming coordinates against hg38 assemblies and cross-references UCSC and NCBI APIs before inference.',
      },
      {
        heading: 'Continuous Validation Against Curated ClinVar Annotations',
        body: 'Raw pathogenicity logits are hard for researchers to trust in isolation. Automated ClinVar comparison workflows benchmark predicted scores against known benign and pathogenic clinical variants, improving evaluation accuracy and model interpretability.',
      },
    ],
  },
];

export const EDUCATION = [
  {
    degree: 'B.E, Electronics & Communication Engineering (ECE)',
    institution: 'Vidya Vikas Institute Of Engineering And Technology',
    period: '08/2019 – 05/2023',
    location: 'Mysore, Karnataka, India',
    score: '8.2 CGPA',
  },
  {
    degree: 'Pre-University (PU): PCMC',
    institution: 'Citizen PU College',
    period: '04/2017 – 03/2019',
    location: 'Nanjangud, Karnataka',
    score: '79%',
  },
  {
    degree: '10th Standard: CBSE',
    institution: 'Citizen Public School',
    period: '03/2016 – 03/2017',
    location: 'Nanjangud, Karnataka, India',
    score: '9.6 CGPA',
  },
];

export const CERTIFICATES = [
  {
    title: 'Generative AI & LLM Application Development',
    focus: 'Prompt engineering, controlled inference workflows, and production LLM integration.',
  },
  {
    title: 'Building Production-Ready RAG Systems with LangChain & LangGraph',
    focus: 'Hybrid retrieval pipelines, vector indexing, stateful memory, and agentic orchestration.',
  },
  {
    title: 'AWS Cloud Practitioner',
    focus: 'Cloud infrastructure, compute scaling, security fundamentals, and deployment architecture.',
  },
];
