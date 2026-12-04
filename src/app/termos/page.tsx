import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso" updated={SITE.lastUpdated}>
      <p>
        Ao criar uma conta no {SITE.name}, você concorda com estes termos. Eles são curtos de propósito.
        {SITE.controller && <> O serviço é oferecido por {SITE.controller}.</>}
      </p>

      <h2>O serviço</h2>
      <p>
        O {SITE.name} é uma ferramenta de organização pessoal: agenda, tarefas, rotina, controle financeiro e metas.
        Ele está em fase inicial e pode mudar, ganhar ou perder funções.
      </p>

      <h2>Sua conta</h2>
      <ul>
        <li>Você é responsável por manter sua senha segura e pelo que é feito com a sua conta.</li>
        <li>Informe um e-mail válido: ele é usado para confirmar a conta e recuperar a senha.</li>
        <li>Você pode excluir a conta a qualquer momento em Configurações.</li>
      </ul>

      <h2>Seus dados são seus</h2>
      <p>
        Tudo o que você cadastra continua sendo seu. Você pode exportar ou apagar seus dados quando quiser. Veja a{" "}
        <Link href="/privacidade" className="underline underline-offset-4">política de privacidade</Link>.
      </p>

      <h2>Sobre finanças e metas</h2>
      <p>
        Os números do app (saldos, orçamentos, projeções de metas) são calculados a partir do que você informa e servem
        para organização. <strong>Não são recomendação financeira, contábil ou de investimentos</strong>, e projeções
        são estimativas, não garantias.
      </p>

      <h2>Uso adequado</h2>
      <p>
        Não use o serviço para atividades ilegais, nem tente acessar dados de outras pessoas ou prejudicar o
        funcionamento do sistema. Contas que fizerem isso podem ser suspensas.
      </p>

      <h2>Disponibilidade</h2>
      <p>
        Fazemos o possível para o serviço estar sempre no ar e para seus dados ficarem seguros, mas não há garantia de
        funcionamento ininterrupto. Recomendamos exportar seus dados de tempos em tempos.
      </p>

      <h2>Mudanças nestes termos</h2>
      <p>Se os termos mudarem de forma relevante, avisaremos dentro do app antes de a mudança valer.</p>
      {SITE.supportEmail && (
        <p>
          Dúvidas: <a href={`mailto:${SITE.supportEmail}`} className="underline underline-offset-4">{SITE.supportEmail}</a>.
        </p>
      )}
    </LegalPage>
  );
}
