# QA e validação

## Retomada 90.95–90.99 RC (2026-12-08)

- **Errata 90.100:** a frase abaixo sobre falta do Auth Emulator descreve a tentativa daquela retomada, mas sua causa foi identificada incorretamente. O Firebase CLI fornece Auth Emulator, que foi validado junto de Functions/Firestore em 21/21 testes, incluindo concorrência 2/8/16/24/32. Permanecem abort/lock timeouts; ver resultados e logs em `security-tests/90.100-engineering-recovery.md`.
- Ver resultados detalhados, matriz individual dos 21 testes legados e limites de evidência em `security-tests/90.95-99-migration-progress.md`.
- Comprovado nesta retomada: preflight; domínio 17/17; gateway 10/10; App Check 3/3; checker 2/2; grafo de produção sem seed; Rules híbridas 4/4 e log sem erros de avaliação, limite ou timeout.
- Reprovado/pendente naquela retomada: Rules legadas 37/58 com 21 avaliações inválidas como prova e eventos de abort/timeout; integração Auth/Functions não executada; E2E e auditoria npm/custos remotos pendentes.
- O stress 2–128 executado nesta retomada é apenas do serviço de domínio com repositório em memória serializado. Não é métrica de Firebase ou capacidade de serviço.

## Investigação 90.91–90.94 RC (2026-12-08)

- Preflight passou; domínio 16/16, gateway 9/9, política App Check 3/3, checker 2/2 e grafo Functions passaram. Rules híbridas 4/4 e checker sem erro de avaliação/execução.
- Rules legadas repetiram 37/58, com 21 falhas estritas. O relatório individualiza cada caso e separa limite real de 1.000 expressões de mensagens ambíguas de `get/exists`; nenhuma foi tratada como autorização comprovada.
- Integração 19/19 em 2/8/16, checker sem timeout nesta rodada. Carga 32 falhou após 70,267 s com 31 `functions/deadline-exceeded` e worker load errors; 64/128 não executados por limite observado. Não considerar a execução acima de 16 validada.
- Chrome manual, loopback: fluxo Quick callable completo, sem OTP e sem dados reais; uma reserva pendente + um lock confirmados por Admin SDK apontando a `demo-ordinium`. Não valida demais perfis, KDS UI, responsividade, Safari/iOS ou acessibilidade assistiva.
- `npm audit` não executado; advisories de rede pendentes. App Check attestation permanece ausente em 82/82 requests. Resultado consolidado **reprovado para integração local definitiva**: `security-tests/90.91-94-structural-resolution.md`.

## Consolidação 90.90 RC

Relatório, commits, métricas e gates: `security-tests/90.90-rc-consolidation.md`. Preflight, gateway 9/9, domínio 16/16, política App Check 3/3, grafo Functions e Rules híbridas 4/4 passaram. Integração TAP 19/19, mas checker não passou por quatro correspondências de abort/lock timeout. Rules legadas seguem com 21/58 negativas estritas sem causa comprovada; E2E não cobriu booking, mobile ou demais perfis. Recomendação: reprovar integração definitiva.

## Evidências de retomada 90.82–90.90 (2026-12-08)

