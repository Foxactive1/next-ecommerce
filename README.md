# SyncroWay Storefront

Frontend Next.js conectado à API oficial do marketplace SyncroWay.

## Configuração

Crie um arquivo `.env.local`:

```env
NEXT_PUBLIC_API_URL=https://api.syncroway.com.br
```

A variável deve conter somente a origem da API, sem acrescentar `/api`. Exemplo para desenvolvimento local:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Não coloque chaves Asaas, segredos de webhook ou credenciais administrativas no frontend. Essas variáveis pertencem exclusivamente ao backend.

## Fluxo comercial

- O catálogo de produtos é obtido de `GET /api/products`.
- Serviços são exibidos pelo fluxo próprio de serviços/agendamento e não podem ser adicionados ao carrinho de produtos.
- O carrinho visual é mantido no storefront; ao finalizar, os itens são sincronizados com `GET /api/cart`, `POST /api/cart/items` e `DELETE /api/cart/items/:id`.
- A API valida cliente, loja única, estoque, preços, frete, cupons e total no `POST /api/checkout`. Os valores mostrados no navegador são apenas estimativas.
- A cobrança online usa `POST /api/payments/orders/:id`. O PIX é consultado em `GET /api/payments/orders/:id/pix`; o estado é acompanhado por `GET /api/payments/orders/:id`.
- O backend é responsável por Asaas, split, webhook e conciliação. Não configure credenciais Asaas neste projeto frontend.

## Regras relevantes

O backend atual limita o carrinho a um estabelecimento por compra. O frontend propaga a mensagem de validação da API quando os itens pertencem a lojas diferentes. Serviços devem seguir agendamento, não checkout de produto.

## Desenvolvimento

```bash
pnpm install
pnpm dev
```

Verificações disponíveis:

```bash
pnpm prettier:check
pnpm build
```

Antes de publicar, execute build e testes de integração com o backend de homologação e Asaas Sandbox. Nunca valide cobrança com credenciais de produção.
