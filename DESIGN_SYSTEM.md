# Sistema visual observado

Este arquivo registra padrões encontrados, não define aprovação de UX nem uma especificação visual completa.

## Direção visual presente

- Interface escura com acentos dourados, definida em `public/style.css`, `public/live.css` e estilos locais das páginas.
- Marca em `public/assets/brand/` com símbolo, logotipo e folha de estilos de marca.
- Tipografia de sistema predominante; algumas telas usam Font/serviços externos.
- Componentes recorrentes: botões, cartões, formulários, `details/summary`, diálogos, indicadores de status, tabelas e painéis de agenda.
- A página rápida possui CSS próprio embutido; a aplicação principal combina `style.css`, estilos embutidos e componentes criados por JavaScript.

## Acessibilidade observada

Existem rótulos, `aria-live`, roles de status, foco visível em alguns componentes e estados como `aria-pressed`. Isso é evidência pontual. Não há auditoria documentada de teclado, leitor de tela, contraste WCAG, zoom, redução de movimento ou consistência de foco.

## Responsividade e plataformas

Há media queries para larguras móveis e a página rápida ajusta colunas em telas estreitas. Não foi executado teste visual em Chrome, Safari/iOS ou leitores de tela. O suporte efetivo a Safari/iOS segue pendente de homologação, conforme a nota 90.68.

## Diretrizes para mudanças futuras

Reutilizar tokens e componentes existentes; preservar marca e comportamento; validar teclado, foco, contraste, layouts estreitos e estados de carregamento/erro. Evitar acrescentar estilos inline ou uma nova linguagem visual sem necessidade demonstrada.