- Preflight: passou. Unitários: domínio 16/16, gateway 9/9, App Check policy 3/3; grafo do artefato implantável: passou.
- Rules híbridas: 4/4 e checker com zero erro/limite/timeout. Rules legadas permanecem na referência: o experimento 90.83 foi pior (36/58; 22 negativas por avaliação/execução; 61 correspondências de teto e 322 de avaliação) e revertido. Valores são ocorrências textuais de log.
- Auth/Functions/Firestore em `demo-ordinium`: 19/19; 2/8/16 concorrentes exercitados pelo runner, uma reserva vencedora por disputa nas contagens configuradas. O checker reportou quatro ocorrências de `Transaction lock timeout`/abort e, portanto, a validação global da integração não fica verde.
- Testes de falha intermediária, retries de cancelamento/reagendamento e disputa de reagendamento: passaram com assertions de estado final para reserva/lock/quota/idempotência/auditoria. Detalhes em `security-tests/90.84-concurrency-resilience.md`.
- Latências observadas em 82 eventos: p50/p95/p99 128,20/482,02/3.748,38 ms. 48 sucessos, 34 recusas de negócio esperadas; média 8,125 leituras por sucesso, 148 escritas e 2 retries. App Check ausente em 82/82, como observado no ambiente emulado.
- Não foram executados 32/64/128 nesta rodada; a evidência histórica local de 32 registrou sobrecarga de worker/deadline e 64/128 nunca foram comprovados. Os percentis do emulador não são previsão de produção.
- UX/E2E: Chrome local abriu a tela de login de gestor (1035×700) pelo preview seguro e sua árvore listou os controles com labels. Ao navegar para Quick, o helper detectou entrada do usuário repetidamente; não houve ação de login/agendamento. Responsividade móvel, onboarding e demais perfis continuam sem E2E. Ver `security-tests/90.87-browser-e2e-status.md`.
- UI estática: breakpoints e 15 call sites snapshot registrados em `security-tests/90.88-static-ux-performance.md`. A oportunidade dos quatro listeners iniciais de fidelidade foi identificada, mas não foi apresentada como medição de custo ou regressão comprovada.
- Artefato Functions: domínio 16/16, grafo fechado pela raiz `functions/` e `npm pack --dry-run` contém os módulos production, sem testes/seed. Integração 19/19 após alteração, mas checker sinalizou abort/lock timeouts; ver `security-tests/90.89-functions-artifact-boundary.md`.
- npm audit com advisories remotos e E2E visual não foram executados. Não baixar dependências nem iniciar navegadores ou serviços externos nesta rodada.

## Retomada final 90.75–90.81 (2026-12-08)

- Preflight (`node security-tests/preflight.mjs`) e os seis verificadores estáticos: passaram. Domínio 16/16, Booking Gateway 9/9, política App Check 3/3 e `verify:artifact` passaram.
- Rules híbridas: 4/4; log checker zero para limite de expressões, evaluation errors, undefined properties, funções ausentes, null evaluation, abortos/timeouts ou falha de worker.
- Rules legadas: 37/58; 21 falhas explícitas da asserção `assertDenied`. Log checker: 58 correspondências de teto de expressão, 318 de avaliação e 110 de abort/lock timeout. Números são ocorrências textuais do emulador, não eventos únicos. Falhas pertencem à referência que 90.75 deve corrigir; não são permissões negadas comprovadas.
- Refatoração experimental de `validBundle484` para reaproveitar dados de serviços foi descartada: após os ajustes de sintaxe, continuaram 21 falhas e o checker subiu de 318 para 376 avaliações inválidas. Nenhum diff de Rules foi mantido.
- Integração Auth/Functions/Firestore: 19/19 em `demo-ordinium`. Métricas: 82 requests, 48 sucesso, 34 erros de negócio esperados; p50/p95/p99 107,1/530,71/3.729,55 ms; 8,125 leituras por sucesso, 148 gravações e 2 retries. IDs de correlação únicos; parser não encontrou campos pessoais. App Check ausente em 82/82. O checker identificou quatro ocorrências de timeout de lock do Firestore Emulator; a suíte passou, mas isso não comprova concorrência sem falhas.
- O primeiro relançamento da integração falhou antes de iniciar porque o log estava em uso. A execução ativa anterior concluiu corretamente; Functions carregou cinco exports e a suíte terminou 19/19. Não foi necessário contornar permissões nem encerrar processos.
- `npm audit` não foi executado nesta retomada porque a rede segue indisponível. Não houve E2E visual/responsivo, validação Safari/iOS ou medição real de listeners. Esses itens permanecem pendentes de evidência.

### 90.80 — disponibilidade de E2E

Não foi possível executar E2E visual neste ambiente: Playwright, Puppeteer e seus pacotes de teste não estão instalados, e nenhum executável de navegador foi resolvido no `PATH`. Não foi instalado pacote nem baixado navegador, pois a rede segue restrita. Isso é validação indisponível, não falha funcional comprovada. O fluxo callable continua apenas validado por testes de adapter/Functions e inspeção estática; faltam onboarding, cliente rápido, gestor, funcionário, Super Admin, fidelidade e KDS em browser, responsividade, acessibilidade e Safari/iOS.

### 90.81 — riscos residuais e decisão

