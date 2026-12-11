# Brasa Burger

Cardápio digital e painel administrativo. Catálogo, categorias, disponibilidade, imagens, personalizações e configurações do negócio.

## Executar e publicar

Use Node.js 24 e npm. Instale com `npm ci`, rode `npm run dev` para desenvolvimento e `npm run build:vercel` para compilar na Vercel. Rode a suíte com `node --test tests/*.test.cjs`.

O site usa Next.js, Cloud Firestore, Firebase Auth e Cloudinary. O Firestore é acessado pelo servidor. Os arquivos `firestore.rules` e `firestore.indexes.json` são próprios de um projeto Firebase dedicado ao Brasa Burger. Se o Firebase for compartilhado, incorpore os índices e revise as regras existentes antes de publicar as alterações.

### Configuração dos provedores

- Na Vercel, configure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` e `FIREBASE_WEB_API_KEY` para o Firebase.
- Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET` para as imagens.
- Defina `NEXT_PUBLIC_SITE_URL` com a origem pública final. Mantenha as chaves privadas nas configurações protegidas da hospedagem.
- Ative o provedor E-mail/Senha no Firebase Auth. Depois de verificar o e-mail da conta administrativa, conceda o papel com `node --env-file=.env.local scripts/autorizar-admin-firebase.mjs UID`. A opção **Importar demonstração** no painel inicializa um catálogo de portfólio.
- Para importar um catálogo existente, use uma cópia SQLite exportada do D1 e uma cópia local dos objetos do R2. Primeiro execute `node scripts/migrar-d1.mjs --banco CAMINHO.sqlite` para conferir as contagens. Depois execute `node --env-file=.env.local scripts/migrar-d1.mjs --banco CAMINHO.sqlite --imagens PASTA --aplicar`. O importador preserva os IDs, vínculos, chaves de pedido e links de avaliação. Cadastre as contas administrativas no Firebase separadamente.

O site prepara pedidos para o WhatsApp, onde o restaurante confirma e combina o pagamento. Carrinho e favoritos persistem no navegador. Backups operacionais e limpeza de imagens órfãs ainda precisam de configuração.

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

O pedido preparado fica em `sessionStorage` por até 30 minutos, nesta aba, para o botão de envio no WhatsApp. O carrinho continua em `localStorage`. Falha no armazenamento de sessão oferece o envio direto; não apaga o carrinho. Os pedidos agora são gravados no Firestore com estado inicial preparado. Administradores confirmam, acompanham e concluem o atendimento.

## Carrinho, atendimento e avaliações

- `/carrinho`: revisão completa, edição de adicionais com as 13 imagens e finalização. Carrinho e favoritos usam as mesmas chaves locais do cardápio.
- Admin: abas Pedidos e Avaliações. Confirme após receber a conversa no WhatsApp; abrir o WhatsApp não confirma o pedido automaticamente.
- Ao marcar Entregue, copie o link exclusivo de avaliação e envie na conversa. Não é necessário cadastro. O token fica no fragmento da URL e não é enviado em eventos de Analytics; a página de avaliação não carrega Analytics.
- Cada pedido concluído aceita uma avaliação, com autorização de publicação. Notas negativas não justificam ocultação. Moderação possui motivos e resposta pública.
- Pedidos concluídos ou cancelados permitem remover nome, endereço e observações, preservando valores e avaliação autorizada. Não há limpeza automática dos registros; atenda pedidos de remoção pelo admin.
- GSAP serve localmente, com animações discretas e respeito a `prefers-reduced-motion`. Não há outras bibliotecas de animação.

## Miniaturas e telas pequenas

As 13 ilustrações têm versões transparentes WebP de 96 e 192 pixels. O cliente usa `srcset` e escolhe a resolução conforme a tela; referências PNG antigas são traduzidas na renderização, sem mudar identificadores ou personalizações salvas. Imagens enviadas pelo admin continuam com suas URLs próprias. As primeiras miniaturas carregam imediatamente; as restantes são carregadas conforme a rolagem. A antecipação das quatro primeiras ocorre ao focar ou tocar um produto, sem bloquear a abertura, e respeita economia de dados.

