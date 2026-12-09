# ADR-0001 — Evolução híbrida do Ordinium

## Addendum 90.95–90.99 — primeiro corte da migração (2026-12-08)

- A chamada de criação autenticada no frontend foi ligada ao `BookingGateway` apenas quando a flag explícita `ordiniumEmulator=demo&bookingGateway=callable` é usada em loopback. Sem gateway, há somente o caminho legado; com gateway, erro não dispara escrita Firestore alternativa. Não há dual-write.
- Os clientes autenticado e rápido agora retêm a mesma chave idempotente para retry do mesmo payload e geram outra quando a seleção muda. Confirmação limpa o estado em memória. O servidor continua a calcular preço/duração e validar unidade, profissional, escala, lock e autorização.
- A decisão arquitetural continua incremental: as quatro callables existentes e Rules híbridas não migram leituras, telemetria, feedback, onboarding/HOM nem todas as mutações de fidelidade. Cancelamento callable dedicado e reagendamento ainda não estão conectados à interface. A matriz e os riscos residuais estão em `security-tests/90.95-99-migration-progress.md`.
- Nenhum resultado desta retomada autoriza rollout: Rules legadas mantêm 21 falhas estritas. A evidência 90.100 confirmou que Auth e Functions Emulator são fornecidos pelo Firebase CLI, sem binário Auth independente; a integração foi executada até 32 concorrentes, mas manteve blocos de abort/lock timeout. Stress local não representa capacidade de produção. Ver matriz atual em `security-tests/90.100-engineering-recovery.md`.

## Addendum 90.91–90.94 — escolha incremental e gates (2026-12-08)

- A suíte legada foi reproduzida em 37/58, com 21 negativas sem autorização comprovada; agenda/lock atingem o teto de 1.000 expressões. Um caso reduzido confirmou que falsas condições com `get(...).data.ownerUid == uid` ou `exists(...)` podem ser reportadas pelo Firestore Emulator como `evaluation error` junto de `permission-denied`; isso explica uma classe de diagnóstico, não substitui a prova de cada cenário nem explica o limite de expressão.
- Escolhida a alternativa B para mutações complexas (booking, cancelamento, reagendamento, transição KDS): validação server-side Admin SDK com Rules híbridas bloqueando bypass. A simplificação isolada das Rules não tem evidência de resolver 1.000 expressões; centralizar todas as escritas aumenta risco, perda de offline, esforço e invocações sem benefício demonstrado.
- A implementação continua experimental e opt-in. Fluxo Quick manual foi validado com emuladores locais; clientes não migrados permanecem no caminho compatível. Não há migração ampla, dual-write ou autorização de rollout.
- Integração 19/19 em 2/8/16. Em 32 chamadas, o emulador atingiu deadline e falhou ao iniciar workers; 64/128 não executados. Rules híbridas 4/4; Rules legadas continuam reprovadas. Ver `security-tests/90.91-94-structural-resolution.md`.
- Integração definitiva, HOM e PROD seguem não aprovados. Nenhuma publicação, acesso remoto ou billing ocorreu.

## Addendum 90.90 — recomendação de integração

- O pacote 90.82–90.90 termina como checkpoint experimental. A integração definitiva segue reprovada pelas falhas estritas das Rules legadas, contenção reportada na integração e cobertura incompleta do browser.
- Rollout futuro deve manter um writer por versão do cliente, compatibilidade de clientes/cache durante a janela e Rules callable-only apenas após migração comprovada. Plano detalhado em `security-tests/90.90-rc-consolidation.md`.
- Este addendum não autoriza publicação, escrita remota, acesso a HOM/PROD ou faturamento.

## Addendum 90.89 — raiz do artefato Functions

- O verificador do artefato antes aceitava imports em qualquer pasta do repositório, apesar de o Firebase Functions empacotar somente `functions/`. O entrypoint importava o domínio de `experiments/`, que não estaria presente no pacote implantável.
- O domínio foi movido para `functions/src/booking-service.mjs`; o teste de domínio reusa essa mesma fonte. A verificação agora limita imports à raiz Functions e o dry-run de npm confirmou o pacote fechado.
- Esta correção elimina uma falha estática de empacotamento, mas não valida deploy, IAM, runtime cloud, secrets ou região. Não houve publicação.

## Addendum 90.85 — hardening local e limites observados (2026-12-08)

- Revisão e testes em `security-tests/90.85-backend-security-review.md` confirmam validação server-side e writes transacionais para as callables exercitadas no emulador `demo-ordinium`; isso não valida produção nem IAM real.
- App Check continua explicitamente desligado no runner e ausente nas 82/82 requests analisadas. Sessões anônimas continuam sem contenção agregada: a quota é por UID e pode ser contornada ao criar outro UID.
- Estratégia de rollout exige providers compatíveis, telemetria autorizada em homologação e enforcement progressivo por callable. Não consumir tokens de uso único até confirmar compatibilidade e retries; rollback de enforcement deve estar pronto.
- O verificador do grafo production confirma exclusão do seed/diagnóstico, mas não substitui scanner no artefato construído nem verificação de IAM/secrets. Nenhuma publicação ou configuração remota foi executada.

