import 'server-only';

export function configuracaoMercadoPago() {
  const ambiente = process.env.MERCADO_PAGO_AMBIENTE;
  return {
    ambiente: ambiente === 'teste' || ambiente === 'producao' ? ambiente : null,
    tokenCadastrado: Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim()),
    segredoWebhookCadastrado: Boolean(process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim()),
    contaRecebedoraCadastrada: /^[1-9]\d*$/.test(process.env.MERCADO_PAGO_SELLER_ID?.trim() || ''),
  };
}

export function credenciaisMercadoPagoTeste() {
  const config = configuracaoMercadoPago();
  if (config.ambiente !== 'teste' ||
      !config.tokenCadastrado || !config.segredoWebhookCadastrado || !config.contaRecebedoraCadastrada) return null;
  const origem = URL.parse(process.env.NEXT_PUBLIC_SITE_URL || '');
  if (!origem || origem.protocol !== 'https:' || origem.origin !== origem.href.slice(0,-1)) return null;
  return {
    token:process.env.MERCADO_PAGO_ACCESS_TOKEN!.trim(),
    assinatura:process.env.MERCADO_PAGO_WEBHOOK_SECRET!.trim(),
    conta:process.env.MERCADO_PAGO_SELLER_ID!.trim(),
    origem:origem.origin,
  };
}

export function mercadoPagoTeste() {
  return process.env.MERCADO_PAGO_ATIVO === 'sim' ? credenciaisMercadoPagoTeste() : null;
}
