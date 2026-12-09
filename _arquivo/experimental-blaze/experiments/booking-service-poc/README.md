# PoC isolada do serviço de reservas

## O que prova

Este protótipo de domínio usa Node.js nativo e um repositório transacional em memória. Ele demonstra as verificações e invariantes que uma Cloud Function precisa aplicar ao criar/cancelar reservas: identidade confiável como entrada, tenant/subscription, serviços e combos, preço/duração calculados no serviço, escala, intervalo, capacidade, quota, idempotência, lock e auditoria. O serviço rápido aceita identidade anônima e telefone no formato existente sem obrigar verificação telefônica.

O módulo rejeita campos de identidade/preço/duração enviados pelo cliente. Também rejeita combos sobrepostos, profissional/tenant inválidos e writes parciais; a operação fica comita em memória somente se todas as etapas terminarem.

## Executar

```powershell
node --test experiments/booking-service-poc/booking-service.test.mjs
```

## Limite deliberado

Isso **não é um endpoint HTTP ou Firebase Callable Function**. O repo serializa globalmente e usa fixtures. Não testa Firebase Auth, Firestore Admin SDK, Rules bypass, retry/conflict distribuído, CORS, App Check, Functions Emulator, telemetria ou deploy. O projeto local não contém `firebase-admin`/`firebase-functions`; adicionar essas dependências ou buscar rede está fora da autorização desta fase. `principal` deve ser criado no futuro pelo verificador Admin do token, nunca pelo JSON da chamada; environment/project ID devem vir da configuração do deployment, não de campos controlados pelo usuário.

## Seed de dados fictícios

`createFakeSeedGate` é só a política do gate, não grava documentos. Ela testa ambiente/projeto trusted, gestor verificado proprietário e ausência de endpoint PROD. O build da função precisa omitir o export de seed em PROD. As Rules/CRUDs ainda podem permitir que um gestor cadastre manualmente conteúdo com nomes semelhantes; o gate não bloqueia esse uso legítimo.
