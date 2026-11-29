# Ordinium — configuração inicial

Base saneada preservada. Nenhum arquivo de public/ estava ausente em relação ao pacote completo. Dependências locais, functions experimentais e caches não foram restaurados.

## Antes de publicar
1. Crie um projeto Firebase separado. O ID `ordinium` é provisório e pode estar indisponível.
2. Registre um aplicativo Web e copie o firebaseConfig real para `public/firebase-config.js` e `public/sw.js` (mesmos valores nos dois). Não use as credenciais anteriores.
3. Se o ID real for diferente de `ordinium`, ajuste `.firebaserc`, `$project` em `Publicar-HOM.ps1` e a mensagem de diagnóstico em `public/app.js`.
4. Ative Authentication (e-mail/senha e anônimo para acesso rápido), Firestore e Hosting. Configure o primeiro superadministrador conforme as regras em `firestore.rules`.
5. Execute `firebase login` e confira o projeto antes de publicar. Use `Publicar-HOM.bat` para publicação; publique também as regras no novo projeto.
6. Para push, configure VAPID em `public/push-config.js` e infraestrutura de envio separadamente.

Não há migração de usuários, dados, assinaturas ou agendamentos. Os ícones originais são geométricos e não contêm texto. Termos e privacidade continuam minutas.
