import Link from "next/link";

interface HeaderProps {
  activePage?: "inicio" | "recomendacoes" | "dicionario";
}

export default function Header({ activePage = "inicio" }: HeaderProps) {
  return (
    <header className="nm-header">
      <div className="nm-header-inner">
        <Link href="/#inicio" className="nm-brand">
          <span className="nm-brand-icon" aria-hidden="true">
            <span className="material-symbols-outlined">laptop_mac</span>
          </span>
          <span className="nm-brand-text">NoteMatch</span>
        </Link>
        <nav aria-label="Navegação principal" className="nm-nav">
          <Link
            href="/#inicio"
            className={`nm-nav-link ${activePage === "inicio" ? "active" : ""}`}
          >
            Início
          </Link>
          <Link
            href="/#recomendacoes"
            className={`nm-nav-link ${activePage === "recomendacoes" ? "active" : ""}`}
          >
            Recomendações
          </Link>
          <Link
            href="/dicionario"
            className={`nm-nav-link ${activePage === "dicionario" ? "active" : ""}`}
          >
            Dicionário de Termos
          </Link>
        </nav>
      </div>
    </header>
  );
}
