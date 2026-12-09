# Arquitetura atual observada

Este documento descreve os arquivos locais; não confirma infraestrutura remota.

## Estrutura

- `public/index.html` e `public/app.js`: aplicação principal, interfaces de gestor, funcionário e cliente, roteadas por parâmetros.
- `public/rapido/`: fluxo de agendamento rápido, jornada, fidelidade, identidade e pesquisa.
- `public/admin/`, `public/gestor/`, `public/barbeiro/`, `public/cliente/`: páginas de entrada/rotas.
- `public/*.js`, `public/*.css`: módulos de Live/KDS, ordenação, telefone, jornada, fidelidade, push, atualização, monitoramento e estilos.
- `firestore.rules`: regras do banco.
- `security-tests/`: testes `@firebase/rules-unit-testing` executados contra emulador local.
- Scripts PowerShell/BAT na raiz: preflight/publicação, backup, verificação de backup e monitoramento.

## Serviços e dependências

O cliente importa Firebase JS SDK 11.10.0 por CDN. A configuração local aponta a Firebase Authentication, Cloud Firestore, Hosting e inicialização de App Check. O service worker contém configuração Firebase para o mesmo projeto local. Push depende de VAPID e infraestrutura de envio separada, conforme `LEIA-ME-ORDINIUM.md`. `firebase.json` configura Hosting e regras Firestore; não há diretório ou configuração de Cloud Functions identificado.

## Ambientes

`.firebaserc`, `public/firebase-config.js` e `public/sw.js` apontam para `ordinium-7e14f` (DEV). A suíte aponta para o emulador local `demo-ordinium`. Não há configuração local independente de HOM ou PROD. O estado real dos projetos e deployments remotos não foi consultado.

## Fluxos de dados observados

Os dados comerciais estão organizados principalmente em documentos/subcoleções de `establishments/{org}`: profissionais, serviços, escalas, reservas, locks, fidelidade, recompensas, avaliações, auditoria e comissões. Regras validam acesso por proprietário, profissional vinculado ou UID do cliente. Catálogos publicados usam `publicCatalogs/{org}`. Administração da plataforma usa coleções como `platformAdmins`, `platformSubscriptions` e `managerAccounts`.

## Limitações arquiteturais conhecidas

O cliente concentra grande parte da lógica em `public/app.js`; o fluxo rápido implementa parte da experiência separadamente. Isso aumenta o custo de revisão e o risco de divergência entre interfaces. A validação em cliente é complementada por regras Firestore, mas não foi observada API de servidor própria neste checkout.
