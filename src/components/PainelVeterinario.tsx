// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { Stethoscope, BadgeCheck, MapPin, Mail } from 'lucide-react';
import AtendimentosVeterinario from './AtendimentosVeterinario';
import HistoricoExamesVeterinario from './HistoricoExamesVeterinario';

const PainelVeterinario = ({ vet }) => {
  const specialties = vet.specialties.split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <section className="section">
      <div className="container stack">
        <div className="clinic-hero">
          <span className="pill"><Stethoscope className="icon-sm" /> Portal do Veterinário</span>
          <h2>{vet.name}</h2>
          <p style={{ opacity: 0.9 }}>{vet.crmv}</p>
        </div>

        <div className="card">
          <div className="card-body stack-sm">
            <div className="row">
              <span className="pet-avatar lg">{vet.photo ? <img src={vet.photo} alt={vet.name} /> : <Stethoscope className="icon" />}</span>
              <div className="flex-1">
                <h3>{vet.name}</h3>
                <p className="small muted row"><BadgeCheck className="icon-sm" /> {vet.crmv}</p>
              </div>
            </div>

            <div className="tag-list">{specialties.map((s, i) => <span key={i} className="badge badge-secondary">{s}</span>)}</div>

            {vet.bio && <p className="small muted">{vet.bio}</p>}

            <div className="stack-sm">
              <p className="small bold row"><Stethoscope className="icon-sm" /> {vet.clinic_name}</p>
              {vet.clinic_city && <p className="small muted row"><MapPin className="icon-sm" /> {vet.clinic_city}</p>}
              <p className="small muted row"><Mail className="icon-sm" /> {vet.loginEmail}</p>
            </div>
          </div>
        </div>

        <AtendimentosVeterinario />
        <HistoricoExamesVeterinario />
        <p className="small muted">Seus dados profissionais são gerenciados pela clínica onde você trabalha. Para alterar foto, especialidades ou informações, fale com a equipe da clínica.</p>
      </div>
    </section>
  );
};

export default PainelVeterinario;
