// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useNotificacao } from "@/hooks/usar-notificacao";

const Notificacoes = () => {
  const { toasts } = useNotificacao();
  if (!toasts.length) return null;
  return (
    <div className="toast-viewport">
      {toasts
        .filter((t) => t.open !== false)
        .map((t) => (
          <div key={t.id} className={`toast${t.variant === "destructive" ? " destructive" : ""}`}>
            {t.title && <p className="toast-title">{t.title}</p>}
            {t.description && <p className="toast-desc">{t.description}</p>}
          </div>
        ))}
    </div>
  );
};

export default Notificacoes;
