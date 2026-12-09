# Ordinium 90.43 — DEV, entrega incremental
Base: 90.39 (28 testes aprovados pelo usuário). Destino exclusivo: ordinium-7e14f.

## 90.40 — Saúde e regras
Painel Super Admin > Saúde do sistema. Consulta manual, limitada a 100 documentos; sem polling. Mostra latência da consulta, conexão do navegador e últimos sinais. O perfil informado pelo cliente não é prova de autorização. A coleção devHealth contém um documento por UID verificado, sobrescrito no máximo a cada cinco minutos; UID é identificador pseudônimo, não anônimo. Sem mensagens, URLs, pilhas, dados comerciais ou telefone no payload. Clientes rápidos têm somente diagnóstico local; falhas sem conexão não são necessariamente enviadas posteriormente. Não há alertas remotos automáticos, heartbeat, SLA nem coleta confiável contra cliente adulterado. Administradores podem excluir registros pelo console; não há TTL automático. Definir política de retenção e transparência antes de HOM. A regra de escrita valida formato, identidade e intervalo; não limita criação de múltiplas contas. App Check continua sujeito à configuração no console.
Regras: rejeição antecipada de criação de bloqueio sem exatamente um slot na rota customerAppend; verificação existsAfter no limite rápido evita acesso a documento inexistente. Preservada a rota legada e a autorização existente de owner; o bypass de owner nos bloqueios exige auditoria específica antes de HOM. Não foi comprovada a eliminação do limite de 1000 expressões.

## 90.41 — Backup e recuperação
Execute Backup-Codigo-DEV.bat. Gera ZIP local em %LOCALAPPDATA%\Ordinium\DEV\backups e SHA256. Inclui código, regras e testes, não banco nem usuários. Verifique hash, guarde cópia protegida fora do computador e restaure em pasta separada. Para reverter: restaurar código/regras correspondentes, executar preflight e testes e publicar exclusivamente DEV. Hosting rollback não restaura regras nem banco. Não executar restauração sobre produção.
Banco: exportação gerenciada do Firestore requer faturamento; não ativar Blaze sem aprovação. No Spark, não existe backup gerenciado implementado neste pacote. Antes de HOM, definir estratégia para Firestore e Auth, criptografia, retenção, teste de restauração isolada, RPO/RTO. Não confundir backup de código com backup de dados. Para dados sintéticos do emulador pode usar firebase emulators:export <pasta> enquanto está ativo.

## 90.42 — Desempenho e custos
Nova consulta de saúde limitada a 100 leituras por clique, sem atualização automática. Um sinal escrito a cada cinco minutos por conta verificada no máximo; sujeito às regras e erros. As consultas administrativas legadas de estabelecimentos, assinaturas e pagamentos ainda são integrais; não foram paginadas para evitar alteração de totais. Medir no console Firebase Usage leituras, escritas, armazenamento e tráfego antes/depois. Não afirmar economia sem medição. Não ativar plano pago. Revisar App Check e cotas; Spark pode interromper operações quando limites são atingidos.

## 90.43 — Testes
32 testes previstos (28 existentes + 4 novos: telemetria legítima, abuso, contas não verificadas, concorrência de oito clientes). Teste de concorrência usa emulador, não mede capacidade de produção. Execute Testar-Seguranca-DEV.bat; exigir 32 pass, 0 fail. Inspecionar mensagens de 1000 expressões, mesmo em testes negativos. Depois testar os cinco perfis e Live no navegador, em dois dispositivos, offline/online, agendar, confirmar, cancelar, concluir e fidelidade; conferir isolamento entre unidades. Verificar saúde: login verificado, alternar offline/online no DEV, provocar falha controlada de operação, consultar painel com Super Admin e confirmar que gestor não lê coleção. Testar restauração do ZIP local em pasta separada.

## Publicação
1. Backup da pasta atual. Extrair em pasta nova, sem misturar arquivos.
2. node security-tests/preflight.mjs
3. Testar-Seguranca-DEV.bat
4. Somente se aprovado, Publicar-DEV.bat, opção 3 (regras + Hosting).
5. Acessar https://ordinium-7e14f.web.app/ e https://ordinium-7e14f.web.app/admin/.
6. Se falhar, não publicar; guardar log. HOM/PROD não modificados.

## Limites da entrega
Preflight JavaScript/JSON executado. Firebase CLI/emulador indisponível no ambiente de criação; testes de regras e interface e script PowerShell não executados aqui. Sem publicação, alterações no console, backup de dados, monitoramento externo ou auditoria final aprovada. Entrega incremental candidata a DEV, não certificação de produção. Revisão de segurança e teste de carga real continuam pendentes.
