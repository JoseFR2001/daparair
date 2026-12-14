'use client';

import { ExternalLink } from 'lucide-react';
import { formatRelativeAgeEs } from '@/features/risk-analysis/freshness';
import type { SourceLink } from '@/features/risk-analysis/types';
import { getCategoryMeta } from './mapHelpers';

export interface NewsSourceCardProps {
  source: SourceLink;
  isDark: boolean;
  relativeTimeNowMs?: number;
  variant: 'sidebar' | 'modal';
}

export function NewsSourceCard({
  source,
  isDark,
  relativeTimeNowMs,
  variant,
}: NewsSourceCardProps) {
  const meta = getCategoryMeta(source.category);
  const relativeAge = formatRelativeAgeEs(
    source.publishedAt,
    relativeTimeNowMs,
  );
  const isSidebar = variant === 'sidebar';

  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex items-start rounded-2xl border p-3 text-left transition ${
        isSidebar
          ? `shrink-0 gap-2.5 backdrop-blur-md ${
              isDark
                ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#3B82F6]/50 hover:bg-[#1E293B]'
                : 'border-[#E2E8F0] bg-white/96 text-[#0F172A] shadow-[0_8px_24px_rgba(15,23,42,0.1)] hover:border-[#1D4ED8]/45 hover:bg-white'
            }`
          : `gap-3 rounded-xl ${
              isDark
                ? 'border-[#1E293B] bg-[#0B1220] hover:border-[#3B82F6]/50 hover:bg-[#1E293B]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#1D4ED8]/45 hover:bg-white'
            }`
      }`}
    >
      <span
        className={`mt-1.5 shrink-0 rounded-full ${
          isSidebar ? 'h-2 w-2' : 'h-2.5 w-2.5'
        } ${meta.dotClass}`}
      />
      <div className="min-w-0 flex-1">
        <p
          className={`font-semibold leading-snug ${
            isSidebar ? 'line-clamp-2 text-xs' : 'text-xs sm:text-sm'
          } ${
            isDark
              ? 'text-[#F8FAFC] group-hover:text-[#60A5FA]'
              : 'text-[#0F172A] group-hover:text-[#1D4ED8]'
          }`}
        >
          {source.title}
        </p>
        <div
          className={`flex items-center text-[11px] ${
            isSidebar ? 'mt-1 gap-1.5' : 'mt-1.5 flex-wrap gap-x-2 gap-y-0.5'
          } ${isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'}`}
        >
          {!isSidebar ? (
            <>
              <span className="font-medium">{meta.label}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span className="truncate">{source.source}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{relativeAge}</span>
        </div>
      </div>
      <ExternalLink
        aria-hidden="true"
        className={`shrink-0 ${
          isSidebar ? 'mt-0.5 h-3.5 w-3.5' : 'mt-1 h-4 w-4'
        } ${
          isDark
            ? 'text-[#64748B] group-hover:text-[#60A5FA]'
            : 'text-[#94A3B8] group-hover:text-[#1D4ED8]'
        }`}
      />
    </a>
  );
}
