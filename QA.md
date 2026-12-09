# QA e validação

## Requisitos e limites

Node.js, Firebase CLI e Java são requeridos pelo fluxo existente. Testes Firestore devem ser executados unicamente com o emulador local e `demo-ordinium`. Nunca execute testes de escrita contra `ordinium-7e14f`.

## Verificações existentes

- Preflight: `node security-tests/preflight.mjs` — confere projeto/pasta de Hosting e sintaxe de JS em `public/`.
- Suíte de regras: `firebase emulators:exec --only firestore --project demo-ordinium "npm --prefix security-tests test"`.
- Verificadores estáticos Node: `Testar-Conta-90.62.mjs`, `Testar-Identidade-90.60.mjs`, `Testar-Interface-90.58.mjs`, `Testar-Jornada-90.61.mjs`, `Testar-Onboarding-90.54.mjs`, `Testar-Onboarding-90.66.mjs`.

`Testar-Seguranca-DEV.bat` instala dependências com `npm ci`; não execute se isso exigir rede sem autorização. `Atualizar-Firebase.bat` (opções 1–3) realiza deploy após confirmação; a opção 4 roda apenas testes locais. Os antigos `Atualizar-DEV.bat`/`Publicar-DEV.ps1` estão em `_arquivo/scripts-antigos`; não são um comando de teste.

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