- **Data:** 2026-12-07
- **Status:** proposta em avaliação; a direção híbrida foi selecionada pelo responsável, sem autorização para integração definitiva, faturamento, deploy ou migração.
- **Escopo desta decisão:** avaliar migração incremental das operações críticas e registrar uma PoC isolada.

## Contexto e evidência

O checkout usa Firebase Hosting, Authentication, Firestore e Firestore Rules. Não existe diretório de Functions e `firebase.json` não configura Functions. `firebase-admin` e `firebase-functions` não estão instalados no checkout nem disponíveis nas dependências locais consultadas. A política desta fase veda instalação e rede.

A última prova integral preexistente passou 58/58 no runner, mas o log local indicou 62 limites de 1.000 expressões, 3 erros `matches`, 6 erros nulos e 94 timeouts de lock. O runner não distinguia `permission-denied` esperado de falhas de avaliação. Medições isoladas confirmaram limites nos conflitos, preço/duração inválidos, disputa 2/8/16 e lock proibido; timeouts concentraram-se nas disputas 8 e 16. O emulador não mede capacidade de produção.

## Alternativas

| Critério | A. Somente Firestore Rules | B. Híbrida com Cloud Functions | C. Backend dedicado |
|---|---|---|---|
| Segurança | Forte para autorização declarativa e CRUD simples. O orçamento de expressão limita as regras atuais de booking; funções não podem consultar ambiente confiável. | Admin SDK ignora Rules; cada verificação precisa ser repetida no serviço. Com transação server-side, validações e idempotência podem ser centralizadas. Regras devem negar gravações diretas incompatíveis após a migração. | Controle máximo sobre identidade, validação, filas, quotas e segregação de ambiente; exige construir e auditar mais controles próprios. |
| Escalabilidade | Sem invocação adicional, mas locks de um profissional/dia e limites de regra continuam gargalos. Não há previsão de capacidade. | Escala gerenciada e concorrência transacional no Firestore; quotas, retries e limites de instância precisam ser configurados e medidos. | Pode adotar filas e particionamento específicos; dimensionamento e alta disponibilidade ficam sob responsabilidade do projeto. |
| Manutenibilidade | Menos componentes, porém regras complexas são difíceis de testar e depurar. | Separa UX de política de reserva; requer versionar API, DTOs, tratamento de erros e contrato de dados. | Mais liberdade, mas aumenta código, pipeline e operação. |
| Latência | Uma gravação cliente pode ser direta e curta quando a regra aprova. | Mais uma chamada autenticada e execução de função; região próxima ao Firestore e warm instances podem reduzir variação, com tradeoff de custo. | Depende de região, rede, pool e desenho; não há benefício garantido sem medição. |
| Custos | Sem custo de invocação backend; leituras/escritas Firestore e tráfego continuam. | Adiciona invocações, CPU/memória, logs e possíveis leituras/escritas. Billing/plano necessário para produção deve ser confirmado com preços atuais antes de habilitar. | Adiciona compute, rede, observabilidade, armazenamento, plantão e operação; tarifa depende do provedor. |
| Operação e fornecedor | Menor operação, dependência Firebase alta. | Mantém dependência Firebase/Google e acrescenta deploy/monitoramento de Functions. | Pode reduzir dependência de runtime, mas aumenta integração com Auth, Firestore ou migração do banco; não elimina lock-in automaticamente. |
| Cinco perfis | Permissões seguem distribuídas entre cliente e regras. | Super Admin, gestor, profissional, cliente registrado e cliente rápido seguem usando Auth/Rules para leitura e demais tarefas; a criação de reserva passa pela função. | Identidade e sessão precisam ser integradas para os cinco perfis e para a experiência anônima. |
| KDS | Mantém listeners e mutações atuais. | Pode manter a coleção/schema `bookingRequests`; KDS segue ouvindo Firestore. Transições de status e auditoria ficam em Rules até outra fase. | Teria de preservar feed/contrato Firestore ou introduzir API/socket; risco alto de regressão no KDS. |
| PWA e Safari/iOS | Fluxo atual preservado. | `fetch` HTTPS/callable com ID token funciona em browser/PWA se CORS, erros e sessão forem testados; offline continua sem criar reserva, como hoje. | Mais configuração de CORS, sessão, certificados e compatibilidade Safari; precisa homologação física. |
| Regressão | Baixo delta de arquitetura, mas permanecem limites e regras difíceis de observar. | Regressão moderada/alta concentrada no endpoint; rollout gradual e mesmo schema reduzem impacto. | Risco alto por substituição de identidade, persistência e pipelines. |

## Recomendação

Recomendo a **alternativa B** para criação/cancelamento de reserva e operações de demonstração que exigem bloqueio por ambiente. Manter o frontend, Hosting, Authentication, Firestore, Rules, KDS e os CRUDs simples onde as regras são claras. A recomendação é incremental, não autoriza integração, deployment ou remoção do fluxo atual.

O Admin SDK bypassa as Rules. Cada callable deve validar token Firebase via contexto autenticado verificado, verificar App Check quando disponível, resolver UID/provedor/e-mail verificado, consultar acesso/assinatura e cadastro do cliente, validar dados no servidor, executar a transação, gravar auditoria e aplicar rate limit. A função não deve aceitar `org`, role, preço, duração ou `uid` como prova de autorização. `org` é uma seleção pública que precisa ser validada contra acesso do estabelecimento; o `uid` vem do contexto Auth.

