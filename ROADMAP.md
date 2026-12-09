# Roteiro priorizado — proposta 90.69

Itens derivados do código/documentação local; validar cada um antes de implementar. Nenhuma mudança funcional está autorizada nesta fase.

| Prioridade | Item | Impacto comercial | Risco de regressão | Dependências / evidência |
|---|---|---|---|---|
| P0 | Executar e estabilizar testes das regras Firestore no emulador; medir erros de compilação e limites de expressões | Muito alto: agendamento e isolamento | Alto | Firebase CLI, Java, dependências; testes existentes ainda não executados |
| P0 | Adicionar guarda efetiva à carga fictícia por projeto/domínio | Alto: evita dados de demonstração em ambiente errado | Alto | Confirmar alvo DEV; helper `hom65` importado sem uso aparente |
| P0 | Confirmar identidade Git local e criar baseline/tag | Alto: recuperação e rastreabilidade | Baixo | `user.name` e `user.email` ausentes; sem remoto |
| P1 | Resolver migração de booking locks legados frente às regras atuais | Alto: disponibilidade e operação | Alto | Handler de migração regrava slots; regra de update exige append/liberação |
| P1 | Revalidar concorrência e fortalecer mitigação de abuso anônimo | Alto: confiança e disponibilidade | Alto | Testes emulador; limite atual é por UID e pode ser contornado com nova sessão |
| P1 | Verificar assinatura/ativação e efeito de ausência do documento de assinatura | Muito alto: cobrança e liberação comercial | Alto | Regras `unitAccess`, fluxo de aprovação e configuração remota fora do escopo atual |
| P1 | Verificar status de App Check e restrições da API key | Alto: abuso e custo | Médio/alto | Console Firebase; não consultado nesta fase |
| P1 | Esclarecer situação da chave administrativa citada em auditoria antiga | Muito alto se ainda válida | Médio | Evidência histórica não prova exposição neste checkout; rotação não autorizada |
| P2 | Corrigir divergência 90.68/90.63 | Médio: suporte e confiança de release | Baixo | Atualizar versão centralizada em mudança futura |
| P2 | Rever CSP de Report-Only e política de scripts inline | Alto: proteção contra injeção | Alto | Inventariar violações e testar antes de enforcement |
| P2 | Completar fusão/recuperação de identidade e testar fluxos de e-mail | Alto: retenção e perda de conta | Alto | Pendência explícita do release; testes de autenticação de ponta a ponta ausentes |
| P2 | Formalizar backup e restauração de Firestore e Authentication | Muito alto: continuidade | Médio | Exportação atual exige bucket/gcloud e não inclui Authentication; requer procedimento aprovado |
| P3 | Homologar Safari/iOS, acessibilidade, estados de erro e experiência KDS | Médio/alto | Médio | Navegadores/dispositivos e dados fictícios controlados |

Não ordenar itens P0/P1 para deploy automático. Plano não substitui evidência de teste ou autorização.
