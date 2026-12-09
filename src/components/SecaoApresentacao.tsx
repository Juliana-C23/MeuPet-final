// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { Heart, ShieldCheck, Plus, Crown, Stethoscope, Sparkles, ArrowRight } from "lucide-react";
import heroPhoto from "@/assets/catEdog.jpg";

const SecaoApresentacao = ({ onAddPet, onPlans, canAddPet, petCount }) => (
  <section className="hero">
    <div className="container hero-grid">
      <div className="fade-up">
        <span className="hero-badge">
          <Sparkles className="icon-sm" /> Carteira de Saúde Animal Digital
        </span>
        <h1>
          A saúde do seu pet, <span className="text-gradient">organizada como nunca</span>
        </h1>
        <p className="hero-sub">
          Vacinas, exames, anexos e lembretes em um só lugar. Compartilhe o histórico com
          qualquer veterinário em segundos.
        </p>

        <div className="hero-actions">
          {canAddPet ? (
            <button className="btn btn-gradient btn-lg" onClick={onAddPet}>
              <Plus className="icon" /> Cadastrar Meu Pet <ArrowRight className="icon-sm" />
            </button>
          ) : (
            <button className="btn btn-premium btn-lg" onClick={onPlans}>
              <Crown className="icon" /> Assinar Premium
            </button>
          )}
          <button className="btn btn-outline btn-lg" onClick={onPlans}>
            Ver Planos
          </button>
        </div>

        <div className="hero-trust">
          <span><ShieldCheck className="icon-sm" style={{ color: "var(--success)" }} /> Dados criptografados</span>
          {/* <span><Stethoscope className="icon-sm" style={{ color: "var(--primary)" }} /> Rede de clínicas parceiras</span> */}
          <span><Heart className="icon-sm" style={{ color: "var(--danger)" }} /> {petCount}/2 pets cadastrados</span>
        </div>
      </div>

      <div className="hero-media fade-in">
        <img src={heroPhoto} alt="Pet feliz" />
      </div>
    </div>
  </section>
);

export default SecaoApresentacao;
