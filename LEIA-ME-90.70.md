# Ordinium 90.70 RC: pacote unificado (plano Spark)

Este pacote junta as duas pastas, `D:\ordinium` e `D:\Ordinium-Comercial\ordinium`, numa só. Ele deve ser extraído como o novo `D:\ordinium`.

## De onde veio cada parte
- **Base do código (site e regras):** veio de `D:\Ordinium-Comercial\ordinium`, a versão 90.69 que está publicada no DEV (`ordinium-7e14f`) desde 09/12/2026, com 99 de 99 testes aprovados no emulador.
- **Vindos do `D:\ordinium`:**
  - A ideia de versão centralizada (`public/release.js`) foi aproveitada.
  - O histórico Git veio inteiro. Foi criado o branch novo `release/90.70-spark` com este pacote; os branches antigos continuam lá, sem alteração.
  - O trabalho experimental 90.80–90.105 (backend com Cloud Functions, "arquitetura híbrida") foi **preservado** em `_arquivo/experimental-blaze/`. Ele **não roda no plano Spark**, porque Cloud Functions exige o plano Blaze. Por isso ficou fora do site. Os próprios relatórios dele (`docs/relatorios-90.80-90.105/`) o classificaram como "reprovado para integração definitiva". Se um dia você migrar para o Blaze, o código está lá.
  - Os documentos (LEIA-ME, ADR, CHANGELOG/STATUS dessa fase) estão em `docs/historico/`.

Nenhuma funcionalidade do site publicado foi removida.

## Instalação
1. Renomeie `D:\ordinium` para `D:\ordinium-OLD` e `D:\Ordinium-Comercial` para `D:\Ordinium-Comercial-OLD`.
2. Extraia este zip em `D:\`. O resultado deve ser `D:\ordinium\...`, com `public\`, `firestore.rules`, `Atualizar-Firebase.bat` etc.
3. Só para rodar testes: `npm ci --prefix security-tests`, que precisa de internet uma vez.
4. Dê dois cliques em **`Atualizar-Firebase.bat`** e escolha a **opção 1** (índices, regras e site).
5. Abra o site, recarregue com Ctrl+Shift+R e confira a faixa do topo: **ORDINIUM · DESENVOLVIMENTO · 90.70 RC**.
6. Quando estiver tudo certo por alguns dias, as pastas `-OLD` podem ser apagadas.

## Atualizar-Firebase.bat
É um menu com confirmação antes de publicar qualquer coisa:
1. Publicar tudo (índices, regras e site).
2. Publicar só o site.
3. Publicar só regras e índices.
4. Rodar testes locais (preflight, verificadores e emulador). Não publica nada.
5. Ver o projeto ativo e a versão.

O menu mostra a versão lida de `public/release.js` antes de publicar.

## Versão no topo de todos os perfis
A faixa do topo (gestor, funcionário, cliente, cliente rápido e super admin) lê a versão de **um único arquivo**: `public/release.js`. A cada pacote novo, eu altero esse número, e você confirma na faixa que está rodando a versão certa. Esta é a **90.70**.

## Novidade: confirmação por WhatsApp (sem custo)
- Quando o gestor ou o barbeiro clica em **Confirmar** num pedido pendente, aparece um aviso verde com o botão **Confirmar no WhatsApp**.
- O botão também aparece em todo agendamento confirmado futuro, na agenda do gestor e na lista do barbeiro.
- Ele abre o WhatsApp com a mensagem pronta: "Olá, João! Seu horário está confirmado ✅ Amanhã (10/12) às 10:00 com Arnaldo · Corte + Barba · Barbearia Modelo…". É só tocar em enviar.
- **Por que não é automático:** o envio sem ninguém tocar exige a API oficial do WhatsApp Business (cobrada por conversa) e um servidor (Cloud Functions, plano Blaze). As duas coisas têm custo. O botão com mensagem pronta é a única forma 100% gratuita e não viola as regras do WhatsApp.

## Saneamento: o que foi removido ou movido
**Fora do pacote (lixo ou regenerável, pode apagar nas pastas OLD):**
- `.local-runtime/` (cerca de 150–180 MB: logs, cache do npm, cache do Node e jar do emulador, que o Firebase CLI baixa de novo).
- `.local-recovery/` (backups antigos de código; já existem no Git e nas pastas OLD).
- `security-tests/node_modules/` (é reinstalado com `npm ci`).
- `functions/node_modules/` e `functions-dev/node_modules/` (cerca de 160 MB).
- `.firebase/` (cache de deploy; é recriado).
- `*.log` (`firestore-debug.log`, `firebase-debug.log`, `security-tests/phase-*.log`) e `desktop.ini`.

**Movidos (preservados, fora da raiz):**
- `_arquivo/experimental-blaze/`: functions, functions-dev, experiments, regras híbridas, configs phase-c/prod, `booking-gateway.js`, `firebase-emulator-client.js`, o `app.js`/`quick.js`/`firestore.rules` da pasta raiz (90.105) para referência, e o teste "estrito" de negativas.
- `_arquivo/reset-dev-blaze/`: reset de unidade via Cloud Functions (exige Blaze).
- `_arquivo/scripts-antigos/`: `Atualizar-DEV.bat`, `Atualizar-Interface-DEV.ps1`, `Publicar-DEV.bat` e `Publicar-DEV.ps1`, todos substituídos pelo `Atualizar-Firebase.bat`.
- `docs/historico/` e `docs/relatorios-90.80-90.105/`: LEIA-ME e relatórios antigos.
- `assets-origem/`: as imagens originais (Arnaldo, Geraldo e o emblema), que não fazem parte do site.

## Testes desta versão
- Emulador Firestore: **99 de 99** aprovados. Os 9 verificadores e o preflight também passaram.
- Interface: sintaxe verificada. **Não testada em navegador contra o Firebase real.** Confira cada perfil depois do deploy.

## Pendências conhecidas
- Ligar o App Check (enforce) antes do piloto com clientes reais. O passo a passo está em `docs/ATUALIZACAO-90.69.md`.
- O teste "estrito" da pasta raiz, que exige que toda negativa seja recusa explícita e não erro de avaliação, foi preservado. Ele foi escrito para as regras experimentais e não roda contra as regras atuais sem adaptação. Vale adaptá-lo numa próxima etapa.
