"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import { changeUserPassword } from "@/api/userService";
import { useToast } from "@/components/ui/toast";

type PasswordFieldKey = "currentPassword" | "newPassword" | "confirmPassword";

interface PasswordFieldConfig {
  key: PasswordFieldKey;
  id: string;
  label: string;
  placeholder: string;
  autoComplete: string;
}

const PASSWORD_FIELDS: PasswordFieldConfig[] = [
  {
    key: "currentPassword",
    id: "profile-current-password",
    label: "Current Password",
    placeholder: "Enter current password",
    autoComplete: "current-password",
  },
  {
    key: "newPassword",
    id: "profile-new-password",
    label: "New Password",
    placeholder: "6–128 characters, different from current",
    autoComplete: "new-password",
  },
  {
    key: "confirmPassword",
    id: "profile-confirm-password",
    label: "Confirm New Password",
    placeholder: "Re-enter new password",
    autoComplete: "new-password",
  },
];

export const ChangePasswordCard: React.FC = () => {
  const { showToast } = useToast();

  const [values, setValues] = useState<Record<PasswordFieldKey, string>>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [visibility, setVisibility] = useState<Record<PasswordFieldKey, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (key: PasswordFieldKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
    if (success) setSuccess(null);
  };

  const toggleVisibility = (key: PasswordFieldKey) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const { currentPassword, newPassword, confirmPassword } = values;

    if (!currentPassword) {
      setError("Current password is required.");
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      setError("New password must be between 6 and 128 characters.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("New password must be different from current password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await changeUserPassword({ currentPassword, newPassword });
      const msg = res?.message || "Password updated successfully.";
      setValues({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setSuccess(msg);
      showToast(msg, "success");
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        (status === 401
          ? "Current password is incorrect."
          : "Failed to update password. Please try again.");
      setError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border border-gray-100">
      <CardContent className="p-6">
        <div className="flex items-center space-x-3 mb-5">
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Change Password</h3>
            <p className="text-sm text-gray-600">
              Update your password (6–128 characters, must differ from current password)
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PASSWORD_FIELDS.map((field) => {
              const isVisible = visibility[field.key];
              return (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={field.id}>{field.label}</Label>
                  <div className="relative">
                    <Input
                      id={field.id}
                      type={isVisible ? "text" : "password"}
                      value={values[field.key]}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      autoComplete={field.autoComplete}
                      maxLength={128}
                      disabled={isSubmitting}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => toggleVisibility(field.key)}
                      aria-label={isVisible ? `Hide ${field.label}` : `Show ${field.label}`}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? "Updating Password..." : "Update Password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
