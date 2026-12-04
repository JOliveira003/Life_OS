import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade" updated={SITE.lastUpdated}>
      <p>
        Esta página explica, em linguagem direta, quais dados o {SITE.name} guarda, por que guarda e o que você pode
        fazer com eles, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
        {SITE.controller && <> O responsável pelo tratamento dos dados é {SITE.controller}.</>}
      </p>

      <h2>Quais dados guardamos</h2>
      <ul>
        <li><strong>Conta:</strong> seu e-mail e a senha (guardada só em forma criptografada, que nem nós conseguimos ler).</li>
        <li><strong>Perfil:</strong> nome, fuso horário e tema escolhido.</li>
        <li><strong>O que você cadastra:</strong> contas, lançamentos, categorias e orçamentos; tarefas e listas; compromissos; rotina; metas e aportes.</li>
        <li><strong>Dados técnicos:</strong> registros de acesso e erros mantidos pelos nossos provedores de infraestrutura, para segurança e funcionamento do serviço.</li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Para fazer o app funcionar: mostrar seus saldos, sua agenda, suas tarefas e seu progresso.</li>
        <li>Para enviar e-mails essenciais da conta, como confirmação de cadastro e recuperação de senha.</li>
        <li>Para manter o serviço seguro e corrigir erros.</li>
      </ul>
      <p>
        <strong>Não vendemos seus dados, não os usamos para publicidade e não os usamos para treinar modelos de
        inteligência artificial.</strong> Se no futuro houver recursos de IA, eles só acessarão seus dados com a sua
        autorização expressa, que poderá ser retirada a qualquer momento.
      </p>

      <h2>Quem mais tem acesso</h2>
      <p>
        Usamos provedores que processam dados em nosso nome, apenas para operar o serviço: Supabase (banco de dados e
        autenticação, com servidores em São Paulo), Vercel (hospedagem do site) e o provedor de envio de e-mails da
        conta. Seus dados financeiros e pessoais ficam isolados por conta: outro usuário não consegue vê-los.
      </p>

      <h2>Segurança</h2>
      <ul>
        <li>Conexões sempre criptografadas (HTTPS).</li>
        <li>Cada registro é protegido no próprio banco de dados por regras que só permitem acesso ao dono.</li>
        <li>Senhas nunca ficam guardadas em texto aberto.</li>
      </ul>

      <h2>Seus direitos</h2>
      <ul>
        <li><strong>Acessar e levar seus dados:</strong> em Configurações → Seus dados → Exportar, você baixa tudo o que guardou.</li>
        <li><strong>Corrigir:</strong> qualquer informação pode ser editada dentro do app.</li>
        <li><strong>Excluir:</strong> em Configurações → Excluir minha conta, a conta e todos os dados são apagados.</li>
      </ul>
      {SITE.supportEmail && (
        <p>
          Para qualquer outro pedido sobre seus dados, escreva para{" "}
          <a href={`mailto:${SITE.supportEmail}`} className="underline underline-offset-4">{SITE.supportEmail}</a>.
        </p>
      )}

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto sua conta existir. Ao excluir a conta, os dados são apagados do banco de dados na hora; cópias de
        segurança dos provedores são descartadas automaticamente no ciclo normal delas.
      </p>

      <h2>Cookies</h2>
      <p>
        Usamos apenas cookies necessários: um para manter você conectado e outro para lembrar o tema (claro ou escuro).
        Não usamos cookies de publicidade nem de rastreamento.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>Se esta política mudar de forma relevante, avisaremos dentro do app antes de a mudança valer.</p>

      <p className="pt-4 text-sm text-muted">
        Veja também os <Link href="/termos" className="underline underline-offset-4">termos de uso</Link>.
      </p>
    </LegalPage>
  );
}
