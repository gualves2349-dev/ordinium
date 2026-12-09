# Estado do projeto

Atualizado em 2026-12-08, America/Sao_Paulo.

## Recuperação de engenharia 90.100 — baseline e infraestrutura (2026-12-08)

- Branch/HEAD preservados: `exp/90.69-phase-c-firebase-backend` / `2da6d9d`. `main` e `baseline-90.68-rc` continuam em `766d630`; a tag `7822523` é anotada e aponta para esse mesmo commit, portanto não há divergência de histórico.
- Integridade Git verificada: `git fsck --full` sem erros, apenas uma tree dangling não referenciada. Nenhuma ref foi alterada. O sandbox concede somente leitura em `.git`; por isso não foi possível criar commits. Backup incremental verificado: `.local-runtime/backups/Ordinium-90.100-incremental-20261208-163403.zip`, SHA-256 `A37B8661859BB53A54BA738E8B1C5EA695B03DD5FAC027DECB9DE0EBB20B42D2`.
- Runner Firebase isolado operacional: CLI 15.37.0, emuladores Auth/Functions empacotados no CLI/Node e Firestore Emulator 1.22.0 em cache com SHA-256 validado. Projeto `demo-ordinium`, hosts loopback. Integração ampliada 21/21, incluindo 2/8/16/24/32 concorrentes; checker não detectou erro de Rules/worker, mas contou 38 blocos de abort/lock timeout recuperados. Não declarar contenção limpa.
- Rules híbridas 4/4 e checker limpo. Rules legadas continuam 37/58, com 21 falhas estritas, 58 limites de expressão, 318 erros de avaliação e 45 abortos/45 timeouts contados pelo checker atual. Isso continua reprovando integração definitiva.
- Node 22.23.5, npm 10.9.9, Java 21.0.13.1. Chrome instalado 158.0.8127.108; Playwright ausente. Executar Chrome diretamente tentou acessar Crashpad do perfil pessoal e foi interrompido; nenhum perfil pessoal foi inspecionado. `npm audit` e instalação de Playwright aguardam rede autorizada. Detalhes e matriz em `security-tests/90.100-engineering-recovery.md`.

## Retomada 90.95–90.99 — progresso técnico (2026-12-08)

- Preservação 90.95 comprovada no backup binário local; `.git` continua sem escrita para o executor, portanto nenhum commit/branch novo foi criado.
- 90.96: matriz de mutações em `security-tests/90.95-99-migration-progress.md`; criação autenticada agora usa callable no modo experimental local explícito, idempotência estável em retries e nenhum fallback após erro. Cliente Rápido reserva prêmio com o ID retornado pelo backend. Legado permanece fora desse modo. Cancelamento/reagendamento visual, fidelidade completa e CRUDs não migrados.
- Preflight, domínio 17/17, gateway 10/10, App Check 3/3, checker 2/2, artefato Functions e Rules híbridas 4/4 passaram. Stress de domínio até 128 é somente simulação do repositório em memória.
- Rules legadas reproduziram 37/58, 21 recusas estritas sem prova, 58 limites de expressão, 318 erros de avaliação e 37 abortos/timeouts naquela execução. A afirmação histórica de que o Auth Emulator estava ausente foi corrigida: Auth e Functions são disponibilizados pelo Firebase CLI; a nova execução local está registrada na seção 90.100 acima.
- Decisão: reprovada para integração local definitiva. Riscos e pendências completos estão no relatório 90.95–90.99.

## Investigação estrutural 90.91–90.94 (2026-12-08)