| Prioridade | Risco residual | Evidência desta retomada | Condição antes da integração local definitiva |
|---|---|---|---|
| P0 | Rules legadas não comprovam todas as recusas | 21/58 casos falham; 58 limites, 318 erros de avaliação e 110 abortos/timeouts textuais | Refatorar sem remover operações válidas; repetir negativas e log checker sem erros de execução |
| P0 | Contenção de transações no Firestore Emulator | 19/19 integração, mas quatro mensagens de lock timeout; testes 32/64/128 não executados nesta retomada | Corrigir/categorizar a contenção com evidência, repetir carga escalonada e verificar ausência de duplicidade/parcialidade |
| P1 | Validação de UX/browser ausente | Não havia Playwright/Puppeteer nem navegador resolvido no PATH | Executar E2E visual/responsivo e por perfil em ambiente browser local permitido |
| P1 | Attestation App Check e abuso distribuído | `MISSING` em 82/82; política testada com enforcement desativado | Definir rollout, observar clientes attested e mitigação de várias sessões antes de tráfego real |
| P1 | Limite de concorrência e desempenho produtivo desconhecidos | Métricas são só do emulador; p99 observado 3.729,55 ms | Dimensionar teste em ambiente autorizado; não projetar capacidade de produção a partir do emulador |
| P2 | Auditoria externa de dependências indisponível | `npm audit` pendente por falta de rede | Repetir audit em ambiente autorizado com acesso ao advisory registry antes da integração |

Recomendação: **reprovar integração local definitiva nesta RC**. Plano de integração/rollback continua o registrado abaixo: corrigir Rules primeiro; migrar todos os escritores numa única direção sem dual-write; provar compatibilidade de cliente/cache; em rollback, restaurar Rules compatíveis, depois Hosting/cache e feature callable coordenadamente, preservando dados. Nenhuma dessas ações externas foi executada.

## 90.75 — prova explícita das recusas (2026-12-07)

O helper legado foi alterado de `assertFails` genérico para `assertDenied`, que exige `permission-denied` e falha se a resposta incluir erro de avaliação, teto de expressões, timeout ou deadline. A mudança evita que falhas internas sejam aprovadas como segurança. Com Rules 90.74 sem alterações, a suíte executou 58 casos: 36 passaram e 22 falharam pelas asserções estritas. O log checker registrou 58 ocorrências textuais de teto de expressões, 318 de erro de avaliação e 100 de abort/timeout. Esses são diagnósticos textuais do emulador, não contagem de falhas únicas. A 90.75 permanece incompleta e bloqueadora; a tentativa de alterar Rules foi descartada após regressões.

## 90.76 — Booking Gateway (2026-12-07)

`npm --prefix security-tests run test:gateway`: 9/9 passaram. Os testes cobrem seleção exclusiva do adaptador, ausência de fallback após falha callable, encaminhamento das quatro operações, normalização de erros, chave criptográfica e gate loopback/demo. Em 90.77–90.79, `changeBooking` passa transições da interface principal a `transitionBooking` e a criação rápida usa `createBooking` somente no modo local explícito; sem flags o caminho permanece legacy. O gateway falha sem fallback em modo callable. Não foi executado E2E de navegador.

Reexecução da integração depois de conectar o adaptador Web SDK: 19/19 passaram com Auth, Functions e Firestore Emulator no projeto demo. O teste existente de cliente anônimo agora passa por `createCallableBookingAdapter` e confirmou gravação/lock no Firestore. Métricas de 82 eventos: 48 sucesso, 34 recusas esperadas; p50/p95/p99 110/314/3.107 ms; 7,94 leituras por sucesso; 142 escritas; 1 retry; IDs de correlação únicos e sem campos pessoais. O checker local registrou quatro ocorrências textuais de timeout de lock em transações; seguem impeditivas para alegar concorrência sem erros. App Check continuou `MISSING` em todas as 82 chamadas.

## 90.79 — listeners do cliente rápido

Inspeção estática confirma que os listeners de disponibilidade eram substituídos ao trocar data/profissional, enquanto quatro listeners de fidelidade e um de histórico não tinham unsubscribe guardado. Agora o cliente rápido guarda todas as funções de unsubscribe, encerra-as em `pagehide` e restaura watchers de agenda, fidelidade e histórico em retorno persistido do BFCache. Nenhuma métrica de latência, consumo ou teste visual foi produzida.

