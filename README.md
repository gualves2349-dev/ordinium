# Ordinium

Ordinium é um produto SaaS para gestão de agendamentos, atendimento, relacionamento e fidelização. O público inicial documentado são barbearias e outros negócios com atendimento agendado.

## Estado deste checkout

Versão atual: **90.70 RC** (fonte única em `public/release.js`). Veja [LEIA-ME-90.70.md](LEIA-ME-90.70.md). O nome de versão é evidência do código local, não validação de funcionamento nem confirmação do estado do Firebase Hosting remoto. Veja [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Tecnologias

- Aplicação web estática em `public/`, com JavaScript em módulos ES.
- Firebase Authentication, Cloud Firestore, Firebase Hosting e App Check no cliente.
- Service worker/PWA e cliente de notificações push; o envio de push depende de infraestrutura externa não configurada neste repositório.
- Regras e testes de segurança do Firestore em `firestore.rules` e `security-tests/`.

## Desenvolvimento e testes locais

Requisitos documentados: Node.js, Firebase CLI, Java para o emulador Firestore. Dependências de teste: `npm ci --prefix security-tests` (instala dependências e pode precisar da rede; não é necessário se já estiverem disponíveis localmente).

1. Confira `.firebaserc`, `firebase.json`, `public/firebase-config.js` e `public/sw.js` sem imprimir chaves em logs.
2. Rode `node security-tests/preflight.mjs` para verificar configuração de destino e sintaxe dos módulos públicos.
3. Rode os testes de regras apenas no emulador: `firebase emulators:exec --only firestore --project demo-ordinium "npm --prefix security-tests test"`.
4. Os seis verificadores estáticos podem ser chamados individualmente com Node: `Testar-Conta-90.62.mjs`, `Testar-Identidade-90.60.mjs`, `Testar-Interface-90.58.mjs`, `Testar-Jornada-90.61.mjs`, `Testar-Onboarding-90.54.mjs` e `Testar-Onboarding-90.66.mjs`.

Para publicar ou testar, use `Atualizar-Firebase.bat` (menu com confirmação; opção 4 só roda testes locais). Consulte [QA.md](QA.md) e [LEIA-ME-90.70.md](LEIA-ME-90.70.md).

## Documentação

- [Arquitetura](ARCHITECTURE.md)
- [Estado do projeto](PROJECT_STATUS.md)
- [Histórico](CHANGELOG.md)
- [Roteiro](ROADMAP.md)
- [Sistema visual](DESIGN_SYSTEM.md)
- [Segurança](SECURITY.md)
- [QA](QA.md)
- [Contexto de negócio](BUSINESS.md)
