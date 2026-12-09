# Ordinium 90.39 — DEV Hardening
Base: ZIP ordinium(3), release 90.38. Destino exclusivo: ordinium-7e14f. Nenhum deploy realizado.

## Instalação Windows
1. Feche processos de publicação. Faça uma cópia integral de D:\Ordinium fora da pasta de trabalho. Se usar Git, registre um commit da versão anterior, sem segredos.
2. Extraia o pacote em pasta nova (recomendado), mantendo a estrutura. Não copie node_modules antigos. Confira .firebaserc e firebase-config.js. Não altere HOM/PROD.
3. Execute `node security-tests/preflight.mjs` na raiz. Execute `Testar-Seguranca-DEV.bat` (Node, npm, Firebase CLI, Java e acesso para baixar dependências/emulador necessários). Se falhar, pare e envie o log completo, sem dados pessoais.
4. Somente se todos os testes passarem, execute Publicar-DEV.bat, opção 3, confirme. O script repete os testes antes de qualquer deploy e fixa o projeto DEV. Regras e Hosting são publicados separadamente; se Hosting falhar após regras, restaure as regras anteriores antes de prosseguir.
5. Teste em https://ordinium-7e14f.web.app/ com dados fictícios. Não libere a clientes ainda.

## Alterações
- Limite de 30 segundos por UID: separação create/update e exigência de reserva nova do mesmo UID no mesmo commit; impede escrita isolada. Não impede abuso por múltiplos UIDs anônimos. Novos testes negativos.
- Agenda rápida não habilita horários com snapshots de cache ou escritas pendentes. Mantida transação e lógica de conflitos existente.
- Cabeçalhos adicionais e política de cache do service worker. CSP permanece Report-Only para não quebrar autenticação; COOP permite popups, mas precisa de teste real.
- Diagnóstico local em memória (até 100 eventos, sem mensagens, URLs, stack ou identificadores de usuário). Console do navegador: `ordiniumDevReport()`. Não envia telemetria nem alerta remoto. Erros capturados internamente pela aplicação podem não aparecer.
- Preflight de sintaxe JS e destino DEV; npm ci com lockfile; testes em emulador obrigatórios antes de publicar. Login não exige testes. Dependências e logs removidos do ZIP.

## Auditoria e pendências
- Regras existentes incluem autorização por perfil, catálogo público por ID, validação de preço, bloqueio de horário e auditoria de transições. Há permissões amplas do gestor sobre bookingLocks e exclusão de reservas; precisam de revisão funcional antes de restringir para não quebrar operações legítimas. Limite de 48 reservas por profissional/dia permanece. Testes de concorrência existentes devem passar. Não foi feita auditoria exaustiva de todos os caminhos.
- App Check está inicializado no código, mas enforcement e métricas não são verificáveis pelo ZIP. No console DEV, confira App Check para Firestore, observe tráfego válido, teste os cinco perfis e só depois ative enforcement. Não habilite tokens de debug em sites públicos. Limite por UID não substitui proteção contra abuso; considerar backend confiável com rate limit e validação de disponibilidade.
- CSP Report-Only não bloqueia XSS; revisar violações, dependências e sinks DOM antes de ativar CSP efetiva. Não remover unsafe-inline sem refatoração/teste.
- Consultas históricas e listeners podem crescer com o uso; medir leituras no console e testar paginação em versão posterior sem alterar totais de fidelidade. Nenhuma economia medida nesta versão.
- Console Firebase/Google Cloud: verificar plano, uso Firestore, Auth/SMS, App Check, cotas; se houver faturamento, configurar orçamento e alertas (não são teto de gastos). Monitoramento remoto e alertas ainda não configurados.

## Backup e retorno
- Código: manter ZIP/commit anterior, firebase.json, regras e configuração DEV; nunca versionar credenciais privadas.
- Dados: exportação gerenciada Firestore exige faturamento e permissões adequadas. Se disponível, configurar bucket privado, retenção e exportação periódica; testar importação em ambiente isolado, nunca sobre DEV ativo. Auth e Storage precisam de estratégia separada. Se permanecer Spark, não assumir que existe backup gerenciado; definir estratégia antes de comercializar. Nenhum backup real executado.
- Hosting: console Firebase > Hosting > histórico de versões > rollback da versão anterior. Isso não reverte regras ou dados. Para regras, usar cópia anterior validada e `firebase deploy --only firestore:rules --project ordinium-7e14f` (apenas em recuperação consciente). Não importar dados automaticamente.

## Checklist de homologação interna DEV
- Super Admin: login verificado, assinaturas; não verificado bloqueado.
- Gestor A/B: não acessar dados da outra unidade; cadastrar serviços/profissionais; publicar catálogo; Live aceitar/recusar.
- Funcionário: apenas própria agenda; confirmar, concluir, cancelar; comissão e fidelidade corretas.
- Cliente completo: agendar, cancelar, não alterar pontos/preço/permissões.
- Cliente rápido: catálogo, agendar, limite 30s, histórico, vincular telefone/SMS; duas sessões disputando mesmo horário, exatamente uma aceita.
- Visitante: catálogo direto, sem enumeração nem dados privados.
- Rede: desligar internet antes de confirmar; reconectar; não duplicar; Live não aceitar com cache.
- iPhone XR/14 Pro Max e desktop: login, popup, reCAPTCHA, menus, atualização, som Live.
- Verificar logs e consumo; testar rollback Hosting e restauração de dados isolada.

## Validação desta entrega
Preflight JS e JSON executado com sucesso no ambiente de edição; sintaxe do arquivo de testes validada. Firebase CLI/emulador indisponíveis neste ambiente; testes Firestore, navegador, PowerShell e deploy não executados. Mudanças de regras são candidatas, não certificadas. Não aprovar HOM/PROD até concluir testes e pendências.
