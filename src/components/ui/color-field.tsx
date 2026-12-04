"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export function ColorField({
  name,
  colors,
  defaultValue,
  label = "Cor",
}: {
  name: string;
  colors: readonly string[];
  defaultValue?: string;
  label?: string;
}) {
  const [value, setValue] = useState(defaultValue && colors.includes(defaultValue) ? defaultValue : colors[0]);
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {colors.map((c, i) => (
          <label
            key={c}
            className="relative grid size-8 cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
            style={{ backgroundColor: c }}
          >
            <input
              type="radio"
              name={name}
              value={c}
              checked={value === c}
              onChange={() => setValue(c)}
              className="sr-only"
              aria-label={`Cor ${i + 1}`}
            />
            <Check className={cn("size-4 text-white", value === c ? "opacity-100" : "opacity-0")} aria-hidden />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