O bloqueio de escrita direta só deve ser introduzido quando o endpoint e todos os clientes estiverem homologados. Rules então negam criação direta em `bookingRequests`, alteração correspondente em `bookingLocks` e gravação de `quickLimits` por clientes, preservando leitura do KDS e transições ainda não migradas conforme matriz explícita. Não é seguro desligar regras sem essa migração coordenada.

## PoC disponível

`experiments/booking-service-poc/` implementa o domínio da reserva, cancelamento, idempotência e gate de seed sobre um repositório em memória serializado, sem pacotes externos. **Não é Cloud Function nem prova integração Firestore/Admin SDK.** Serve para validar lógica pura e casos negativos. Não comprova Auth real, concorrência distribuída, commits do Firestore, CORS, App Check ou ambiente de produção.

`node --test experiments/booking-service-poc/booking-service.test.mjs` passou 13/13. O repositório em memória faz serialização global, portanto esse resultado prova invariantes lógicas no protótipo, não comportamento/capacidade do Firestore Emulator.

## Carga fictícia

O endpoint só deve ser exportado em builds DEV/HOM autorizados, usando project ID e ambiente de deployment confiáveis. Cada chamada exige token verificado, permissão de gestor proprietário e um contrato separado dos documentos comerciais. Em PROD, o módulo e a rota não são empacotados; chamada direta deve retornar indisponibilidade. Isso impede o módulo privilegiado de geração. Não impede que um gestor autorizado cadastre manualmente um serviço com nome de demonstração pelas telas CRUD legítimas.

## Custos — fórmulas, não cotações

Não houve acesso à rede e nenhuma tarifa atual foi verificada; não apresento preço monetário de Functions, Firestore, logs, egress ou build. A assinatura de referência continua R$ 89,90/mês, não confundida com receita líquida.

Premissas mensais de cenário: 3 profissionais por estabelecimento; 200 reservas bem-sucedidas por estabelecimento; 1,30 tentativas de criação por reserva bem-sucedida; 0,05 cancelamento por reserva; 30 leituras públicas de catálogo por reserva (existentes fora da função). Cada tentativa server-side lê de 8 a 11 documentos (1–3 serviços; cliente registrado pode adicionar 1 leitura); 5 gravações por criação (reserva, lock, quota, idempotência, auditoria). Cada cancelamento estima 4 leituras e 2–3 gravações. Repetições de transação podem aumentar leituras. São contagens de desenho, não medições/cotações.

| Estabelecimentos | Profissionais | Reservas concluídas | Invocações estimadas (criação + cancelamento) | Leituras Firestore estimadas | Gravações Firestore estimadas | Leituras públicas de catálogo (fora da função) |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 3 | 200 | 270 | 2.120–2.900 | 1.320–1.330 | 6.000 |
| 10 | 30 | 2.000 | 2.700 | 21.200–29.000 | 13.200–13.300 | 60.000 |
| 50 | 150 | 10.000 | 13.500 | 106.000–145.000 | 66.000–66.500 | 300.000 |
| 100 | 300 | 20.000 | 27.000 | 212.000–290.000 | 132.000–133.000 | 600.000 |
| 500 | 1.500 | 100.000 | 135.000 | 1.060.000–1.450.000 | 660.000–665.000 | 3.000.000 |

Fórmula mensal: `custo total = invocações/1.000.000 × tarifa_invocação + CPU_segundos × tarifa_CPU + GB_segundos × tarifa_memória + leituras/100.000 × tarifa_leitura + gravações/100.000 × tarifa_gravação + GB_logs × tarifa_ingestão/armazenamento + egress_GB × tarifa_egress`. Confirmar unidades, franquias, região, plano, retenção e preços vigentes antes de calcular valores. Gastos de Functions normalmente requerem billing associado à conta Firebase; condição/plano exatos devem ser confirmados no console antes de qualquer ativação. Nenhum billing foi habilitado.

## Plano de migração e rollback

1. Substituir o repositório em memória por adaptador Admin SDK e executar apenas com Firestore/Auth emuladores instalados localmente; validar auth claims reais e transaction behavior.
2. Adicionar harness da Cloud Functions Emulator e App Check de teste; sem rede, instalação autorizada e serviços remotos desligados.
3. Rodar os mesmos cenários Rules e Functions com fixtures isoladas; guardar logs separados. Incluir tenant adversarial, valor adulterado, idempotência, concorrência, falha na última gravação, órfãos e seed PROD.
4. Integração DEV futura em modo controlado: liberar endpoint só para clientes RC, registrar métricas sem PII, validar KDS/fluxos rápidos e não gravar em duplicidade. Shadow mode só pode validar sem efetuar segunda reserva.
5. Quando clientes estiverem migrados, alterar Rules no mesmo release coordenado para negar escrita direta e preservar reads/transições explicitamente aceitas.
6. HOM e publicação dependem de autorização separada.

Rollback: manter o frontend/versão anterior e o adaptador Firestore direto sob flag DEV enquanto a nova rota não é padrão. Antes de bloquear writes diretos, guardar revisão de Rules e artefato anterior. Depois do bloqueio, rollback exige reverter coordenadamente Rules e Hosting para a versão compatível; não reabrir permissões globais. Nunca alternar dois escritores ativos para o mesmo pedido.

