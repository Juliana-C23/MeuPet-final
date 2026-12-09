// @ts-nocheck — componente migrado; tipagem interna será refinada gradualmente.
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const CampoSenha = ({ id, value, onChange, placeholder, minLength = 6, maxLength = 72, required = true }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="password-wrap">
      <input
        id={id}
        className="input"
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        minLength={minLength}
        maxLength={maxLength}
        required={required}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
        title={show ? "Ocultar senha" : "Mostrar senha"}
      >
        {show ? <EyeOff className="icon-sm" /> : <Eye className="icon-sm" />}
      </button>
    </div>
  );
};

export default CampoSenha;
