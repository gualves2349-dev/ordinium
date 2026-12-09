# Ordinium 90.69 RC: o que mudou e como aplicar

Versão preparada a partir da 90.68 RC. Nada foi publicado: o deploy é feito por você, seguindo os passos abaixo.

## O que mudou

### Correções críticas
1. **Combos de 3 serviços em unidades em período de teste.** As regras consultavam mais de 10 documentos numa gravação, e o Firestore recusava o agendamento. O problema foi reproduzido no emulador. Agora o catálogo público (`publicCatalogs/{unidade}`) leva um campo `index` com preço, duração e vínculos dos serviços, e as regras validam tudo numa única leitura. Preço adulterado e duração encurtada continuam bloqueados, e há testes para os dois casos. Catálogos antigos, ainda sem `index`, continuam funcionando pelo caminho anterior até o gestor salvar ou publicar algo.
2. **Leituras no plano Spark (50 mil por dia).** Antes, o painel do gestor escutava *todos* os agendamentos já feitos, e cada abertura ou troca de data da agenda baixava a coleção inteira de novo. Agora:
   - gestor, funcionário e KDS escutam só a janela operacional, do dia 1º do mês anterior em diante;
   - a agenda consulta só o período exibido (dia, semana ou mês);
   - o histórico antigo é lido **uma vez por sessão** e só quando é preciso (tela Clientes/CRM, avaliações, relatórios de períodos antigos ou o botão "Incluir histórico completo" em Retenção e retorno de clientes);
   - a busca do CRM espera você parar de digitar e não relê o banco a cada tecla. A contagem de clientes fica em cache por 10 minutos.
   - O número de "Agendamentos" no painel mostra `*` enquanto só a janela estiver carregada. Passe o mouse para ver a explicação.

### Correção 90.69.3 (regras)
- Agendamentos com 2–3 serviços em escalas **com intervalo (almoço)** estouravam o limite de 1.000 expressões das regras e apareciam como "Solicitação bloqueada". As regras foram otimizadas (horários comparados como texto HH:mm, uma única consulta ao índice do catálogo). Novos testes em `security-tests/intervalo-9069.test.mjs` cobrem combos, intervalo e agenda quase cheia (47 reservas).
- Unidades cujo catálogo ainda não foi republicado (sem `index`) podem, em agendas quase lotadas, bater no mesmo limite — isso já acontecia na 90.68. Publique a agenda pública em cada unidade.

### Melhorias importantes
3. **Catálogo abaixo de 1 MB.** Se as fotos dos profissionais estourarem o limite do documento, as maiores ficam fora da página pública, e o gestor recebe um aviso em vez de um erro.
4. **"Manter conectado neste aparelho"** na tela de login, ligado por padrão. Desmarcado, volta ao comportamento anterior (a sessão vale só para a aba), o que é indicado para computadores compartilhados.
5. **Pedidos pendentes**: os que já passaram do horário aparecem marcados ("Horário já passou"), e os que esperam há mais de 2 horas mostram há quanto tempo.
6. **Versão única 90.69 RC** em todas as telas, inclusive na de agendamento rápido.

### Novidades de UX
7. **Reagendamento pelo cliente com login**: o botão "Reagendar" em Meus agendamentos já abre o profissional e os serviços preenchidos. Quando o novo pedido é enviado, o horário antigo é cancelado automaticamente com o motivo "Reagendado pelo cliente para…". Se o cancelamento falhar, o cliente é avisado para cancelar manualmente.
8. **Adicionar à agenda do celular (.ics)**, com alerta 2 horas antes. Fica em Meus agendamentos e na confirmação do agendamento rápido, e funciona no iPhone e no Android.
9. **Lembrete por WhatsApp** com um toque, na agenda do gestor e na lista do barbeiro. A mensagem já vem pronta: "Olá, João! Passando para lembrar do seu horário amanhã às 10:00 com…".

## Arquivos alterados
- `firestore.rules` e `firestore.reset-spark-dev.rules`: índice do catálogo e versão 90.69 no diagnóstico.
- `firestore.indexes.json` (**novo**): índice composto `bookingRequests (professional, date)`, necessário para a janela do barbeiro.
- `firebase.json` e `firebase.reset-dev.json`: apontam para o arquivo de índices.
- `Publicar-DEV.ps1`: publica `firestore:rules,firestore:indexes` quando chamado com regras.
- `public/app.js`, `public/rapido/quick.js`, `public/index.html`, `public/style.css`, `public/hom-status.js`, `public/rapido/index.html` e `public/dev-monitor.js`.
- `security-tests/combo-9069.test.mjs` (**novo**): 26 testes, entre combos de 1 a 3 serviços com unidade paga, em teste e com catálogo antigo, adulteração e consultas por janela.
- `Testar-Onboarding-90.66.mjs`: o verificador agora espera o banner 90.69.

