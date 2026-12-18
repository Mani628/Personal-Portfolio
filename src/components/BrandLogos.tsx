import React from 'react';

interface BrandLogoProps {
  id: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  id,
  className = 'h-6 w-6 shrink-0',
}) => {
  switch (id) {
    case 'python':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#3776AB"
            d="M11.9 2C7.4 2 7.7 3.9 7.7 3.9v2h4.3v.6H6S3 6.2 3 10.7s2.6 4.4 2.6 4.4h1.6v-2.1s-.1-2.6 2.5-2.6h4.4s2.4 0 2.4-2.4V4.5S16.9 2 11.9 2zm-2.4 1.5a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z"
          />
          <path
            fill="#FFD43B"
            d="M12.1 22c4.5 0 4.2-1.9 4.2-1.9v-2H12v-.6h6s3 .3 3-4.2-2.6-4.4-2.6-4.4h-1.6V11s.1 2.6-2.5 2.6H9.9s-2.4 0-2.4 2.4v3.5S7.1 22 12.1 22zm2.4-1.5a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6z"
          />
        </svg>
      );

    case 'rust':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle
            cx="12"
            cy="12"
            r="8.5"
            fill="none"
            className="stroke-zinc-800 dark:stroke-zinc-100"
            strokeWidth="2.2"
            strokeDasharray="2.5 1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="6.2"
            fill="none"
            className="stroke-zinc-800 dark:stroke-zinc-100"
            strokeWidth="1.4"
          />
          <path
            className="fill-zinc-900 dark:fill-zinc-50"
            d="M9 8.5h4.2c1.4 0 2.3.8 2.3 2 0 1-.6 1.7-1.6 1.9l1.8 3.1h-1.9l-1.5-2.9h-1.5v2.9H9V8.5zm1.8 1.4v1.6h2.1c.6 0 1-.3 1-.8s-.4-.8-1-.8h-2.1z"
          />
        </svg>
      );

    case 'cpp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#00599C"
            d="M12 2L3.5 6.9v10.2L12 22l8.5-4.9V6.9L12 2z"
          />
          <path
            fill="#004482"
            d="M12 12l8.5 5.1V6.9L12 2v10z"
            opacity="0.45"
          />
          <path
            fill="#FFFFFF"
            d="M10.4 14.3a2.7 2.7 0 1 1 0-4.6l-1.1 1.1a1.3 1.3 0 1 0 0 2.4l1.1 1.1zm3.1-2.8h.9v-.9h.8v.9h.9v.8h-.9v.9h-.8v-.9h-.9v-.8zm3.3 0h.9v-.9h.8v.9h.9v.8h-.9v.9h-.8v-.9h-.9v-.8z"
          />
        </svg>
      );

    case 'c':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#283593"
            d="M12 2L3.5 6.9v10.2L12 22l8.5-4.9V6.9L12 2z"
          />
          <path
            fill="#3949AB"
            d="M12 2L3.5 6.9v10.2L12 12V2z"
            opacity="0.65"
          />
          <path
            fill="#FFFFFF"
            d="M14.8 14.7a4.2 4.2 0 1 1 0-5.4l-1.8 1.5a1.9 1.9 0 1 0 0 2.4l1.8 1.5z"
          />
        </svg>
      );

    case 'sql':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <ellipse cx="12" cy="6" rx="7.5" ry="2.8" fill="#336791" />
          <path
            fill="#336791"
            d="M4.5 6v4.2c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6c0 1.5-3.4 2.8-7.5 2.8S4.5 7.5 4.5 6z"
            opacity="0.88"
          />
          <path
            fill="#336791"
            d="M4.5 11.8V16c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-4.2c0 1.5-3.4 2.8-7.5 2.8s-7.5-1.3-7.5-2.8z"
            opacity="0.72"
          />
          <ellipse cx="12" cy="6" rx="5.2" ry="1.5" fill="#639CD9" opacity="0.45" />
        </svg>
      );

    case 'javascript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="#F7DF1E" />
          <path
            fill="#18181B"
            d="M13 17.6c.4.7.9 1.2 1.8 1.2.8 0 1.3-.4 1.3-.9 0-.6-.5-.9-1.4-1.3l-.5-.2c-1.4-.6-2.3-1.3-2.3-2.9 0-1.4 1.1-2.5 2.8-2.5 1.2 0 2.1.4 2.7 1.5l-1.5 1c-.3-.6-.7-.8-1.2-.8-.6 0-.9.4-.9.8 0 .6.4.8 1.2 1.2l.5.2c1.6.7 2.6 1.4 2.6 3 0 1.7-1.4 2.7-3.2 2.7-1.8 0-2.9-.8-3.5-2l1.6-1zm-5.9.2c.3.5.6.9 1.2.9.6 0 1-.2 1-1.2v-6.4h1.9v6.5c0 2-1.1 2.9-2.8 2.9-1.5 0-2.4-.8-2.8-1.7l1.5-1z"
          />
        </svg>
      );

    case 'fastapi':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#05998B" />
          <path fill="#FFFFFF" d="M12.8 5.5L7.6 13h4.1l-.8 5.5L16.4 11h-4l.4-5.5z" />
        </svg>
      );

    case 'langgraph':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            stroke="#10B981"
            strokeWidth="1.8"
            d="M6.5 7.5L12 5l5.5 2.5v9L12 19l-5.5-2.5v-9z"
          />
          <path
            fill="none"
            stroke="#10B981"
            strokeWidth="1.5"
            d="M6.5 7.5L17.5 16.5M17.5 7.5L6.5 16.5"
            opacity="0.7"
          />
          <circle cx="12" cy="5" r="2" fill="#10B981" />
          <circle cx="6.5" cy="16.5" r="2" fill="#34D399" />
          <circle cx="17.5" cy="16.5" r="2" fill="#059669" />
          <circle cx="12" cy="12" r="2.2" fill="#10B981" />
        </svg>
      );

    case 'pinecone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#14B8A6"
            d="M12 2.5L16.2 6.8 12 11 7.8 6.8 12 2.5z"
          />
          <path
            fill="#0D9488"
            d="M6.4 8.2L10.8 12.6 6.4 17 3 12.6 6.4 8.2zm11.2 0L21 12.6 17.6 17l-4.4-4.4 4.4-4.4z"
          />
          <path
            fill="#0F766E"
            d="M12 13l4.2 4.2L12 21.5l-4.2-4.3L12 13z"
          />
        </svg>
      );

    case 'huggingface':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#FFD21E" />
          <circle cx="9.2" cy="10.2" r="1.2" fill="#18181B" />
          <circle cx="14.8" cy="10.2" r="1.2" fill="#18181B" />
          <path
            fill="none"
            stroke="#18181B"
            strokeWidth="1.5"
            strokeLinecap="round"
            d="M8.8 13.8c.9 1.3 2 1.9 3.2 1.9s2.3-.6 3.2-1.9"
          />
          <circle cx="6.7" cy="12.2" r="1.1" fill="#F97316" opacity="0.6" />
          <circle cx="17.3" cy="12.2" r="1.1" fill="#F97316" opacity="0.6" />
        </svg>
      );

    case 'sqlalchemy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#D71F26"
            d="M12 3L4.5 18.5h3.3l1.6-3.4h5.2l1.6 3.4h3.3L12 3zm-1.4 9.5L12 9.4l1.4 3.1h-2.8z"
          />
          <circle cx="12" cy="19.2" r="1.5" fill="#D71F26" />
        </svg>
      );

    case 'flask':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            className="stroke-zinc-800 dark:stroke-zinc-100"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.5 3.5h5M10.5 3.5v5.2L5.8 17.5a2 2 0 0 0 1.7 3h9a2 2 0 0 0 1.7-3l-4.7-8.8V3.5"
          />
          <path
            fill="#3B82F6"
            opacity="0.75"
            d="M7.3 15.5h9.4l1 2a1 1 0 0 1-.9 1.5H7.2a1 1 0 0 1-.9-1.5l1-2z"
          />
        </svg>
      );

    case 'streamlit':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#FF4B4B" d="M12 4.5l4.4 6.7L21 8.4 18.2 18.5H5.8L3 8.4l4.6 2.8L12 4.5z" />
          <path fill="#FF8C8C" d="M12 4.5l-4.4 6.7L5.8 18.5H12V4.5z" opacity="0.55" />
        </svg>
      );

    case 'aws':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <text
            x="12"
            y="12.5"
            textAnchor="middle"
            className="fill-zinc-900 dark:fill-zinc-100 font-sans text-[8.5px] font-bold"
          >
            aws
          </text>
          <path
            fill="none"
            stroke="#FF9900"
            strokeWidth="2"
            strokeLinecap="round"
            d="M5 15.8c4.2 2.4 9.6 2.4 13.8.1"
          />
          <path
            fill="#FF9900"
            d="M18.2 14.3l2.2 1.2-.8 2.4-.5-1.5-.9-2.1z"
          />
        </svg>
      );

    case 'azure':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#0078D4" d="M10.4 4L4.2 18.5h4.3l1.2-3h5.4l-2.6-6.2L10.4 4z" />
          <path fill="#50E6FF" d="M12.9 9.3l3.1 9.2h3.8L13.5 4h-3.1l2.5 5.3z" />
          <path fill="#005BA1" d="M8.5 18.5l7.5-3H9.7l-1.2 3z" />
        </svg>
      );

    case 'docker':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="6" y="7" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="9.2" y="7" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="12.4" y="7" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="9.2" y="4.2" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="12.4" y="4.2" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="12.4" y="9.8" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="9.2" y="9.8" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <rect x="6" y="9.8" width="2.5" height="2.2" fill="#2496ED" rx="0.3" />
          <path
            fill="#2496ED"
            d="M3 13h15.2c1.1 0 2.3-.5 2.8-1.4.4.8.4 2.1-.4 3.4-1.4 2.4-4.2 3.8-7.9 3.8-5.1 0-9.1-2.1-9.7-5.8z"
          />
        </svg>
      );

    case 'rag':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="5.5" fill="none" stroke="#3B82F6" strokeWidth="2" />
          <path stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" d="M14.8 14.8L19.5 19.5" />
          <circle cx="10.5" cy="10.5" r="2" fill="#60A5FA" />
        </svg>
      );

    case 'rest':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            stroke="#6366F1"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 8l-4 4 4 4M17 8l4 4-4 4M13.5 6l-3 12"
          />
        </svg>
      );

    case 'microservices':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5" fill="#3B82F6" />
          <rect x="14" y="4" width="6.5" height="6.5" rx="1.5" fill="#60A5FA" />
          <rect x="8.8" y="13.5" width="6.5" height="6.5" rx="1.5" fill="#2563EB" />
          <path
            stroke="currentColor"
            className="text-zinc-400"
            strokeWidth="1.4"
            d="M10 7.2h4M6.8 10.5l3 3M17.2 10.5l-3 3"
          />
        </svg>
      );

    case 'events':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            stroke="#8B5CF6"
            strokeWidth="2"
            strokeLinecap="round"
            d="M4 12h3l2.2-5 3.6 10L15.2 9l1.8 3H20"
          />
        </svg>
      );

    case 'cicd':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            stroke="#06B6D4"
            strokeWidth="2"
            strokeLinecap="round"
            d="M8.5 16a4 4 0 1 1 2.8-6.8L12.7 11l1.4 1.8A4 4 0 1 0 15.5 16"
          />
          <circle cx="8.5" cy="12" r="1.4" fill="#06B6D4" />
          <circle cx="15.5" cy="12" r="1.4" fill="#06B6D4" />
        </svg>
      );

    case 'edge':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="1.8"
            strokeLinecap="round"
            d="M6.5 16.5a4 4 0 0 1-.4-7.9A5.5 5.5 0 0 1 16.8 7a4 4 0 0 1 1.2 7.8"
          />
          <path
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="1.8"
            strokeLinecap="round"
            d="M12 12v7m0 0l-2.5-2.5M12 19l2.5-2.5"
          />
        </svg>
      );

    case 'dsa':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="5.5" r="2.2" fill="#3B82F6" />
          <circle cx="6.5" cy="13" r="2.2" fill="#60A5FA" />
          <circle cx="17.5" cy="13" r="2.2" fill="#60A5FA" />
          <circle cx="12" cy="19" r="2" fill="#93C5FD" />
          <path
            stroke="#3B82F6"
            strokeWidth="1.5"
            d="M10.6 7.3L7.8 11.2M13.4 7.3l2.8 3.9M8 14.5l2.6 3.1M16 14.5l-2.6 3.1"
          />
        </svg>
      );

    case 'security':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="none"
            stroke="#10B981"
            strokeWidth="1.9"
            strokeLinejoin="round"
            d="M12 3.5l7 2.8v5.5c0 4.5-3 7.6-7 8.7-4-1.1-7-4.2-7-8.7V6.3l7-2.8z"
          />
          <path
            fill="none"
            stroke="#10B981"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.5 12.2l1.8 1.8 3.4-3.6"
          />
        </svg>
      );
  }
};
