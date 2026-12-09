# Ordinium 57.0 — revisão estática de homologação
**Não aprovado para produção.** Não foram executados emulador, navegador autenticado ou testes contra Firebase remoto.

| Ponto | Evidência / pendência |
|---|---|
| 1 /admin | Rota pública; autorização depende de platformAdmins e regras. Testar acesso anônimo e cliente. |
| 2 ID URL | Regras owner/assignedProfessional; catálogo público intencional. Testar duas unidades e todos os perfis. |
| 3 API | Configuração Firebase pública esperada; revisar restrições, quotas e App Check no console. |
| 4 preço | validBundle484 compara preço com serviços; commercialSettings restrito ao admin. Testar adulteração. |
| 5 pedido falso | Exigência de customerAccounts adicionada; lock e preço validados. Ainda falta limitar abuso, validar disponibilidade e datas no servidor; profissional pode alterar locks com validação limitada. |
| 6 pagamento | licensePayments e platformSubscriptions restritos ao admin. Conferência PIX manual; testar falsificação e validade. |
| 7 cupom | coleção coupons negada; fidelidade ainda tem resgates/milestones, testar repetição. |
| 8 admin | platformAdmins sem escrita cliente; testar escalonamento e auto cadastro gestor. |
| 9 código | Testar força bruta, recuperação, enumeração e quotas; não executado. |
| 10 IA | Nenhum fluxo de IA identificado no app revisado. |
| 11 XSS | Uso predominante de textContent; innerHTML de calendário e diálogo estáticos. Revisão de todos os sinks e testes ainda necessários. |
| 12 arquivo | Fotos JPEG/data URL e HTTPS; testar arquivo inválido, tamanho e URLs externas. |
| 13 segredo | CRÍTICO: ZIP original contém segredos/firebase-admin.json do projeto original. Removido do novo ZIP. Revogar/rotacionar chave no IAM e verificar histórico Git; não foi possível fazê-lo aqui. |
| 14 banco | Regras detalhadas, mas sem testes de emulador. Validar leituras/escritas cruzadas, consultas e locks. |

## Alterações
- Configuração raiz e public alinhadas à homologação; servidores locais fixados em ordinium. Não executar com credenciais de produção. VAPID de homologação continua vazio.
- Termos e privacidade ampliados, ainda minutas: preencher identificação legal, suporte, privacidade, retenção e condições comerciais. Revisão jurídica necessária.
- Aceite por UID/versão com timestamp do servidor, documento imutável para cliente. Diálogo após autenticação, inclusive contas existentes e Google. Não é bloqueio global no Firestore; conta Auth pode existir antes do aceite. Testar UX e decidir se exigência no backend será necessária.
- Removidos dependências instaladas, logs, cache de deploy e chave privada do pacote. Reinstalar dependências localmente quando necessário.

## Testes manuais obrigatórios (homologação)
Criar duas unidades e contas distintas de gestor, profissional, cliente e superadmin. Verificar acesso normal e negativas via SDK/emulador, tentativa de mudar UID/org/role, preço, assinatura, pagamento, agendamento concorrente, cancelamento, fidelidade, arquivos e campos HTML. Confirmar aceite em todos os perfis, recusa, novo login, Google, timestamp e impossibilidade de editar aceite. Testar notificações somente com chave de homologação. Não publicar em produção até corrigir pendências e registrar evidências.

## Implantação
No diretório do pacote, confirmar `firebase use` e executar `firebase deploy --only firestore:rules,hosting --project ordinium` somente após revisar as regras. Não implantar functions de teste WhatsApp. Não copiar segredos antigos. 