## Dependências e pendências

Para PoC Firebase executável faltam versões locais aprovadas de `firebase-admin`, `firebase-functions`, configurações do Functions Emulator e, para identidade ponta a ponta, Authentication Emulator. Nenhuma dependência foi instalada. Confirmar tarifas/plano, App Check DEV, regra de autenticação por perfil, região, política de logs, retenção, quotas e participação do usuário antes de integração.

## Mapeamento do diagnóstico (emulador `demo-ordinium`)

| Ocorrência inicial | Cenário/teste isolado | Regra/causa | Estado depois da correção local |
|---|---|---|---|
| 2 limites | `security.test.mjs:23`, agenda com 48 locks preexistentes | `firestore.rules:225–274` (`noOverlap`) e `:310–311` (`allow create/update` do lock); limite de capacidade segue recusado por `assertFails`, mas avaliação pode atingir teto | Permanece; precisa simplificação sem reduzir checagens de sobreposição. |
| 6 limites | `security.test.mjs:24,31,32`, conflito normal, última posição e meio da agenda cheia | `firestore.rules:225–274`, `:293–300` (`customerAppend`) e `:310–311`; `assertFails` não distingue conflito de teto | Permanece; testes isolados repetidos: 6/6. |
| 2 limites | `security.test.mjs:25`, preço adulterado | `firestore.rules:398–404` (`validBundle484`), `:456–477` (`validBooking`/create) e quick limit `:406–412` | Permanece. |
| 2 limites | `security.test.mjs:26`, duração adulterada | `firestore.rules:293–300` lock e `:398–404`, `:447–477` booking | Permanece. |
| 4 limites | `security.test.mjs:14,57,58`, funcionário tenta criar lock e gestor tenta sobrescrever/apagar lock | `firestore.rules:225–274`, `:290–311`; o teste de funcionário e os testes HOM usam gravações proibidas sem booking correspondente | Permanece mesmo com `existsAfter`; erros nulos desses caminhos agora são 0. |
| 2 limites | `security.test.mjs:33`, duas reservas no mesmo horário | Regras de quick limit `:406–412`, booking `:456–477` e lock `:293–311` | Permanece. |
| 14 limites | `security.test.mjs:51`, oito concorrentes pelo mesmo horário | Regras de `quickLimits`, `bookingRequests`, `noOverlap`/lock; oito writes disputam os mesmos documentos | Permanece; teste também verifica invariantes finais. |
| 30 limites | `security.test.mjs:54`, dezesseis concorrentes pelo mesmo horário | Mesmas regras; mais tentativas avaliam os mesmos caminhos antes da recusa | Permanece; teste confere um lock, booking e quota do vencedor. |
| 3 erros `matches` | `security.test.mjs:76`, campo `start=900` numérico | `firestore.rules:325–335` (`day57`, chamada a `.matches` sem validar o tipo primeiro) | Corrigido com `start is string`; filtros `sete` e `tipo` passaram, 0 teto e 0 erro `matches`. |
| 6 erros nulos | Writes de lock sem reserva final e cenário de duração adulterada | `firestore.rules:293–300`: a regra tentava ler booking referenciado sem `existsAfter` e sem validar `time`/`duration` antes | Corrigido com `existsAfter`, checagem de tipo/campos; execução integral final registrou 0 nulos. |

Soma dos limites por categorias exclusivas = 62; o teste de duração aparece no filtro combinado de locks, mas foi contado uma vez. Os rótulos por linha identificam casos de teste, não presumem que todas as recusas daquele caso eram funcionais.

## Fase C — backend Firebase experimental (2026-12-07)

### Implementação local

- Branch local: `exp/90.69-phase-c-firebase-backend`, baseada em `8a6cbaa` (Fase B). `main`, `baseline-90.68-rc`, `b508587` e `8a6cbaa` permanecem preservados; sem push, merge ou deploy.
- Instalados `firebase-admin@14.5.1` e `firebase-functions@7.4.0`, Node >=22, em `functions/` com lockfile novo. `npm audit` informou zero vulnerabilidades no pacote Functions. O lockfile legado não foi regenerado.
- `firebase.phase-c.json` configura Functions/Auth/Firestore/UI somente em `127.0.0.1`; comandos usam `--project demo-ordinium`. O guard da aplicação exige `FUNCTIONS_EMULATOR=true`, projeto demo e emuladores Auth/Firestore locais. `.firebaserc` continua com default DEV `ordinium-7e14f`, sem comando Firebase implícito.
- Callables `createBooking` e `cancelBooking` usam Auth Admin verificado e Firestore Admin transacional; adaptador mantém o núcleo de domínio independente. O body não autoriza UID, papel, preço ou duração. Idempotência, limites por UID, isolamento de tenant, autorização e auditoria ficam no servidor. Agendamento anônimo permanece sem OTP obrigatório; conta registrada exige e-mail verificado e cadastro vinculado.
- `seedDevDemo` só é exportada durante a execução dos emuladores demo e grava fixture diagnóstica isolada em `devSeedRuns`, não reserva comercial. Sem exportação de seed num módulo iniciado fora desse ambiente.
- A ausência da callable em um artefato PROD implantável **não foi validada**: este pacote deliberadamente aborta inicialização fora dos emuladores locais e não há build/deploy de produção autorizado. A próxima etapa precisa provar a exclusão no bundle/manifest, sem acesso remoto.
- `firestore.hybrid.rules` é cópia experimental; `firestore.rules` permanece intacta como referência. O híbrido nega writes diretos de booking, lock e quota e permite as transições KDS testadas.