## Como aplicar em D:\ordinium

1. **Faça backup** da pasta atual (por exemplo, rode `Backup-Codigo-DEV.bat` ou copie `D:\ordinium` para `D:\ordinium-90.68-backup`).
2. Extraia o zip e copie o conteúdo da pasta `ordinium` por cima de `D:\ordinium`, aceitando substituir os arquivos. O zip não traz `node_modules`, logs, `.local-runtime` nem `.firebase`, então os seus continuam no lugar.
3. No PowerShell, dentro de `D:\ordinium`, rode os testes locais:
   ```powershell
   node security-tests/preflight.mjs
   Get-ChildItem Testar-*.mjs | ForEach-Object { node $_.FullName }
   firebase emulators:exec --only firestore --project demo-ordinium "npm --prefix security-tests test"
   ```
   Resultado esperado: 99 testes, 99 aprovados.
4. **Publique na ordem abaixo** (o índice leva alguns minutos para ficar pronto):
   ```powershell
   firebase deploy --only firestore:indexes --project ordinium-7e14f
   firebase deploy --only firestore:rules --project ordinium-7e14f
   firebase deploy --only hosting --project ordinium-7e14f
   ```
   Se preferir o script, o `Publicar-DEV.ps1` com a opção de regras já inclui os índices.
   Confira no Console do Firebase (Firestore > Índices) se o índice `bookingRequests: professional, date` está **Ativado** antes de usar o painel do barbeiro. Até lá, a lista do barbeiro pode mostrar erro de índice.
5. Depois do deploy, entre como gestor e clique em **Publicar / atualizar agenda pública** uma vez em cada unidade. Isso grava o `index` no catálogo e ativa a validação rápida dos combos.

## Antes do piloto com clientes reais (só você pode fazer): App Check
Não é preciso fazer isso agora, no DEV sem clientes. O App Check é gratuito: o reCAPTCHA cobra só acima de 10 mil verificações por mês, e um projeto Spark sem cartão cadastrado não pode ser cobrado. Ativar o "Enforce" cedo demais pode bloquear seus próprios testes (localhost, emulador), então faça isso só quando for liberar para a barbearia.

O agendamento rápido é anônimo. Hoje, quem abrir sessões novas pode burlar o limite de 30 segundos e encher a agenda de pedidos falsos. A proteção eficaz no plano Spark é **exigir o App Check** no Firestore:
1. Console do Firebase > App Check > Apps: confirme que o app web está registrado com reCAPTCHA Enterprise (a chave já está no `firebase-config.js`).
2. Em App Check > APIs > Cloud Firestore, veja as métricas por 1 ou 2 dias. A maioria das requisições deve aparecer como "verificadas".
3. Clique em **Aplicar (Enforce)**. A partir daí, scripts fora do seu site deixam de acessar o banco.
4. Em Google Cloud > APIs e serviços > Credenciais, restrinja a API key aos domínios do seu Hosting.

## Limitações conhecidas (honestas)
- As mudanças de interface (reagendar, .ics, WhatsApp, lembrar acesso, janela de leituras) foram verificadas por sintaxe, pelos 9 verificadores estáticos e pela lógica isolada. **Não foram testadas num navegador contra o Firebase real.** Faça um teste no DEV com cada perfil antes de liberar para a barbearia piloto.
- O relatório do barbeiro (área do funcionário) agora cobre a janela operacional. Períodos anteriores ao mês passado não aparecem lá. O gestor continua vendo o histórico completo.
- O reagendamento é "novo pedido + cancelamento do antigo", em duas etapas. Se o novo horário for recusado pelo estabelecimento, o antigo já terá sido liberado.
- O agendamento rápido (anônimo) não tem reagendamento; o cliente rápido pede pelo WhatsApp.
- `functions-reset-dev/` depende de Cloud Functions, que **não existem no plano Spark**. A pasta foi mantida, mas só funciona no plano Blaze.
- Login por SMS (telefone) não está disponível no Spark. As regras ainda aceitam o provedor `phone`, mas o app não o utiliza.
- `app.js` continua num arquivo único de cerca de 260 KB. A modularização é recomendada numa etapa própria.
