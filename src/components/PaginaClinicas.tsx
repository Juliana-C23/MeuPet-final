// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { MapPin, Stethoscope, Users } from "lucide-react";
import { useDiretorioClinicas } from "@/lib/diretorio-clinicas";

const PaginaClinicas = ({ onViewVets, onlyIds }) => {
  const { clinics, loading, error } = useDiretorioClinicas();
  const list = onlyIds ? clinics.filter((c) => onlyIds.includes(c.id)) : clinics;
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <span className="pill"><Stethoscope className="icon-sm" /> Clínicas</span>
          <h2>{onlyIds ? "Clínicas dos meus pets" : "Clínicas cadastradas"}</h2>
          <p>{onlyIds ? "Clínicas onde seus pets são atendidos." : "Clínicas e veterinários cadastrados no MeuPet+."}</p>
        </div>
        {loading ? <p className="small muted mt-6">Carregando…</p> : error ? <p role="alert" className="small mt-6">{error}</p> : list.length === 0 ? (
          <div className="empty-note mt-6">
            {onlyIds ? "Nenhum pet tem clínica de referência ainda. Escolha a clínica no perfil do pet." : "Nenhuma clínica cadastrada ainda."}
          </div>
        ) : (
          <div className="grid grid-2 mt-6">
            {list.map((c) => (
              <div key={c.id} className="card card-hover">
                <div className="clinic-header">
                  <h3 className="card-title">{c.name}</h3>
                  {c.city && <p className="small muted row" style={{ gap: 6 }}><MapPin className="icon-sm" /> {c.city}</p>}
                </div>
                <div className="card-body stack-sm">
                  {onViewVets && (
                    <button className="btn btn-outline btn-block" onClick={() => onViewVets(c.id)}>
                      <Users className="icon-sm" /> Ver {c.vets.length} veterinário{c.vets.length !== 1 && "s"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PaginaClinicas;
