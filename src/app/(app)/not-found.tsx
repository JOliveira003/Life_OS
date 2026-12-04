import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl space-y-2">
      <h1 className="text-xl font-semibold">Não encontrado</h1>
      <p className="text-sm text-muted">Esse registro não existe ou foi excluído.</p>
      <Link href="/inicio" className="text-sm underline underline-offset-4">Voltar ao início</Link>
    </div>
  );
}
