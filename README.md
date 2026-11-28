# Brasa Burger

Cardápio digital e painel administrativo. Catálogo, categorias, disponibilidade, imagens, personalizações e configurações do negócio.

## Tecnologias
React, TypeScript, Vinext, Cloudflare D1, R2 e Drizzle para migrações. Ícones SVG e CSS próprios.

## Administração
Acesse `/admin` com a conta autorizada. A variável de servidor `ADMIN_EMAIL_INICIAL` permite registrar a primeira identidade administrativa. Após o registro, a autorização usa o ID salvo no banco. Não existe cadastro público de administradores.

Em um banco novo, use “Importar demonstração” no painel ou cadastre categorias e produtos do zero.

## Desenvolvimento
Instale as dependências, gere as migrações com `npm run db:generate` quando alterar o schema e execute `npm run build`. Aplique as migrações locais pelo Wrangler antes de testar o banco local. O banco de produção é independente.

## Limites desta etapa
O cardápio continua privado até a liberação de acesso público. Configure o WhatsApp na aba Configurações antes de finalizar pedidos. O sistema prepara o pedido; a confirmação e o pagamento acontecem no WhatsApp. Pagamentos online, backups operacionais e limpeza de imagens órfãs ainda não foram implementados. Carrinho e favoritos persistem no mesmo navegador enquanto o armazenamento local estiver disponível.

## Testes
Execute `node tests/regras.test.cjs` para testar cálculos, limites, ingredientes e horários noturnos.

### Presença pública e páginas de apoio

- `/`: cardápio, agora com metadados renderizados no servidor.
- `/faq`: respostas sobre personalização, pedido, prazo e pagamento.
- `/localizacao`: endereço e links de mapa/rota, exibidos quando cadastrados.
- `/privacidade`: uso de dados, armazenamento local e preferências de métricas.
- `/obrigado`: pedido preparado para enviar no WhatsApp; não representa confirmação do restaurante.
- `/erro`: demonstração da página 404. Endereços inexistentes também usam a página personalizada.

Em **Admin → Configurações**, informe endereço, contato, prazos reais, imagem social e avaliações reais com fonte e autorização. Sem esses dados, o cardápio não inventa avaliações nem estimativas. A marcação `Restaurant` só é publicada quando há rua, cidade e UF. Não há estrelas ou notas agregadas fictícias nos dados estruturados.

O site continua com a audiência existente. **Permitir indexação** controla metadados, `robots.txt` e `sitemap.xml`; não libera acesso público nem substitui autorização. Ative apenas depois de revisar o conteúdo e abrir o acesso público na hospedagem. Admin, obrigado e erro usam `noindex`; o sitemap lista somente páginas públicas de conteúdo.

### Google Analytics 4

Informe o ID de medição `G-...` no admin. O script do Google carrega somente após consentimento para métricas; a recusa mantém o cardápio funcional. Preferências podem ser alteradas no rodapé ou na política. A escolha é local ao navegador e tem validade de 180 dias. Os eventos próprios são `page_view`, `add_to_cart`, `edit_cart`, `begin_checkout` e `whatsapp_click`; não usamos `purchase`, pois o pedido ainda depende de confirmação.

Na propriedade GA4, desative medição aprimorada de formulários, pesquisa interna e cliques externos para evitar coleta automática de dados do pedido. Os eventos enviados pelo código usam somente caminho de página sem query string e valores gerais. Admin e demonstração não carregam Analytics. Consulte a [documentação de consentimento do Google](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic).

O pedido preparado fica em `sessionStorage` por até 30 minutos, nesta aba, para o botão de envio no WhatsApp. O carrinho continua em `localStorage`. Falha no armazenamento de sessão oferece o envio direto; não apaga o carrinho. Os pedidos agora são gravados no D1 com estado inicial preparado. Administradores confirmam, acompanham e concluem o atendimento.

## Carrinho, atendimento e avaliações

