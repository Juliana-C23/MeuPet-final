import {createRoot} from 'react-dom/client';
import Aplicacao from './Aplicacao';
import './estilos.css';
const elemento=document.getElementById('root');
if(!elemento)throw new Error('Elemento raiz do site não encontrado.');
createRoot(elemento).render(<Aplicacao/>);
