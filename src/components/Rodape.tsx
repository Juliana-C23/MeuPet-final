// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { Heart } from "lucide-react";
import logoMeupet from "@/assets/logo-meupet.png";

const Rodape = () => (
  <footer className="footer">
    <div className="container stack-sm">
      <img src={logoMeupet} alt="MeuPet+" />
      <p className="row" style={{ justifyContent: "center" }}>
        Feito com <Heart className="icon-sm" style={{ color: "var(--primary)" }} /> para tutores que amam seus pets
      </p>
      <p>Equipe: Giselle Mota · Juliana Costa · Luis Felipe Paixão</p>
      <p className="tiny">SENAI © {new Date().getFullYear()}</p>
    </div>
  </footer>
);

export default Rodape;
