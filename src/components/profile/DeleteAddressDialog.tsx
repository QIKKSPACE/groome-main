"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { Address } from "@/api/addressService";
import { useAddress } from "@/contexts/AddressContext";
import { useToast } from "@/components/ui/toast";

interface DeleteAddressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  address: Address | null;
  onSuccess?: () => void;
}

export const DeleteAddressDialog: React.FC<DeleteAddressDialogProps> = ({
  open,
  onOpenChange,
  address,
  onSuccess,
}) => {
  const { deleteAddress } = useAddress();
  const { showToast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  if (!address) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteAddress(address.id);
      showToast("Address deleted successfully", "success");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to delete address";
      showToast(msg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full p-6 rounded-2xl">
        <DialogHeader className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-3">
            <Trash2 className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-gray-900">
            Delete Address
          </DialogTitle>
          <p className="text-sm text-gray-500 mt-1">
            Are you sure you want to remove this delivery address?
          </p>
        </DialogHeader>

        {/* Address Card Preview */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 my-2 text-left">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-gray-900 text-sm">
              {address.title}
            </span>
            {address.is_primary && (
              <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                Primary Address
              </span>
            )}
          </div>
          <p className="text-xs text-gray-600">{address.recipient_name} • {address.phone}</p>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
            {address.address_line1}
            {address.address_line2 ? `, ${address.address_line2}` : ""}
            {`, ${address.city}, ${address.state} - ${address.pincode}`}
          </p>
        </div>

        {address.is_primary && (
          <div className="flex items-start space-x-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              This is your primary delivery address. If deleted, your latest remaining address will automatically be promoted to primary.
            </p>
          </div>
        )}

        <DialogFooter className="border-t pt-4 mt-2 flex flex-row items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
            className="rounded-xl px-4 text-sm"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-5 text-sm font-semibold shadow-xs"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Deleting...
              </>
            ) : (
              "Yes, Delete"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
