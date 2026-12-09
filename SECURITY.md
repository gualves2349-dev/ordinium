# Segurança — estado estático

## Controles presentes

- Firestore Rules v2 com verificações de UID, e-mail verificado para papéis de gestão/equipe, unidade, assinatura, campos permitidos e transições de reservas.
- Coleções administrativas usam documentos de autorização como `platformAdmins`; rotas da interface não substituem regras do servidor.
- Reserva rápida grava pedido, lock e limite em operação transacional; regras conferem preço, profissional, escala, UID e intervalo.
- `firebase.json` define cabeçalhos como `nosniff`, `Referrer-Policy`, `X-Frame-Options` e HSTS.
- `.gitignore` exclui ambientes, arquivos de serviço, chaves privadas, logs, caches e dependências. A configuração web Firebase e a chave de cliente são públicas e não devem ser confundidas com service-account.

## Riscos e itens sem validação

1. Regras não foram compiladas/executadas nesta fase até os resultados de QA serem registrados; a nota 90.48 já marcava o limite de 1.000 expressões como pendente.
2. A limitação de 30 segundos é por UID; criação de sessões anônimas pode reduzir sua eficácia como defesa de abuso.
3. Quando não existe assinatura, `unitAccess` possui caminho de trial baseado em `createdAt`, com exceção da marca de aprovação; confirmar comportamento comercial desejado.
4. A política CSP é `Content-Security-Policy-Report-Only` e permite scripts/estilos inline; não é enforcement de CSP.
5. A configuração remota de App Check e as restrições da chave web não são observáveis no checkout.
6. A carga fictícia importa `hom65`, mas a função parece não ser usada pelo fluxo de geração. Confirmar e corrigir em versão autorizada antes de reutilizar código fora de DEV.
7. `docs/historico/AUDITORIA-57.md` relata credencial administrativa em pacote antigo e pede rotação. O estado daquela chave não foi verificado; não rotacionar sem autorização.
8. `firestore-debug.log` local foi excluído do backup e do Git por padrão; não foi aberto nem revisado quanto a dados pessoais.

## Ambientes e testes

Configuração local aponta para DEV `ordinium-7e14f`; testes devem apontar apenas para emulador `demo-ordinium`. Não configure remoto, use DEV para testes de escrita, acesse HOM/PROD ou publique sem autorização específica.
