# Histórico de versões e evidências

- **Errata 90.100:** a retomada 90.95–90.99 estava bloqueada naquele momento, mas não por ausência de um binário Auth: o Auth Emulator é iniciado pelo Firebase CLI. Reexecução atual: integração 21/21 em 2/8/16/24/32; 38 blocos de abort/lock timeout permanecem no checker. A reprovação de integração definitiva permanece. Relatório em `security-tests/90.100-engineering-recovery.md`.
- Retomada 90.95–90.99: backup verificado; migração opt-in local da criação autenticada para `createBooking`; chave idempotente mantida em retries dos fluxos autenticado e Cliente Rápido; prêmio Quick usa ID do backend; teste isolado de domínio em 2/8/16/24/32/64/128; parâmetro de carga agora aceita 24. Preflight/domínio 17/17/gateway 10/10/App Check 3/3/checker 2/2/grafo Functions e Rules híbridas 4/4 passaram. Legado: 37/58 e 21 falhas de avaliação; integração não executada naquela retomada. Sem commits devido à restrição de escrita observada em `.git`; detalhes em `security-tests/90.95-99-migration-progress.md`.

- Investigação 90.91–90.94: checker agora distingue blocos reais de timeout de repetições de stack; runner aceita stress explícito 2/8/16/32/64/128 com validação. Preview local corrige navegação `/rapido/`. Híbridas 4/4, integração 19/19 em 2/8/16; Rules legadas continuam 37/58 com 21 falhas estritas. Stress 32 falhou com `deadline-exceeded`/worker indisponível; 64/128 não executados. Quick callable foi verificado manualmente no Chrome e Firestore Emulator. Recomendação continua reprovada; detalhes em `security-tests/90.91-94-structural-resolution.md`.

- 90.90 RC consolidou o ciclo estrutural: corrigiu a fronteira do pacote Functions em 90.89 e registrou evidências, riscos e rollback. Integração definitiva reprovada por Rules legadas/lock timeout e E2E incompleto; nenhuma publicação.

## 2026-12-08 — auditoria 90.82–90.90 RC em andamento

- 90.82 mapeou 21/58 negativas legadas sem causa autorizativa comprovada em `security-tests/90.82-rules-diagnostic.md`.
- 90.83 descartou uma refatoração de helpers das Rules: a suíte caiu de 37/58 para 36/58; ocorrências de limite de expressão e avaliação subiram de 58/318 para 61/322. `firestore.rules` voltou ao estado do commit anterior.
- 90.84 repetiu integração local 19/19 com criação concorrente 2/8/16, disputas de reagendamento, cancelamento e falha intermediária; a suite funcional passou, mas o checker manteve 4 correspondências de abort/timeout. Evidência em `security-tests/90.84-concurrency-resilience.md`.
- 90.85 documentou o hardening server-side e os riscos residuais: App Check ausente, abuso de múltiplas sessões anônimas e ausência de quota agregada; o seed permanece fora do grafo production. Nenhuma flag ou configuração remota foi alterada.
- 90.86 adicionou preview offline limitado a loopback/CSP, servindo SDK local. Em 90.87 o login de gestor renderizou no Chrome; Quick não navegou porque o helper detectou entrada do usuário repetidamente. Sem login/agendamento pela UI; visual móvel segue sem prova.
- 90.88 registrou breakpoints e 15 call sites estáticos de snapshot. Foi identificado que quatro listeners de fidelidade do Quick iniciam antes do primeiro booking, enquanto painel está oculto; é oportunidade de otimização, sem mudança de código por falta de E2E.
- 90.89 moveu domínio para dentro do pacote Functions e endureceu o verificador de imports/arquivos excluídos. Dry-run confirmou serviço presente e seed/testes ausentes; domínio 16/16 e integração 19/19 após a mudança. O checker de lock timeout permanece reprovado.
- A validação local atual confirmou Rules híbridas 4/4 com log checker limpo; integração 19/19 com checker reprovado por quatro mensagens textuais de lock timeout. App Check permaneceu ausente em 82/82 chamadas.
- Métricas da integração atual: p50/p95/p99 128,20/482,02/3.748,38 ms; 148 writes; 2 retries; 8,125 leituras por sucesso; IDs únicos e sem campos pessoais observados.
- Preflight, domínio 16/16, gateway 9/9, App Check policy 3/3 e verificação do grafo implantável passaram. E2E visual e auditoria npm com advisories remotos permanecem pendentes.

## 2026-12-08 — retomada 90.75–90.81 RC

