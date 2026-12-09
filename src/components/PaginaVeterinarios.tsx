// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { ArrowLeft, BadgeCheck, MapPin, Stethoscope, UserRound } from "lucide-react";
import { useDiretorioClinicas } from "@/lib/diretorio-clinicas";

const PaginaVeterinarios = ({ filterClinicId, fixedClinicId, onBack, onlyIds, myPets = [] }) => {
  const { clinics, loading, error } = useDiretorioClinicas();
  // Para clínica e veterinário, o ID vem da conta autenticada, nunca de uma URL.
  // Se a página também tiver uma seleção, ela só pode reduzir o escopo.
  const clinicasFiltradas = clinics.filter((c) =>
    (!onlyIds || onlyIds.includes(c.id)) &&
    (!fixedClinicId || c.id === fixedClinicId)
  );
  const clinicId = fixedClinicId || filterClinicId;
  const clinic = clinicId ? clinicasFiltradas.find((c) => c.id === clinicId) : null;
  const clinicasSelecionadas = clinicId ? (clinic ? [clinic] : []) : clinicasFiltradas;
  // No portal do tutor, mostrar apenas os profissionais associados aos seus pets.
  const idsVeterinariosVinculados = onlyIds ? new Set(myPets.flatMap((pet) => pet.vetIds || []).filter(Boolean)) : null;
  const vets = clinicasSelecionadas.flatMap((c) => (c.vets || [])
    .filter((v) => !idsVeterinariosVinculados || idsVeterinariosVinculados.has(v.id))
    .map((v) => ({ ...v, clinic: c })));

  return (
    <section className="section">
      <div className="container">
        {onBack && (
          <button className="back-btn" onClick={onBack}><ArrowLeft className="icon-sm" /> Voltar</button>
        )}
        <div className="section-head mt-6">
          <span className="pill"><Stethoscope className="icon-sm" /> Equipe Veterinária</span>
          <h2>{clinic ? clinic.name : onlyIds ? "Veterinários dos meus pets" : "Veterinários"}</h2>
          {clinic?.city && (
            <p className="small muted row" style={{ justifyContent: "center" }}><MapPin className="icon-sm" /> {clinic.city}</p>
          )}
        </div>
        {loading ? <p className="small muted mt-6">Carregando…</p> : error ? <p role="alert" className="small mt-6">{error}</p> : vets.length === 0 ? (
          <div className="empty-note mt-6">
            {onlyIds ? "Nenhum veterinário vinculado aos seus pets. O veterinário deve solicitar acesso e o tutor deve aprovar." : fixedClinicId ? "Nenhum veterinário cadastrado nesta clínica." : "Nenhum veterinário cadastrado."}
          </div>
        ) : (
          <div className="grid grid-3 mt-6">
            {vets.map((v) => (
              <div key={v.id} className="card card-hover">
                <div className="vet-top">
                  <div className="vet-photo-wrap">
                    {v.photo ? <img src={v.photo} alt={v.name} className="vet-photo" /> : <span className="vet-photo row" style={{ justifyContent: "center" }}><UserRound className="icon-lg" /></span>}
                    <span className="vet-check"><BadgeCheck className="icon-sm" /></span>
                  </div>
                  <h3 style={{ fontSize: 17 }}>{v.name}</h3>
                  <p className="tiny muted">{v.crmv}</p>
                  {v.specialties && <span className="badge badge-accent mt-2">{v.specialties}</span>}
                </div>
                <div className="card-body stack-sm" style={{ paddingTop: 0 }}>
                  {v.bio && <p className="small muted">{v.bio}</p>}
                  {onlyIds && (() => {
                    const mine = myPets.filter((p) => (p.vetIds || []).includes(v.id));
                    return (
                      <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                        <p className="stat-label">Atende</p>
                        <p className="bold small">{mine.length ? mine.map((p) => p.name).join(", ") : "Nenhum pet seu"}</p>
                      </div>
                    );
                  })()}
                  <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                    <p className="stat-label">Atende em</p>
                    <p className="bold small">{v.clinic.name}</p>
                    <p className="tiny muted">{v.clinic.city}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PaginaVeterinarios;
