"use client";

import React from "react";
import { TermSection } from "@/api/termsService";

interface TermsSectionCardProps {
  section: TermSection;
  index: number;
  showNumbering?: boolean;
}

const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i;

function sanitizeBasicHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

export default function TermsSectionCard({
  section,
  index,
  showNumbering = true,
}: TermsSectionCardProps) {
  const isHtml = HTML_TAG_REGEX.test(section.content);
  const hasLeadingNumber = /^\d+\./.test(section.title.trim());

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs">
      

      {isHtml ? (
        <div
          className="text-sm sm:text-base text-slate-700 leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1.5 [&_p]:mb-3 [&_strong]:font-semibold [&_strong]:text-slate-900 [&_a]:text-blue-600 [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: sanitizeBasicHtml(section.content) }}
        />
      ) : (
        <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
          {section.content}
        </div>
      )}
    </section>
  );
}
