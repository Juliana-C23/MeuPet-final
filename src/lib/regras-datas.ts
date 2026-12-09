/** Regras comuns à interface React e à API para datas sem horário. */
export const hojeLocal = (agora:Date=new Date()):string => {
 const ano=agora.getFullYear();
 const mes=String(agora.getMonth()+1).padStart(2,'0');
 const dia=String(agora.getDate()).padStart(2,'0');
 return `${ano}-${mes}-${dia}`;
};

export const dataCalendarioValida=(valor:unknown):valor is string=>{
 if(typeof valor!=='string'||!/^(\d{4})-(\d{2})-(\d{2})$/.test(valor))return false;
 const [ano,mes,dia]=valor.split('-').map(Number);
 if(ano<1||mes<1||mes>12||dia<1||dia>31)return false;
 const data=new Date(0);
 data.setFullYear(ano,mes-1,dia);
 return data.getFullYear()===ano&&data.getMonth()===mes-1&&data.getDate()===dia;
};
export const dataNascimentoValida=(valor:unknown,hoje:string=hojeLocal()):boolean=>
 dataCalendarioValida(valor)&&valor<=hoje;

export const validarDatasAnimal=(animal:{birthDate?:string|null;adoptionDate?:string|null},hoje:string=hojeLocal()):string|null=>{
 if(animal.birthDate&&!dataCalendarioValida(animal.birthDate))return 'Data de nascimento do animal inválida';
 if(animal.birthDate&&animal.birthDate>hoje)return 'A data de nascimento do animal não pode ser no futuro';
 if(animal.adoptionDate&&!dataCalendarioValida(animal.adoptionDate))return 'Data de adoção inválida';
 if(animal.adoptionDate&&animal.adoptionDate>hoje)return 'A data de adoção não pode ser no futuro';
 if(animal.adoptionDate&&animal.birthDate&&animal.adoptionDate<animal.birthDate)return 'A adoção não pode ser antes do nascimento';
 return null;
};
export const validarDatasRegistro=(registro:{date?:string|null;status?:string|null;doneAt?:string|null;nextDate?:string|null;endDate?:string|null},nascimento?:string|null,hoje:string=hojeLocal()):string|null=>{
 if(!dataCalendarioValida(registro.date))return 'Data do registro de saúde inválida';
 if(nascimento&&registro.date!<nascimento)return 'O registro de saúde não pode ser anterior ao nascimento do animal';
 if(registro.status==='realizado'&&registro.date!>hoje)return 'Um procedimento realizado não pode ter data futura';
 if(registro.nextDate&&(!dataCalendarioValida(registro.nextDate)||registro.nextDate<=registro.date!))return 'O próximo reforço deve ser depois da aplicação';
 if(registro.endDate&&(!dataCalendarioValida(registro.endDate)||registro.endDate<registro.date!))return 'O fim do tratamento não pode ser antes do início';
 if(registro.doneAt){
  if(registro.status!=='realizado')return 'Um procedimento agendado não pode ter data de realização';
  const instante=new Date(registro.doneAt);
  if(!Number.isFinite(instante.getTime())||instante.getTime()>Date.now())return 'Data de realização inválida ou futura';
  if(instante.toISOString().slice(0,10)<registro.date!)return 'A realização não pode ser anterior à data do procedimento';
 }
 return null;
};
