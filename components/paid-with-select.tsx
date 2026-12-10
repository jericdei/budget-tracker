"use client";

import { CreditCard, Wallet } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const FUNDS = "funds";

export type CardOption = { id: string; name: string };

/** "Paid with": your funds, or one of your credit cards. Hidden when there are no cards. */
export function PaidWithSelect({
  id,
  value,
  onChange,
  cards,
}: {
  id: string;
  /** FUNDS or a credit card id. */
  value: string;
  onChange: (value: string) => void;
  cards: CardOption[];
}) {
  if (cards.length === 0) return null;
  const card = cards.find((c) => c.id === value);

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Paid with</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={FUNDS}>
            <Wallet className="size-4" /> Funds (cash / bank)
          </SelectItem>
          {cards.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              <CreditCard className="size-4" /> {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {card && (
        <p className="text-xs text-muted-foreground">
          Counts in your budget now and adds to {card.name}&apos;s balance to pay later.
        </p>
      )}
    </div>
  );
}
