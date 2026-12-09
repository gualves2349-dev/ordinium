# Ordinium 90.48 — DEV | candidato de validação
Base: 90.43. Exclusivamente ordinium-7e14f. Nenhum deploy realizado.

## 90.44 Saúde
Painel responsivo, filtros locais por período/tipo, contagem por tipo, histórico de 30 consultas manuais da sessão, exportação JSON local, atualização de rede. A consulta Firestore retorna no máximo 100 documentos (último sinal por conta); filtros não fazem novas leituras. Não são métricas globais, nem auditoria imutável. O papel é autodeclarado. Offline pode não gerar sinal remoto; dados da sessão são voláteis. Monitorar-DEV.ps1 mede somente Hosting, a partir do computador que o executa; não monitora autenticação, Firestore nem disponibilidade global. Não há alertas remotos automáticos.

## 90.45 Segurança
Guarda antecipada para tamanho e tipo de slots na atualização, sem remover verificações de concorrência. Compatibilidade de telemetria 90.43/90.48. Testes bloqueados fora do emulador local. O limite de 1000 expressões ainda exige validação; não se presume resolvido. A regra de proprietário ainda permite escrita direta de bookingLocks (legado de manutenção); não foi alterada para evitar quebrar migração/reset. Antes de HOM, redesenhar manutenção com integridade transacional e testar abuso por gestor. Contas anônimas podem criar novas identidades; cooldown por UID não substitui proteção de abuso. No console DEV, verificar App Check (métricas antes de ativar enforcement) e testar os cinco perfis antes e depois de qualquer alteração. CSP segue Report-Only.

## 90.46 Recuperação
Backup-Codigo-DEV.bat gera ZIP e .sha256 em %LOCALAPPDATA%\Ordinium\DEV\backups. Verificar: powershell -NoProfile -ExecutionPolicy Bypass -File .\Verificar-Backup-DEV.ps1 -Zip 'CAMINHO_COMPLETO.zip'. Extrair em pasta isolada, rodar preflight e testes; nunca restaurar cegamente sobre código atual. Guardar uma cópia protegida fora do computador. Hash detecta corrupção, não autentica origem.
Backup-Banco-DEV.ps1 -Bucket gs://SEU_BUCKET (sem -Executar) apenas simula. Exportação gerenciada requer Blaze, gcloud, bucket autorizado e permissões; não ativamos cobrança. Com autorização explícita, adicionar -Executar. Não inclui Authentication. Não há restauração automática: testar em projeto isolado autorizado, nunca PROD. Definir RPO/RTO (proposta 24h/4h), retenção proposta 7 diários/4 semanais, criptografia, acesso mínimo e teste de restauração trimestral. Não considerar backup do código como backup de dados. A exportação parcial por gestor existente não é recuperação integral.

## 90.47 Performance
Filtros locais sem consultas extras, limite de 100 registros e 30 medições; não há polling adicional no painel. Não foi modificada paginação geral/listeners comerciais sem teste de regressão. Usar console Firestore Usage para medir leituras/escritas antes/depois de um roteiro idêntico. Registrar latência mediana/p95, consumo e falhas. Monitor local opcional: powershell -NoProfile -ExecutionPolicy Bypass -File .\Monitorar-DEV.ps1 -Continuo -Intervalo 300 (Ctrl+C encerra); CSV em %LOCALAPPDATA%\Ordinium\DEV\health. Rodar sem -Continuo para uma medição. Não deixa computador desligado monitorando.

## 90.48 Testes e release
36 cenários previstos (32 anteriores + quatro novos: consulta admin limitada, compatibilidade release, 16 concorrentes, oito dias independentes). Testar-Seguranca-DEV.bat roda preflight e emulador. Resultado esperado 36/36; não publicar se falhar. Testes de carga são concorrência no emulador, não benchmark real de produção. Fazer backup da 90.43, extrair em pasta separada, executar testes e então Publicar-DEV.bat opção 3. Conferir versão e perfil no navegador. Testar central com filtros, exportação, desligar/religar rede; usar dois dispositivos e duas unidades fictícias para testar agendamento, recusa, cancelamento, conclusão, fidelidade, comissão, Live, isolamento e responsividade. Confirmar política LGPD: minimização, retenção, exclusão, acesso, documentação de incidente e consentimentos aplicáveis. Não é certificação jurídica.

## Gates pendentes antes de HOM
- Emulador 36/36, análise de erros de limite de expressões e casos legítimos de 1–3 serviços e agendas cheias.
- Regras de manutenção por gestor, abuse protection, App Check verificado.
- Testes reais mobile e cinco perfis, duas unidades, Live.
- Backup completo de dados e autenticação, restauração ensaiada.
- Alertas externos independentes, métricas confiáveis de disponibilidade e orçamento.
- Medições de desempenho, paginação comercial e carga controlada.

Validação desta entrega: preflight Node e sintaxe do arquivo de testes. Emulador, PowerShell, navegador e serviços externos não executados neste ambiente. Não há aprovação de produção.
