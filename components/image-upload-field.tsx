"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ImagePlus, X } from "lucide-react";

type ImageUploadFieldProps = {
  id: string;
  label?: string;
  imagePreview: string | null;
  existingImageSrc?: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  replaceLabel?: string;
  attachLabel?: string;
};

export function ImageUploadField({
  id,
  label = "Receipt/photo (optional)",
  imagePreview,
  existingImageSrc,
  onFileChange,
  onClear,
  replaceLabel = "Replace image",
  attachLabel = "Attach image",
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <input
        ref={fileInputRef}
        id={id}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />
      {imagePreview ? (
        <div className="relative inline-block">
          <img
            src={imagePreview}
            alt="Preview"
            className="h-24 w-24 rounded-lg border object-cover"
          />
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute -right-2 -top-2 h-6 w-6"
            onClick={onClear}
          >
            <X className="size-3" />
          </Button>
        </div>
      ) : existingImageSrc ? (
        <div className="relative inline-block">
          <img
            src={existingImageSrc}
            alt="Current receipt"
            className="h-24 w-24 rounded-lg border object-cover"
          />
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="size-4" />
            {replaceLabel}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="size-4" />
          {attachLabel}
        </Button>
      )}
    </div>
  );
}