- Resultado: **reprovada para integração local definitiva**. Relatório detalhado: `security-tests/90.91-94-structural-resolution.md`.
- Rules legadas reproduziram 37/58 aprovações e 21 negativas estritas não comprovadas; incluem limite real de 1.000 expressões e diagnósticos ambíguos reproduzidos por `get/exists` em caso mínimo. Nenhuma Rules foi alterada.
- Rules híbridas: 4/4; checker sem erro de avaliação/expressão/timeout. Integração callable 19/19 em 2/8/16; checker sem abort/timeout nesta rodada. 32 concorrentes falharam com 31 `deadline-exceeded` e falha de inicialização do Functions Emulator; 64/128 não executadas.
- Quick callable no Chrome local foi concluído com fixture/dados sintéticos e gravação verificada no Firestore Emulator (`pending`, 4.500 centavos/30 min, um slot). Outros perfis e Safari/iOS não validados.
- App Check ausente em 82/82 chamadas; attestation real, limitação agregada de abuso e `npm audit` permanecem pendentes. Nenhuma alteração remota, deploy, push, merge ou billing.
- Errata da 90.90: quatro ocorrências textuais de lock timeout representam dois blocos do emulador, contados pelo checker corrigido; a associação a retries é temporal e sem ID compartilhado.

## Retomada 90.82–90.90 RC — atualização de evidências (2026-12-08)

- Consolidação 90.90: **reprovada para integração local definitiva**, aprovada somente como checkpoint experimental. Relatório, matriz de risco e plano de rollback em `security-tests/90.90-rc-consolidation.md`.
- Correção 90.89 validada por preflight, gateway 9/9, domínio 16/16, política App Check 3/3, grafo Functions e Rules híbridas 4/4. Integração 19/19, mas checker registra quatro mensagens de abort e quatro de lock timeout; permanece gate P0.
- Métricas da integração posterior a 90.89: p50/p95/p99 135,27/372,95/3.078,30 ms; 7,9375 leituras por sucesso; 142 writes; um retry; App Check ausente em 82/82. Números anteriores neste documento são históricos.

- 90.83: tentativa de refatoração de helpers das Rules foi medida e descartada. A suíte legada variou de 37/58 para 36/58 aprovados; falhas estritas aumentaram de 21 para 22; contagens textuais subiram de 58 para 61 limites de expressão e de 318 para 322 erros de avaliação. `firestore.rules` terminou idêntico ao commit de referência.
- Híbrido: 4/4, log checker com zero ocorrências de avaliação, expressão, timeout ou falha de worker.
- Integração Auth/Functions/Firestore: 19/19, 82 chamadas, 48 sucessos/34 recusas esperadas; concorrência local testada em 2/8/16 chamadas para o mesmo horário e os cenários independentes, cancelamento e reagendamento concluíram. O checker ainda detectou quatro textos de lock timeout/abort; não aprova contenção.
- 90.84: a falha intermediária no último create deixou reserva, lock, quota e idempotência ausentes; retry de cancelamento/reagendamento não duplicou auditoria. Stress 32/64/128 não foi repetido nesta rodada; a limitação histórica do Functions Emulator para 32 continua aplicável.
- 90.85: auditoria de callables confirma validação server-side e exclusão estática de seed do grafo production; App Check está `MISSING` em 82 chamadas, a quota é por UID e inexiste limitação agregada comprovada. Revisão e plano incremental estão em `security-tests/90.85-backend-security-review.md`; risco de abuso permanece aberto.
- 90.86–90.87: preview offline/CSP passou checagens HTTP. Login de gestor foi renderizado em Chrome local em 1035×700 e expôs controles acessíveis; Quick não navegou porque o helper acusou entrada do usuário repetidamente. Não houve login ou booking pela UI; acessibilidade ampla, mobile e Safari/iOS permanecem sem prova.
- 90.88: inspeção estática achou CSS em 900/700/600 px na página principal, 360 px no Quick e quatro listeners de fidelidade Quick iniciados antes de existir booking. Registrado como hipótese de custo com oportunidade de otimização, não como medição de consumo.
- 90.89: corrigido falso positivo do verificador Functions; o domínio antes vinha de `experiments/` fora do pacote. Serviço/erro agora fazem parte de `functions/`; `npm pack --dry-run` confirmou fechamento e exclusão de seed/testes. Domínio 16/16, integração 19/19, checker mantém 4 textos de abort/timeout. Sem deploy.
- Métricas atuais dos 82 eventos: p50/p95/p99 128,20/482,02/3.748,38 ms; média 8,125 leituras por sucesso; 148 writes; 2 retries; IDs de correlação únicos; sem campos pessoais detectados; App Check `MISSING` em 82/82.
- Preflight, domínio 16/16, gateway 9/9, política App Check 3/3 e grafo de Functions passaram. Auditoria de advisories npm e E2E visual permanecem pendentes. Não houve acesso remoto, deploy, push, merge ou billing.
- Decisão: integração local definitiva continua **reprovada** até resolver as Rules legadas, explicar/eliminar a contenção observada e concluir E2E dos fluxos migrados.

