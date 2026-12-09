# Segurança — estado estático

## Consolidação 90.90 RC

A integração definitiva permanece **reprovada** enquanto 21 falhas estritas das Rules legadas e mensagens de abort/lock timeout da integração não tiverem explicação e resolução comprovadas. Rules híbridas passaram 4/4 localmente, sem substituir a cobertura legada. App Check esteve ausente em 82/82 requests e limiter agregado não foi comprovado. Ver gates em `security-tests/90.90-rc-consolidation.md`.

## Correção 90.89 — limite do pacote deployável

Foi corrigido um falso positivo em `verify-functions-artifact`: antes ele permitia imports fora de `functions/` porque usava a raiz do repositório como limite. Agora o domínio está no pacote e o verificador exige fechamento do grafo sob `functions/`; teste de `npm pack --dry-run` confirmou que seed/testes não compõem o pacote. Evidência e limites: `security-tests/90.89-functions-artifact-boundary.md`. Nenhum deploy foi realizado.

## Revisão 90.85 — callables, abuso e App Check (2026-12-08)

`security-tests/90.85-backend-security-review.md` registra a revisão de callables, Admin SDK, isolamento, payload confiável, seed, limites e plano App Check. Confirmações são limitadas ao código local, testes do emulador e grafo estático. Os riscos de App Check ausente, múltiplas sessões anônimas, ausência de limiter agregado e comportamento remoto permanecem abertos. A integração definitiva continua reprovada.

## Retomada 90.75–90.81 — decisão (2026-12-08)

As Rules híbridas foram exercitadas com 4/4 testes e checker limpo. As Rules legadas permanecem sem alteração e não estão aprovadas: a asserção explícita reportou 21 falhas em 58 e o log contém limites de expressão, evaluation errors e abortos de transação. A integração emulada passou 19/19, mas o checker ainda reportou quatro mensagens de lock timeout; isso não é prova de concorrência livre de falhas. App Check esteve `MISSING` em todas as requests, e seus controles permanecem desligados no runner. Portanto, a integração definitiva do frontend/backend não está aprovada. Sem acesso remoto, deploy, credenciais reais ou faturamento nesta retomada.

## 90.75–90.76 — estado do ciclo (2026-12-07)

- As Rules legadas continuam não aprovadas: a suíte negativa agora rejeita falhas internas como prova de autorização e registra os casos que ainda dependem de erro de avaliação/teto/timeout. Não houve relaxamento de regras.
- O Booking Gateway aceita somente os modos explícitos `legacy` ou `callable`; erros callable são normalizados sem expor mensagens internas e nunca acionam fallback para escrita legada. O modo callable requer injeção de uma instância Functions já configurada; o módulo não seleciona endpoint remoto.
- Chaves de idempotência usam `crypto.getRandomValues`; não existe fallback para RNG não criptográfico.
- A configuração de emulador só é aceita com parâmetro explícito em `localhost`, `127.0.0.1` ou `::1`; ela substitui o projectId da sessão cliente por `demo-ordinium` e usa portas Auth 9099, Firestore 8080 e Functions 5001 em loopback. O modo callable fora de loopback gera erro antes de autenticação ou gravação. Transições da interface principal e criação rápida usam essa rota opt-in; falhas não fazem fallback a writes diretos.
- App Check fica em rollout explícito por `ORDINIUM_ENFORCE_APP_CHECK`; tokens de uso único só podem ser consumidos quando enforcement também está ativo, por `ORDINIUM_CONSUME_APP_CHECK_TOKEN`. Ambos os valores são false no runner local e o default do entrypoint também é false. Portanto, o código prepara o gate mas não é seguro promover callables a remoto sem um estágio de observação, sinal de clientes attested e configuração de runtime autorizada.
- A quota de 30 segundos limita cada UID anônimo, não a criação de vários UIDs/sessões. Sem App Check observado/enforced, rate limit agregado, proteção de IP e monitoramento remoto, abuso por sessão anônima continua risco residual.

## Atualização 90.70–90.71