- Reproduzidas as verificações: preflight/estáticos, domínio 16/16, gateway 9/9, App Check policy 3/3, grafo de Functions e Rules híbridas 4/4 com checker limpo.
- Rules legadas executaram 58 casos: 37 passaram, 21 falharam em asserções estritas; checker marcou 58 limites de expressão, 318 avaliações e 110 abortos/timeouts textuais. Rules não foram alteradas.
- Integração Auth/Functions/Firestore concluiu 19/19 com 82 eventos e quatro mensagens de timeout de lock; p50/p95/p99 107/531/3.730 ms. App Check ausente em 82/82.
- `npm audit` segue pendente por indisponibilidade de rede; E2E visual não executado. Recomendação: reprovar integração definitiva até tratar Rules e evidenciar concorrência/browser.
- 90.80 não executou browser E2E: Playwright/Puppeteer e navegador não foram encontrados localmente; não houve download. 90.81 registra matriz atualizada de riscos e mantém a recomendação de reprovação.
- Uma tentativa de reduzir avaliações nas Rules legadas foi revertida após manter 21 falhas e piorar a contagem textual de erros de avaliação de 318 para 376.

## 2026-12-07 — ciclo 90.75–90.76 (em andamento)

- `security-tests/security.test.mjs`: negativas agora exigem código Firestore `permission-denied` e rejeitam expressamente erros de avaliação, expressão e timeout. Reexecução 58 casos: 36 passaram, 22 revelaram recusas não comprovadas; checker continua reprovado. Nenhuma alteração final de Rules foi mantida.
- `public/booking-gateway.js`: adicionado gateway com adaptador callable e adaptador legado, modo obrigatório, normalização segura de erros e chave de idempotência via Web Crypto.
- `security-tests/booking-gateway.test.mjs`: 9/9 aprovados, incluindo seleção de emuladores apenas com flag e host loopback.
- 90.77 parcial: `app.js` envia transições KDS/gestor/funcionário/cliente ao callable quando `ordiniumEmulator=demo&bookingGateway=callable` é usado em loopback. Auth, Firestore e Functions são inicializados para o projeto demo e portas locais; App Check não é inicializado no perfil local. A tag de cache do entrypoint principal mudou para 9077, sem mudar a versão comercial.
- O modo callable não tem E2E visual, teste automatizado no navegador, migração de reagendamento nem auditoria de todos os perfis; permanece opt-in local e não habilita tráfego remoto.
- Reintegração Auth/Functions/Firestore Emulator: 19/19 passaram e cobriram o adaptador Web SDK em sessão anônima. Checker registrou quatro ocorrências textuais de timeout de lock; 82 eventos tiveram p50/p95/p99 de 110/314/3.107 ms, 142 escritas e 1 retry. App Check faltou em 82/82 como esperado no emulador sem enforcement.
- 90.79 parcial: cliente rápido usa callable local para criar booking com chave Web Crypto; erros de rede/servidor não acionam batch legacy. Os sete listeners Firebase (disponibilidade, fidelidade e histórico) mantêm unsubscribe, são desmontados em `pagehide` e reanexados ao retornar por BFCache. A validação foi estática e de integração do adapter, sem navegador.
- 90.78 parcial: policy testada para options Functions `enforceAppCheck` e `consumeAppCheckToken`; 3/3 testes. Consumo sem enforcement lança erro. Valores de emulador permanecem false; attestation real e proteção de abuso por múltiplas sessões não foram demonstradas.

Este histórico consolida apenas identificadores e afirmações presentes nos arquivos locais. Notas históricas descrevem intenção e não comprovam funcionamento.

## Retomada técnica — runner local e reprodução 90.74 (2026-12-07)

- Isolado o Firebase CLI 15.37.0 da configuração pessoal usando `XDG_CONFIG_HOME` process-only, e o cache de binários via `FIREBASE_EMULATORS_PATH` no workspace. O JAR Firestore 1.22.0 teve SHA-256 conferido; nenhum binário foi baixado.
- Adicionados configs de Rules legadas e híbridas em loopback, mais runner PowerShell com projeto demo fixo, `--non-interactive`, retenção dos logs por suíte, Rules log checker e análise das callables. `.local-runtime/` não entra no Git.
- Reproduzidos: preflight/estáticos/domínio 16/16; Rules legadas 58/58 TAP porém checker reprovado; híbridas 4/4 checker limpo; integração 19/19, checker sinaliza duas transações com lock timeout (quatro ocorrências textuais).
- Métricas de integração: 82 eventos, 48/34 sucesso/rejeição esperada; p50/p95/p99 101/555/3.659 ms; 8,125 leituras/sucesso, 148 gravações, 2 retries; App Check ausente em todas as chamadas observadas.
- `npm audit` não completou por rede desabilitada. Nenhuma consulta Firebase remota, deploy, push, merge ou billing ocorreu. Estas mudanças são de infraestrutura de testes e documentação, sem alterações de produto.

