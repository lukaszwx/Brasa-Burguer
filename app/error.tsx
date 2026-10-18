'use client';
import IlustracaoErro from './erro/ilustracao-erro';
export default function Erro({reset}:{error:Error & {digest?:string};reset:()=>void}){return <IlustracaoErro tentarNovamente={reset}/>}