Os PNG originais foram preservados. Para regenerar as versões, use `python scripts/otimizar-adicionais.py` em um ambiente com Pillow. Não há dependência adicional no aplicativo.

A personalização tem cabeçalho e ações separados da lista rolável, altura ajustada à janela visual e áreas de toque de 44 px. Layout: uma coluna até 600 px, duas até 1024 px e três acima disso; linhas de adicionais reorganizam os controles em telas muito estreitas.

## Disponibilidade dos adicionais

A aba Adicionais e escolhas lista as 13 ilustrações já presentes nos hambúrgueres. Disponibilizar/Indisponibilizar salva o estado global imediatamente no Firestore, sem apagar configurações do negócio. Preço, quantidade incluída e limite continuam por produto em Personalizações.

O cliente vê os itens indisponíveis e não consegue aumentá-los. Carrinhos já salvos exigem remover esses adicionais para finalizar; o servidor verifica novamente a disponibilidade. Grupos de escolhas continuam com seus próprios controles e também respeitam a indisponibilidade global quando uma opção corresponde ao mesmo adicional.

## Cadastrar mais adicionais

Na aba Adicionais e escolhas, use Cadastrar adicional para informar nome, enviar PNG/WebP transparente, definir preço por unidade, limite e disponibilidade. A imagem é redimensionada no navegador para uma miniatura de 192 px antes do upload autenticado ao Cloudinary. Nome, preços, limites e estado ficam no Firestore.

Novos adicionais aparecem automaticamente nos hambúrgueres e combos. A lista permite editar os dados e alternar disponibilidade. Ajustes já salvos por produto preservam preço e limite; a biblioteca mantém nome, imagem e disponibilidade atualizados. Alterar preço na biblioteca atualiza os produtos que ainda usam o padrão. Até 100 adicionais próprios podem ser cadastrados. A exclusão de imagens órfãs continua fora do fluxo.

## Verificacoes locais

A partir da raiz, instale com npm ci. Use npm run build para compilar e node --test tests/*.test.cjs para rodar a suite. O comando npm run lint executa o ESLint.


## Pagamento online em ambiente de teste

O Brasa Burger usa o Mercado Pago Checkout Pro via Orders API. O botão fica desativado por padrão e só aparece quando o ambiente é de teste e a configuração está completa. Use uma instância de teste com banco separado.

| Variável | Valor esperado |
| --- | --- |
| `MERCADO_PAGO_ATIVO` | `sim` para apresentar o checkout online nesse ambiente. |
| `MERCADO_PAGO_AMBIENTE` | `teste`. O módulo aceita apenas orders de teste. |
| `MERCADO_PAGO_ACCESS_TOKEN` | Access Token de teste da aplicação do restaurante. |
| `MERCADO_PAGO_SELLER_ID` | ID numérico da conta recebedora de teste. |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Segredo de assinatura das notificações de teste. |
| `NEXT_PUBLIC_SITE_URL` | Origem HTTPS pública dessa instância, sem caminho. |

Nas integrações do Mercado Pago, configure a URL de teste `/api/webhooks/mercado-pago` na origem acima e assine os eventos de Orders do Checkout Pro (`orders_v2`). O webhook deve estar acessível ao provedor. A tela **Admin → Configurações → Formas de pagamento → Configuração do pagamento online** informa se as variáveis estão presentes. A confirmação depende de uma consulta autenticada ao provedor.

O checkout reserva um pedido com o valor calculado no servidor e usa o ID do pedido como chave de idempotência da criação da order. O cliente acompanha o resultado na mesma aba. A confirmação manual fica restrita aos pedidos manuais. A consulta de cobranças existentes pode continuar com a oferta online desativada, desde que as credenciais continuem cadastradas.

Para homologar, teste aprovação, resultado pendente, recusa, reenvio de webhook e devolução no ambiente do provedor. A troca de método em uma cobrança existente e a solicitação de estorno pelo painel ficam fora desta etapa. O painel registra a situação observada e orienta a conferir devoluções no provedor.