No mesmo modo loopback/demo opt-in, o cliente rápido envia ao callable apenas `org`, profissional, IDs dos serviços, data/hora e dados informados pelo usuário; preço, duração, estado e UID vêm do servidor. Se a resposta perder o ID de booking, o cliente orienta consultar histórico e não tenta repetir pelo caminho legacy. Isso foi validado por sintaxe e testes de adapter/Functions, mas não por browser E2E.

## 90.78 — política de App Check

O SDK Functions instalado (7.4.0) suporta `enforceAppCheck` e `consumeAppCheckToken`. `functions/src/app-check-policy.mjs` os habilita somente com variáveis process/runtime explicitamente verdadeiras e rejeita consumo sem enforcement. `npm --prefix functions run test:security-policy`: 3/3. Runner local fixa ambas em `false`. Emulador registrou 82/82 requests sem App Check; não é possível validar attestation, consumo anti-replay, configuração da plataforma ou credenciais de App Check usando estes emuladores. Enforcement remoto e quotas contra várias contas anônimas continuam pendentes.

## Runner Firebase local isolado e referência 90.74 (2026-12-07)

O CLI 15.37.0 tenta ler o `configstore` na pasta pessoal durante a inicialização. A dependência instalada usa `XDG_CONFIG_HOME`; o runner define essa variável somente no processo para `.local-runtime/firebase-config`, sem copiar credenciais ou ler o JSON pessoal. `FIREBASE_EMULATORS_PATH` é a variável efetiva do CLI para o cache dos emuladores. `XDG_CACHE_HOME` é reconhecido pela biblioteca XDG, mas não determina o cache Firebase; `CI=true` só altera o aviso para downloads; `--non-interactive` é opção global disponível no CLI.

O runner `security-tests/run-local-firebase-tests.ps1` valida o projeto fixo `demo-ordinium`, configura serviços em `127.0.0.1`, verifica SHA-256 do Firestore Emulator 1.22.0 e falha antes de executar se o binário não estiver no cache. Não baixa dependências, não configura `USERPROFILE`/`HOME`, e guarda logs/config/cache sob `.local-runtime/`, excluído do Git. Configs locais não incluem Hosting; o entrypoint carregado pela integração é `functions-dev`, que exige projeto demo, Auth/Firestore e `FUNCTIONS_EMULATOR` local. `GCE_METADATA_IP`/`GCE_METADATA_HOST` ficam limitados a loopback no processo para impedir sonda do metadata externo. O teste repetido não registrou tentativa ao host `169.254.169.254`.

Execução reproduzível no PowerShell: `.\security-tests\run-local-firebase-tests.ps1 -Suite All`. Suites individuais: `Legacy`, `Hybrid` ou `Integration`. Logs do CLI, Firestore, métricas e checker ficam em `.local-runtime/logs/`. A execução de Rules legadas não é esperada como verde no checker; o runner mantém o exit code e as contagens, e continua para as demais suítes em `All`.

Resultados reproduzidos:

- Preflight e seis verificadores estáticos passaram; domínio 16/16; verificador do grafo Functions passou.
- Rules legadas: 58/58 TAP, checker reprovou: 58 ocorrências textuais de teto de expressões, 342 de avaliação inválida e 66 de transação/timeout.
- Rules híbridas: 4/4 TAP, checker limpo (zero avaliação, teto ou timeout).
- Integração: 19/19 TAP em Auth/Functions/Firestore e stress 2/8/16. Checker sinalizou quatro ocorrências textuais de `Transaction lock timeout`, correspondentes a duas transações no log. Métricas: 82 eventos, 48 sucesso/34 rejeições esperadas; p50/p95/p99 101/555/3.659 ms; média 8,125 leituras por sucesso, 148 gravações, 2 retries; App Check `MISSING` 82/82; IDs de correlação únicos e sem campos pessoais.
- `npm audit --omit=dev` não completou: rede indisponível impediu consultar advisories; auditoria pendente. Nenhuma dependência foi instalada.