## Retomada e auditoria final 90.75–90.81 RC (2026-12-08)

- Retomada reproduzível no branch `exp/90.69-phase-c-firebase-backend`; commits 90.75–90.79 locais. O runner de Functions foi inicialmente impedido por lock em `integration-cli.log`; a sessão de emuladores anterior foi localizada e concluída normalmente, sem encerramento forçado ou acesso remoto.
- Referência atual: preflight e seis verificadores estáticos passaram; domínio 16/16; gateway 9/9; política App Check 3/3; grafo implantável exclui seed; Rules híbridas 4/4 com checker limpo.
- Rules legadas: 37/58 passaram e 21 falharam com `evaluation error`, limite de 1.000 expressões ou timeout; checker: 58 limites, 318 avaliações e 110 correspondências de abort/lock timeout (contagens textuais, não únicas). Essas recusas não são evidência de autorização; 90.75 continua bloqueadora e Rules não foram modificadas.
- Experimento descartado em 90.75: consolidar consultas repetidas de catálogo compilou, mas não reduziu as 21 falhas e elevou as correspondências de erro de avaliação para 376; o diff foi revertido. `firestore.rules` permanece idêntico a `HEAD`.
- Integração Auth/Functions/Firestore: 19/19; checker sem erro de Rules/Functions, mas contou quatro textos de `Transaction lock timeout`. Em 82 eventos: 48 sucessos/34 recusas esperadas, p50/p95/p99 107/531/3.730 ms, média 8,13 leituras por sucesso, 148 escritas, 2 retries, IDs de correlação únicos e sem campos pessoais observados. App Check `MISSING` em 82/82.
- 90.78 prepara enforcement progressivo de App Check por opções runtime explícitas; valores locais ficam `false`. Attestation, anti-replay real, limites agregados e contenção de abuso por múltiplas sessões anônimas não foram validados.
- 90.80 E2E visual, responsividade e revisão dos perfis em browser continuam não executados; não há métricas de browser. `npm audit` permanece pendente por ausência de rede. Não foi feito deploy, push, merge, acesso Firebase remoto ou ativação de billing.
- Recomendação atual: **reprovar integração local definitiva** até corrigir Rules legadas, eliminar/explicar contenção do emulador e executar E2E visual dos fluxos migrados.

## Ciclo 90.75–90.76 — checkpoint em andamento (2026-12-07)

