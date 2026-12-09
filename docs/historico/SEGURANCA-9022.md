# Ordinium 90.22 — reforço parcial de segurança (DEV)

Aplicar sobre backup de D:\Ordinium. Publicar-DEV.bat, opção 3 (regras e Hosting). Não usar apenas Hosting. Durante a publicação pode haver indisponibilidade temporária. Não publicar em produção sem testes.

Alterações: confirmação de e-mail no login dos quatro perfis autenticados; envio no cadastro e reenvio no login; atualização do token após confirmação; regras exigem email_verified para acessos por senha e para funções administrativas/profissionais; cliente rápido anônimo/telefone preservado; intervalo de 30 segundos por UID/unidade para ambos os fluxos; validação de sobreposição de combos com comboParts explícitos; cabeçalhos adicionais. Não confirma existência de caixa postal antes do envio. Contas antigas precisam confirmar; profissional fictício deve ter acesso substituído pelo gestor. Não alterar manualmente email_verified para contornar.

Teste obrigatório: Super Admin e gestor existentes confirmam e-mail; funcionário novo recebe confirmação, funcionário fictício não entra; cliente novo confirma e-mail; Google login; rápido sem e-mail; agendamento, segundo agendamento após 30s, cancelamento, conclusão, prêmio, isolamento entre unidades. Testar regras no Emulator antes de exposição pública. JS passou node --check; regras não compiladas nem executadas neste ambiente.

Pendências: App Check exige configuração de site key e ativação gradual no console; limite por UID não impede criação de múltiplas contas; validação de escala/data no servidor, bloqueios de agenda, CSP, LGPD, histórico Git e MFA ainda não concluídos. Não recolocar link público até validar e resolver pendências críticas. Não há garantia de segurança completa.