Classificação: falhas legadas são defeitos de código conhecidos incluídos na 90.75; timeout do emulador ocorreu apesar de retries/assertions concluídos e segue sinal técnico não aprovado; a antiga falha `EPERM` de configstore foi resolvida pelo XDG isolado; advisories npm, attestation App Check e comportamento remoto permanecem indisponíveis nesta validação local.

## Evidências finais 90.70–90.74 (local)

- Híbridas: `phase-c-rules.test.mjs`, 4/4 TAP; `check-emulator-log.mjs` registrou zero erros de avaliação/expressão/timeouts/workers. Batch direto negado sem alterar booking ou auditoria.
- Legadas: `security.test.mjs`, 58/58 TAP; checker falhou com 29 limites de 1.000 expressões, 171 avaliações inválidas e 46 timeouts de lock. TAP verde não prova que as recusas vieram das condições esperadas.
- Domínio: testes unitários 16/16; cobrem idempotência canônica, IDs, cancelamento e transições KDS.
- Functions/Auth/Firestore final: `ORDINIUM_STRESS_COUNTS=2,8,16`, 19/19 TAP. Cliente Rápido, cliente registrado, gestor, profissional e Super Admin foram exercitados; criação 2/8/16 teve um vencedor por slot; cancelamento e reagendamento concorrentes preservaram locks/auditoria.
- Métricas finais de 82 eventos (48 sucesso/34 rejeições esperadas): p50 123 ms, p95 530 ms e p99 3.151 ms entre sucessos; 8,13 leituras por chamada bem-sucedida, 148 escritas e 2 retries. P99 é observado no emulador sob contenção, não previsão de produção.
- Tentativa anterior de 2/8/16 falhou por fixture sem conflito real; corrigida e repetida com sucesso. A execução histórica de 32 teve falhas de inicialização de worker; não vale como validação de 32 concorrentes.
- Novos testes em uma rodada com stress 32 passaram: 8 retries idempotentes de reagendamento/cancelamento e duas reservas concorrendo pelo mesmo destino; o booking perdedor preservou seu lock original. A suíte total falhou no subteste 32 concorrentes: 31 respostas `deadline-exceeded` e checker registrou 93 falhas do worker emulator. 64/128 não foram tentados.
- `npm audit --omit=dev`: 0 vulnerabilidades em `functions/` e `functions-dev/`. O verificador estático do artefato production passou.
- Limites: emuladores locais, App Check `MISSING`, sem attestation real, rede de produção, IAM, Cloud Run, faturamento ou comportamento real de região. Não há validação dos clientes web migrados. 32/64/128 não comprovados.
- Métricas/performance: p50/p95/p99 123/530/3.151 ms para 48 sucessos na rodada final de 82 eventos; 34 recusas com códigos esperados. Contagem estática identifica 3 listeners no app gerente e 7 no fluxo rápido; `watchLoyalty()` rápido instala quatro `onSnapshot` sem retorno disposer explícito. Não foi avaliado consumo real em browser/device.
- Custos: ADR-0001 inclui tabela revisada por 1/10/50/100/500/1.000 unidades, cenários baixo/médio/alto e sensibilidade de abuso. Estimativa com premissas locais/oficiais, não cotação. Não houve billing.

## 90.74 RC — matriz de riscos residuais

| Prioridade | Risco | Evidência/impacto | Mitigação necessária para integração |
|---|---|---|---|
| P0 | Rules legadas produzem respostas negativas por erro de avaliação | 29 limites de expressão, 171 avaliações inválidas e 46 lock timeouts; TAP 58/58 não comprova as negações | Refatorar Rules sem remover capacidades válidas; motivo funcional explícito; repetir emulador e checker até 0 |
| P0 | Cliente web ainda grava booking/KDS direto | Híbrido nega update de booking; ativar agora quebraria clientes atuais | Migrar todo fluxo para callables e validar cache/versões antes de ativar Rules híbridas |
| P1 | App Check ausente | `MISSING` em 82/82 chamadas; abuso distribuído entre sessões anônimas não limitado globalmente | Integrar providers, observar tráfego real e aplicar enforcement gradual após compatibilidade comprovada |
| P1 | Escala concorrente acima do ambiente local | 32 reprova com 93 falhas de worker/31 deadlines; 64/128 não executados | Repetir com runner dimensionado ou teste de carga isolado aprovado; não extrapolar para capacidade de produção |
| P1 | Cobertura de navegador/UX da migração | Nenhuma UI alterada ou validada visualmente; Safari/iOS, responsividade, leitor de tela e cache da jornada não verificados | Fazer homologação visual e funcional dos clientes migrados antes do piloto |
| P2 | Estimativa financeira não é cotação | Tarifas públicas em USD; custo regional, egress, listeners, backup, serviços de mensagem e picos incompletos | Validar no Pricing Calculator após configuração final, limitar consumo e revisar mensalmente; billing não habilitado |
| P2 | Central de Saúde sem telemetria server-side | Indicadores de Functions estão apenas em logs estruturados | Definir pipeline de agregação com retenção e custo antes de expor métricas ao Super Admin |
| P2 | Dependências auditadas localmente, artefato final não construído | `npm audit` 0 vulnerabilities e grafo estático sem seed; sem build/deploy real | Repetir scanner no pacote final/CI autorizado e validar runtime, IAM, região e secrets antes de produção |

