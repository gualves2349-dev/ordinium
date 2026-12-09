# Ordinium 90.28 — candidato de homologação DEV
Base: sobreposição dos pacotes 90.22, 90.23 e 90.24. Chave pública corrigida conforme mensagem do proprietário.

## Alterações
- 90.25: validação de data, horário futuro, horizonte de 366 dias, escala, folgas e intervalo na criação de reservas, em regras Firestore; UTC-03. Não altera reservas existentes. Controle de bloqueios de funcionários permanece pendente.
- 90.26: CSP em Report-Only, para diagnóstico no console, sem bloquear recursos. Não equivale a proteção XSS efetiva. Revisar violações e código antes de enforcement.
- 90.27: transparência sobre Fraud Defense na minuta de privacidade. Identificação do controlador, canal, retenção e revisão jurídica pendentes.
- 90.28: roteiro de homologação abaixo. Não é certificação de segurança.

## Antes de publicar
Backup da pasta e das regras atualmente publicadas. Em ambiente DEV, executar `firebase emulators:exec --only firestore --project demo-ordinium "node --version"` (Firebase CLI e Java necessários) para verificar compilação das regras. Não publicar se houver erro. O comando não executa testes de permissões. Publicar regras e Hosting pelo BAT opção 3 após validação. Manter App Check em monitoramento.

## Roteiro manual (dados fictícios)
1. Cliente rápido e completo: agendar horário futuro válido, inclusive sábado/domingo conforme escala; confirmar e concluir.
2. Horário passado, folga, intervalo, fora de escala, data inválida e acima de 366 dias: negar criação; testar também via emulator com SDK, não apenas interface.
3. Dois clientes concorrendo pelo mesmo horário: somente uma reserva; cancelamento libera horário; confirmar e concluir sem duplicar pontos.
4. Gestor A não acessa unidade B; funcionário não acessa outra agenda; cliente não lê reserva alheia; anônimo não acessa administração; e-mail não confirmado não acessa perfil autenticado.
5. Testar preço adulterado, combo duplicado, recompensa duplicada e limite de 30 segundos via emulator.
6. Chrome/Android/iOS: console sem falhas de App Check; revisar violações CSP Report-Only; monitorar solicitações verificadas recentes.
7. Revisar permissões IAM, MFA Google, restrições API, histórico Git e franquias. Não ativar Enforcement até validar todos os clientes legítimos.
8. Não divulgar link público até resolver pendências de abuso, bloqueios e privacidade. App Check não é rate limit global.

## Limitações
Sem Firebase CLI/emulator neste ambiente: regras não compiladas nem executadas. Testes de sintaxe JS realizados. Não há teste automatizado de permissões neste pacote. Não há alterações no Firebase remoto. Validar especialmente índice do dia da semana e funções de timestamp/duração no emulator antes de publicar.
