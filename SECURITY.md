# Nota do laboratório

Este documento descreve a versão comercial. **Não execute instruções de publicação, backup, Firebase real ou Vercel nesta branch.** Para o ambiente isolado, utilize somente o README e `npm run laboratorio`.

# Segurança operacional — Brasa Burger

## Controles aplicados no servidor

- O Firebase Admin SDK é exclusivo do servidor; mantenha as regras Firestore fechadas e não publique credenciais. As APIs administrativas validam a sessão Firebase com revogação e a autorização em cada chamada.
- As APIs de preparação de pedidos, avaliações, login e recuperação têm limites distribuídos por origem confiável da Vercel, persistidos em transações Firestore. Retornam `429` com `Retry-After` ou `503` se o contador estiver indisponível. O IP é pseudonimizado por HMAC, não gravado em claro. Fora da Vercel, use emulador local: cabeçalhos de origem/IP do cliente não são confiáveis e o contador de origem é compartilhado.
- Limites curto/hora (por IP e por operação): pedidos 12/min e 60/h; avaliações 20/min e 80/h; login 15/10min e 40/h; recuperação 5/15min e 12/h. Redes compartilhadas podem atingir o limite; monitore antes de ajustar. Janelas fixas permitem pico próximo à virada. Isto não substitui WAF nem proteção contra ataques distribuídos.
- Os corpos HTTP JSON/formulário são limitados por bytes lidos, mesmo sem `Content-Length`; JSON precisa ser um objeto. Requisições inválidas recebem `400`, `413` ou `415`. O servidor recalcula as quantidades e os preços e limita o volume do pedido.
- O cardápio escapa texto e atributos HTML e valida os tipos de URL. A CSP bloqueia handlers HTML inline, fontes de script não autorizadas, iframes e objetos. O Next.js ainda necessita de scripts inline para hidratação (`unsafe-inline`); a política não elimina todo risco de XSS. Não inserir HTML de usuário sem escape.
- Em `brasa_auditoria` ficam ação, UID administrativo, identificador validado do recurso e horário. Não inclui senha, token, IP em claro, endereço, texto da avaliação ou dados pessoais de clientes. A escrita é de melhor esforço após confirmação da operação: se falhar, o sistema registra um evento; alterar uma operação já executada por causa do log poderia causar repetição indevida. A auditoria não é imutável perante administradores do projeto Firebase; para garantia forte, encaminhe logs para armazenamento dedicado.
- Logs estruturados da função incluem `limite_excedido`, `limite_indisponivel`, `corpo_rejeitado`, `sessao_invalida`, `login_recusado`, `auditoria_admin` e `auditoria_indisponivel`. Na Vercel, monitore aumentos de 429, 403 e 503 e falhas de auditoria. Não exponha logs ao público. Configure alertas/log drain na conta se o plano permitir.

## Antes de ativar o site público

1. Confirme que `firestore.rules` está efetivamente publicado no projeto dedicado (nega leituras e escritas diretas). As regras não restringem o Admin SDK, por isso o backend verifica todas as permissões.
2. A configuração `firestore.indexes.json` inclui TTL no campo `expiraEm` de `brasa_limites` (2 dias) e `brasa_auditoria` (90 dias). Para publicar apenas os índices/regras deste projeto dedicado, revise o plano e os índices já ativos, execute `firebase deploy --only firestore:indexes,firestore:rules --project ID_DO_PROJETO` e confirme as duas políticas no console. TTL não é instantâneo e pode gerar cobrança; o rate limiting funciona sem TTL, mas documentos vencidos não serão automaticamente removidos. Em projeto compartilhado, não sobrescreva outras configurações.
3. Defina `BRASA_SECURITY_SECRET` como segredo aleatório de 32 bytes no servidor (opcional; o código deriva uma chave de contexto da credencial existente se ausente). Rotacionar esse segredo reinicia os limites por IP.
4. Habilite WAF/rate limiting na borda da Vercel se disponível no plano, em especial nas rotas públicas de escrita e APIs de catálogo/avaliações. Isso evita que spam distribuído chegue ao Firestore e aumente leituras e custos. O limite no app não é proteção DDoS completa.
5. O pedido preparado no WhatsApp ainda não é confirmação de pagamento. Confira o pedido salvo no painel e o pagamento real, não o texto editável do WhatsApp. Não há integração automática de Pix/cartão nesta etapa.

## Backup e restauração

- Antes de alterações de configuração, faça backup e confirme o projeto correto. Backups gerenciados do Firestore são independentes da hospedagem e podem exigir plano/faturamento. O script `bash scripts/configurar-backup.sh ID_DO_PROJETO` apenas apresenta o plano de backup diário por 7 dias; após revisar custos e permissões, use `--aplicar` para criar se não houver agenda existente. Verifique a criação e o primeiro backup no Google Cloud Console. Nunca publique credenciais nem backups em GitHub.
- O backup do Firestore não inclui contas do Firebase Auth nem arquivos Cloudinary. Configure política própria de recuperação desses serviços; restrinja acesso aos dados e teste restauração em um projeto separado.
- Documentação oficial: https://firebase.google.com/docs/firestore/ttl ; https://cloud.google.com/firestore/docs/backups ; https://vercel.com/docs/vercel-firewall

## Testes

Execute `node --test tests/seguranca.test.cjs tests/carrinho.test.cjs tests/analytics.test.cjs tests/autorizacao-admin.test.cjs` e, com as dependências instaladas, `node --test tests/*.test.cjs` e `npm run build:vercel`. Teste integração com Firebase Emulator Suite, sem contas e dados reais; confira 403 sem sessão, rejeição de quantidade/preço alterados, 429 após atingir limites, auditoria da mutação e respostas do WhatsApp. Não dispare cargas de teste na produção.
