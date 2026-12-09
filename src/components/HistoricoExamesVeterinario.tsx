import { useEffect, useState } from 'react';
import {formatarDataBR} from '@/lib/apresentacao-atendimento';
import { api } from '@/lib/conexao';

type AnexoExame = {
  name?: string;
  mime?: string;
  dataUrl?: string;
};

type ExameVet = {
  id: string;
  petId: string;
  petName?: string;
  title?: string;
  type?: string;
  date?: string;
  doneAt?: string;
  lab?: string;
  result?: string;
  notes?: string;
  observations?: string;
  diagnosis?: string;
  tutorNotes?: string;
  attachments?: AnexoExame[];
};

const formatarData = formatarDataBR;

const anexoPodeSerAberto = (anexo: AnexoExame) => {
  const mime = String(anexo.mime || '').toLowerCase();
  const permitido = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  return permitido.includes(mime)
    && typeof anexo.dataUrl === 'string'
    && anexo.dataUrl.startsWith(`data:${mime};base64,`);
};

export default function HistoricoExamesVeterinario() {
  const [exames, setExames] = useState<ExameVet[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const resposta = await api('/vet/exams');
      setExames(Array.isArray(resposta) ? resposta : []);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar o histórico de exames.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    void carregar();const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void carregar();},15000);return ()=>window.clearInterval(timer);
  }, []);

  return (
    <section className="card">
      <div className="card-body stack-sm">
        <div className="row-between">
          <div>
            <h3>Histórico de exames</h3>
            <p className="small muted">Exames concluídos dos pets cujo acesso foi autorizado pelo tutor.</p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void carregar()} disabled={carregando}>
            Atualizar
          </button>
        </div>

        {erro && <p role="alert" className="small">{erro}</p>}
        {carregando
          ? <p className="small muted">Carregando exames...</p>
          : exames.length === 0
            ? <p className="small muted">Nenhum exame realizado disponível para os pets autorizados.</p>
            : <div className="stack-sm">
              {exames.map((exame) => (
                <article key={exame.id} className="appointment-permission stack-sm">
                  <div>
                    <strong>{exame.petName} · {exame.title || 'Exame sem título'}</strong>
                    <p className="small muted">Tipo: Exame · Realizado em: {formatarData(exame.doneAt || exame.date)}</p>
                  </div>

                  <div className="stack-sm small">
                    <p><strong>Laboratório:</strong> {exame.lab || 'Não informado'}</p>
                    <p><strong>Resultado:</strong> {exame.result || 'Não informado'}</p>
                    <p><strong>Observações:</strong> {exame.observations || exame.notes || exame.tutorNotes || 'Nenhuma observação registrada'}</p>
                    {exame.diagnosis && <p><strong>Diagnóstico:</strong> {exame.diagnosis}</p>}
                  </div>

                  <div className="stack-sm">
                    <strong className="small">Laudos e documentos</strong>
                    {Array.isArray(exame.attachments) && exame.attachments.length > 0
                      ? exame.attachments.map((anexo, indice) => (
                        <div key={`${exame.id}-${indice}`} className="row wrap" style={{ alignItems: 'center', gap: 8 }}>
                          <span className="small">{anexo.name || `Documento ${indice + 1}`}</span>
                          {anexoPodeSerAberto(anexo) && <>
                            <a className="btn btn-outline btn-sm" href={anexo.dataUrl} target="_blank" rel="noreferrer">Abrir</a>
                            <a className="btn btn-outline btn-sm" href={anexo.dataUrl} download={anexo.name || `laudo-${indice + 1}`}>Baixar</a>
                          </>}
                        </div>
                      ))
                      : <p className="small muted">Nenhum documento anexado a este exame.</p>}
                  </div>
                </article>
              ))}
            </div>}
      </div>
    </section>
  );
}