## 90.70–90.71 — Consolidação local RC (2026-12-07)

- Rules híbridas tornam updates de reservas callable-only e testam batches negados sem escrita parcial. Checker agora falha em avaliações inválidas, expressão acima do teto, abortos e workers Functions quebrados.
- Inserções novas na regra legada exigem lock ordenado; a suíte legada ainda apresenta limites de expressão, avaliações inválidas e timeouts, portanto segue reprovada.
- Idempotência usa hash canônico dos campos e testa reutilização com payload alterado. IDs externos têm formato/limite explícitos.
- Callable `transitionBooking` valida o papel no servidor e grava transições KDS, locks, fidelidade, comissão e auditoria transacionalmente.
- Callables de reagendamento aplicam autorização por unidade, idempotência por payload, validação de catálogo/escala e atualização atômica de reserva, locks e auditoria; cancelamento valida IDs.
- Seed foi movido para entrypoint local DEV separado. Verificação do grafo production passou; não houve deploy.
- Integração emulada: 17/17; carga Firestore concorrente 2/8/16 com um vencedor por slot. Logs emitiram correlação, latência, contadores e sem PII; App Check permaneceu ausente.

## 90.72 — Integridade, concorrência e resiliência

- Testes de retry concorrente de reagendamento/cancelamento e duas reservas movidas ao mesmo slot verificam estado final de locks e auditoria sem gravação parcial.
- Stress de criação passa em 2/8/16; 32 reprovou por contenção do Functions Emulator (93 falhas de worker, 31 `deadline-exceeded`). Níveis 64/128 não foram executados.

## 90.73 — Observabilidade, performance e custos

- Logs de callables passaram a emitir falhas como JSON estruturado sem stack traces; o analisador distingue respostas aceitas das recusas esperadas e calcula latência, contadores, correlação e campos pessoais.
- ADR-0001 atualiza estimativa para seis tamanhos de unidade, três cenários de consumo, fontes oficiais e pico de abuso; sem ativar billing.
- Revisão estática apontou quatro listeners no `watchLoyalty()` do fluxo rápido sem disposer explícito; sem alteração UI nesta fase.

## 90.74 RC — auditoria e decisão local

- Regressão final: domínio 16/16, híbridas 4/4, integração 19/19 em 2/8/16, preflight/estáticos e auditoria de dependências sem vulnerabilidades.
- Legadas 58/58 TAP, mas verificador registra 29 estouros de expressão, 171 erros de avaliação e 46 timeouts; 32 concorrentes expõe 93 falhas de worker e 31 deadlines. RC fica reprovada para integração.
- Plano de integração/rollback e matriz de risco residual registrados no ADR-0001 e QA. Nenhuma publicação, merge, push, deploy ou alteração remota.

## 90.68 RC — DEV (2026-12-04 nos timestamps locais)

- `LEIA-ME-90.68-DEV.txt` descreve consolidação de melhorias atribuídas a HOM 90.53–90.68, com base no pacote DEV 90.48.
- Itens declarados: onboarding, ativação comercial, escalas, ordenação, KDS, identidade por e-mail, jornada, pesquisas, mensalidade de referência R$ 89,90, carga fictícia e menu Carga.
- Pendências declaradas: funil completo de conversão, fusão de contas e recuperação de sessão anônima perdida; validação de e-mail e navegador ainda exige homologação.
- A tela principal exibe 90.68 RC; a tela rápida ainda exibe 90.63 RC. A tag de versão é inconsistente.
- O pacote exclui configurações Firebase, service worker, push, dados e credenciais HOM; não inclui banco.
- Fase 02 (2026-12-07): backup local de 73 arquivos criado e restaurado em diretório temporário com SHA-256 válido; preflight, seis verificadores estáticos e 57 testes no emulador passaram. O emulador também registrou limite de 1.000 expressões e timeouts de transação; esses avisos impedem considerar os fluxos de reserva/concorrência validados.

## Histórico anterior documentado

- 90.48, 90.43 e 90.39 têm notas próprias com limites, recomendações de segurança, emulador, backup e rollback.
- `AUDITORIA-57.md`, `SEGURANCA-9022.md` e `SEGURANCA-9028.md` contêm achados e roteiros históricos. Verifique cada achado no código atual antes de tratá-lo como pendência vigente.
- Não há histórico Git anterior neste diretório nem `CHANGELOG.md` antes desta consolidação.

## 90.69 RC — trabalho local em validação (2026-12-07)