## Plano de integração e rollback — não executado

1. Corrigir P0 das Rules legadas e aprovar testes negativos por estado esperado, com logs limpos.
2. Migrar frontend de criação, cancelamento, reagendamento e KDS para callables; manter o contrato Firestore consumido pelo KDS. Não escrever em paralelo pelo cliente e servidor.
3. Provar Auth/App Check progressivo, perfis e versão/caches em DEV local; confirmar compatibilidade de todos os clientes em suporte.
4. Na futura janela autorizada, adicionar backend sem alterar clientes antigos; publicar cliente callable sem dual-write enquanto regras legadas compatíveis ainda estiverem ativas; só após métricas e adoção, trocar Rules para negar writes diretos.
5. Rollback se necessário: restaurar primeiro Rules legadas compatíveis para reabrir o cliente anterior; reverter Hosting/cache com marcador de versão coordenado. Manter Functions aditivas enquanto o cliente novo estiver ativo; remover feature de chamadas antes de remover backend. Preservar bookings, locks, auditorias e histórico, sem limpeza de dados.

Nenhuma etapa acima foi implantada. Rules híbridas e config candidata são locais; o plano não autoriza HOM/PROD.

## Requisitos e limites

Node.js, Firebase CLI e Java são requeridos pelo fluxo existente. Testes Firestore devem ser executados unicamente com o emulador local e `demo-ordinium`. Nunca execute testes de escrita contra `ordinium-7e14f`.

## Verificações existentes

- Preflight: `node security-tests/preflight.mjs` — confere projeto/pasta de Hosting e sintaxe de JS em `public/`.
- Suíte de regras: `firebase emulators:exec --only firestore --project demo-ordinium "npm --prefix security-tests test"`.
- Verificadores estáticos Node: `Testar-Conta-90.62.mjs`, `Testar-Identidade-90.60.mjs`, `Testar-Interface-90.58.mjs`, `Testar-Jornada-90.61.mjs`, `Testar-Onboarding-90.54.mjs`, `Testar-Onboarding-90.66.mjs`.

`Testar-Seguranca-DEV.bat` instala dependências com `npm ci`; não execute se isso exigir rede sem autorização. `Atualizar-DEV.bat` chama `Publicar-DEV.ps1 -Regras`, que realiza deploy; não é um comando de teste.

## Registro da Fase 02 — 2026-12-07

Comandos executados:

- `node security-tests/preflight.mjs` — passou; `Preflight DEV: OK`.
- `node Testar-Conta-90.62.mjs` — passou, 9 verificações.
- `node Testar-Identidade-90.60.mjs` — passou, 6 verificações.
- `node Testar-Interface-90.58.mjs` — passou; o script não imprimiu quantidade.
- `node Testar-Jornada-90.61.mjs` — passou, 6 verificações.
- `node Testar-Onboarding-90.54.mjs` — passou, 24 verificações.
- `node Testar-Onboarding-90.66.mjs` — passou, 10 verificações.
- `firebase emulators:exec --only firestore --project demo-ordinium "npm --prefix security-tests test"` — passou no emulador local; sem instalar dependências ou usar rede.