- 90.75: o baseline de Rules permanece reproduzível, mas não aprovado. Os testes negativos agora exigem `permission-denied` explícito e recusam códigos/diagnósticos de erro de avaliação e timeout, em vez de aceitar qualquer rejeição.
- Reexecução legada com essas asserções estritas: 36/58 aprovados e 22 falharam por `evaluation error`, teto de expressões ou timeout. O checker registrou 58 ocorrências de teto, 318 de avaliação e 100 de abort/timeout no log. As tentativas de otimização que causaram regressão funcional foram descartadas e as Rules ficaram sem diff.
- 90.76: adicionado contrato de Booking Gateway, adaptadores callable/legado, normalização de erros sem mensagem interna e geração de chave de idempotência criptográfica. O gateway exige modo explícito, não tenta fallback e não grava por conta própria.
- 90.77 parcial: transições de status da interface principal podem usar o callable somente com `ordiniumEmulator=demo&bookingGateway=callable` em hostname loopback. Isso cria runtime separado no `demo-ordinium`, conectando Auth/Firestore/Functions apenas a `127.0.0.1`. Sem os parâmetros, os fluxos legados permanecem selecionados; em hostname remoto o modo callable é recusado.
- Gateway unitário: 9/9 aprovados. Migração e E2E visual de todos os perfis não foram concluídos; não declarar o frontend inteiro migrado.
- Integração via Firebase SDK/Functions Emulator após a migração do adaptador: 19/19 passaram em 2/8/16. 82 eventos, 48 sucessos e 34 recusas esperadas; p50/p95/p99 110/314/3.107 ms; média 7,94 leituras por sucesso, 142 escritas, 1 retry, correlação única, sem campos pessoais. Checker registrou quatro ocorrências textuais de `Transaction lock timeout`; integração permanece reprovada para concorrência limpa. App Check `MISSING` em 82/82.
- 90.79 parcial: criação de reservas no cliente rápido também pode chamar `createBooking` com chave criptográfica no modo local explícito; a falha não aciona o batch legado. Os quatro listeners de fidelidade e o listener de histórico agora têm unsubscribe retido, além dos dois listeners da agenda; são descartados no `pagehide` e reanexados no retorno via BFCache. A revisão é estática; não há medição de browser/performance.
- 90.78 parcial: `enforceAppCheck` e `consumeAppCheckToken` agora vêm de uma política explícita; consumo de token de uso único sem enforcement é rejeitado. Política: 3/3 testes. Nenhum enforcement foi ativado; defaults continuam false e o emulador não fornece attestation, logo este trabalho prepara o gate mas não prova proteção remota.
- Risco de abuso permanece: quota de agendamento é por UID e pode ser contornada por múltiplas sessões anônimas; App Check, quotas globais, limites por IP e alertas remotos não foram configurados.
- O ambiente permanece apenas local, em `demo-ordinium`; nenhuma operação Firebase remota foi feita.

## Retomada 90.74 — isolamento do runner local (2026-12-07)

- Firebase CLI instalado: 15.37.0. O `configstore` usa `XDG_CONFIG_HOME`; `firebase --version` passou quando essa variável foi definida só no processo para `.local-runtime/firebase-config`, sem ler a configuração pessoal bloqueada.
- `FIREBASE_EMULATORS_PATH` é lido diretamente pelo CLI. O Firestore Emulator 1.22.0 já estava em cache; cópia local em `.local-runtime/emulators/` validada pelo SHA-256 do manifesto instalado do CLI. Auth e Functions são executados pelo pacote do CLI/Node, sem JAR separado.
- Runner `security-tests/run-local-firebase-tests.ps1` e configs locais forçam `demo-ordinium`, loopback, sem Hosting e sem downloads. Cache/config/log são ignorados pelo Git. `XDG_CACHE_HOME`, `CI=true`, `--non-interactive` e variáveis de metadata foram inspecionados; só são usados com efeito conhecido e escopo do processo.
- Preflight, seis verificadores estáticos, domínio 16/16 e grafo do artefato passaram. Rules híbridas: 4/4, checker zero. Integração Auth/Functions/Firestore: 19/19; 82 eventos (48 sucesso/34 recusas esperadas), p50/p95/p99 101/555/3.659 ms, 8,125 leituras por sucesso, 148 escritas, 2 retries, correlação única, sem campos pessoais e App Check ausente em 82/82.
- O checker da integração reprovou por quatro ocorrências textuais de `Transaction lock timeout` (duas transações no log, cada uma repetida em mensagem e stack). Os testes se recuperaram e passaram, mas o sinal de contenção permanece bloqueador para declarar concorrência limpa.
- Rules legadas: 58/58 TAP, checker reprovou com 58 ocorrências de limite de expressão, 342 de erro de avaliação e 66 correspondências de timeout/abort no log. São contagens textuais; falhas conhecidas de 90.74, não aprovação funcional das negativas.
- `npm audit` ficou pendente: rede desabilitada impediu consultar o endpoint de advisories. Nenhuma instalação/download foi feito nesta retomada; nenhum dado Firebase remoto foi acessado.
- Referência reproduzível executada depois da recuperação. Nenhuma regra, callable ou interface de produto foi modificada ainda neste ciclo.

