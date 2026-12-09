# Estado do projeto

Atualizado em 2026-12-07, America/Sao_Paulo.

## Identificação comprovada

- Diretório: `D:\ordinium`.
- Estado fonte: código rotulado **90.68 RC**; `public/rapido/index.html` ainda mostra **90.63 RC**.
- O ZIP `Ordinium-90.68-Pacotao-DEV.zip` foi comparado sem extração: seus 22 arquivos coincidem por SHA-256 com os arquivos locais correspondentes. Isso confirma igualdade do conteúdo, não data de aplicação nem publicação remota.
- Configuração local aponta para `ordinium-7e14f` (DEV). Nenhuma consulta remota foi feita.
- O checkout não tinha Git. Foi inicializado repositório local `main`; a identidade Git não está configurada nesta sessão, então commit e tag ainda não foram criados. Nenhum remoto foi configurado.

## Recuperação

- Backup de código local: `.local-recovery/ordinium-dev-90.68-rc-20261207-100908.zip`.
- Criado em 2026-12-07; 73 arquivos; tamanho 7.301.541 bytes; SHA-256 `83B55E1A91AF9435320AE7CBC3A15CB6D0305D3F36E2FC46440A30E45C2BC48B` (sidecar `.sha256` ao lado).
- Verificação: SHA-256 conferido; restauração temporária de 73 arquivos sem divergências; configurações `.firebaserc`, `firebase.json`, regras, configuração cliente, service worker e configuração push presentes. O diretório temporário foi removido após a conferência.
- O ZIP original em Downloads foi preservado; SHA-256: `3D9996A47606546D9F03134283151C96C77B4E9789C6166CFFB82E2DABA6B583`.
- Backup não contém banco de dados nem usuários do Authentication.

## Segurança e validação

- A inspeção de caminhos e marcadores não encontrou service account, chave privada ou `.env` no checkout. A configuração web Firebase contém API key pública de cliente; não é credencial administrativa e foi mantida para funcionamento local.
- Preflight: aprovado em 2026-12-07 (`Preflight DEV: OK`).
- Seis verificadores estáticos: todos passaram — Conta (9), Identidade (6), Interface (OK; contador não impresso), Jornada (6), Onboarding 90.54 (24) e Onboarding 90.66 (10).
- Suíte Firestore: executada em 2026-12-07 apenas pelo emulador local `demo-ordinium`; Node test report: 57 testes, 57 aprovados, 0 reprovados, 0 ignorados, 0 cancelados; duração registrada pelo runner 37.20 s. CLI: Firebase 15.37.0; Node 22.23.5; Java 21.0.13.
- **Achado bloqueador:** o log do emulador registrou 60 linhas com estouro do limite de 1.000 expressões e 84 linhas com `Transaction lock timeout`. Os erros de limite apontam para regras de booking locks (305–306), quick limits (404–405) e criação/transição de reserva (429–431, 477). A suíte passou, mas vários testes negativos só verificam `assertFails`; não provam que a recusa veio da regra funcional esperada. Não considerar concorrência, conflitos ou preço adulterado plenamente validados.
- Nenhum erro de compilação das regras impediu o emulador de iniciar. Os logs de avaliações negativas incluem erros de avaliação para campos/tipos inválidos, além de negações esperadas.
- Deployment remoto, enforcement de App Check, restrições de API key e estado de HOM/PROD: não verificados.

## Pendências imediatas

1. Redesenhar/reduzir custo de avaliação das regras e adicionar asserções que confirmem o motivo esperado de cada negação.
2. Investigar timeouts de transação nos testes de concorrência; distinguir limitações do emulador de comportamento de produção sem alegar capacidade não medida.
3. Resolver a identidade Git da sessão para possibilitar commit e tag locais; sem alteração global.
4. Não publicar nem alterar código funcional até autorização para a versão 90.69.


## Consolidacao da base 90.68 RC
Verificador alinhado ao banner real; runner limitado a Legacy; logs, backups e caches configuraveis locais; preparacao sem deploy. Rules e frontend preservados. Auditoria npm e emulador pendentes no Windows.


## 90.69 RC (2026-12-09)
Preparada fora da máquina local, a partir do ZIP 90.68. Emulador Firestore 1.22.0: 85 testes, 85 aprovados (inclui combos de 1–3 serviços com unidade paga, em teste e com catálogo legado). Verificadores estáticos e preflight OK. Não publicado; deploy de índices, regras e Hosting pendente de execução pelo responsável. Interface 90.69 sem teste em navegador contra o projeto DEV. Ver `ATUALIZACAO-90.69.md`.