- Rules híbridas negam updates diretos em `bookingRequests`; transições KDS devem passar por callable. A suíte legada ainda permite o contrato antigo e permanece com falhas de avaliação; não promover as regras sem eliminar os erros.
- `transitionBooking` revalida Auth Admin, assinatura/estabelecimento e papel de gestor, profissional, cliente ou Super Admin; valores de preço, duração, catálogo e lock vêm do estado Firestore. Admin SDK ignora Security Rules, por isso a autorização ocorre no serviço de domínio.
- Reagendamento valida o alvo pelo catálogo e escala da mesma unidade, transfere o lock na mesma transação e rejeita chave de idempotência reaproveitada com payload diferente. Funcionário só pode mover reservas que atende sem trocar o profissional.
- `functions-dev` contém seed e exige Functions/Auth/Firestore Emulator no projeto demo. `functions/src/index.mjs` não importa seed/diagnóstico; um verificador estático audita seu grafo.
- App Check não é enforcement; o emulador registrou `MISSING`. Quota por UID não limita criação de múltiplas sessões anônimas e não equivale a limitação por IP.
- Logs de falha usam campos permitidos (`errorCode`, `errorType`, `operation`, correlation ID, latência e contadores), sem stack/payload/UID/email/telefone. Parser confirma 33 erros de negócio esperados e nenhum código inesperado na rodada 2/8/16.
- App Check rollout progressivo e limitação de abuso estão descritos no ADR. A opção local não representa attestation ou enforcement remoto. Idempotência reduz replay de operação; não limita abuso distribuído.
- Decisão de 90.74: não habilitar Rules híbridas até migrar os clientes web diretos; a regressão legada ainda tem erros de avaliação/limites/timeouts, então nem o estado atual nem a migração estão aprovados para publicação.

## Controles presentes

- Firestore Rules v2 com verificações de UID, e-mail verificado para papéis de gestão/equipe, unidade, assinatura, campos permitidos e transições de reservas.
- Coleções administrativas usam documentos de autorização como `platformAdmins`; rotas da interface não substituem regras do servidor.
- Reserva rápida grava pedido, lock e limite em operação transacional; regras conferem preço, profissional, escala, UID e intervalo.
- `firebase.json` define cabeçalhos como `nosniff`, `Referrer-Policy`, `X-Frame-Options` e HSTS.
- `.gitignore` exclui ambientes, arquivos de serviço, chaves privadas, logs, caches e dependências. A configuração web Firebase e a chave de cliente são públicas e não devem ser confundidas com service-account.

## Riscos e itens sem validação

1. Regras não foram compiladas/executadas nesta fase até os resultados de QA serem registrados; a nota 90.48 já marcava o limite de 1.000 expressões como pendente.
2. A limitação de 30 segundos é por UID; criação de sessões anônimas pode reduzir sua eficácia como defesa de abuso.
3. Quando não existe assinatura, `unitAccess` possui caminho de trial baseado em `createdAt`, com exceção da marca de aprovação; confirmar comportamento comercial desejado.
4. A política CSP é `Content-Security-Policy-Report-Only` e permite scripts/estilos inline; não é enforcement de CSP.
5. A configuração remota de App Check e as restrições da chave web não são observáveis no checkout.
6. A carga fictícia importa `hom65`, mas a função parece não ser usada pelo fluxo de geração. Confirmar e corrigir em versão autorizada antes de reutilizar código fora de DEV.
7. `AUDITORIA-57.md` relata credencial administrativa em pacote antigo e pede rotação. O estado daquela chave não foi verificado; não rotacionar sem autorização.
8. `firestore-debug.log` local foi excluído do backup e do Git por padrão; não foi aberto nem revisado quanto a dados pessoais.

## Fase C — controles experimentais (2026-12-07)

- Backend Functions carregado apenas por Auth/Firestore/Functions Emulators locais, projeto `demo-ordinium`; inicialização aborta se não estiver no host local ou se o projeto divergir. Nenhuma service account foi adicionada.
- Callable valida token/Auth user por Admin SDK, provedor aceito, estado desabilitado e e-mail verificado para contas de senha/Google. UID vem do token verificado; tenant é consultado contra documentos authoritative; preço, duração e dados de serviço vêm do catálogo. Admin SDK ignora Rules, por isso as validações são duplicadas no domínio/adaptador.
- Reservas/locks/quota/idempotência/auditoria são escritas na mesma transação Firestore. Testes emulador cobrem payload forjado, isolamento cross-unit, authorization, concorrência e falha na última criação sem escrita parcial.
- Seed callable somente em `demo-ordinium` local, aceita proprietário verificado e grava registro isolado de diagnóstico; não é deployável em contexto remoto por guard de módulo.
- Rules híbridas impedem booking/lock/quota client-side e cancelamento direto, mantendo KDS status no modelo testado. Entretanto, o cancelamento direto recusado gera `evaluation error`; existe risco de falsa evidência via `assertFails` e não se considera controle aprovado.
- App Check não foi validado: emulador reporta `app=MISSING`, e o enforcement local está off. A quota por UID não evita abuso com novas contas anônimas. Proteção real requer App Check/configuração e estratégia adicional de abuso testadas em ambiente permitido.
- Uso restrito à branch local; nenhum acesso remoto, credencial real, HOM/PROD, billing ou publicação. Custos/planos são documentação, não ativação.