Resumo Node TAP: 57 testes, 57 aprovados, 0 reprovados, 0 ignorados, 0 cancelados; duração do runner 37.20 s. O comando completo, incluindo inicialização/encerramento do emulador, levou aproximadamente 48 s. Não houve teste contra `ordinium-7e14f` remoto.

Ambiente local: Node 22.23.5, npm 10.9.9, Firebase CLI 15.37.0, Java 21.0.13 e Firestore Emulator 1.22.0 já em cache. Nenhuma dependência foi instalada nem download de rede necessário.

Avisos e riscos observados:

- O emulador registrou 60 linhas com `maximum of 1000 expressions to evaluate has been reached`, em regras 305–306, 404–405, 429–431 e 477 de `firestore.rules`.
- O emulador registrou 84 linhas `Transaction lock timeout` durante os cenários de concorrência. Todos os testes concluíram como aprovados, mas os motivos de falha dos pedidos recusados devem ser validados; assertions `assertFails` não distinguem limite de expressões de negação funcional.
- Houve mensagens de avaliação de regras para campos ausentes/tipos inválidos em testes negativos. Não impediu a compilação/inicialização do emulador.
- Não há cobertura de Safari/iOS ponta a ponta, autenticação e e-mail reais, restauração de Authentication, carga de produção, App Check remoto ou deployment.

## Testes não autorizados/realizados

Nenhum comando de atualização ou publicação foi executado. Nenhum banco remoto foi acessado.

## Fase 90.69 — estado parcial e diagnóstico

- `node security-tests/preflight.mjs` — passou após adicionar `public/release.js` e conferir o marcador nas páginas.
- `node --test --test-name-pattern=sete ...` no emulador — passou 1/1 no cenário de escala válida de sete dias após exigir chaves completas.
- A execução integral final concluiu 58/58, mas o verificador do log falhou; registrou 62 estouros do limite de 1.000 expressões, 94 `Transaction lock timeout` e 9 erros de avaliação. Um `assertFails` pode considerar o teto como sucesso.
- Execuções isoladas: `Conflito` 3/3 com 6 estouros; `Preco` 1/1 com 2; `Duas` 1/1 com 2; `oito` 2/2 com 14 estouros e 28 timeouts; `16` 1/1 com 30 estouros e 62 timeouts. São medições do emulador, não de produção.
- Comparação baseline 90.68: 60 estouros e 84 timeouts em 57/57. As contagens variam; os testes de conflitos/preço continuam sem provar que a negação veio da regra funcional.
- `node security-tests/check-emulator-log.mjs <caminho-firestore-debug.log>` reporta contagens e falha quando há teto/erros de avaliação. Timeouts são contados separadamente.
- Testes de conflito e preço agora verificam ausência de escrita parcial. Ainda é necessário repetir a suíte integral no estado final.
- O teste de tipo numérico em horário produz falha de tipo em `.matches`; quatro guardas explícitas excederam o teto na agenda válida. A causa permanece registrada, sem ser mascarada.

**Decisão QA:** não considerar 90.69 validada nem publicar. Eliminar teto de expressões e classificar/corrigir erros de avaliação. Não inferir capacidade de produção a partir de timeouts do emulador.

## Histórico de Fase C antes da consolidação 90.70–90.74

Os registros abaixo documentam execuções anteriores e foram supersedidos pelos resultados finais acima. As contagens variam entre execuções locais; não representam o estado final das Rules híbridas.

### Rodada após interrupção elétrica (2026-12-07)

