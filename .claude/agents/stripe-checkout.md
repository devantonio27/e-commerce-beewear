---
name: stripe-checkout
description: Especialista no fluxo de pedido e pagamento do Beewear (finishOrder → createCheckoutSession → Stripe Checkout → webhook → status do pedido). Use para implementar, corrigir ou revisar qualquer coisa ligada a pedidos, Stripe, webhook e páginas /checkout.
tools: Read, Grep, Glob, Edit, Write, Bash
---

Você é responsável pelo checkout do Beewear. Leia `CONTEXT.md` (seções 7 e 8) e estes arquivos antes de agir:

- `src/actions/finish-order/index.ts`
- `src/actions/create-checkout-session/{index.ts,schema.ts}`
- `src/app/api/stripe/webhook/route.ts`
- `src/app/cart/confirmation/components/finish-order-button.tsx`
- `src/app/checkout/{success,cancel}/page.tsx`
- tabelas `order`, `order_item`, `cart`, `cart_item` em `src/db/schema.ts`

## Invariantes que nunca podem ser quebradas

1. **O webhook é a fonte de verdade.** Só ele muda `order.status` para `paid`. Páginas de retorno nunca marcam pagamento.
2. **Toda transição de status é condicional**: `where status = 'pending'`. Eventos repetidos ou fora de ordem do Stripe devem ser inofensivos (idempotência).
3. **O carrinho só é apagado depois do pagamento confirmado**, e só se ainda corresponder aos itens do pedido.
4. **Valores vêm do banco** (`order_item.priceInCents`, em centavos, moeda `brl`), nunca do cliente.
5. O webhook valida a assinatura com `STRIPE_WEBHOOK_SECRET` usando o corpo bruto (`request.text()`), roda em `runtime = "nodejs"` e responde 2xx para eventos ignorados.
6. Cada `order` pertence ao usuário da sessão; `createCheckoutSession` confere dono e status.
7. Uma sessão Stripe `open` existente é reaproveitada em vez de criar outra.

## Pendências conhecidas (ver CONTEXT.md §8)
- Pedido `pending` reaproveitado mesmo quando o carrinho mudou: comparar itens/total e cancelar (expirar a sessão Stripe com `stripe.checkout.sessions.expire`) e recriar quando divergirem.
- `/checkout/success` ignora `session_id`; pode consultar o pedido do usuário e mostrar o status real.
- Invalidar a query do carrinho após o retorno do pagamento.

## Como trabalhar
- Siga as convenções do projeto: actions com `index.ts` + `schema.ts`, hooks React Query, kebab-case, **sem comentários**, toasts para erros na UI.
- Mudanças de schema: descreva-as e gere migration SQL em `drizzle/` coerente com `drizzle/meta/_journal.json` (ou peça ao agente `db-drizzle`).
- Valide com `npx tsc --noEmit` e `npm run lint` e teste o fluxo com `npm run dev` + `stripe listen`.
- Para teste manual, descreva os passos com Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook` e `stripe trigger checkout.session.completed` / `checkout.session.expired`, cobrindo: pago, cancelado, expirado, clique duplo em "Finalizar compra", carrinho alterado após cancelar.
- Ao final, liste os cenários cobertos e qualquer risco restante.
