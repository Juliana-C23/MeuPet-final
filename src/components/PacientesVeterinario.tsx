// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, ChevronDown, ChevronUp, Download, FileHeart, PawPrint, RefreshCw, Stethoscope, UserRound } from 'lucide-react';
import {SituacaoAtendimento} from './CardAtendimento';
import {formatarDataBR} from '@/lib/apresentacao-atendimento';
import { api } from '@/lib/conexao';

const TIPOS = { vacina: 'Vacina', exame: 'Exame', consulta: 'Consulta', tratamento: 'Tratamento' };
const ESPECIES = { dog: 'Cachorro', cat: 'Gato', other: 'Outro', outro: 'Outro' };
const STATUS_REGISTRO = { agendado: 'Agendado', realizado: 'Realizado' };
const formatarData = formatarDataBR;
const CAMPOS = [
  ['vet', 'Veterinário'],
  ['reason', 'Motivo da consulta'],
  ['diagnosis', 'Diagnóstico'],
  ['prescription', 'Prescrição'],
  ['lab', 'Laboratório'],
  ['result', 'Resultado do exame'],
  ['dose', 'Dose'],
  ['nextDate', 'Próximo reforço', 'date'],
  ['medication', 'Medicamentos'],
  ['endDate', 'Fim do tratamento', 'date'],
  ['notes', 'Observações']
];
const anexoSeguro = attachment => {
  if (!attachment || typeof attachment.dataUrl !== 'string') return false;
  return /^data:(?:application\/pdf|image\/(?:jpeg|png|webp)|text\/plain);base64,/i.test(attachment.dataUrl);
};

const InformacaoPaciente = ({ label, value }) => (
  <div>
    <span className="stat-label">{label}</span>
    <p className="small bold">{value === undefined || value === null || value === '' ? 'Não informado' : String(value)}</p>
  </div>
);

