# Abrir o Brasa Burger no VS Code

## Requisitos

- Node.js 22.13 ou superior
- Corepack e pnpm 11.25
- Visual Studio Code

## Instalação e execução

1. Extraia o ZIP e abra a pasta do projeto no VS Code.
2. Copie `.env.example` para `.env.local`. No PowerShell: `Copy-Item .env.example .env.local`.
3. Se for configurar o primeiro administrador, preencha `ADMIN_EMAIL_INICIAL` com o e-mail autorizado. Não compartilhe o arquivo `.env.local`.
4. No terminal, instale as dependências: `corepack pnpm install --frozen-lockfile`.
5. Inicie o ambiente local: `corepack pnpm dev`.

O terminal exibirá o endereço local. O cardápio abre na raiz do site e o painel fica em `/admin`. O painel não oferece cadastro público de administradores.

## Verificações

- Compilar: `corepack pnpm build`
- Rodar os testes: `node --test tests/*.test.cjs`
- Gerar migrações após mudanças no esquema: `corepack pnpm db:generate`

O projeto usa o ambiente local do Wrangler para simular os recursos Cloudflare. O banco de desenvolvimento é separado do banco publicado. As migrações SQL estão na pasta `drizzle/`; aplique-as ao banco local antes de testar operações que dependem de dados. Nunca execute comandos de migração contra produção sem revisar o destino.

## Pastas principais

- `app/`: páginas, componentes e rotas da API.
- `app/admin/`: telas administrativas de catálogo, pedidos, avaliações e adicionais.
- `lib/`: regras de negócio, catálogo, autorização e validações.
- `db/` e `drizzle/`: esquema e migrações do banco D1.
- `public/cardapio/`: interface pública, estilos, scripts e imagens do cardápio.
- `tests/`: testes automatizados das regras e fluxos do sistema.
- `scripts/`: comandos de desenvolvimento, instalação e otimização de imagens.
- `.openai/hosting.json`: configuração local opcional dos bindings D1 e R2; não é necessária para builds remotos.

## Integrações

O projeto foi preparado para Cloudflare D1 (banco), R2 (imagens) e autenticação do ambiente Sites. WhatsApp, endereço, horários e demais dados comerciais são configurados no painel. Não há chave privada no `.env.example`; segredos de produção devem permanecer nas variáveis protegidas do provedor de hospedagem.
