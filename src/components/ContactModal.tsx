import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, Phone, X } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [subject, setSubject] = useState('AI & Backend Engineering Opportunity');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copyValue = async (field: 'email' | 'phone', val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(message)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-zinc-950/90 bg-white p-6 shadow-2xl sm:p-8 dark:border-white/80 dark:bg-[#0C0C0F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h3
              id="contact-modal-title"
              className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50"
            >
              Connect with {PROFILE.name}
            </h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {PROFILE.location}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Direct Contact Channels */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3.5 py-2.5 dark:border-zinc-800">
            <div className="flex items-center gap-2.5 truncate">
              <Mail className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="truncate font-mono text-xs text-zinc-800 dark:text-zinc-200">
                {PROFILE.email}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyValue('email', PROFILE.email)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              {copiedField === 'email' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3.5 py-2.5 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="font-mono text-xs text-zinc-800 dark:text-zinc-200 tabular-nums">
                {PROFILE.phone}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyValue('phone', PROFILE.phoneRaw)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              {copiedField === 'phone' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Email Draft */}
        <div className="mt-5 space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Subject
            </label>
            <input
              id="contact-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-400"
            />
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share role details, architecture challenge, or project scope..."
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-blue-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 transition-colors hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400"
            >
              <span>Message on LinkedIn</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <a
              href={mailtoHref}
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Open in Mail Client</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
