"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, FileText, RefreshCw, ShieldCheck } from "lucide-react";
import { TermsPayload, fetchTermsWithFallback } from "@/api/termsService";
import TermsSectionCard from "./TermsSectionCard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const MONETIZATION_POLICY_OPTIONS = [
  { value: "MONETIZATION_POLICY", label: "Monetization Policy" },
  { value: "AFFILIATE_COMMISSION", label: "Affiliate Commission" },
  { value: "REPURCHASE_COMMISSION", label: "Repurchase Commission" },
  { value: "OVERRIDE_COMMISSION", label: "Override Commission" },
  { value: "ADVERTISEMENT_COMMISSION", label: "Advertisement Commission" },
  { value: "MALL_COMMISSION", label: "Mall Commission" },
  { value: "FRANCHISE_COMMISSION", label: "Franchise Commission" },
] as const;

const VALID_POLICY_TYPES = new Set<string>(
  MONETIZATION_POLICY_OPTIONS.map((opt) => opt.value)
);

function resolveValidPolicyType(rawType?: string): string {
  const normalized = rawType?.trim().toUpperCase();
  if (normalized && VALID_POLICY_TYPES.has(normalized)) {
    return normalized;
  }
  return "MONETIZATION_POLICY";
}

interface MonetizationPolicyViewProps {
  initialUserType?: string;
}

export default function MonetizationPolicyView({
  initialUserType = "MONETIZATION_POLICY",
}: MonetizationPolicyViewProps) {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<string>(() =>
    resolveValidPolicyType(initialUserType)
  );
  const [policy, setPolicy] = useState<TermsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedType(resolveValidPolicyType(initialUserType));
  }, [initialUserType]);

  const loadPolicy = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchTermsWithFallback(selectedType);
      setPolicy(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load Monetization Policy right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedType]);

  useEffect(() => {
    loadPolicy();
  }, [loadPolicy]);

  const handleSelectChange = (value: string) => {
    const resolved = resolveValidPolicyType(value);
    setSelectedType(resolved);
    const nextUrl =
      resolved === "MONETIZATION_POLICY"
        ? "/monetization-policy"
        : `/monetization-policy?userType=${encodeURIComponent(resolved)}`;
    router.replace(nextUrl, { scroll: false });
  };

  const selectedLabel =
    MONETIZATION_POLICY_OPTIONS.find((opt) => opt.value === selectedType)
      ?.label || "Monetization Policy";

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14 text-slate-800 mb-20">
      {/* Modern Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-6 sm:mb-8 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500" />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Legal Agreement
              </span>
              {policy?.version && (
                <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                  Version {policy.version}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-tight">
              {selectedType === "MONETIZATION_POLICY"
                ? "Monetization Policy"
                : `${selectedLabel} Policy`}
            </h1>
          </div>

          <div className="sm:shrink-0">
            <Select value={selectedType} onValueChange={handleSelectChange}>
              <SelectTrigger
                aria-label="Select Commission or Policy Type"
                className="w-full sm:w-[250px] h-10 rounded-xl border-slate-200 bg-slate-50/70 text-slate-800 font-semibold text-sm shadow-2xs hover:bg-white transition-colors"
              >
                <SelectValue placeholder="Select Policy" />
              </SelectTrigger>
              <SelectContent align="end" className="rounded-xl">
                {MONETIZATION_POLICY_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="text-sm font-medium cursor-pointer"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Body States */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse space-y-3"
            >
              <div className="h-5 w-48 bg-slate-200 rounded-md" />
              <div className="h-4 w-full bg-slate-100 rounded-md" />
              <div className="h-4 w-5/6 bg-slate-100 rounded-md" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-8 sm:p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
            Failed to Load {selectedLabel}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mb-5">{error}</p>
          <button
            type="button"
            onClick={loadPolicy}
            className="inline-flex items-center gap-2 font-bold text-xs px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : !policy || policy.sections.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
            No {selectedLabel} Published
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Policy details are currently unavailable. Please check back later.
          </p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {policy.sections.map((section, index) => (
            <TermsSectionCard
              key={section.id || index}
              section={section}
              index={index}
              showNumbering={policy.sections.length > 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
