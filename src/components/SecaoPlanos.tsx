// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { Crown, Check, PawPrint, Star, Zap } from "lucide-react";

const benefits = [
  "Cadastro ilimitado de pets",
  "Histórico médico completo",
  "Lembretes de vacinas e consultas",
  "Relatórios veterinários em PDF"
];

const freeItems = [
  "Até 2 pets cadastrados",
  "Vacinas e exames básicos",
  "Acesso pelo celular",
  "Anexar documentos"
];

const SecaoPlanos = ({ onSubscribe, compact }) => (
  <section className={compact ? "section" : "section-lg"} id="planos">
    <div className="container container-md">
      <div className="section-head">
        <span className="pill"><Crown className="icon-sm" /> Planos</span>
        <h2>Escolha o melhor para o seu pet</h2>
        <p>Comece grátis com até 2 pets. Faça upgrade para o Premium e cuide de todos sem limites.</p>
      </div>

      <div className="grid grid-2 mt-6">
        <div className="card plan-card">
          <div className="plan-head">
            <span className="plan-icon"><PawPrint className="icon-lg" /></span>
            <h3 className="card-title">Plano Gratuito</h3>
            <p className="plan-price">R$ 0<small>/mês</small></p>
          </div>
          <div className="plan-list">
            {freeItems.map((item) => (
              <div key={item} className="muted">
                <Check className="icon-sm" style={{ color: "var(--success)" }} /> {item}
              </div>
            ))}
          </div>
        </div>

        <div className="card plan-card premium">
          <span className="plan-ribbon">
            <Star className="icon-sm" style={{ verticalAlign: "-2px" }} /> RECOMENDADO
          </span>
          <div className="plan-head">
            <span className="plan-icon premium"><Zap className="icon-lg" /></span>
            <h3 className="card-title">Plano Premium</h3>
            <p className="plan-price">R$ 19,90<small>/mês</small></p>
          </div>
          <div className="plan-list">
            {benefits.map((item) => (
              <div key={item} className="bold">
                <Check className="icon-sm" style={{ color: "var(--amber-dark)" }} /> {item}
              </div>
            ))}
            {onSubscribe && (
              <button className="btn btn-premium btn-lg btn-block mt-2" onClick={onSubscribe}>
                <Crown className="icon-sm" /> Assinar Premium
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default SecaoPlanos;
