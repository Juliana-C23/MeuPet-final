export const cnpjValido = (valor: string): boolean => {
 const cnpj=String(valor||'').replace(/\D/g,'');
 if(!/^\d{14}$/.test(cnpj)||/^(\d)\1{13}$/.test(cnpj))return false;
 const digito=(pesos:number[])=>{const resto=pesos.reduce((s,p,i)=>s+Number(cnpj[i])*p,0)%11;return resto<2?0:11-resto;};
 return Number(cnpj[12])===digito([5,4,3,2,9,8,7,6,5,4,3,2])&&Number(cnpj[13])===digito([6,5,4,3,2,9,8,7,6,5,4,3,2]);
};
