import { Link } from "wouter";
import { PublicFooter } from "./Login";

const features = [
  {
    icon: "policy",
    title: "Policy Engine",
    description:
      "Toda execução de agente passa por avaliação de política antes de rodar: permitida ou bloqueada automaticamente.",
  },
  {
    icon: "inventory_2",
    title: "Inventário Governado",
    description:
      "Registro central de todos os agentes da organização, com responsável, nível de risco, modelo e área de negócio.",
  },
  {
    icon: "verified_user",
    title: "Decisão Autônoma",
    description:
      "Execuções sensíveis são avaliadas e bloqueadas automaticamente pela política, sem intervenção manual.",
  },
  {
    icon: "payments",
    title: "Controle de Custos",
    description:
      "Acompanhe o custo estimado por execução, por agente e por área de negócio em tempo real.",
  },
  {
    icon: "emergency",
    title: "Kill-Switch",
    description:
      "Suspenda ou desative qualquer agente instantaneamente quando o comportamento sair do esperado.",
  },
  {
    icon: "receipt_long",
    title: "Trilha de Auditoria",
    description:
      "Cada decisão do sistema fica registrada — o quê, quando e por quê.",
  },
];

export function Landing() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      {/* Fixed header */}
      <header className="fixed top-0 w-full z-50 bg-card/80 backdrop-blur-xl border-b border-border/40 h-20 flex items-center">
        <div className="max-w-[1440px] w-full mx-auto px-4 md:px-12 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span
              className="material-symbols-outlined text-primary text-3xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              hub
            </span>
            <span className="font-display font-bold tracking-tight text-lg">
              Nexus<span className="text-primary">Control</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-muted-foreground uppercase tracking-widest font-mono border-r border-border/40 pr-4">
              Governança de Agentes de IA
            </span>
            <Link
              href="/login"
              className="bg-primary text-primary-foreground font-bold px-5 py-2.5 rounded-lg text-xs uppercase tracking-wider hover:brightness-110 active:scale-[0.98] transition-all"
            >
              Entrar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-grow pt-20">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-40 left-1/3 w-[700px] h-[700px] bg-primary/5 rounded-full blur-[140px]" />
            <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-success/10 rounded-full blur-[110px]" />
          </div>
          <div className="relative max-w-[1440px] mx-auto px-4 md:px-12 py-24 md:py-36 flex flex-col items-start">
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-primary mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Plataforma de Comando
            </span>
            <h1 className="font-display text-5xl md:text-7xl font-bold tracking-[-0.04em] leading-[1.1] max-w-4xl">
              Governe seus agentes de IA com{" "}
              <span className="text-primary">controle total</span>.
            </h1>
            <p className="mt-8 text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Inventário, políticas de execução e auditoria — tudo em um painel
              único para operar agentes autônomos com segurança corporativa.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="bg-primary text-primary-foreground font-bold px-8 py-4 rounded-lg text-sm uppercase tracking-wider flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
              >
                Acessar o Painel
                <span className="material-symbols-outlined text-[20px]">
                  login
                </span>
              </Link>
              <a
                href="#recursos"
                className="text-primary font-bold px-6 py-4 text-sm uppercase tracking-wider hover:bg-primary/5 rounded-lg transition-all"
              >
                Conhecer recursos
              </a>
            </div>

            {/* Stats strip */}
            <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-px w-full max-w-3xl bg-border/30 border border-border/30 rounded-lg overflow-hidden">
              {[
                ["80%", "Menos tempo investigando ações de agentes"],
                [
                  "100%",
                  "De visibilidade sobre ferramentas, custos e decisões",
                ],
                ["1 painel", "Para governar todos os agentes da empresa"],
                ["24/7", "Monitoramento contínuo dos agentes"],
              ].map(([value, label]) => (
                <div key={label} className="bg-card p-6">
                  <p className="font-mono text-2xl font-semibold text-primary">
                    {value}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="recursos"
          className="border-t border-border/30 bg-[#0a1122]"
        >
          <div className="max-w-[1440px] mx-auto px-4 md:px-12 py-24">
            <div className="mb-14">
              <p className="text-xs font-mono uppercase tracking-[0.3em] text-primary mb-4">
                Recursos
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight max-w-2xl">
                Camada de governança entre seus agentes e o mundo real.
              </h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="glass-panel rounded-xl p-8 hover:emerald-glow transition-shadow"
                >
                  <span className="material-symbols-outlined text-primary text-3xl mb-5">
                    {f.icon}
                  </span>
                  <h3 className="font-display text-lg font-semibold mb-2">
                    {f.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {f.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden border-t border-border/30">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/5 rounded-full blur-[120px]" />
          </div>
          <div className="relative max-w-[1440px] mx-auto px-4 md:px-12 py-24 flex flex-col items-center text-center">
            <span
              className="material-symbols-outlined text-primary text-4xl mb-6"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              shield_lock
            </span>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight max-w-2xl">
              Pronto para assumir o comando?
            </h2>
            <p className="mt-4 text-muted-foreground max-w-xl">
              Entre no portal de comando e visualize agentes, execuções e
              decisões de governança em tempo real.
            </p>
            <Link
              href="/login"
              className="mt-10 bg-primary text-primary-foreground font-bold px-10 py-5 rounded-lg text-sm uppercase tracking-wider flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              Iniciar Sessão
              <span className="material-symbols-outlined text-[20px]">
                arrow_forward
              </span>
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
