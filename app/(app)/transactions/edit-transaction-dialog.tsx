"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { updateTransaction } from "@/lib/db/actions";
import { compressImage } from "@/lib/utils";
import { toDateTimeLocal } from "@/lib/format";
import type { BudgetCategory } from "@/lib/db/schema";
import { ImageUploadField } from "@/components/image-upload-field";
import { FUNDS, PaidWithSelect, type CardOption } from "@/components/paid-with-select";

export function EditTransactionDialog({
  transaction,
  categories,
  cards = [],
  open,
  onOpenChange,
}: {
  transaction: {
    id: string;
    amount: number;
    date: Date | string;
    description: string | null;
    categoryId: string;
    imageData: string | null;
    imageType: string | null;
    creditCardId: string | null;
  };
  categories: BudgetCategory[];
  cards?: CardOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [amount, setAmount] = useState(transaction.amount.toString());
  const [budgetCategoryId, setBudgetCategoryId] = useState(
    transaction.categoryId || ""
  );
  const [dateTime, setDateTime] = useState(() =>
    toDateTimeLocal(transaction.date)
  );
  const [description, setDescription] = useState(
    transaction.description ?? ""
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [paidWith, setPaidWith] = useState(transaction.creditCardId ?? FUNDS);
  const existingImageSrc =
    transaction.imageData && transaction.imageType
      ? `data:${transaction.imageType};base64,${transaction.imageData}`
      : null;

  useEffect(() => {
    if (open) {
      setAmount(transaction.amount.toString());
      setBudgetCategoryId(transaction.categoryId || "");
      setDateTime(toDateTimeLocal(transaction.date));
      setDescription(transaction.description ?? "");
      setImageFile(null);
      setImagePreview(null);
      setPaidWith(transaction.creditCardId ?? FUNDS);
    }
  }, [open, transaction.id, transaction.amount, transaction.date, transaction.description, transaction.categoryId, transaction.creditCardId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0 || !budgetCategoryId) return;

    startTransition(async () => {
      let imageData: string | undefined;
      let imageType: string | undefined;

      if (imageFile) {
        try {
          const { data, type } = await compressImage(imageFile);
          imageData = data;
          imageType = type;
        } catch {
          // Skip image on error
        }
      }

      await updateTransaction(transaction.id, {
        amount,
        budgetCategoryId,
        date: dateTime,
        description: description.trim(),
        creditCardId: paidWith === FUNDS ? null : paidWith,
        ...(imageFile
          ? { imageData: imageData ?? null, imageType: imageType ?? null }
          : {}),
      });
      onOpenChange(false);
      router.refresh();
    });
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file?.type.startsWith("image/")) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
    e.target.value = "";
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
            <DialogDescription>
              Update the transaction details. Changes will update the budget
              category deductions.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-amount">Amount</Label>
              <Input
                id="edit-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-category">Budget Category</Label>
              <Select
                value={budgetCategoryId}
                onValueChange={setBudgetCategoryId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name} ({cat.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <PaidWithSelect
              id="edit-paid-with"
              value={paidWith}
              onChange={setPaidWith}
              cards={cards}
            />
            <div className="grid gap-2">
              <Label htmlFor="edit-date">Date &amp; time</Label>
              <Input
                id="edit-date"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description (optional)</Label>
              <Input
                id="edit-description"
                placeholder="e.g. Grocery run"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <ImageUploadField
              id="edit-image"
              imagePreview={imagePreview}
              existingImageSrc={existingImageSrc}
              onFileChange={handleImageChange}
              onClear={clearImage}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isPending ||
                !amount ||
                !budgetCategoryId ||
                categories.length === 0
              }
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