## Ambientes e testes

Configuração local aponta para DEV `ordinium-7e14f`; testes devem apontar apenas para emulador `demo-ordinium`. Não configure remoto, use DEV para testes de escrita, acesse HOM/PROD ou publique sem autorização específica.

O runner local 90.74 define `XDG_CONFIG_HOME`, `XDG_CACHE_HOME` e `FIREBASE_EMULATORS_PATH` somente no processo e usa `--project demo-ordinium` explícito. Auth, Firestore e Functions ficam presos a `127.0.0.1`; não são copiadas credenciais. `GCE_METADATA_IP` e `GCE_METADATA_HOST` também apontam para loopback para o CLI não sondar metadados externos. A rede permanece desabilitada.

## Atualização 90.69 — limites observados

- A reserva grava `duration`, conferida contra o total do catálogo pelas regras; escala e lock consomem esse total validado. Isso reduz recomputação, mas não eliminou o teto de 1.000 expressões nos testes de reserva.
- A carga fictícia verifica projeto DEV e hostname antes de cada escrita no cliente. As regras Firestore permitem outras gravações de gestor e não têm configuração para distinguir PROD; proteção contra escrita direta fora do cliente requer mudança arquitetural/server-side.
- O service worker importa o marcador 90.69; não há cache de dados autenticados.
- O limite anônimo de 30 s segue associado ao UID; novas sessões podem contorná-lo. Nenhuma verificação por telefone ou serviço pago foi acrescentada.
- CSP continua `Report-Only`; não foi ativado enforcement. Estado remoto de App Check/restrições da chave continua desconhecido.
- Preço mensal default confirmado localmente como 8990 centavos (R$ 89,90); trial continua em 7 dias por padrão e sem alteração nesta fase.
## Fase B — backend como proposta

O protótipo de domínio está em `experiments/booking-service-poc/`; não há Cloud Function conectada ao banco. Em implementação real, Admin SDK ignora Firestore Rules. A função deverá validar claims pelo Firebase Auth Admin, perfil/tenant/assinatura, services e professional a partir das coleções authoritative, calcular preço/duração, validar escala/locks/quota e gravar booking+lock+quota+idempotency+audit numa transação. Nunca derivar papel ou UID do body.

Depois de migrar todos os clientes, Rules deverão negar as escritas diretas que a função assumir, mantendo leitura do KDS e transições de status que ainda não migrarem. A janela de rollout e rollback precisa coordenar Hosting e Rules para evitar bypass e escritores duplicados.

O gate de seed da PoC recebe environment/project ID como configuração confiável; não recebe flags do request. O módulo real deve não ser exportado no build PROD. Isso impede invocar o gerador, mas não impede gestor autorizado de cadastrar manualmente registros semelhantes pelo CRUD legítimo.

O Rules Emulator, após as correções locais de nulidade/tipo, ainda acusou limites de 1.000 expressões nos cenários de conflitos, preço e concorrência. Não está demonstrada a causa funcional das recusas até zerar limites. Timeouts do emulador são apenas diagnóstico.

### Pacote de engenharia 90.101–90.105 — atualização local

O checker do log Firestore agora conta cada bloco uma vez, mantém à parte ocorrências textuais, sinaliza eventos sem correlação e reprova timeouts sem presumir retry bem-sucedido. Nove testes unitários passaram; integração emulada terminou 19/19 TAP, mas observou quatro blocos de lock timeout. A suíte legada mantém 21 falhas estritas e 58 limites de expressão/318 erros de avaliação. Erros avaliativos não constituem evidência de autorização.

O frontend ainda mantém caminhos diretos/legacy; não ativar Rules híbridas como política global antes de migrar escritores e verificar todos os perfis. App Check chegou `MISSING` em 82/82 chamadas locais; attestation, replay e mitigação distribuída seguem sem prova. Auditoria npm e E2E browser pendentes. Matriz em `security-tests/90.101-105-engineering-package-status.md`.
