# Ordinium Live — pacote incremental 90.38

Faça backup. Extraia na raiz D:\Ordinium, mantendo a pasta public e substituindo os arquivos existentes. Execute o Publicar-DEV.bat já existente, após conferir o projeto Firebase de destino. Não publicar diretamente em HOM/PROD antes dos testes.

## Trilha de homologação
1. Gestor com setup concluído: Início > Ordinium Live. Abra em um tablet ou celular, toque em Ativar / testar som.
2. Profissional: Início > Ordinium Live. Abra em outro dispositivo, com a conta de profissional. Verifique que não aparecem pedidos de outros profissionais.
3. Cliente rápido e completo: abra a agenda em dois navegadores; solicite o mesmo intervalo para o mesmo profissional. O primeiro registro válido deve bloquear o intervalo e o segundo deve falhar ou perder a opção, inclusive com duração sobreposta. Não basta selecionar o horário.
4. Solicite dois horários diferentes. Ambos devem permanecer na fila, ordenados pelo timestamp de criação. Confirme no gestor; confira que desaparece da fila do profissional. Repita invertendo os dispositivos.
5. Em duas telas, tente confirmar e recusar a mesma solicitação simultaneamente. Apenas uma transição de pendente deve prevalecer; a outra deve falhar. Recusa exige motivo, conforme fluxo atual.
6. Recuse uma solicitação e observe a disponibilidade do cliente sem recarregar. Confirme outra e confira que o horário permanece bloqueado.
7. Desconecte a internet do painel; confira indicador e ações desabilitadas. Reconecte e aguarde dados do servidor. Teste som, bloqueio de tela e retorno do segundo plano em cada aparelho.
8. Troque de unidade/perfil, encerre sessão e teste conta sem permissão. O painel não deve exibir dados de outro escopo.

## Limites desta entrega
- Acesso pelas contas existentes; não há pareamento de dispositivo com credencial restrita. Não deixe conta de gestor em dispositivo acessível ao público.
- Modo manual. Sem confirmação automática/híbrida, expiração automática ou push de segundo plano novo. Som usa mecanismo já existente; navegador pode exigir interação e manter página ativa. Wake Lock é tentativa, dependente do navegador.
- Regras Firestore e mecanismos de reserva existentes preservados. Nenhuma alteração de banco ou publicação realizada. Sintaxe JavaScript verificada; testes integrados com Firebase e dispositivos físicos pendentes.
