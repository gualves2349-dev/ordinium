# Histórico de versões e evidências

Este histórico consolida apenas identificadores e afirmações presentes nos arquivos locais. Notas históricas descrevem intenção e não comprovam funcionamento.

## 90.71 RC — DEV (2026-12-09)

- Camada visual premium `public/assets/ux/ordinium-ux.css` em todos os perfis (superfícies, botões, campos, foco acessível, animações sutis, respeita redução de movimento).
- Cliente rápido: barra de progresso das etapas, cartões com marca de seleção, grade de horários responsiva, barra de ação fixa no rodapé e selos de confiança.
- 90.70: pacote unificado, versão central em `public/release.js`, `Atualizar-Firebase.bat`, confirmação por WhatsApp.

## 90.69 RC — DEV (2026-12-09)

- Regras: catálogo público com `index` (preço/duração/vínculos) para validar combos numa leitura; corrige recusa de combos de 3 serviços em unidades em teste (reproduzido no emulador). Fallback para catálogos sem índice.
- Spark: escuta do gestor/funcionário/KDS limitada à janela operacional (mês anterior em diante); agenda por período; histórico antigo lido uma vez por sessão sob demanda; índice composto `bookingRequests (professional, date)`.
- Catálogo público limitado a 1 MB (fotos grandes ficam fora da página pública com aviso).
- Login com "Manter conectado neste aparelho"; pendentes vencidos/antigos destacados; versão única 90.69.
- UX: reagendamento pelo cliente, .ics (agenda do celular) e lembrete por WhatsApp.
- Testes: 85/85 no emulador local (59 legados + 26 novos em `combo-9069.test.mjs`); 9 verificadores estáticos e preflight OK. Interface não testada em navegador contra Firebase real.
- 90.69.3: regras otimizadas para escalas com intervalo (limite de 1.000 expressões em combos); 99/99 testes no emulador.
- Detalhes e passo a passo: `ATUALIZACAO-90.69.md`.

## 90.68 RC — DEV (2026-12-04 nos timestamps locais)

- `LEIA-ME-90.68-DEV.txt` descreve consolidação de melhorias atribuídas a HOM 90.53–90.68, com base no pacote DEV 90.48.
- Itens declarados: onboarding, ativação comercial, escalas, ordenação, KDS, identidade por e-mail, jornada, pesquisas, mensalidade de referência R$ 89,90, carga fictícia e menu Carga.
- Pendências declaradas: funil completo de conversão, fusão de contas e recuperação de sessão anônima perdida; validação de e-mail e navegador ainda exige homologação.
- A tela principal exibe 90.68 RC; a tela rápida ainda exibe 90.63 RC. A tag de versão é inconsistente.
- O pacote exclui configurações Firebase, service worker, push, dados e credenciais HOM; não inclui banco.
- Fase 02 (2026-12-07): backup local de 73 arquivos criado e restaurado em diretório temporário com SHA-256 válido; preflight, seis verificadores estáticos e 57 testes no emulador passaram. O emulador também registrou limite de 1.000 expressões e timeouts de transação; esses avisos impedem considerar os fluxos de reserva/concorrência validados.

## Histórico anterior documentado

- 90.48, 90.43 e 90.39 têm notas próprias com limites, recomendações de segurança, emulador, backup e rollback.
- `AUDITORIA-57.md`, `SEGURANCA-9022.md` e `SEGURANCA-9028.md` contêm achados e roteiros históricos. Verifique cada achado no código atual antes de tratá-lo como pendência vigente.
- Não há histórico Git anterior neste diretório nem `CHANGELOG.md` antes desta consolidação.


## Consolidacao da base 90.68 RC
Verificador alinhado ao banner real; runner limitado a Legacy; logs, backups e caches configuraveis locais; preparacao sem deploy. Rules e frontend preservados. Auditoria npm e emulador pendentes no Windows.
