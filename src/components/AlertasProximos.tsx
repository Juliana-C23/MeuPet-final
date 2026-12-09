// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { BellRing, AlertTriangle, ChevronRight, PawPrint } from "lucide-react";
import { whenLabel, overdueLabel } from "@/lib/alertas-pets";

const AlertItem = ({ pet, ev, days, overdue, onOpenPet }) => (
  <li>
    <button type="button" className="alert-item" onClick={() => onOpenPet?.(pet.id)}>
      <span className="pet-avatar sm">
        {pet.photo ? <img src={pet.photo} alt={pet.name} /> : <PawPrint className="icon-sm" />}
      </span>
      <span className="flex-1">
        <span className="bold" style={{ display: "block" }}>{pet.name}</span>
        <span className="small muted" style={{ display: "block" }}>{ev.title}</span>
      </span>
      <span className={`alert-item-when${overdue ? " danger" : ""}`}>
        {overdue ? overdueLabel(days) : whenLabel(days)}
      </span>
      <ChevronRight className="icon-sm muted" />
    </button>
  </li>
);

const AlertasProximos = ({ upcoming = [], overdue = [], onOpenPet }) => {
  if (!upcoming.length && !overdue.length) return null;
  const danger = overdue.length > 0;
  const total = upcoming.length + overdue.length;
  return (
    <div className={`alert-banner${danger ? " danger" : ""}`} role="alert">
      <div className="alert-banner-head">
        <span className="alert-banner-icon">
          {danger ? <AlertTriangle className="icon" /> : <BellRing className="icon" />}
        </span>
        <div className="flex-1">
          <p className="alert-banner-title">
            {danger ? "Atenção: compromisso atrasado!" : "Compromissos chegando!"}
          </p>
          <p className="small">
            {total === 1
              ? "Seu pet tem 1 compromisso que precisa da sua atenção."
              : `Seus pets têm ${total} compromissos que precisam da sua atenção.`}
          </p>
        </div>
      </div>
      <ul className="alert-banner-list">
        {overdue.map(({ pet, ev, days }) => (
          <AlertItem key={ev.id} pet={pet} ev={ev} days={days} overdue onOpenPet={onOpenPet} />
        ))}
        {upcoming.map(({ pet, ev, days }) => (
          <AlertItem key={ev.id} pet={pet} ev={ev} days={days} onOpenPet={onOpenPet} />
        ))}
      </ul>
    </div>
  );
};

export default AlertasProximos;