## Consolidação 90.70–90.74 RC — andamento local

- 90.70: Rules híbridas agora negam updates diretos de reservas (incluindo KDS) para direcionar essas transições a callables; a suíte híbrida concluiu 4/4 e o verificador encontrou 0 erros de avaliação, expressões ou timeouts. Batch recusado foi checado sem booking/auditoria parcial.
- Limitação 90.70/74: a suíte legada concluiu 58/58 no runner, mas o verificador falhou com 29 limites de 1.000 expressões, 171 avaliações inválidas e 46 timeouts de lock. O caminho legado continua reprovado; não considerar `assertFails` nesses casos como prova de autorização.
- 90.71: IDs externos e hash canônico de idempotência validados; seed isolado em `functions-dev`, restrito ao emulador local `demo-ordinium`. SDKs oficiais: auditoria 0 vulnerabilidades por lockfile.
- 90.71: Callables `transitionBooking` e `rescheduleBooking` aplicam autorização server-side; reagendamento valida catálogo/escala/lock e grava booking, lock, idempotência e auditoria em transação. Cancelamento repete sem duplicar auditoria.
- 90.71/72/74: integração final Auth/Functions/Firestore passou 19/19 TAP; Cliente Rápido sem OTP, cliente cadastrado, gestor, profissional, Super Admin, criação/cancelamento/reagendamento/KDS, seed e transações concorrentes. Stress 2/8/16: um vencedor por conflito, demais recusados por `already-exists`.
- 90.72: concorrência de 8 retries idempotentes em reagendamento e cancelamento concorrente, e disputa de duas reservas por um novo slot, passaram com locks/auditoria consistentes. Stress 32 falhou: Functions Emulator gerou 93 falhas de worker e 31 chamadas `deadline-exceeded`. 64/128 não executados após este limite local.
- Observabilidade local final: 82 eventos terminais (48 sucesso, 34 rejeições esperadas: 30 conflitos, 1 payload, 2 autorização, 1 sem autenticação); p50 123 ms, p95 530 ms e p99 3.151 ms nos sucessos. P99 inclui contenção do emulador. 8,13 leituras por sucesso, 148 escritas, 2 retries. Correlação única e sem campos pessoais; App Check `MISSING` em 82/82.
- 90.73: modelo atualizado para 1/10/50/100/500/1.000 unidades em baixo/médio/alto, com rates oficiais, franquias, storage, requests, CPU/memória, logs e custo de abuso ilustrativo. Billing permaneceu desativado; USD não convertido.
- Performance estrutural: `app.js` tem 3 chamadas `onSnapshot` e `quick.js` 7; manager cancela watchers ao trocar unidade. Fluxo rápido mantém quatro listeners de fidelidade e histórico sem disposer visível em `watchLoyalty`; possível consumo contínuo em página ativa, requer revisão após migração UI. Nenhuma alteração/validação visual foi feita no frontend.
- Artefato: `security-tests/verify-functions-artifact.mjs` confirmou que o grafo de `functions/src/index.mjs` não inclui seed/diagnóstico. Nenhuma integração web ou deploy ocorreu.
- Recomendação 90.74: reprovar a integração definitiva até zerar os erros das Rules legadas e retestar em ambiente local compatível. Stress 32/64/128 segue reprovado/não executado. Nenhuma integração web nem validação visual de fluxo migrado ocorreu.

## Identificação comprovada

- Diretório: `D:\ordinium`.
- Baseline comprovado: **90.68 RC**, commit `766d630`/tag `baseline-90.68-rc`. Esta consolidação partiu de `exp/90.69-phase-c-firebase-backend` em `ae2ade0`; commits 90.70–90.74 estão no topo local.
- O ZIP `Ordinium-90.68-Pacotao-DEV.zip` foi comparado sem extração: seus 22 arquivos coincidem por SHA-256 com os arquivos locais correspondentes. Isso confirma igualdade do conteúdo, não data de aplicação nem publicação remota.
- Configuração local aponta para `ordinium-7e14f` (DEV). Nenhuma consulta remota foi feita.
- Identidade Git local `Gustavo Alves <guga2349@icloud.com>`. `main`, `baseline-90.68-rc`, `b508587`, `8a6cbaa` e `ae2ade0` foram preservados; não houve push ou merge.

