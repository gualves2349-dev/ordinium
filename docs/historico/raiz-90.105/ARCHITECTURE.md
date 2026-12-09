# Arquitetura atual observada

Este documento descreve os arquivos locais; não confirma infraestrutura remota.

## Estrutura

- `public/index.html` e `public/app.js`: aplicação principal, interfaces de gestor, funcionário e cliente, roteadas por parâmetros.
- `public/rapido/`: fluxo de agendamento rápido, jornada, fidelidade, identidade e pesquisa.
- `public/admin/`, `public/gestor/`, `public/barbeiro/`, `public/cliente/`: páginas de entrada/rotas.
- `public/*.js`, `public/*.css`: módulos de Live/KDS, ordenação, telefone, jornada, fidelidade, push, atualização, monitoramento e estilos.
- `firestore.rules`: regras do banco.
- `security-tests/`: testes `@firebase/rules-unit-testing` executados contra emulador local.
- Scripts PowerShell/BAT na raiz: preflight/publicação, backup, verificação de backup e monitoramento.

## Serviços e dependências

O cliente importa Firebase JS SDK 11.10.0 por CDN. A configuração local aponta a Firebase Authentication, Cloud Firestore, Hosting e inicialização de App Check. O service worker contém configuração Firebase para o mesmo projeto local. Push depende de VAPID e infraestrutura de envio separada, conforme `LEIA-ME-ORDINIUM.md`. `firebase.json` configura Hosting e regras Firestore; não há diretório ou configuração de Cloud Functions identificado.

## Ambientes

`.firebaserc`, `public/firebase-config.js` e `public/sw.js` apontam para `ordinium-7e14f` (DEV). A suíte aponta para o emulador local `demo-ordinium`. Não há configuração local independente de HOM ou PROD. O estado real dos projetos e deployments remotos não foi consultado.

## Fluxos de dados observados

Os dados comerciais estão organizados principalmente em documentos/subcoleções de `establishments/{org}`: profissionais, serviços, escalas, reservas, locks, fidelidade, recompensas, avaliações, auditoria e comissões. Regras validam acesso por proprietário, profissional vinculado ou UID do cliente. Catálogos publicados usam `publicCatalogs/{org}`. Administração da plataforma usa coleções como `platformAdmins`, `platformSubscriptions` e `managerAccounts`.

## Limitações arquiteturais conhecidas

O cliente concentra grande parte da lógica em `public/app.js`; o fluxo rápido implementa parte da experiência separadamente. Isso aumenta o custo de revisão e o risco de divergência entre interfaces. A validação em cliente é complementada por regras Firestore, mas não foi observada API de servidor própria neste checkout.

## Atualização 90.69 — reserva e limitações

A criação de booking agora inclui `duration` (soma das durações dos serviços selecionados). As regras conferem o valor contra os serviços e o reutilizam na checagem da escala e no intervalo de `bookingLocks`; o valor enviado pelo cliente não é confiado sozinho. Os dois clientes de agendamento escrevem o campo.

A fonte de versão visível fica em `public/release.js`, importada pelo app, monitor e service worker. O worker continua sem cache de conteúdo autenticado. O guard de carga fictícia compara projectId e hostname em cada ação do cliente; as regras comuns de proprietário não distinguem ambiente. Garantia de servidor por ambiente requer arquitetura/configuração não observada neste checkout.

A autorização da reserva depende de booking, quick limit e lock na mesma operação atômica. A avaliação das regras segue ultrapassando 1.000 expressões em casos negativos e concorrentes. O diagnóstico isolado reduziu timeouts no emulador, mas não mediu produção. Reordenação/migração de lock legado continua sem autorização estreita demonstrada; não ampliar regras de escrita por conveniência.
## Fase B — decisão e PoC

A proposta de evolução híbrida e suas consequências estão registradas em [ADR-0001](ADR-0001-arquitetura-hibrida.md). A branch `exp/90.69-architectural-poc` foi criada sobre `b508587`; `main`, `baseline-90.68-rc` e o commit `b508587` foram preservados. A PoC de `experiments/booking-service-poc/` testa lógica de servidor sobre repositório em memória e não altera o fluxo corrente.

O checkout não contém `firebase-admin` nem `firebase-functions`, e não há configuração local de Cloud Functions. Sem instalação/rede, uma callable Functions real ligada ao Firestore Emulator não é executável nesta fase. O teste em memória prova regras de domínio/atomicidade do fake repository, não transação distribuída, claims reais nem capacidade.
Para mapeamento teste→regra, contagem de erros e conclusão QA pós-Fase B, consulte `ADR-0001-arquitetura-hibrida.md` e a seção Fase B em `QA.md`. A guarda de `start` zerou os erros `matches`; os erros nulos foram eliminados por `existsAfter`, mas os tetos de expressão de lock/reserva persistem.