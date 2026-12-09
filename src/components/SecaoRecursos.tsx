// @ts-nocheck — migração inicial com tipagem incremental.
import { Syringe, FileHeart, Camera, CalendarDays, ShieldCheck } from "lucide-react";

const features = [
  { icon: Syringe, title: "Vacinas", desc: "Registre todas as vacinas e receba lembretes de reforço." },
  { icon: FileHeart, title: "Histórico Médico", desc: "Consultas, exames e tratamentos em um só lugar." },
  { icon: Camera, title: "Foto do Pet", desc: "Adicione a foto do seu pet para a carteirinha digital." },
  { icon: CalendarDays, title: "Agenda", desc: "Acompanhe próximas consultas e procedimentos." },
  { icon: ShieldCheck, title: "Dados Seguros", desc: "Suas informações protegidas com criptografia." }
];

const SecaoRecursos = () => (
  <section className="section-lg features">
    <div className="container">
      <div className="section-head">
        <h2>Tudo que seu pet precisa</h2>
        <p>
          Funcionalidades pensadas para facilitar a rotina dos tutores e melhorar o bem-estar animal.
        </p>
      </div>
      <div className="grid grid-3 mt-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))" }}>
        {features.map((f) => (
          <div key={f.title} className="feature-card">
            <span className="feature-icon"><f.icon className="icon-lg" /></span>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default SecaoRecursos;