## Recuperação

- Backup de código local: `.local-recovery/ordinium-dev-90.68-rc-20261207-100908.zip`.
- Criado em 2026-12-07; 73 arquivos; tamanho 7.301.541 bytes; SHA-256 `83B55E1A91AF9435320AE7CBC3A15CB6D0305D3F36E2FC46440A30E45C2BC48B` (sidecar `.sha256` ao lado).
- Verificação: SHA-256 conferido; restauração temporária de 73 arquivos sem divergências; configurações `.firebaserc`, `firebase.json`, regras, configuração cliente, service worker e configuração push presentes. O diretório temporário foi removido após a conferência.
- O ZIP original em Downloads foi preservado; SHA-256: `3D9996A47606546D9F03134283151C96C77B4E9789C6166CFFB82E2DABA6B583`.
- Backup não contém banco de dados nem usuários do Authentication.

## Fase C — backend Firebase local experimental (2026-12-07)

Snapshot da etapa inicial 90.69, preservado para histórico; resultados atuais estão na seção de consolidação no topo.

- Branch local `exp/90.69-phase-c-firebase-backend` baseada em `8a6cbaa`; `main`, tag `baseline-90.68-rc`, `b508587` e `8a6cbaa` preservados.
- Instalados `firebase-admin@14.5.1` e `firebase-functions@7.4.0` em `functions/`, com lockfile isolado. `npm audit` reportou zero vulnerabilidades no pacote Functions. Lockfile legado preservado.
- Configuração específica de Functions/Auth/Firestore Emulator ligada a `127.0.0.1` e `demo-ordinium`. `.firebaserc` mantém default `ordinium-7e14f`; o código recusa iniciar fora dos emuladores locais demo.
- Implementadas callables experimentais create/cancel com Auth Admin verificado, Firestore Admin transacional, idempotência, isolamento e repositório adaptador; seed grava somente fixture diagnóstica em `devSeedRuns` e só é exportada no ambiente emulado autorizado.
- Híbrido: 19/19 testes TAP; concor­rência de 2/8/16/32 teve um vencedor por lock, sem gravações parciais reportadas. Legado: 58/58 no runner. Rules híbridas preservam KDS e negam writes diretos, mas tentativa de cancelamento direto emite `evaluation error`; portanto o assert de falha não comprova negação funcional.
- Logs legados atuais contêm 31 linhas com limite de expressões, 34 timeouts de lock e 173 ocorrências da mensagem `evaluation error` (contagens textuais no log da suíte, não necessariamente falhas únicas). Mantém reprovação da validação 90.69.
- App Check chega como `MISSING` no emulador e enforcement não foi habilitado. Abuse de sessões anônimas continua risco. Sem teste real/remoto.
- Estimativa USD com tarifa oficial e premissas por cenário está em ADR-0001. São Paulo `southamerica-east1` tem Tier 2; a estimativa é indicativa e deve ser confirmada no calculator antes de qualquer autorização de billing. Billing desativado.
- Sem deploy, push, merge, escrita remota, HOM/PROD, ativação de cobrança ou substituição frontend.
- **Recomendação:** reprovada a integração/release 90.69 até corrigir avaliação inválida, zerar falsos positivos de Rules legadas e decidir App Check/abuso.

## Segurança e validação

