import {describe,it,expect} from 'vitest';
import {dataCalendarioValida,dataNascimentoValida,hojeLocal,validarDatasRegistro} from '@/lib/regras-datas';
import {daysUntil} from '@/lib/alertas-pets';

describe('Datas de nascimento e calendário',()=>{
 it('usa a data local e não converte erroneamente para UTC',()=>{
  expect(hojeLocal(new Date(2026,10,12,23,30))).toBe('2026-11-12');
 });
 it('aceita hoje e recusa nascimento futuro de tutor',()=>{
  expect(dataNascimentoValida('2026-11-12','2026-11-12')).toBe(true);
  expect(dataNascimentoValida('2026-11-13','2026-11-12')).toBe(false);
 });
 it('rejeita datas impossíveis e aceita dia 29 em ano bissexto',()=>{
  expect(dataCalendarioValida('2025-02-29')).toBe(false);
  expect(dataCalendarioValida('2024-02-29')).toBe(true);
  expect(dataCalendarioValida('2026-13-01')).toBe(false);
  expect(dataCalendarioValida('2026-04-31')).toBe(false);
 });
});

describe('Datas dos registros de saúde',()=>{
 it('permite agendar no futuro',()=>{
  expect(validarDatasRegistro({date:'2026-11-20',status:'agendado'},'2020-01-01','2026-11-12')).toBeNull();
 });
 it('não permite concluir um registro em data futura',()=>{
  expect(validarDatasRegistro({date:'2026-11-20',status:'realizado'},'2020-01-01','2026-11-12'))
   .toBe('Um procedimento realizado não pode ter data futura');
 });
 it('recusa procedimento anterior ao nascimento e reforço antecipado',()=>{
  expect(validarDatasRegistro({date:'2020-01-01'},'2020-01-02','2026-11-12'))
   .toBe('O registro de saúde não pode ser anterior ao nascimento do animal');
  expect(validarDatasRegistro({date:'2026-11-01',nextDate:'2026-10-31'},null,'2026-11-12'))
   .toBe('O próximo reforço deve ser depois da aplicação');
 });
 it('recusa data final de tratamento antes do início',()=>{
  expect(validarDatasRegistro({date:'2026-11-02',endDate:'2026-11-01'},null,'2026-11-12'))
   .toBe('O fim do tratamento não pode ser antes do início');
 });
});

describe('Alertas por dia do calendário',()=>{
 it('não muda hoje para amanhã ou atrasado por causa do horário',()=>{
  const fimDoDia=new Date(2026,10,12,23,30);
  expect(daysUntil('2026-11-12',fimDoDia)).toBe(0);
  expect(daysUntil('2026-11-13',fimDoDia)).toBe(1);
  expect(daysUntil('2026-11-11',fimDoDia)).toBe(-1);
 });
 it('ignora datas impossíveis',()=>{
  expect(Number.isNaN(daysUntil('2026-02-30'))).toBe(true);
 });
});
describe('Consistência de realização',()=>{
 it('não permite horário de conclusão em um procedimento agendado',()=>{
  expect(validarDatasRegistro({date:'2020-05-01',status:'agendado',doneAt:'2020-05-01T13:00:00.000Z'},null,'2026-11-12'))
   .toBe('Um procedimento agendado não pode ter data de realização');
 });
 it('não permite realização anterior à data do procedimento',()=>{
  expect(validarDatasRegistro({date:'2020-05-02',status:'realizado',doneAt:'2020-05-01T13:00:00.000Z'},null,'2026-11-12'))
   .toBe('A realização não pode ser anterior à data do procedimento');
 });
});
