// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { BrowserRouter, useLocation } from "react-router-dom";
import Notificacoes from "@/components/Notificacoes";
import PaginaInicial from "./pages/PaginaInicial";

import RecuperarSenha from "@/components/RecuperarSenha";
const Conteudo = () => useLocation().pathname === "/recuperar-senha" ? <RecuperarSenha /> : <PaginaInicial />;

const Aplicacao = () => (
  <BrowserRouter>
    <Conteudo />
    <Notificacoes />
  </BrowserRouter>
);
export default Aplicacao;
