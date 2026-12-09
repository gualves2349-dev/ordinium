# Roteiro priorizado — proposta 90.69

## Fechamento 90.82–90.90 RC (2026-12-08)

- Checkpoint experimental local concluído com commits independentes; hashes e evidências em `security-tests/90.90-rc-consolidation.md`.
- Integração definitiva reprovada: 21 negativas legadas sem causa comprovada, checker com quatro correspondências de abort/lock timeout, E2E incompleto e App Check ausente.
- 90.89 corrigiu import de domínio externo à raiz Functions e fechou o verificador do grafo; npm pack dry-run passou. Isso não valida produção.

## Nota 90.88 — UI e listeners

- A auditoria estática identificou quatro listeners de fidelidade anexados no Quick antes de existir booking, embora o painel fique oculto. Depois de completar o E2E, avaliar adiá-los até o primeiro atendimento sem perder atualização em tempo real, BFCache ou fidelidade.
- Breakpoints de desktop/mobile estão descritos em `security-tests/90.88-static-ux-performance.md`; a inspeção visual só cobriu login de gestor 1035×700. Testes 320/360/390/768 px, acessibilidade e Safari/iOS continuam gate local.

## Decisão da retomada 90.75–90.81 (2026-12-08)

- 90.75 segue bloqueadora: 21/58 negativas legadas falharam por erros de Rules; nenhuma otimização insegura foi mantida.
- 90.76–90.79 têm incrementos locais testados em gateway, cliente rápido, transições callable, gestão de listeners e política App Check; migração do frontend permanece opt-in local, sem E2E.
- 90.80 permanece pendente para E2E visual/responsividade e fluxos por perfil. 90.81 documenta a auditoria e a decisão, sem promover o release.
- Integração local definitiva reprovada: Rules legadas não comprovadas, timeouts de lock no emulador sob concorrência, App Check ausente e validação de browser não realizada.

## 90.75–90.76 — checkpoint local (2026-12-07)

- **90.75 pendente/bloqueadora:** asserções legadas agora distinguem `permission-denied` de erros internos. Rules permanecem no baseline 90.74 porque tentativas de refatoração introduziram falhas. Próximo passo: reduzir custo de avaliação e eliminar acessos a dados ausentes, mantendo operações funcionais e checker sem ocorrências.
- **90.76 parcial:** contrato e adaptadores callable/legado foram criados e têm 9 testes unitários aprovados.
- **90.77 parcial:** transições de status da interface principal estão atrás de configuração somente loopback/demo e callable explícito, sem fallback. Falta E2E por perfil e outros writes de booking.
- **90.79 parcial:** cliente rápido usa create callable em demo loopback e não recai para batch direto quando a chamada falha; listeners são descartados em pagehide e restaurados de BFCache. A revisão não mediu latência nem consumo, e não houve E2E visual.
- **90.78 parcial:** opções oficiais de enforcement/consumo App Check são configuráveis explicitamente e testadas; ambas ficam desligadas no emulador. Falta observar tráfego attested, configurar enforcement remotamente em fase autorizada e fechar mitigação de múltiplas sessões anônimas.
- **90.80 e 90.81 pendentes:** executar E2E visual/responsividade e auditoria final. Não promover o gate de callable para remoto enquanto Rules e os fluxos não estiverem validados.

Itens derivados do código/documentação local; validar cada um antes de implementar. Implementação local 90.69 autorizada; deploy, escrita remota, HOM e PROD fora do escopo.

| Prioridade | Item | Impacto comercial | Risco de regressão | Dependências / evidência |
|---|---|---|---|---|
| P0 | Reduzir expressões e tornar os motivos das recusas observáveis; repetir suíte e verificador de log | Muito alto: agendamento e isolamento | Alto | Firebase CLI, Java, dependências; teto de 1.000 continua em cenários booking; assertFails ainda pode aceitar falso positivo |
| P0 | Garantir no servidor que dados fictícios nunca sejam gravados em PROD | Alto: evita dados de demonstração em ambiente errado | Alto | Cliente DEV revalida projeto/hostname; regras comuns não distinguem PROD |
| P0 | Preservar baseline e rastreabilidade Git local | Alto: recuperação e auditoria | Baixo | Commit `766d630`, tag `baseline-90.68-rc`, branch `dev/90.69-security-stability`; sem remoto |
| P1 | Resolver migração de booking locks legados frente às regras atuais | Alto: disponibilidade e operação | Alto | Handler de migração regrava slots; regra de update exige append/liberação |
| P1 | Revalidar concorrência e fortalecer mitigação de abuso anônimo | Alto: confiança e disponibilidade | Alto | Testes emulador; limite atual é por UID e pode ser contornado com nova sessão |
| P1 | Verificar assinatura/ativação e efeito de ausência do documento de assinatura | Muito alto: cobrança e liberação comercial | Alto | Regras `unitAccess`, fluxo de aprovação e configuração remota fora do escopo atual |
| P1 | Verificar status de App Check e restrições da API key | Alto: abuso e custo | Médio/alto | Console Firebase; não consultado nesta fase |
| P1 | Esclarecer situação da chave administrativa citada em auditoria antiga | Muito alto se ainda válida | Médio | Evidência histórica não prova exposição neste checkout; rotação não autorizada |
| P2 | Confirmar release centralizada 90.69 e compatibilidade do service worker | Médio: suporte e confiança de release | Baixo | Marcador local sincronizado; exige validação integral antes de publicação |
| P2 | Rever CSP de Report-Only e política de scripts inline | Alto: proteção contra injeção | Alto | Inventariar violações e testar antes de enforcement |
| P2 | Completar fusão/recuperação de identidade e testar fluxos de e-mail | Alto: retenção e perda de conta | Alto | Pendência explícita do release; testes de autenticação de ponta a ponta ausentes |
| P2 | Formalizar backup e restauração de Firestore e Authentication | Muito alto: continuidade | Médio | Exportação atual exige bucket/gcloud e não inclui Authentication; requer procedimento aprovado |
| P3 | Homologar Safari/iOS, acessibilidade, estados de erro e experiência KDS | Médio/alto | Médio | Navegadores/dispositivos e dados fictícios controlados |