const PacientesVeterinario = () => {
  const [pets, setPets] = useState([]);
  const [carregando, definirCarregando] = useState(true);
  const [erro, definirErro] = useState('');
  const [idSelecionado, definirIdSelecionado] = useState(null);
  const carregarPacientes = async () => {
    definirCarregando(true);
    definirErro('');
    try {
      const rows = await api('/vet/patients');
      if (!Array.isArray(rows)) throw new Error('Resposta de pacientes inválida.');
      setPets(rows);
    } catch (e) {
      setPets([]);
      definirErro(e.message || 'Não foi possível carregar os pacientes.');
    } finally {
      definirCarregando(false);
    }
  };
  useEffect(() => { carregarPacientes();const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void carregarPacientes();},15000);return ()=>window.clearInterval(timer); }, []);

  return (
    <section className="section">
      <div className="container stack">
        <div className="section-head">
          <span className="pill"><Stethoscope className="icon-sm" /> Portal do Veterinário</span>
          <h2>Meus Pacientes</h2>
          <p>Dados e histórico de saúde dos pets vinculados a você na sua clínica.</p>
        </div>
        <div className="row-between">
          <p className="small muted">{carregando ? 'Consultando pacientes…' : `${pets.length} paciente${pets.length !== 1 ? 's' : ''} vinculado${pets.length !== 1 ? 's' : ''}`}</p>
          <button type="button" className="btn btn-outline" onClick={carregarPacientes} disabled={carregando}><RefreshCw className="icon-sm" /> Atualizar</button>
        </div>
        {erro && <div className="alert alert-danger" role="alert"><AlertCircle className="icon-sm" /><p>{erro}</p></div>}
        {carregando ? (
          <p className="small muted" role="status">Carregando os dados dos pacientes…</p>
        ) : !erro && pets.length === 0 ? (
          <div className="empty-note"><PawPrint className="icon-lg" /><p>Nenhum paciente vinculado a você. O tutor deve selecionar sua clínica e você como veterinário responsável no cadastro do pet.</p></div>
        ) : pets.map((pet) => {
          const open = pet.id === idSelecionado;
          const events = Array.isArray(pet.events) ? [...pet.events].sort((a,b) => String(b.date || '').localeCompare(String(a.date || ''))) : [];
          return (
            <article key={pet.id} className="card">
              <button
                type="button"
                className="card-body row patient-card-trigger"
                aria-expanded={open}
                aria-controls={`patient-${pet.id}`}
                onClick={() => definirIdSelecionado(open ? null : pet.id)}
                style={{ width: '100%', textAlign: 'left', border: 0, background: 'transparent', cursor: 'pointer' }}
              >
                <span className="pet-avatar lg">{pet.photo ? <img src={pet.photo} alt={pet.name} /> : <PawPrint className="icon" />}</span>
                <span className="flex-1">
                  <strong>{pet.name}</strong>
                  <span className="small muted" style={{ display: 'block' }}>{ESPECIES[pet.species] === 'Outro' ? pet.speciesOther || 'Outro' : ESPECIES[pet.species] || pet.species || 'Espécie não informada'}{pet.breed ? ` · ${pet.breed}` : ''}</span>
                  <span className="small muted" style={{ display: 'block' }}>Tutor: {pet.tutorEmail}</span>
                </span>
                {open ? <ChevronUp className="icon-sm" /> : <ChevronDown className="icon-sm" />}
              </button>
              {open && (
                <div id={`patient-${pet.id}`} className="card-body stack" style={{ borderTop: '1px solid var(--border)' }}>
                  <div>
                    <h3 style={{ fontSize: 19 }}><UserRound className="icon-sm" /> Informações do paciente</h3>
                    <div className="grid grid-3 mt-4">
                      <InformacaoPaciente label="Nome" value={pet.name} />
                      <InformacaoPaciente label="Espécie" value={ESPECIES[pet.species] === 'Outro' ? pet.speciesOther || 'Outro' : ESPECIES[pet.species] || pet.species} />
                      <InformacaoPaciente label="Raça" value={pet.breed} />
                      <InformacaoPaciente label="Nascimento" value={formatarData(pet.birthDate)} />
                      <InformacaoPaciente label="Adoção" value={formatarData(pet.adoptionDate)} />
                      <InformacaoPaciente label="Peso (kg)" value={pet.weight} />
                      <InformacaoPaciente label="Cor" value={pet.color} />
                      <InformacaoPaciente label="Tutor responsável (e-mail)" value={pet.tutorEmail} />
                    </div>
                  </div>
                  <div className="stack-sm">
                    <h3 style={{ fontSize: 19 }}><FileHeart className="icon-sm" /> Histórico de saúde</h3>
                    {events.length === 0 ? <p className="small muted">Nenhum exame, consulta, vacina ou tratamento registrado para este paciente.</p> : events.map((event, index) => (
                      <div key={event.id || index} className="card" style={{ border: '1px solid var(--border)', boxShadow: 'none' }}>
                        <div className="card-body stack-sm">
                          <div className="row-between">
                            <div>
                              <strong>{TIPOS[event.type] || event.type || 'Registro'}: {event.title || 'Sem título'}</strong>
                              <p className="small muted row"><CalendarDays className="icon-sm" /> {formatarData(event.date)}</p>
                            </div>
                            <SituacaoAtendimento status={event.status} date={event.date}/>
                          </div>
                          {CAMPOS.filter(([key]) => event[key] !== undefined && event[key] !== null && event[key] !== '').map(([key,label,kind]) => (
                            <InformacaoPaciente key={key} label={label} value={kind === 'date' ? formatarData(event[key]) : event[key]} />
                          ))}
                          {event.doneAt && <InformacaoPaciente label="Data de realização registrada" value={formatarData(event.doneAt)} />}
                          {Array.isArray(event.attachments) && event.attachments.length > 0 && (
                            <div className="stack-sm">
                              <strong className="small">Anexos e resultados enviados pelo tutor</strong>
                              {event.attachments.map((attachment,i) => anexoSeguro(attachment) ? (
                                <a key={i} className="btn btn-outline btn-sm" href={attachment.dataUrl} download={attachment.name || `anexo-${i+1}`} style={{ alignSelf: 'flex-start' }}>
                                  <Download className="icon-sm" /> {attachment.name || `Baixar anexo ${i+1}`}
                                </a>
                              ) : (
                                <p key={i} className="small muted">Anexo {attachment.name || i+1}: formato não disponível para download seguro.</p>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
export default PacientesVeterinario;
