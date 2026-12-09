import type {ButtonHTMLAttributes} from 'react';
type PropriedadesBotao=ButtonHTMLAttributes<HTMLButtonElement>;
const Botao=({className='btn',type='button',...props}:PropriedadesBotao)=><button type={type} className={className} {...props}/>;
export default Botao;
