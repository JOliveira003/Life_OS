# Life OS

Plataforma de organização da vida pessoal: agenda, tarefas, rotina, finanças e metas.
Stack: Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase (Postgres + Auth + RLS) · Vercel.

## O que já funciona

- Cadastro com confirmação por e-mail, login, logout, recuperação e redefinição de senha
- Onboarding (nome, fuso horário detectado do aparelho, tema)
- Configurações de perfil persistidas no banco; tema claro/escuro/automático sem "piscar"
- Proteção de rotas no `proxy.ts` + checagem de sessão em cada página e Server Action
- Tabela `profiles` com RLS testada (um usuário não lê nem altera dados de outro)
- Casca do app: menu lateral no computador, barra inferior no celular
- **Finanças:** contas (com saldo inicial, arquivar/excluir), categorias de receita e despesa
  (com sugestões prontas), lançamentos de receita, despesa e transferência, previstos
  (contas a pagar/receber), filtro por mês e por conta, saldo por conta calculado pelo banco,
  resumo do mês e gastos por categoria
- **Cartões de crédito:** limite, dia de fechamento e de vencimento; quanto deve em cada
  cartão, fatura fechada (a pagar, paga ou vencida) e fatura aberta, limite disponível;
  compras no cartão contam no orçamento mas não mexem no saldo; "Pagar fatura" lança a
  transferência da conta para o cartão; o saldo da Visão geral soma só as contas.
  Aba **Cartões**: página de cada cartão com a fatura do mês (navegue entre anteriores e
  futuras), lançar compra à vista ou parcelada (até 72x, inclusive compra já em andamento,
  ex.: parcela 4 de 10), antecipar parcelas (com desconto opcional) e excluir a compra inteira;
  na Visão geral e no Início, "a pagar até dd/mm" por cartão
- **Orçamento:** limite mensal por categoria de despesa, alerta a partir de 80%, aviso de
  estouro, cópia dos limites do mês anterior; gráfico de receitas x despesas dos últimos 6 meses
- **Tarefas:** listas com cor, prioridade, prazo, anotações, subtarefas (um nível), visões
  Hoje / Próximos 7 dias / Todas / Entrada / Concluídas, atrasadas em destaque, conclusão
  instantânea
- **Agenda:** visões mês / semana / dia / lista; compromissos com horário ou dia inteiro,
  vários dias, cores, lembrete (aviso dentro do app), repetição diária / semanal (dias
  escolhidos) / mensal / anual com intervalo e data final, excluir uma ocorrência só;
  tarefas com prazo aparecem no calendário
- **Rotina:** atividades com horário, duração e dias da semana; marcar como feito; consistência
  de 7 e 30 dias; histórico da semana por atividade; rotina de exemplo opcional
- **Metas:** por valor (alvo, prazo, aportes e retiradas, quanto falta, quanto guardar por mês,
  previsão no ritmo planejado) ou por etapas (checklist); concluir/reabrir
- **Início:** resumo (saldo, tarefas, rotina, compromissos), avisos por regras (tarefas
  atrasadas, contas a pagar, orçamento, metas atrasadas, lembretes), "Seu dia" com
  compromissos + rotina + tarefas em ordem de horário e marcador do "agora", próximos
  compromissos e metas
- **Corpo:** medidas padrão (peso, cintura, quadril, peito, braço, coxa, panturrilha, % de
  gordura) e personalizadas; registrar várias medidas de um dia de uma vez; gráfico de
  evolução; comparação entre duas datas; histórico. **Plano alimentar**: refeições com
  horário e o que comer, por dia da semana; marcar seguiu / em parte / pulou; adesão de 7 e
  30 dias; refeições de hoje no "Seu dia" do Início
- **Conta e LGPD:** exportar todos os dados (JSON), excluir a conta com todos os dados,
  páginas de privacidade e termos

## Antes de abrir para outras pessoas

- Preencha `src/lib/site.ts` (e-mail de contato e responsável) — aparecem em Privacidade e Termos.
- Revise os textos de `/privacidade` e `/termos` com um profissional: foram escritos para
  descrever o que o app faz hoje, mas não substituem orientação jurídica.
- Configure SMTP próprio no Supabase e ligue a proteção contra senhas vazadas.

## Como rodar

### 1. Criar o projeto no Supabase

1. Em [supabase.com](https://supabase.com), crie um projeto na região **South America (São Paulo)**.
2. Em **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (depois, a URL da Vercel)
   - Redirect URLs: `http://localhost:3000/**` e, depois, `https://SEU-DOMINIO/**`
3. Em **Authentication → Providers → Email**: deixe "Confirm email" ligado.
4. Em **Authentication → Policies/Passwords**: mínimo 8 caracteres, com letras e números.
5. **Antes de abrir para outras pessoas**, configure SMTP próprio (Resend) em
   **Authentication → SMTP Settings**. O SMTP padrão do Supabase serve só para testes.

### 2. Aplicar o banco

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npm run db:push        # aplica supabase/migrations
npm run db:types       # opcional: regenera src/types/database.ts
```

### 3. Variáveis de ambiente

```bash
cp .env.example .env.local
# preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# (Project Settings → API Keys). Nunca use a service_role no app.
```

### 4. Rodar

```bash
npm install
npm run dev            # http://localhost:3000
```

### E-mails que funcionam em qualquer aparelho (opcional, recomendado)

Com o modelo padrão, o link de confirmação só funciona no mesmo navegador do cadastro.
Para funcionar em qualquer aparelho (ex.: cadastro no computador, e-mail aberto no celular),
com SMTP próprio configurado, edite os modelos em **Authentication → Email Templates**:

- Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha`

A rota `/auth/confirm` aceita os dois formatos.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção (valida as regras de Suspense/Cache Components) |
| `npm test` | testes de regras de negócio (Vitest) |
| `npm run test:db` | aplica as migrações num Postgres temporário e testa a RLS (sem Docker; precisa do Postgres instalado) |
| `npm run check` | tipos + lint + testes + testes do banco |

## Estrutura

```
supabase/migrations/   SQL versionado (tabelas, RLS, triggers)
tests/db/              testes de segurança do banco
tests/unit/            testes de regras de negócio
src/proxy.ts           sessão e proteção de rotas (antigo middleware)
src/app/(auth)/        entrar, criar-conta, recuperar-senha, redefinir-senha
src/app/(app)/         área logada: inicio, configuracoes
src/app/onboarding/    primeiro acesso
src/app/auth/confirm/  destino dos links de e-mail
src/features/          um módulo por domínio (actions, schemas, componentes)
src/components/        UI compartilhada e layout
src/lib/               supabase, regras puras (domain/), utilitários
```

## Convenções

- Toda tabela de usuário tem RLS ligada e política de dono; teste em `tests/db/`.
- Escrita só por Server Actions, com validação Zod no servidor.
- Dinheiro sempre em centavos inteiros (a partir do módulo de finanças).
- Um item só entra no menu quando o módulo funciona de ponta a ponta.
