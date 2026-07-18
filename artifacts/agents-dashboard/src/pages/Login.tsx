import { useState } from "react";
import { useLocation, Link } from "wouter";
import { login } from "@/lib/auth";

type Stage = "idle" | "authorizing" | "granted";

export function Login() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [key, setKey] = useState("");
  const [biometric, setBiometric] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [focused, setFocused] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stage !== "idle") return;
    setError(null);
    setStage("authorizing");
    try {
      const session = await login(email, key);
      setStage("granted");
      setTimeout(() => navigate(session.redirect), 600);
    } catch (err) {
      setStage("idle");
      setError(
        err instanceof Error ? err.message : "Falha na autenticação.",
      );
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 bg-card/80 backdrop-blur-xl border-b border-border/40 h-20 flex items-center">
        <div className="max-w-[1440px] w-full mx-auto px-4 md:px-12 flex justify-between items-center">
          <Link href="/landing" className="flex items-center gap-3">
            <span
              className="material-symbols-outlined text-primary text-3xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              hub
            </span>
            <span className="font-display font-bold tracking-tight text-lg">
              Nexus<span className="text-primary">Control</span>
            </span>
          </Link>
          <div className="hidden sm:flex items-center">
            <span className="text-xs text-muted-foreground uppercase tracking-widest px-4 border-r border-border/40 mr-4 font-mono">
              Acesso Autorizado Apenas
            </span>
            <span className="text-primary font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider">
              Suporte Executivo
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-grow flex items-center justify-center relative pt-20 pb-16">
        {/* Blurred blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-success/10 rounded-full blur-[100px]" />
        </div>

        <section className="relative z-10 w-full max-w-[480px] px-4 md:px-0">
          <div className="glass-panel p-8 md:p-10 rounded-xl emerald-glow flex flex-col items-center">
            <div className="mb-10 text-center">
              <span
                className="material-symbols-outlined text-primary text-4xl mb-4"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                shield_lock
              </span>
              <h2 className="font-display text-3xl font-semibold tracking-tight mb-2">
                Portal de Comando
              </h2>
              <p className="text-xs text-muted-foreground uppercase tracking-[0.2em]">
                Autenticação Necessária
              </p>
            </div>

            {error && (
              <div className="w-full mb-4 flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="w-full space-y-6">
              {/* Corporate email */}
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className={`text-xs uppercase tracking-wider ml-1 transition-colors ${
                    focused === "email" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  Corporate Email
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/60 text-[20px]">
                    alternate_email
                  </span>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocused("email")}
                    onBlur={() => setFocused(null)}
                    className="w-full bg-[#0F172A] border border-[#1E293B] focus:border-primary focus:ring-4 focus:ring-primary/10 rounded-lg py-4 pl-12 pr-4 text-foreground font-mono text-sm transition-all outline-none"
                    placeholder="nome@empresa.com"
                    required
                  />
                </div>
              </div>

              {/* Secure key */}
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label
                    htmlFor="secure-key"
                    className={`text-xs uppercase tracking-wider transition-colors ${
                      focused === "key" ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    Secure Key
                  </label>
                  <a href="#" className="text-xs text-primary hover:underline">
                    Acesso de emergência?
                  </a>
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/60 text-[20px]">
                    key
                  </span>
                  <input
                    type="password"
                    id="secure-key"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    onFocus={() => setFocused("key")}
                    onBlur={() => setFocused(null)}
                    className="w-full bg-[#0F172A] border border-[#1E293B] focus:border-primary focus:ring-4 focus:ring-primary/10 rounded-lg py-4 pl-12 pr-4 text-foreground font-mono text-sm transition-all outline-none"
                    placeholder="••••••••••••••••"
                    required
                  />
                </div>
              </div>

              {/* Biometric toggle */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/20 border border-border/10">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-success">
                    fingerprint
                  </span>
                  <span className="text-xs text-foreground">
                    Ativar login biométrico
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={biometric}
                  onClick={() => setBiometric((v) => !v)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    biometric ? "bg-primary" : "bg-[#1E293B]"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      biometric ? "translate-x-[22px]" : "translate-x-[2px]"
                    }`}
                  />
                </button>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={stage !== "idle"}
                className={`w-full font-bold py-5 rounded-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-4 text-sm tracking-wider ${
                  stage === "granted"
                    ? "bg-success text-success-foreground"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {stage === "idle" && (
                  <>
                    INICIAR SESSÃO
                    <span className="material-symbols-outlined text-[20px]">login</span>
                  </>
                )}
                {stage === "authorizing" && (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">
                      progress_activity
                    </span>
                    AUTORIZANDO...
                  </>
                )}
                {stage === "granted" && (
                  <>
                    <span className="material-symbols-outlined text-[20px]">
                      check_circle
                    </span>
                    SESSÃO CONCEDIDA
                  </>
                )}
              </button>
            </form>

            <div className="mt-12 flex flex-col items-center gap-6">
              <div className="h-[1px] w-12 bg-border/40" />
              <div className="flex gap-8">
                <div className="flex flex-col items-center gap-1 opacity-60 hover:opacity-100 cursor-pointer transition-opacity">
                  <span className="material-symbols-outlined text-muted-foreground">
                    qr_code_2
                  </span>
                  <span className="text-[10px] uppercase tracking-tighter">
                    Mobile Sync
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 opacity-60 hover:opacity-100 cursor-pointer transition-opacity">
                  <span className="material-symbols-outlined text-muted-foreground">
                    token
                  </span>
                  <span className="text-[10px] uppercase tracking-tighter">
                    Hardware Key
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

export function PublicFooter() {
  return (
    <footer className="w-full py-12 bg-[#060e20] border-t border-border/10">
      <div className="max-w-[1440px] mx-auto px-4 md:px-12 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex flex-col gap-2 items-center md:items-start">
          <div className="flex items-center gap-2 mb-2">
            <span
              className="material-symbols-outlined text-primary text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              hub
            </span>
            <span className="font-display font-bold tracking-tight">
              Nexus<span className="text-primary">Control</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground/60 tracking-widest uppercase">
            © 2026 NexusControl. Todos os direitos reservados.
          </p>
        </div>

        <nav className="flex flex-wrap justify-center gap-8">
          <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">
            Governança
          </a>
          <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">
            Arquitetura de Privacidade
          </a>
          <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">
            Whitepaper de Segurança
          </a>
          <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">
            Referência da API
          </a>
        </nav>

        <div className="flex items-center gap-4">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="font-mono text-[10px] text-primary uppercase tracking-widest">Operação Global: Estável</span>
        </div>
      </div>
    </footer>
  );
}
