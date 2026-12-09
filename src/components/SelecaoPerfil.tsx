// @ts-nocheck — migração inicial com tipagem incremental.
import { PawPrint, Stethoscope, UserRound } from "lucide-react";
import logoMeupet from "@/assets/logo-meupet.png";

const SelecaoPerfil = ({ onSelect }) => (
  <div className="role-screen">
    <div className="role-wrap fade-up">
      <div className="text-center" style={{ marginBottom: 28 }}>
        <img src={logoMeupet} alt="MeuPet+" className="role-logo" />
        <h1 style={{ fontSize: 32 }}>Bem-vindo ao MeuPet+</h1>
        <p className="muted mt-2">Como você deseja continuar?</p>
      </div>

      <div className="grid grid-3">
        <button className="role-card" onClick={() => onSelect("tutor")}>
          <span className="role-icon">
            <PawPrint className="icon-lg" />
          </span>
          <h2>Sou Tutor</h2>
          <p>Cadastre seus pets, vacinas, exames e acompanhe a saúde deles.</p>
        </button>

        <button className="role-card" onClick={() => onSelect("clinic")}>
          <span className="role-icon">
            <Stethoscope className="icon-lg" />
          </span>
          <h2>Sou Clínica</h2>
          <p>Cadastre sua clínica e a equipe de veterinários.</p>
        </button>

        <button className="role-card" onClick={() => onSelect("vet")}>
          <span className="role-icon">
            <UserRound className="icon-lg" />
          </span>
          <h2>Sou Veterinário</h2>
          <p>Entre com o email e a senha cadastrados pela sua clínica.</p>
        </button>
      </div>
    </div>
  </div>
);

export default SelecaoPerfil;
