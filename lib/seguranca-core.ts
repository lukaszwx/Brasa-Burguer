/** Funções puras, sem acesso a credenciais ou ao banco. */
export class ErroCorpo extends Error {
  readonly status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.name = 'ErroCorpo';
    this.status = status;
  }
}

export const limites = {
  pedido: {quantidade: 12, janelaMs: 60_000, porHora:60},
  avaliacao: {quantidade: 20, janelaMs: 60_000, porHora:80},
  login: {quantidade: 15, janelaMs: 10 * 60_000, porHora:40},
  recuperacao: {quantidade: 5, janelaMs: 15 * 60_000, porHora:12},
} as const;
export type EscopoLimite = keyof typeof limites;

type Contador = {janela: number; quantidade: number};
export function avaliarLimite(anterior: Contador | undefined, agora: number, limite: {quantidade: number; janelaMs: number}) {
  const janela = Math.floor(agora / limite.janelaMs);
  const quantidade = anterior?.janela === janela && Number.isSafeInteger(anterior.quantidade) && anterior.quantidade >= 0 ? anterior.quantidade : 0;
  if (quantidade >= limite.quantidade) {
    return {permitido: false as const, retryAfter: Math.max(1, Math.ceil(((janela + 1) * limite.janelaMs - agora) / 1000))};
  }
  return {permitido: true as const, contador: {janela, quantidade: quantidade + 1}};
}

export type Contadores = {curto?: Contador; hora?: Contador};
export function avaliarLimites(anterior: Contadores | undefined, agora: number, escopo: EscopoLimite) {
  const limite = limites[escopo];
  const curto = avaliarLimite(anterior?.curto, agora, limite);
  const hora = avaliarLimite(anterior?.hora, agora, {quantidade:limite.porHora,janelaMs:3_600_000});
  if (!curto.permitido || !hora.permitido) {
    return {permitido:false as const,retryAfter:Math.max(curto.permitido?0:curto.retryAfter,hora.permitido?0:hora.retryAfter)};
  }
  return {permitido:true as const,contadores:{curto:curto.contador,hora:hora.contador}};
}

/** Lê no máximo o tamanho solicitado, inclusive sem Content-Length. */
export async function lerCorpoLimitado(requisicao: Request, maximo: number) {
  const tamanho = requisicao.headers.get('content-length');
  if (tamanho !== null && (!/^\d+$/.test(tamanho) || Number(tamanho) > maximo)) {
    throw new ErroCorpo(413, 'Requisição muito grande.');
  }
  if (!requisicao.body) throw new ErroCorpo(400, 'Corpo da requisição ausente.');
  const leitor = requisicao.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const {done, value} = await leitor.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximo) {
        // Não aguardar o cliente terminar de transmitir uma carga excessiva.
        void leitor.cancel().catch(() => {});
        throw new ErroCorpo(413, 'Requisição muito grande.');
      }
      partes.push(value);
    }
  } finally {
    leitor.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let posicao = 0;
  for (const parte of partes) {bytes.set(parte, posicao); posicao += parte.byteLength;}
  return bytes;
}

export async function lerJsonLimitado(requisicao: Request, maximo = 256 * 1024): Promise<unknown> {
  if (requisicao.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ErroCorpo(415, 'Envie os dados em JSON.');
  }
  const bytes = await lerCorpoLimitado(requisicao, maximo);
  let dados: unknown;
  try {dados = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));}
  catch {throw new ErroCorpo(400, 'JSON inválido.');}
  if (dados === null || typeof dados !== 'object' || Array.isArray(dados)) throw new ErroCorpo(400, 'Dados inválidos.');
  return dados;
}

export async function lerFormularioLimitado(requisicao: Request, maximo: number): Promise<FormData> {
  const tipo = requisicao.headers.get('content-type') ?? '';
  if (!/^(multipart\/form-data|application\/x-www-form-urlencoded)(;|$)/i.test(tipo)) {
    throw new ErroCorpo(415, 'Formato do formulário inválido.');
  }
  const bytes = await lerCorpoLimitado(requisicao, maximo);
  try {return await new Response(bytes, {headers:{'content-type':tipo}}).formData();}
  catch {throw new ErroCorpo(400, 'Formulário inválido.');}
}

export function respostaErroCorpo(erro: unknown): Response | null {
  if (erro instanceof ErroCorpo && (erro.status === 413 || erro.status === 415)) {
    console.warn(JSON.stringify({servico:'brasa-burger',evento:'corpo_rejeitado',status:erro.status}));
  }
  return erro instanceof ErroCorpo
    ? Response.json({erro:erro.message},{status:erro.status,headers:{'Cache-Control':'no-store'}})
    : null;
}

/**
 * Extrai a origem confiável para rate limiting atrás do proxy da Vercel.
 * Prefere `x-real-ip` quando válido; em `x-forwarded-for` com múltiplos IPs,
 * usa o último item não vazio apenas se for válido (evita spoofing do prefixo pelo cliente).
 */
export function extrairOrigemCliente(
  cabecalhos: Pick<Headers, 'get'>,
  validarIp: (valor: string) => number,
): string {
  const realIp = (cabecalhos.get('x-real-ip') ?? '').trim();
  if (realIp && validarIp(realIp) !== 0) return realIp;

  const forwardedFor = cabecalhos.get('x-forwarded-for') ?? '';
  const partes = forwardedFor.split(',').map(parte => parte.trim()).filter(Boolean);
  const ultimo = partes.at(-1);
  return ultimo && validarIp(ultimo) !== 0 ? ultimo : 'origem-desconhecida';
}