- A inspeção de caminhos e marcadores não encontrou service account, chave privada ou `.env` no checkout. A configuração web Firebase contém API key pública de cliente; não é credencial administrativa e foi mantida para funcionamento local.
- Preflight: aprovado em 2026-12-07 (`Preflight DEV: OK`).
- Seis verificadores estáticos: todos passaram — Conta (9), Identidade (6), Interface (OK; contador não impresso), Jornada (6), Onboarding 90.54 (24) e Onboarding 90.66 (10).
- Suíte Firestore: executada em 2026-12-07 apenas pelo emulador local `demo-ordinium`; Node test report: 57 testes, 57 aprovados, 0 reprovados, 0 ignorados, 0 cancelados; duração registrada pelo runner 37.20 s. CLI: Firebase 15.37.0; Node 22.23.5; Java 21.0.13.
- **Achado bloqueador:** o log do emulador registrou 60 linhas com estouro do limite de 1.000 expressões e 84 linhas com `Transaction lock timeout`. Os erros de limite apontam para regras de booking locks (305–306), quick limits (404–405) e criação/transição de reserva (429–431, 477). A suíte passou, mas vários testes negativos só verificam `assertFails`; não provam que a recusa veio da regra funcional esperada. Não considerar concorrência, conflitos ou preço adulterado plenamente validados.
- Nenhum erro de compilação das regras impediu o emulador de iniciar. Os logs de avaliações negativas incluem erros de avaliação para campos/tipos inválidos, além de negações esperadas.
- Deployment remoto, enforcement de App Check, restrições de API key e estado de HOM/PROD: não verificados.

## Fase 90.69 — implementação local ainda não aprovada para release

- `public/release.js` define o marcador `90.69 RC`; páginas principal/rápida, monitor, health ping e service worker o consomem. O service worker segue sem cache de dados autenticados. Preflight passou após a alteração.
- A criação de reservas grava `duration`; as regras validam o total contra serviços ativos e usam o valor já validado na escala e no lock. Foi removida uma verificação redundante da associação profissional/serviço. `day57` exige campos completos antes das expressões de formato.
- Os testes de conflitos e preço verificam também ausência de gravação parcial. Foi adicionado `security-tests/check-emulator-log.mjs` para contar limites, erros de avaliação e timeouts no log.
- A carga fictícia verifica novamente projeto e hostname no clique e em cada gravação, mas permanece proteção de cliente: as regras Firestore comuns não identificam PROD. Sem backend/segredo de ambiente, não é garantia server-side.
- O mensal padrão continua `8990` centavos (R$ 89,90); trial padrão continua 7 dias. Nenhuma política comercial foi alterada.
- Medição isolada após otimizações: conflitos 6 limites de expressão; preço adulterado 2; corrida de 2 pedidos 2; 8 concorrentes 14 limites e 28 timeouts; 16 concorrentes 30 limites e 62 timeouts. `assertFails` ainda pode passar pelo teto de expressão. Contagens variam entre execuções do emulador.
- Execução integral final (2026-12-07): 58/58 testes passam no runner, mas o verificador do log retorna falha: 62 estouros de 1.000 expressões, 3 erros `matches`, 6 erros nulos (9 ocorrências de avaliação) e 94 timeouts de lock. Logo, o green do runner não valida as negações funcionais nem aprova a release.
- Migração de locks legados continua sem caminho funcional demonstrado: botão está oculto e a regra atual não autoriza reordenação por gestor. Nenhuma permissão ampla foi criada.
- Status: **não aprovar/publicar 90.69** enquanto teto de expressões e erros de avaliação forem produzidos nos testes; timeouts continuam sem explicação de produção.

## Pendências imediatas

1. Redesenhar/reduzir custo de avaliação das regras e adicionar asserções que confirmem o motivo esperado de cada negação.
2. Investigar timeouts de transação nos testes de concorrência; distinguir limitações do emulador de comportamento de produção sem alegar capacidade não medida.
3. Repetir validação integral após as otimizações e resolver o limite de expressões/erros de avaliação antes de qualquer release.
4. Fazer alteração de arquitetura só após proposta concreta e autorização específica; manter sem deploy/remoto enquanto isso.

## Fase B — branch experimental (2026-12-07)