- Centralizado o marcador visível em `public/release.js`; páginas principal e rápida, health ping, monitor e service worker identificam 90.69.
- Reserva passou a persistir a duração total validada pelas regras; a duração validada é reutilizada para checar escala e intervalo. Removida checagem duplicada de profissional.
- Regras de escala exigem os campos completos antes das expressões de formato. Quatro checks de tipo foram revertidos porque fizeram o cenário válido de sete dias atingir o teto de expressões.
- Guard de projeto/hostname revalidado no clique e em cada gravação da carga fictícia; isso não é bloqueio server-side de PROD.
- Testes negativos de conflito e preço verificam ausência de escrita parcial; adicionado verificador de logs do emulador.
- **Não é release aprovado:** conflitos, preço e concorrência ainda atingem o teto de 1.000 expressões; cenários simultâneos geram timeouts no emulador. Ver `QA.md` e `PROJECT_STATUS.md`.
## Fase B — proposta híbrida e PoC isolada (2026-12-07)

- Branch experimental criada sobre `b508587`; sem integração na `main`.
- ADR compara Rules exclusivas, Cloud Functions híbrida e backend dedicado; recomenda avaliar Functions incrementalmente, mantendo KDS/schema e CRUDs simples.
- PoC de domínio usa Node.js nativo e repositório em memória; 13/13 testes. Não equivale a callable Function/Admin SDK nem comprova concorrência distribuída.
- Investigação Rules zerou erros de avaliação nulos e as 3 mensagens `matches` com guards de existência pós-transaction e tipo de `start`, sem falha na escala semanal válida. Limite de expressões e timeouts continuam pendentes.
- Cenários de custo são contagens e fórmulas com tarifas não verificadas; nenhum preço ou billing foi ativado.

## Fase C — backend experimental Firebase local (2026-12-07)

- Adicionados SDKs `firebase-admin@14.5.1` e `firebase-functions@7.4.0`, `functions/package-lock.json`, runtime Node >=22 e configuração independente `firebase.phase-c.json` para emuladores no loopback e projeto demo.
- Criadas callables experimentais create/cancel com Auth Admin, repositório Firestore Admin, transações, validação de domínio e idempotência; gate seed exclusivamente emulado grava diagnóstico isolado.
- Criada cópia `firestore.hybrid.rules`; regras legadas mantidas. KDS status segue autorizado; writes diretos de reserva/lock/quota bloqueados no modelo experimental.
- Testes locais: híbridos 19/19 TAP; legado 58/58 TAP. Os logs ainda mostram erro de avaliação na negativa do cancelamento direto híbrido e limits/timeouts/erros de avaliação nas Rules legadas; não equivale a aprovação de segurança ou release.
- ADR-0001 recebeu resultados, custos ilustrativos com tarifas oficiais e plano de migração/rollback. `PROJECT_STATUS.md`, `SECURITY.md`, `QA.md` e `ROADMAP.md` receberam estado e pendências.
- Sem deploy, push, merge, alteração remota, ambiente HOM/PROD ou billing. 90.69 permanece RC reprovada para integração.
- Atualizado o verificador de onboarding ancorado em cache tags antigos 90.68 para conferir os tags 90.69 e o marcador de release centralizado.
# Recuperação de engenharia 90.100 (2026-12-08)

- Reproduzida a integração local Auth/Functions/Firestore: 21/21, incluindo 2/8/16/24/32 concorrentes. O checker não reportou erros de Rules/worker, mas observou 38 blocos de abort/lock timeout; Rules legadas seguem reprovadas (37/58). Não aprova integração definitiva.
- Corrigida a documentação que atribuía a indisponibilidade à falta de um binário Auth separado. Criado relatório de infraestrutura, riscos e ações humanas pendentes. Backup incremental verificado. Sem commit por restrição de escrita do sandbox em `.git`; sem publicação ou acesso Firebase remoto.

## Retomada de engenharia 90.101–90.105 (2026-12-08)

- Atualizado `check-emulator-log.mjs`: parsing Java/ISO, contagem separada de texto e blocos, detecção de sinais fora de wrappers e remoção da opção que permitia inferir recuperação de lock timeout.
- Reexecução: checker 9/9, híbrido 4/4 limpo e integração 19/19 no TAP para concorrência 2/8/16; checker ainda aponta quatro blocos de lock timeout. Rules legadas reprovadas, com 21 falhas estritas e erros de avaliação/limites.
- Preflight, domínio 17/17, gateway 10/10, App Check policy 3/3 e grafo Functions passaram. E2E browser e `npm audit` seguem pendentes.
- Evidências em `security-tests/90.101-105-engineering-package-status.md`. Sem deploy, push, merge, conexão Firebase remota ou alteração HOM/PROD. Sem commit porque `.git` é somente leitura neste executor.
