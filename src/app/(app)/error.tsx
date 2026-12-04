"use client";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="max-w-xl space-y-4">
      <Notice tone="error">
        Algo deu errado ao carregar esta tela. Seus dados estão seguros.
        {error.digest && <span className="block text-xs text-muted">Código: {error.digest}</span>}
      </Notice>
      <Button variant="secondary" onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