### Resultados e bloqueios comprovados

- Node TAP híbrido: 19/19 passaram, incluindo Auth/Callable/Firestore, sessão anônima sem OTP, rejeição de payload privilegiado, idempotência, conflito sem escrita parcial, cancelamento, seed DEV, independência de horário/profissional/unidade e corridas de 2, 8, 16 e 32 (um único vencedor por lock). Isto prova comportamento no emulador, não capacidade de produção.
- Rules híbridas: 4/4 assertions concluídas; gestor confirma e profissional atualiza status KDS. **A negação do cancelamento direto emite `evaluation error` nas Rules**; portanto `assertFails` não prova bloqueio funcional nesse caminho. Aprovação da integração segue bloqueada até eliminar o erro e repetir o teste sem mensagens de avaliação.
- Suíte legada separada: 58/58 no runner, mas o log contém expressões excedidas, avaliação inválida e `Transaction lock timeout`. Um runner verde não torna as rejeições válidas; a QA 90.69 continua reprovada para release.
- Functions log registrou `app=MISSING` e `auth=VALID`. Auth foi verificado; App Check não foi apresentado nem forçado localmente (`enforceAppCheck` é opt-in). Isto não mede attestation real nem bloqueia criação repetida de sessões anônimas.
- Auth Emulator foi iniciado localmente. Não houve teste de usuário real/e-mail/SMS. Functions Emulator local não acessa Cloud Run, IAM, Cloud Build nem tarifas faturadas.

### Estimativa mensal de custo — USD, referência consultada em 2026-12-07

Estimativa indicativa, agregada por um projeto Firebase/Cloud Billing, sem câmbio para BRL. Tarifas em USD e franquias são as páginas oficiais consultadas. Functions Gen2 usa tarifação Cloud Run; a região configurada é `southamerica-east1` (São Paulo), classificada Tier 2. Como o preço final regional depende do calculator e da SKU/CPU efetiva, a tabela usa preço público base de Cloud Run e apresenta sensibilidade de +40% apenas sobre CPU como margem de planejamento, não como cotação ou multiplicador oficial de Gen2. Firestore usa preço de referência publicado: US$0,03/100k leituras e US$0,09/100k gravações; franquias por projeto: 50k leituras/dia e 20k gravações/dia.

Premissas de cenário por estabelecimento/mês: baixo 100, médio 300 e alto 600 reservas concluídas; 1,30 tentativas de criação + 0,05 cancelamento por reserva; 42,55 leituras totais (30 de catálogo público + backend), 6,625 gravações por reserva; 1 vCPU, 256 MiB, duração média 0,3/0,6/1,0 s por chamada, egress 10 KiB por chamada, logs 1 KiB por chamada. Free tiers compartilhados: 2 milhões de requests, 180k vCPU-s, 360k GiB-s, 5 GiB egress (Cloud Functions/Cloud Run, sujeito a região/conta), Firestore conforme limites diários, Logging 50 GiB/mês, Cloud Build 2.500 minutos/mês. Artifact Registry: pressupõe 1 GiB retido agregado; 0,5 GiB livre e excedente pelo preço horário oficial, cerca de US$0,05/mês. A tabela inclui esses US$0,05 fixos de storage. Assume um build de 1 minuto/mês, sem custo sob franquia.

| Estabelecimentos | Receita bruta referência (R$/mês) | Baixo (USD/mês) | Médio (USD/mês) | Alto (USD/mês) |
|---:|---:|---:|---:|---:|
| 1 | 89,90 | 0,05 | 0,05 | 0,05 |
| 10 | 899,00 | 0,05 | 0,05 | 0,05 |
| 50 | 4.495,00 | 0,05 | 0,05 | 0,05 |
| 100 | 8.990,00 | 0,05 | 0,05 | 0,38 |
| 500 | 44.950,00 | 0,24 | 1,87 | 10,08 |
| 1.000 | 89.900,00 | 0,93 | 6,19–6,80 | 25,74–31,79 |

Os intervalos de custo mostram a sensibilidade de CPU; não incluem suporte, pagamentos, impostos, backups/PITR, tráfego de Hosting, notificações/SMS, e-mail, consultas/escuta KDS fora dos 30 reads de catálogo, novas contas de billing, aumentos de retenção, picos, cold start ou retry além da premissa. Os 5 GiB gratuitos de egress não são garantia universal de Cloud Run em toda configuração; valide no calculator antes de qualquer billing. A mensalidade de R$89,90 é receita bruta de referência, não comprovação de cobrança nem margem líquida. Não ativar billing nesta fase.

