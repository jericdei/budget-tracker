"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Loader2, Plus } from "lucide-react";
import { createTransaction } from "@/lib/db/actions";
import { toDateTimeLocal } from "@/lib/format";
import { compressImage } from "@/lib/utils";
import type { BudgetCategory } from "@/lib/db/schema";
import { ImageUploadField } from "@/components/image-upload-field";
import { FUNDS, PaidWithSelect, type CardOption } from "@/components/paid-with-select";

export function AddTransactionDialog({
  categories,
  cards = [],
}: {
  categories: BudgetCategory[];
  cards?: CardOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [budgetCategoryId, setBudgetCategoryId] = useState("");
  const [dateTime, setDateTime] = useState(() =>
    toDateTimeLocal(new Date())
  );
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [paidWith, setPaidWith] = useState(FUNDS);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !amount ||
      parseFloat(amount) <= 0 ||
      !budgetCategoryId
    )
      return;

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

      await createTransaction({
        amount,
        budgetCategoryId,
        date: dateTime,
        description: description.trim() || undefined,
        imageData,
        imageType,
        creditCardId: paidWith === FUNDS ? null : paidWith,
      });
      setAmount("");
      setBudgetCategoryId("");
      setDateTime(toDateTimeLocal(new Date()));
      setDescription("");
      setImageFile(null);
      setImagePreview(null);
      setPaidWith(FUNDS);
      router.refresh();
      setOpen(false);
    });
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file?.type.startsWith("image/")) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
    e.target.value = "";
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className={isPending ? "pointer-events-none opacity-70" : ""}>
          <DialogHeader>
            <DialogTitle>Add Transaction</DialogTitle>
            <DialogDescription>
              Log an expense. It will automatically deduct from the selected
              budget category.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">Budget Category</Label>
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
              id="paid-with"
              value={paidWith}
              onChange={setPaidWith}
              cards={cards}
            />
            <div className="grid gap-2">
              <Label htmlFor="date">Date &amp; time</Label>
              <Input
                id="date"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input
                id="description"
                placeholder="e.g. Grocery run"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <ImageUploadField
              id="image"
              imagePreview={imagePreview}
              onFileChange={handleImageChange}
              onClear={clearImage}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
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
                  Adding...
                </>
              ) : (
                "Add Transaction"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
