// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import logoMeupet from "@/assets/logo-meupet.png";
import ExcluirConta from "./ExcluirConta";
import { Home, PawPrint, User, Stethoscope, Crown, Users, LayoutDashboard, LogOut } from "lucide-react";

const itensTutor = [
  { key: "home", label: "Início", icon: Home },
  { key: "profile", label: "Meu Perfil", icon: User },
  { key: "pets", label: "Meus Pets", icon: PawPrint },
  { key: "clinics", label: "Clínicas", icon: Stethoscope },
  { key: "vets", label: "Veterinários", icon: Users },
  { key: "premium", label: "Plano Premium", icon: Crown }
];

const itensClinica = [
  { key: "dashboard", label: "Painel", icon: LayoutDashboard },
  { key: "patients", label: "Pacientes", icon: PawPrint },
  { key: "vets", label: "Veterinários", icon: Users }
];

const itensVeterinario = [
  { key: "dashboard", label: "Meu Perfil", icon: User },
  { key: "patients", label: "Meus Pacientes", icon: PawPrint },
  { key: "vets", label: "Minha Equipe", icon: Users }
];

const rotulosPerfil = { tutor: "Tutor", clinic: "Clínica", vet: "Veterinário" };

const MenuLateral = ({ role, page, onNavigate, userName, onLogout, onDeleteAccount, userEmail, open, onClose, alertCount = 0 }) => {
  const itens = role === "tutor" ? itensTutor : role === "vet" ? itensVeterinario : itensClinica;
  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar${open ? " open" : " collapsed"}`}>
        <button className="sidebar-header" onClick={() => onNavigate(itens[0].key)}>
          <img src={logoMeupet} alt="MeuPet+" className="sidebar-logo" />
        </button>

        <nav className="sidebar-group">
          <p className="sidebar-group-label">{rotulosPerfil[role] || "Clínica"}</p>
          {itens.map((itemMenu) => (
            <button
              key={itemMenu.key}
              className={`sidebar-item${page === itemMenu.key ? " active" : ""}`}
              onClick={() => onNavigate(itemMenu.key)}
            >
              <itemMenu.icon className="icon" />
              <span>{itemMenu.label}</span>
              {itemMenu.key === "pets" && alertCount > 0 && (
                <span className="sidebar-badge" aria-label={`${alertCount} compromissos precisam de atenção`}>{alertCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <strong>{userName}</strong>
            Conectado
          </div>
          {role !== 'vet' && <ExcluirConta role={role} email={userEmail} onDeleted={onDeleteAccount} />}
          <button className="sidebar-item" onClick={onLogout}>
            <LogOut className="icon" />
            <span>Sair</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default MenuLateral;
export { itensTutor, itensClinica };
