import type {Metadata} from 'next';
import Acompanhamento from './acompanhamento';

export const metadata:Metadata={
  title:'Pagamento do pedido | Brasa Burger',
  robots:{index:false,follow:false},
  referrer:'no-referrer',
};

export default function Pagamento() {
  return <main className="acesso"><Acompanhamento/></main>;
}
