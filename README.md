# Brasa Burger — laboratório de segurança

**Esta é uma cópia de testes da versão comercial, não a produção.** Use apenas no computador local. Por design ela não se conecta ao Firebase, ao Cloudinary ou ao WhatsApp reais. Não use dados, senhas, e-mails ou credenciais reais. O projeto original permanece na branch `migracao-vercel`.

O Firebase Auth e o Firestore são executados no Emulator Suite com o identificador fictício `demo-brasa-lab`; as mesmas regras e verificações do backend comercial são exercitadas. O adaptador de imagens usa arquivos locais e o envio pelo WhatsApp é simulado. A Vercel é bloqueada nesta branch, inclusive no build. O Analytics é desligado para evitar rastreamento.

## Iniciar no Windows

1. Instale Node.js 24 (LTS) e Java JDK 21 ou superior. É necessário ter internet para a primeira instalação de dependências, Firebase CLI e emuladores.
2. Baixe esta branch como ZIP e extraia em uma pasta nova, ou clone:

```powershell
git clone --branch laboratorio-seguranca --single-branch https://github.com/lukaszwx/Brasa-Burguer.git brasa-lab
cd brasa-lab
npm ci
npm run laboratorio
```

Se baixou o ZIP, abra o terminal na pasta extraída e execute somente `npm ci` e `npm run laboratorio`. **Não copie `.env` da produção nem configure credenciais.** O comando usa automaticamente os emuladores, cria contas fictícias e carrega seis produtos de demonstração. Não é necessário criar um projeto Firebase real ou autenticar-se na Vercel.

A primeira execução pode levar alguns minutos. Aguarde a mensagem de que o Next.js está pronto e acesse:

- Cardápio local: http://127.0.0.1:3001
- Painel: http://127.0.0.1:3001/admin
- Console de emuladores: http://127.0.0.1:4000 (dados fictícios, apenas local)

| Conta fictícia | E-mail | Senha descartável |
| --- | --- | --- |
| Administrador | admin@brasa-lab.test | BrasaLab!2026 |
| Cliente sem permissão administrativa | cliente@brasa-lab.test | BrasaLab!2026 |

Use a segunda conta para testar a recusa de privilégios. As senhas acima são exemplos locais, não credenciais de produção. Não reutilize em serviços reais.

### Modo próximo do ambiente publicado

`npm run laboratorio:producao` executa os emuladores, semeia os mesmos dados e roda `next build` / `next start` no localhost, com os cabeçalhos/CSP aplicados. O modo de desenvolvimento é útil para aprender e corrigir, mas sua CSP difere do modo publicado. Use o modo de produção local para validar as defesas do navegador.

Os ajustes específicos do laboratório (emuladores, arquivos locais, cookie separado, simulação de WhatsApp, dados fictícios, permissões e bloqueio de deploy) não devem ser mesclados na aplicação comercial. O armazenamento do Firebase é reiniciado ao encerrar os emuladores; as imagens ficam em `.brasa-lab/imagens` na pasta local. Para limpar as imagens, desligue o ambiente e remova somente essa pasta descartável, se desejar. Pare o ambiente com Ctrl+C no terminal.

## Primeira atividade de auditoria

1. Abra o cardápio e monte um pedido de teste.
2. Acesse o painel com a conta de cliente e confirme que não recebe permissão administrativa.
3. Entre com a conta administrativa e confira o pedido fictício e a auditoria.
4. Revise as requisições no DevTools e os registros no emulador. Use apenas localhost.
5. Execute `node --test tests/laboratorio.test.cjs tests/seguranca.test.cjs tests/autorizacao-admin.test.cjs` e, com as dependências instaladas, `node --test tests/*.test.cjs`.

A simulação de entrega pelo WhatsApp exibe a mensagem como texto simples em `/laboratorio/whatsapp`, sem enviar mensagem. Não use serviços reais para disparar pagamentos, e-mails ou mensagens. O laboratório mantém o controle de rate limiting, mas, sem o cabeçalho de IP confiável da Vercel, todas as chamadas locais compartilham a origem de teste por operação. As proteções da infraestrutura real (TLS, WAF, IAM e configurações efetivamente ativas na Vercel/Firebase) exigem verificações separadas, sem testes agressivos sobre produção.

Mais detalhes gerais de segurança comercial estão em `SECURITY.md` e na branch de produção, que é a versão que precisa ser mantida.
