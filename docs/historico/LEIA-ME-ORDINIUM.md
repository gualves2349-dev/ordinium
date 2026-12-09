# Ordinium — desenvolvimento

Firebase: `ordinium-7e14f`. Configuração Web inserida no aplicativo e service worker.

1. Ative Authentication: e-mail/senha e anônimo.
2. Crie Firestore Database em modo produção e configure Hosting.
3. Execute Publicar-DEV.bat, opção 4 para login e opção 3 para regras e Hosting.
4. Crie o usuário administrador no Authentication e um documento platformAdmins com o UID desse usuário como ID no Firestore.
5. Teste os perfis. Push depende de VAPID e infraestrutura de envio separada.

Nenhuma migração de dados ou publicação foi realizada. Termos e privacidade continuam minutas.