Fontes tarifárias oficiais consultadas: [Cloud Run](https://cloud.google.com/run/pricing), [Firestore](https://cloud.google.com/firestore/pricing), [planos Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [FAQ de Functions e franquias](https://firebase.google.com/docs/functions/faq-and-troubleshooting), [Cloud Build](https://cloud.google.com/build/pricing), [Artifact Registry](https://cloud.google.com/artifact-registry/pricing), [Cloud Logging](https://cloud.google.com/products/observability/pricing).

### Integração e rollback

Não substituir frontend nesta fase. Antes de integração definitiva: corrigir avaliações inválidas nas Rules legadas, repetir log checker sem erros, executar preflight/estáticos/legados/integrados, decidir App Check/abuso anônimo, auditar claims de cada perfil e testar fluxo físico de cliente/KDS. A integração futura deve mudar cliente e regras coordenadamente para que cliente RC use callable e os clientes antigos nunca recebam um caminho incompatível. Evitar dual-write; preservar formato dos documentos consumidos pelo KDS. Rollback exige restaurar, no mesmo release, Hosting/clientes compatíveis e Rules que aceitem exatamente esse cliente; reabrir temporariamente o write direto somente com rollback aprovado e janela controlada. Backend, caches e dados existentes devem ser compatíveis antes do rollout. Nada disso foi implantado nesta fase.

### 90.70–90.71 — decisão e estado

- Rules híbridas agora negam updates diretos de reservas; transições KDS passam por callable com autorização server-side e gravações conjuntas de status/lock/fidelidade/comissão/auditoria.
- Seed saiu do grafo production e está num entrypoint DEV separado, limitado a `demo-ordinium` local. Verificação estática passou sem deploy.
- Suíte híbrida: 4/4 TAP, sem erros no log. Suíte legada: 58/58 TAP, mas 29 expressões acima do teto, 171 avaliações inválidas e 46 timeouts na rodada final. Reprovação para integração mantém-se.
- O cliente web ainda não foi migrado. Antes de ativar as Rules híbridas, migrar todos os escritores de booking/status e preparar rollback conjunto de Hosting, Rules, Functions e locks sem dual-write.
- Callables locais de create/cancel/transition/reschedule foram exercitadas com Auth/Firestore emulados: 19/19 TAP, stress de slot em 2/8/16 e 82 eventos (48 sucesso, 34 rejeições esperadas). Percentis p50/p95/p99 dos sucessos: 123/530/3.151 ms; 8,13 leituras por chamada bem-sucedida, 148 escritas totais e 2 retries. P99 reflete emulador/contenção; não inferir SLO de produção.
- Limite: App Check `MISSING` em todas as chamadas observadas; enforcement real e prevenção de múltiplas sessões anônimas ainda exigem rollout/configuração externa.
- Em teste de consistência, oito retries simultâneos da mesma chave produziram só um reagendamento efetivo e uma única auditoria; cancelamentos simultâneos não duplicaram a auditoria. Duas reservas em slots distintos, ao reagendar para o mesmo alvo, tiveram um único vencedor e locks de origem/destino coerentes.
- Stress de 32 falhou, não por uma negação válida: 31 chamadas expiraram com `deadline-exceeded`, e o checker contou 93 falhas do worker Functions Emulator. 64/128 foram omitidos. Isso é limite observado do emulador local, não evidência de desempenho da infraestrutura real.

### 90.73 — recalibração do modelo de custo (2026-12-07)

Atualiza e substitui a tabela antiga acima para planejamento 90.73; estimativa mensal agregada em um projeto, moeda USD, região alvo `southamerica-east1` (São Paulo). O valor regional faturado precisa ser confirmado no Pricing Calculator com configuração real de CPU/concurrency. A tabela usa preços públicos de referência e uma sensibilidade separada de CPU; não é cotação. Mensalidade bruta de referência: R$ 89,90 por unidade, sem conversão cambial.

Premissas por unidade/mês: baixo/médio/alto = 100/300/600 reservas; 90% concluídas e 10% canceladas; média de 2,9 invocações por reserva (3 para concluída, 2 para cancelada); 28,7 leituras e 10,3 gravações Firestore por reserva, incluindo consultas do fluxo cliente e backend; 4 KiB armazenados por reserva/mês, retenção modelada por 12 meses; 1 vCPU, 256 MiB, 0,5 s por invocação; logs de 1 KiB/invocação; zero instâncias mínimas. São hipóteses de dimensionamento, não medições de produção. Os testes locais observaram cerca de 9 leituras e 5 escritas para criação isolada; taxas de cancelamento/reagendamento/KDS foram agregadas no modelo por reserva.

Franquias adotadas no modelo: Firestore default database 50.000 leituras/dia, 20.000 gravações/dia e 1 GiB; aproximadas por 30 dias. Cloud Run request-based: 2 milhões de requests, 180.000 vCPU-segundos e 360.000 GiB-segundos; usamos os dois limites menores da página pública em comparação com a FAQ de Cloud Functions (200.000 CPU-segundos/400.000 GiB-segundos). O modelo supõe que não há outro projeto consumindo as franquias compartilhadas da conta de billing. Preço base publicado: US$ 0,40/milhão de requests, US$ 0,000024/vCPU-s, US$ 0,0000025/GiB-s. Firestore de referência: US$ 0,03/100 mil reads e US$ 0,09/100 mil writes. Operações e armazenamento Firestore variam por localização; valores finais devem ser recalculados para São Paulo. Cloud Logging: 50 GiB/mês grátis assumidos; 1 KiB/evento fica abaixo da franquia nos cenários normais. Cloud Build: 2.500 minutos grátis, assumido um build de 1 minuto/mês. Artifact Registry: 1 GiB total por projeto; 0,5 GiB grátis e 0,5 GiB excedente, cerca de US$ 0,05/mês. Para funções Gen2 é obrigatório Blaze vinculado a billing, embora o Emulator Suite local opere sem faturamento.

| Estabelecimentos | Receita bruta ref. (R$/mês) | Baixo (USD/mês) | Médio (USD/mês) | Alto (USD/mês) |
|---:|---:|---:|---:|---:|
| 1 | 89,90 | 0,05 | 0,05 | 0,05 |
| 10 | 899,00 | 0,05 | 0,05 | 0,05 |
| 50 | 4.495,00 | 0,05 | 0,05 | 0,11 |
| 100 | 8.990,00 | 0,05 | 0,11 | 0,39 |
| 500 | 44.950,00 | 0,24 | 3,52 | 12,45 |
| 1.000 | 89.900,00 | 1,38 | 12,45 | 30,32 |

Fórmulas: `calls = estabelecimentos × reservas × 2,9`; reads/writes/storage são os multiplicadores acima; tarifa por operação incide apenas sobre consumo acima das franquias agregadas. O total inclui US$ 0,05 fixos de Artifact Registry excedente por projeto, não por estabelecimento. Sensibilidade de +40% é aplicada apenas ao excedente de CPU: não é multiplicador oficial de região. Com ela, 500 unidades no cenário alto ficam em cerca de US$ 14,90/mês; 1.000 no médio, US$ 14,90; 1.000 no alto, US$ 36,94.

Pico de abuso ilustrativo: 10 milhões de chamadas rejeitadas em 50 ms CPU e 1 KiB de log cada, sem leituras/escritas, aumentariam a conta estimada em cerca de US$ 15,20/mês (8 milhões acima da franquia de requests + 500 mil vCPU-s acima da franquia já consumida pelo baseline de 1.000 unidades alto). Os 10 GiB de log cabem nos 50 GiB grátis pressupostos; egress, consultas externas e proteção de camada de rede foram excluídos. Esse cálculo mostra que Auth e quota por UID não limitam abuso distribuído entre contas anônimas.

Não incluído: egress variável, Hosting/CDN, tráfego de clientes, leituras de listeners KDS acima da premissa, backups/PITR/TTL, SMS/e-mail/push, logs acima da franquia, Artifact Registry além da hipótese, builds além do gratuito, suporte, impostos, câmbio e abuso com tráfego de dados. Picos reais podem exceder o modelo; configure quotas/limites por instância, alertas de budget e limites por IP/app antes de produção. Budget não é hard cap e não impede consumo acima do valor.

Fontes oficiais consultadas em 2026-12-07: [Cloud Run Gen2 pricing](https://cloud.google.com/run/pricing), [Firestore pricing e franquias](https://cloud.google.com/firestore/pricing), [Cloud Functions FAQ: Blaze e franquias](https://firebase.google.com/docs/functions/faq-and-troubleshooting?hl=en), [Cloud Build](https://cloud.google.com/build/pricing), [Artifact Registry](https://cloud.google.com/artifact-registry/pricing), [Free Tier do Google Cloud Logging](https://docs.cloud.google.com/free/docs/free-cloud-features?hl=en), [Firebase App Check](https://firebase.google.com/docs/app-check), [App Check para callable Functions](https://firebase.google.com/docs/app-check/cloud-functions?authuser=19). Sem billing ativado.

#### App Check e contenção de abuso

- App Check é suportado em callable Functions. Preparação local: opção `ORDINIUM_ENFORCE_APP_CHECK` opt-in, logs contam `valid/missing`; as 82 chamadas desta rodada vieram `MISSING`. Não há attestation local nem enforcement testado.
- Rollout recomendado: instrumentar cliente e providers (web reCAPTCHA Enterprise; iOS App Attest/DeviceCheck; Android Play Integrity); observar métricas por versão/unidade sem bloquear; conferir clientes legados e Quick; ativar enforcement progressivamente somente após compatibilidade comprovada. App Check reduz abuso mas não o elimina. Continua permitido Auth anônimo e agendamento sem OTP.
- Reuso de token permanece possível dentro do TTL; proteção contra replay por App Check não foi configurada. Idempotência/transações controlam repetição de operação, mas não substituem quotas globais, rate limit por IP, limites de instância e monitoramento de consumo.
- A Central de Saúde do Super Admin continua consumindo `devHealth`; conectar logs de infraestrutura à tela demandaria pipeline/serviço de métricas e regras novas. Não foi adicionado write por chamada (que aumentaria custo e criaria documento quente).

### 90.74 RC — auditoria, integração coordenada e rollback

#### Matriz de risco e decisão

| P | Risco residual | Resultado verificado | Condição de saída |
|---|---|---|---|
| P0 | Falha funcional/avaliativa nas Rules legadas | Suíte 58/58 TAP; checker: 29 limites de expressão, 171 avaliações inválidas, 46 timeouts | Refatorar sem regredir operações legítimas; zero avaliação inválida/limite/timeout e asserts complementares por motivo |
| P0 | Incompatibilidade cliente ↔ Rules híbridas | Cliente atual faz writes diretos; híbrido os nega explicitamente | Migrar create/cancel/reschedule/KDS para callables; testar todos clientes/cache e cortar sem dual-write |
| P1 | Abuso por sessão anônima / App Check ausente | 82/82 requests sem attestation; quota é por UID e não evita múltiplas contas | Providers nos clientes, observabilidade e enforcement gradual pós compatibilidade; limitar quota/IP/instância |
| P1 | Stress local 32+ | 32 concorrentes falhou com 93 erros de worker e 31 deadlines; 64/128 não executados | Reexecutar em ambiente dimensionado; limite local não permite alegação de capacidade de produção |
| P1 | Validação visual da migração não feita | Nenhuma alteração de UI; Safari/iOS, responsividade, acessibilidade e cliente migrado sem prova | Homologação visual/funcional antes de piloto |
| P2 | Custo regional estimado, não observado | Modelo USD por unidade/cenário; egress e vários serviços omitidos; billing não ativo | Pricing Calculator com SKU/região final, quotas e monitoramento antes de qualquer billing |
| P2 | Logs não alimentam Central de Saúde | JSON estruturado em Functions Emulator; sem agregador persistente | Projetar painel agregado sem gravar um documento por chamada |
| P2 | Artefato de produção só verificado estaticamente | Scanner de import graph passou; sem build/deploy de produção | Inspecionar artefato/manifest de CI e runtime em janela autorizada |

#### Sequência futura de integração e rollback

1. Resolver e retestar o P0 legado até checker sem avaliação inválida, teto de expressão ou timeout; revisão de papel, assinatura e KDS em Rules.
2. Migrar uma única vez todos os writes de cliente de create/cancel/reschedule/status para callables; preservar campos/tipos atuais consumidos pelo KDS. Não manter gravação paralela nem dual-write.
3. Rodar clientes web/callables/rules juntos em DEV local com perfis, App Check em modo de observação, e versões/cache; o fluxo Cliente Rápido permanece anônimo sem OTP.
4. Em uma janela futura expressamente autorizada, adicionar backend compatível; publicar cliente callable enquanto as Rules antigas ainda mantêm compatibilidade e sem ambos os escritores ativos; após adoção comprovada e telemetria, ativar Rules que fecham writes diretos.
5. Rollback: restaurar primeiro Rules compatíveis com o cliente antigo; depois voltar Hosting/service worker ao marcador anterior e desativar feature callable no cliente novo. Manter backend enquanto houver cliente novo ativo; preservar reservas, bookingLocks, KDS, auditoria e fidelidade. Nunca limpar dados nem usar dual-write para “sincronizar”.

Esta ordem é proposta, não execução. Não houve alteração de HOM/PROD, deploy, push, merge ou billing; a recomendação de integração local nesta RC é **reprovada** pelos bloqueios P0.

### Retomada 90.75–90.81 RC — evidência e decisão (2026-12-08)

O helper de Rules agora exige código `permission-denied` sem avaliação inválida. Na referência legada, 37/58 casos passaram e 21 falharam; o log checker contou 58 limites de expressão, 318 evaluation errors e 110 correspondências de abort/lock timeout. São contagens textuais e não identificam falhas únicas. Rules legadas não foram alteradas nesta retomada e permanecem reprovadas.

Foi testada uma consolidação local das consultas de catálogo em `validBundle484`; depois de corrigir nomes reservados de Rules, a suíte manteve 21 falhas e a contagem de avaliação inválida aumentou para 376. O experimento foi revertido, sem mudança final de regras.

A integração `demo-ordinium` terminou 19/19 com 82 eventos: 48 sucesso e 34 recusas esperadas; p50/p95/p99 107/531/3.730 ms, 8,125 leituras por sucesso, 148 escritas e 2 retries. Há quatro mensagens textuais de timeout de lock e App Check `MISSING` em 82/82; portanto, esses números não demonstram disponibilidade/concor­rência limpa nem atestação. 32/64/128 não foram executados nesta retomada. Preflight, seis estáticos, domínio, gateway, policy e grafo de artefato passaram; Rules híbridas 4/4 com checker limpo.

Não houve E2E visual: Playwright/Puppeteer e navegador não estavam disponíveis localmente, e não houve download. `npm audit` permaneceu pendente por ausência de rede. A recomendação da RC continua **reprovada para integração local definitiva** até correção das Rules legadas, esclarecimento dos timeouts, E2E por perfil e auditoria de dependências. O plano de rollback da seção acima permanece proposto e não executado; sem deploy, push, merge, alteração remota ou faturamento.

### Revalidação de engenharia 90.101–90.105 — 2026-12-08

A avaliação arquitetural não muda: o backend callable permanece experimental e restrito a execução local/demo até completar a migração dos writers, eliminar erros de avaliação de Rules legadas e esclarecer lock timeouts sob concorrência. A reexecução 2/8/16 terminou 19/19 TAP e quatro blocos de timeout no log; isso não prova capacidade operacional. O checker foi ajustado para não ocultar tais eventos e teve 9/9 testes unitários. E2E browser, auditoria npm e attestation real App Check continuam pendentes. Decisão: reprovada para integração local definitiva; HOM não avaliada; PROD inelegível. Evidências em `security-tests/90.101-105-engineering-package-status.md`.