- Branch `exp/90.69-architectural-poc` criada a partir de `b508587`. `main`, tag `baseline-90.68-rc` e commit preservados. Sem merge/push.
- Proposta comparativa e recomendação B registradas em `ADR-0001-arquitetura-hibrida.md`.
- PoC isolada em `experiments/booking-service-poc/`: regras de domínio de reserva/cancelamento, idempotência, cálculo server-side, transação fake, invariantes e gate DEV/HOM de seed. 13/13 testes Node nativo aprovados; sem dependências adicionais.
- Limitação expressa: PoC usa repositório serializado em memória; não é HTTP/Callable Function e não valida Admin SDK, Firebase Auth, Rules bypass, Firestore transacional nem concorrência distribuída.
- SDKs `firebase-admin` e `firebase-functions` ausentes; Functions Emulator não configurado. Não instalei dependências nem acessei rede; integração com Functions não é tecnicamente executável com os recursos disponíveis sem autorização adicional.
- Diagnóstico inicial Fase B reconciliou 62 limites: 2 na agenda de 48 slots; 6 nos três conflitos; 2 preço adulterado; 2 duração adulterada; 2 disputa de 2; 14 disputa de 8; 30 disputa de 16; mais 4 em writes de lock não autorizados. Existem sobreposições entre filtros, contadas uma vez no total. Teste de escala com tipo numérico originava 3 erros `matches`; lock falso/duração contribuíam 6 erros nulos.
- Correções locais de Rules: `existsAfter` e tipos antes de ler booking no lock zeraram erros nulos; uma guarda de tipo para `start` zerou as 3 falhas `matches` sem teto no teste de escala semanal válida. Prévia integral anterior a essa última guarda teve 58/58, 62 limites, 0 nulos e 76 timeouts. Executar a suíte final depois da guarda e registrar o resultado antes do commit.
- Política: sem endpoint seed real, sem Functions, sem deploy, sem billing e sem alterações de HOM/PROD.
## Resultado final Fase B

- Após a guarda de `start` como string, a suíte local concluiu 58/58 no runner. Log final: 62 limites, 0 erros `matches`, 0 nulos, 0 propriedades indefinidas e 102 timeouts; o verificador retorna 1 pelos limites.
- Alvos de correção de Rules: `customerAppend` agora exige `existsAfter` e tipos antes de dereferenciar; `day57` faz type guard para `start`. O primeiro zerou nulos; o segundo zerou os 3 `matches` e passou a escala de 7 dias sem limite.
- Contagens de 8/16 concorrentes variam pelo emulador: execução isolada final 32/80 timeouts, full run 102. Não há afirmação de capacidade de produção.
- PoC isolada 13/13; não usa Admin/Functions nem banco emulado, pois esses SDKs não existem localmente e instalar dependências/rede não está autorizado.
- Situação da branch: experimentação local rastreável; não integrar, não publicar, sem push/merge.

## Retomada do pacote de engenharia 90.101–90.105 (2026-12-08)

- Estado preservado: `exp/90.69-phase-c-firebase-backend` em `36ccc1851a63fe6c7c79b31c048012e945e8edbc`; `main` continua `766d630`; a tag baseline anotada descasca para o mesmo commit. Backup 90.100 final conferido por SHA-256 e 21 hashes de snapshots.
- Checker de logs atualizado e 9/9 testes unitários passaram. Híbrido reexecutado: 4/4 com checker limpo. Integração local em `demo-ordinium`: 19/19 para stress 2/8/16, porém checker apontou quatro blocos de lock timeout; App Check ausente em 82/82 chamadas.
- Preflight, domínio 17/17, gateway 10/10, policy App Check 3/3 e grafo de Functions passaram. Rules legadas permanecem em 37/58 estrito, com 21 falhas, 58 limites de expressão, 318 avaliações e 41 blocos de timeout na referência.
- Migração integral frontend/Booking Gateway, correção individual das Rules, E2E browser e auditoria npm seguem pendentes. Relatório e matriz em `security-tests/90.101-105-engineering-package-status.md`.
- **Decisão:** reprovada para integração local definitiva; HOM não avaliada; PROD inelegível. Sem mudança remota/publicação. Os diffs estão sem commit porque `.git` é somente leitura neste executor.
