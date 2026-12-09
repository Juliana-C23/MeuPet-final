// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { Crown, ArrowLeft } from "lucide-react";
import SecaoPlanos from "./SecaoPlanos";

const PaginaPremium = ({ onBack }) => (
  <section className="section">
    <div className="container container-md">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft className="icon-sm" /> Voltar
      </button>
      <div className="text-center mt-6 fade-up">
        <span className="pill" style={{ background: "var(--amber-soft)", color: "var(--amber-dark)" }}>
          <Crown className="icon-sm" /> Limite atingido
        </span>
        <h1 style={{ fontSize: 40 }}>Desbloqueie o MeuPet+ Premium</h1>
        <p className="muted mt-2">
          Você atingiu o limite gratuito. Atualize para o Premium e cuide de todos os seus pets sem limites.
        </p>
      </div>
      <SecaoPlanos onSubscribe={() => {}} compact />
      <p className="text-center small muted">Cancele quando quiser. Sem compromisso.</p>
    </div>
  </section>
);

export default PaginaPremium;
