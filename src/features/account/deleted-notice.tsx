"use client";

import { useSearchParams } from "next/navigation";
import { Notice } from "@/components/ui/notice";

export function DeletedAccountNotice() {
  const params = useSearchParams();
  if (params.get("conta") !== "excluida") return null;
  return (
    <Notice tone="success" className="mb-8">
      Sua conta e todos os seus dados foram excluídos.
    </Notice>
  );
}
