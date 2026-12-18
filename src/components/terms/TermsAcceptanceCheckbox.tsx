"use client";

import React from "react";
import Link from "next/link";

interface TermsAcceptanceCheckboxProps {
  id: string;
  userType: string;
  roleLabel: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/**
 * Mandatory terms acceptance checkbox linking to the type-scoped Terms & Conditions page.
 */
export default function TermsAcceptanceCheckbox({
  id,
  userType,
  roleLabel,
  checked,
  onChange,
}: TermsAcceptanceCheckboxProps) {
  return (
    <div className="flex items-start gap-2.5 pt-2">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        required
        className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
      />
      <label htmlFor={id} className="text-sm text-gray-700 cursor-pointer">
        I accept {roleLabel}{" "}
        <Link
          href={`/terms-condition?userType=${encodeURIComponent(userType)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-700 underline font-medium"
        >
          Terms and Conditions
        </Link>
      </label>
    </div>
  );
}