Não ordenar itens P0/P1 para deploy automático. Plano não substitui evidência de teste ou autorização.

## Fase B — arquitetura em avaliação

- **P0:** terminar diagnóstico de Rules e eliminar falso-positive `assertFails`; limites ainda requerem solução antes de aprovação 90.69.
- **P0:** validar a PoC em Functions Emulator com dependências já aprovadas e Admin SDK/Auth emuladores. Atualmente bloqueado pela ausência de `firebase-admin`, `firebase-functions` e configuração de Functions; nenhuma instalação/rede autorizada.
- **P1:** preparar plano DEV de integração por flag, sem dual-write, mantendo schema consumido pelo KDS.
- **P1:** desenhar deploy coordenado de Rules que bloqueie writes diretos somente após migração de clientes e validação dos endpoints.
- **P1:** estabelecer gate server-side de seed DEV/HOM e ausência da rota em PROD; PoC atual só testa decisão em memória.
- **P2:** revisar tarifas, billing, região, logs, quotas e limites de Functions com fonte atual antes de ativar qualquer custo.
- ADR comparativo: [ADR-0001-arquitetura-hibrida.md](ADR-0001-arquitetura-hibrida.md).

## Histórico Fase C — situação antes da consolidação 90.70–90.74

Snapshot histórico preservado para rastreabilidade; o estado atual está na seção de consolidação abaixo.

- Concluído localmente: SDKs oficiais, emuladores Auth/Functions/Firestore e callables experimentais com adaptador transacional; 19/19 assertions TAP.
- P0 continua: eliminar `evaluation error` de cancelamento negado nas Rules híbridas e corrigir/encerrar limites de expressões, erros de avaliação e lock timeouts já conhecidos da suíte legada. Não aprovar integração enquanto `assertFails` mascara avaliação.
- P1: definir App Check obrigatório para clientes elegíveis e controles contra multiplicação de sessões anônimas; validar os cinco perfis em uma matriz completa e com KDS, sem banco remoto.
- P1: com autorização futura específica, planejar rollout único do cliente callable e Rules; sem dual-write. Testar clients antigos/novos, cache e rollback de Hosting/Rules/backend/dados.
- P2: validar regionalmente os custos Gen2 no calculator para São Paulo e contratos de log/egress antes de qualquer billing; nenhum billing ativado.
- Bloqueios de validação não significam implementação remota; não criar deploy/push/merge nem promover RC.

## Consolidação 90.70–90.74 RC — estado das etapas

- 90.70: Rules híbridas callable-only para updates de reserva, 4/4 e checker limpo; Rules legadas ainda falham (29 limites, 171 avaliações inválidas, 46 timeouts), portanto P0 aberto.
- 90.71: idempotência canônica, validação de IDs, callables KDS/reagendamento e isolamento do seed/artefato production concluídos localmente. `App Check` segue opt-in; sessões anônimas múltiplas não têm limite global.
- 90.72: criação validada em 2/8/16; cancelamentos e reagendamentos concorrentes validam idempotência/locks. Stress 32 falhou com worker/deadline; 64/128 não executados após limite do ambiente.
- 90.73: logs estruturados, métricas locais e modelo financeiro atualizados. Central de Saúde não recebe logs server-side; quatro listeners no rápido sem teardown explícito devem ser revistos após migração do cliente.
- 90.74: backend/Rules híbridas e fluxos emulados demonstrados até 16 concorrentes; aprovação de integração continua bloqueada pela Rules legada, stress 32+, App Check ausente e clientes web ainda em gravação direta.

## Pacote de engenharia 90.101–90.105 — estado (2026-12-08)

- 90.101: inventário estático identifica vários writers diretos em `public/app.js` e no fluxo rápido. Migração crítica não está completa; callable permanece em modo local/demo explícito.
- 90.102: pendente. Referência 37/58 estrita, 21 falhas, 58 limites de expressão e 318 erros de avaliação. Refatorar em grupos com pares positivos/negativos.
- 90.103: checker de log corrigido e 9/9 testes. Não infere recuperação de timeout. Integração atual tem quatro blocos de lock timeout.
- 90.104: Playwright/E2E e auditoria npm pendentes; App Check/abuso distribuído sem attestation comprovada.
- 90.105: sem aprovação para integração local definitiva; HOM não avaliada e PROD inelegível. Relatório em `security-tests/90.101-105-engineering-package-status.md`.