- `firebase emulators:exec --project demo-ordinium --config firebase.phase-c.json --only auth,firestore,functions "node --test security-tests/phase-c-integration.test.mjs security-tests/phase-c-rules.test.mjs"`: TAP 19/19; encerrou com código 0. Só emuladores locais.
- Chamadas emuladas de create/cancel e seed: auth `VALID`, app `MISSING`. Seed aceito para proprietário e negado para não proprietário. Não significa attestation App Check validada.
- Concorrência por slot: 2/8/16/32 chamadas, exatamente um booking/lock/quota vencedor por execução; 32 concorrentes levou 26,6 s no emulador. Sem inferência de taxa de produção.
- `firebase emulators:exec --project demo-ordinium --config firebase.json --only firestore "npm --prefix security-tests test"`: 58/58 TAP, exit 0; arquivo de log contém 31 linhas com limite de 1000 expressões, 34 timeouts de lock e 173 ocorrências textuais de `evaluation error`.
- No próprio run híbrido, o subteste de cliente não cancela via write direto passa por `assertFails`, mas o log contém `evaluation error` na regra update. **Não é prova aceita de bloqueio.** As transições KDS de gestor/profissional passaram; corrigir a avaliação no fluxo negado e repetir sem erros.
- Nenhum caso do híbrido reportou limite de 1000 ou timeout. O teste legado continuará separado das Rules híbridas.
- `functions/` instala SDKs oficiais estáveis com runtime Node >=22; `npm audit` reportou zero vulnerabilidades. Verificação das vulnerabilidades cobre somente o lockfile do pacote Functions naquele momento.
- Preflight final: `Preflight DEV: OK`. Seis verificadores estáticos passaram após atualizar `Testar-Onboarding-90.66.mjs`, que ainda esperava os cache tags `9068`/marcador literal `90.68 RC`, para o release atual `9069`/marcador centralizado `90.69`.

**Decisão QA Fase C:** bloqueado/reprovado para integração definitiva por erro de avaliação no caminho de cancelamento direto e falhas históricas ainda observadas nas regras legadas. Não publicar RC 90.69. Logs completos estão em `security-tests/phase-c-hybrid-emulator.log`, `phase-c-rules-emulator.log` e `phase-c-legacy-emulator.log` (ignorados pelo Git).
## Resultado final Fase B — 2026-12-07

- Preflight: passou (`Preflight DEV: OK`). PoC de domínio: 13/13 testes Node nativo passaram; sem pacote extra.
- Regras Firestore: suíte final 58/58 no runner, 0 ignorados. Verificador de log falhou, porque continuam 62 limites de 1.000 expressões. O mesmo log agora tem 0 erros de propriedade indefinida, 0 `matches`, 0 nulos e 102 timeouts de lock.
- Antes da guarda `start is string`: 58/58, 62 limites, 3 erros `matches`, 0 nulos e 76 timeouts. A guarda eliminou os 3 erros de tipo sem teto no cenário de escala válida de sete dias. Variação de contenção significa que timeouts entre execuções não são uma comparação determinística.
- Concorrência isolada no estado pós-`existsAfter`: oito concorrentes 14 limites/32 timeouts; dezesseis concorrentes 30 limites/80 timeouts. Full run final registrou 102 timeouts. Emulador apenas; não inferir taxa/capacidade de produção.
- Writes inválidos de lock isolados: 6 limites continuam; nulos passaram de 6 para 0 depois da guarda. O runner `assertFails` ainda pode passar por estouro de expressão.
- Mapeamento de teste → regra e classificação estão em `ADR-0001-arquitetura-hibrida.md`.

**Conclusão:** 90.69 não está validada para release enquanto as 62 ocorrências de teto continuarem. A alternativa híbrida é recomendação arquitetural, com PoC de domínio; backend Firebase real permanece pendente das dependências emuladas aprovadas.

## Pacote de engenharia 90.101–90.105 — revalidação 2026-12-08

- Preflight OK; domínio 17/17; Booking Gateway 10/10; App Check policy 3/3; verificador de artefato Functions OK com seed fora do grafo production.
- Checker de logs 9/9. Rules híbridas 4/4 TAP e checker limpo. Integration Auth/Functions/Firestore 19/19 TAP para concorrência 2/8/16; checker exit 1 com quatro blocos de lock timeout. App Check `MISSING` em 82/82 chamadas.
- Rules legadas: referência 37/58 e 21 falhas estritas; log com 58 ocorrências de limite de expressão, 318 de avaliação e 41 blocos de timeout/abort relacionados a lock. Falhas avaliativas não valem como prova de negação.
- Métricas de 82 chamadas: p50/p95/p99 121,06/506,22/7.376,9 ms; 8,5 leituras por sucesso, 158 gravações e quatro retries reportados. Somente Emulator Suite, sem inferência de SLO/produção.
- Playwright/E2E e auditoria `npm audit` pendentes por ausência de Playwright/browser isolado e registry autorizado. Matriz completa em `security-tests/90.101-105-engineering-package-status.md`.
