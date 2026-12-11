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