- `/carrinho`: revisão completa, edição de adicionais com as 13 imagens e finalização. Carrinho e favoritos usam as mesmas chaves locais do cardápio.
- Admin: abas Pedidos e Avaliações. Confirme após receber a conversa no WhatsApp; abrir o WhatsApp não confirma o pedido automaticamente.
- Ao marcar Entregue, copie o link exclusivo de avaliação e envie na conversa. Não é necessário cadastro. O token fica no fragmento da URL e não é enviado em eventos de Analytics; a página de avaliação não carrega Analytics.
- Cada pedido concluído aceita uma avaliação, com autorização de publicação. Notas negativas não justificam ocultação. Moderação possui motivos e resposta pública.
- Pedidos concluídos ou cancelados permitem remover nome, endereço e observações, preservando valores e avaliação autorizada. Não há limpeza automática dos registros; atenda pedidos de remoção pelo admin.
- Migração aditiva `0003_massive_frank_castle.sql`: tabelas de pedidos e avaliações. Aplique depois de 0000–0002 ao D1 local no mesmo `.wrangler/state`.
- GSAP serve localmente, com animações discretas e respeito a `prefers-reduced-motion`. Não há outras bibliotecas de animação.

## Miniaturas e telas pequenas

As 13 ilustrações têm versões transparentes WebP de 96 e 192 pixels. O cliente usa `srcset` e escolhe a resolução conforme a tela; referências PNG antigas são traduzidas na renderização, sem mudar identificadores ou personalizações salvas. Imagens enviadas pelo admin continuam com suas URLs próprias. As primeiras miniaturas carregam imediatamente; as restantes são carregadas conforme a rolagem. A antecipação das quatro primeiras ocorre ao focar ou tocar um produto, sem bloquear a abertura, e respeita economia de dados.

Os PNG originais foram preservados. Para regenerar as versões, use `python scripts/otimizar-adicionais.py` em um ambiente com Pillow. Não há dependência adicional no aplicativo.

A personalização tem cabeçalho e ações separados da lista rolável, altura ajustada à janela visual e áreas de toque de 44 px. Layout: uma coluna até 600 px, duas até 1024 px e três acima disso; linhas de adicionais reorganizam os controles em telas muito estreitas.

## Disponibilidade dos adicionais

A aba Adicionais e escolhas lista as 13 ilustrações já presentes nos hambúrgueres. Disponibilizar/Indisponibilizar salva o estado global imediatamente no D1, em `configuracoes` (`disponibilidade-adicionais`), sem apagar configurações do negócio. Preço, quantidade incluída e limite continuam por produto em Personalizações.

O cliente vê os itens indisponíveis e não consegue aumentá-los. Carrinhos já salvos exigem remover esses adicionais para finalizar; o servidor verifica novamente a disponibilidade. Grupos de escolhas continuam com seus próprios controles e também respeitam a indisponibilidade global quando uma opção corresponde ao mesmo adicional.

## Cadastrar mais adicionais

Na aba Adicionais e escolhas, use Cadastrar adicional para informar nome, enviar PNG/WebP transparente, definir preço por unidade, limite e disponibilidade. A imagem é redimensionada no navegador para uma miniatura de 192 px antes do upload autenticado ao R2. Nome, preços, limites e estado ficam no D1 (`configuracoes`, registro `adicionais-cadastrados`).

Novos adicionais aparecem automaticamente nos hambúrgueres e combos. A lista permite editar os dados e alternar disponibilidade. Ajustes já salvos por produto preservam preço e limite; a biblioteca mantém nome, imagem e disponibilidade atualizados. Alterar preço na biblioteca atualiza os produtos que ainda usam o padrão. Até 100 adicionais próprios podem ser cadastrados. A exclusão de imagens órfãs continua fora do fluxo.

## Verificacoes locais

A partir da raiz, instale com npm ci. Use npm run build para compilar e node --test tests/*.test.cjs para rodar a suite. O comando npm run lint executa o ESLint.

