import Link from "next/link";

export default function Footer() {
  return (
    <footer className="nm-footer">
      <div className="nm-footer-inner">
        <p className="nm-footer-copy">
          &copy; 2026 NoteMatch. Recomendações editoriais para ajudar você a
          escolher o notebook certo para o seu perfil.
        </p>
        <p className="nm-footer-note">
          Como associado da Amazon, podemos receber comissão por compras
          qualificadas. As recomendações são editoriais e baseadas em perfil,
          orçamento e adequação; a disponibilidade e o preço podem variar na
          loja.
        </p>
        {/* CERTAIN CONTENT disclaimer — Amazon Associates IP License §2(k).
            Required when Product Advertising Content from Amazon may be
            displayed. Official Brazilian Portuguese wording. */}
        <p className="nm-footer-legal">
          CERTO CONTEÚDO QUE APARECE NESTE SITE VEM DA AMAZON. ESTE CONTEÚDO É
          FORNECIDO &ldquo;COMO ESTÁ&rdquo; E ESTÁ SUJEITO A ALTERAÇÃO OU REMOÇÃO
          A QUALQUER MOMENTO.
        </p>
        <div className="nm-footer-links">
          <Link href="/dicionario" className="nm-footer-link">
            Dicionário de Termos
          </Link>
          <Link href="/privacidade" className="nm-footer-link">
            Política de Privacidade
          </Link>
        </div>
      </div>
    </footer>
  );
}
