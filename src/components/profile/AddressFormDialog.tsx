"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Home,
  Building2,
  MapPin,
  Navigation,
  Loader2,
  Check,
  CheckCircle2,
} from "lucide-react";
import { Address, CreateAddressPayload } from "@/api/addressService";
import { useAddress } from "@/contexts/AddressContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/toast";

interface AddressFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  addressToEdit?: Address | null;
  onSuccess?: () => void;
}

const PRESET_TITLES = [
  { id: "Home", label: "Home", icon: Home },
  { id: "Office", label: "Office", icon: Building2 },
  { id: "Other", label: "Other", icon: MapPin },
];

export const AddressFormDialog: React.FC<AddressFormDialogProps> = ({
  open,
  onOpenChange,
  addressToEdit,
  onSuccess,
}) => {
  const { createAddress, updateAddress, addresses } = useAddress();
  const { user } = useAuth();
  const { showToast } = useToast();

  const isEditing = Boolean(addressToEdit);

  // Form states
  const [selectedPreset, setSelectedPreset] = useState<string>("Home");
  const [customTitle, setCustomTitle] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isPrimary, setIsPrimary] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(false);

  // Reset or populate form when dialog opens or addressToEdit changes
  useEffect(() => {
    if (open) {
      if (addressToEdit) {
        const isPreset = PRESET_TITLES.some((p) => p.id === addressToEdit.title);
        if (isPreset) {
          setSelectedPreset(addressToEdit.title);
          setCustomTitle("");
        } else {
          setSelectedPreset("Other");
          setCustomTitle(addressToEdit.title);
        }
        setRecipientName(addressToEdit.recipient_name || "");
        setPhone(addressToEdit.phone || "");
        setAddressLine1(addressToEdit.address_line1 || "");
        setAddressLine2(addressToEdit.address_line2 || "");
        setLandmark(addressToEdit.landmark || "");
        setCity(addressToEdit.city || "");
        setStateName(addressToEdit.state || "");
        setPincode(addressToEdit.pincode || "");
        setLatitude(addressToEdit.latitude ?? null);
        setLongitude(addressToEdit.longitude ?? null);
        setIsPrimary(Boolean(addressToEdit.is_primary));
        setLocationSuccess(Boolean(addressToEdit.latitude && addressToEdit.longitude));
      } else {
        // Defaults for new address
        setSelectedPreset("Home");
        setCustomTitle("");
        setRecipientName(user?.name || "");
        setPhone(user?.phone || "");
        setAddressLine1("");
        setAddressLine2("");
        setLandmark("");
        setCity(user?.city || "");
        setStateName(user?.state || "");
        setPincode("");
        setLatitude(null);
        setLongitude(null);
        // If this will be the first address, default is_primary to true
        setIsPrimary(addresses.length === 0);
        setLocationSuccess(false);
      }
      setErrors({});
    }
  }, [open, addressToEdit, user, addresses.length]);

  // Geolocation detection
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser", "warning");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocating(false);
        setLocationSuccess(true);
        showToast("GPS coordinates pinned successfully!", "success");
      },
      (error) => {
        console.warn("Geolocation error:", error);
        setLocating(false);
        showToast("Unable to detect current GPS location. Please check browser permissions.", "warning");
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    const resolvedTitle = selectedPreset === "Other" && customTitle.trim() ? customTitle.trim() : selectedPreset;
    if (!resolvedTitle.trim()) {
      newErrors.title = "Address label/title is required";
    }

    if (!recipientName.trim()) {
      newErrors.recipientName = "Recipient name is required";
    }

    const cleanPhone = phone.replace(/\D/g, "");
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Please enter a valid 10-digit mobile number";
    }

    if (!addressLine1.trim()) {
      newErrors.addressLine1 = "Address line 1 (Flat/House/Street) is required";
    }

    if (!city.trim()) {
      newErrors.city = "City is required";
    }

    if (!stateName.trim()) {
      newErrors.state = "State is required";
    }

    const cleanPin = pincode.replace(/\D/g, "");
    if (!cleanPin) {
      newErrors.pincode = "Pincode is required";
    } else if (cleanPin.length !== 6) {
      newErrors.pincode = "Pincode must be 6 digits";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const resolvedTitle =
      selectedPreset === "Other" && customTitle.trim()
        ? customTitle.trim()
        : selectedPreset;

    const payload: CreateAddressPayload = {
      title: resolvedTitle,
      recipient_name: recipientName.trim(),
      phone: phone.trim(),
      address_line1: addressLine1.trim(),
      address_line2: addressLine2.trim() || undefined,
      landmark: landmark.trim() || undefined,
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
      is_primary: isPrimary,
    };

    try {
      if (isEditing && addressToEdit) {
        await updateAddress(addressToEdit.id, payload);
        showToast("Address updated successfully!", "success");
      } else {
        await createAddress(payload);
        showToast("Address added successfully!", "success");
      }
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to save address";
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="text-xl font-bold text-gray-900">
            {isEditing ? "Edit Address" : "Add New Address"}
          </DialogTitle>
          <p className="text-xs sm:text-sm text-gray-500">
            {isEditing
              ? "Update delivery details for this address"
              : "Enter your complete delivery address for seamless checkout"}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Address Title / Label Presets */}
          <div>
            <Label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5 block">
              Save address as
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_TITLES.map((preset) => {
                const Icon = preset.icon;
                const isSelected = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPreset(preset.id)}
                    className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-xl border text-sm font-medium transition-all ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700 shadow-xs"
                        : "border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedPreset === "Other" && (
              <div className="mt-2">
                <Input
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Parents' House, Friend's Place"
                  className="rounded-xl border-gray-200 text-sm"
                />
                {errors.title && (
                  <p className="text-xs text-red-500 mt-1">{errors.title}</p>
                )}
              </div>
            )}
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                Recipient Name <span className="text-red-500">*</span>
              </Label>
              <Input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Full Name"
                className="rounded-xl border-gray-200 text-sm"
              />
              {errors.recipientName && (
                <p className="text-xs text-red-500 mt-1">{errors.recipientName}</p>
              )}
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                maxLength={10}
                type="tel"
                className="rounded-xl border-gray-200 text-sm"
              />
              {errors.phone && (
                <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
              )}
            </div>
          </div>

          {/* Address Line 1 */}
          <div>
            <Label className="text-xs font-semibold text-gray-700 mb-1 block">
              Flat / House No. / Building / Street <span className="text-red-500">*</span>
            </Label>
            <Input
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="e.g. Flat 402, Sunshine Heights"
              className="rounded-xl border-gray-200 text-sm"
            />
            {errors.addressLine1 && (
              <p className="text-xs text-red-500 mt-1">{errors.addressLine1}</p>
            )}
          </div>

          {/* Address Line 2 & Landmark */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                Area / Road / Sector <span className="text-gray-400 font-normal">(Optional)</span>
              </Label>
              <Input
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                placeholder="e.g. MG Road, Indiranagar"
                className="rounded-xl border-gray-200 text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                Nearby Landmark <span className="text-gray-400 font-normal">(Optional)</span>
              </Label>
              <Input
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Near Metro Station"
                className="rounded-xl border-gray-200 text-sm"
              />
            </div>
          </div>

          {/* City, State, Pincode */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                City <span className="text-red-500">*</span>
              </Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="rounded-xl border-gray-200 text-sm"
              />
              {errors.city && (
                <p className="text-xs text-red-500 mt-1">{errors.city}</p>
              )}
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                State <span className="text-red-500">*</span>
              </Label>
              <Input
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Karnataka"
                className="rounded-xl border-gray-200 text-sm"
              />
              {errors.state && (
                <p className="text-xs text-red-500 mt-1">{errors.state}</p>
              )}
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-1 block">
                Pincode <span className="text-red-500">*</span>
              </Label>
              <Input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="6 digits"
                maxLength={6}
                className="rounded-xl border-gray-200 text-sm"
              />
              {errors.pincode && (
                <p className="text-xs text-red-500 mt-1">{errors.pincode}</p>
              )}
            </div>
          </div>

          {/* GPS Coordinates & Current Location Helper */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="flex items-center space-x-2 text-xs text-gray-600">
              <Navigation className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <span className="font-semibold text-gray-800">Pin GPS Location:</span>{" "}
                {locationSuccess && latitude && longitude ? (
                  <span className="text-emerald-700 font-mono">
                    {latitude.toFixed(4)}, {longitude.toFixed(4)}
                  </span>
                ) : (
                  <span>Helps delivery riders locate you faster</span>
                )}
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDetectLocation}
              disabled={locating}
              className="text-xs h-8 rounded-lg shrink-0 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
            >
              {locating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                  Detecting...
                </>
              ) : locationSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Update GPS
                </>
              ) : (
                <>
                  <Navigation className="w-3.5 h-3.5 mr-1" />
                  Use Current GPS
                </>
              )}
            </Button>
          </div>

          {/* Make Primary Checkbox */}
          <div className="pt-1">
            <label className="flex items-center space-x-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
              />
              <span className="text-sm font-medium text-gray-700">
                Make this my primary delivery address
              </span>
            </label>
          </div>

          <DialogFooter className="border-t pt-3 mt-4 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="rounded-xl px-4 text-sm"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-5 text-sm font-semibold shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : isEditing ? (
                "Update Address"
              ) : (
                "Save Address"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
