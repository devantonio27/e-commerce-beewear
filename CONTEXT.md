# CONTEXT.md — Beewear E-commerce

Contexto geral para quem (pessoa ou IA) for trabalhar neste repositório. Última revisão: 04/12/2026, branch `develop`.

---

## 1. O que é

E-commerce de moda (roupas, tênis, acessórios) feito como projeto de portfólio/estudo avançado. Objetivo: demonstrar um sistema transacional completo — catálogo, carrinho persistido no banco, endereço de entrega, pedido e pagamento real via Stripe — com UI responsiva (mobile-first, layout desktop já entregue).

- Idioma da UI: **pt-BR**. Moeda: **BRL**, sempre armazenada **em centavos** (`priceInCents`, `totalPriceInCents`).
- Deploy previsto: Vercel (`https://e-commerce-beewear.vercel.app/`).
- Imagens de produto vêm do CloudFront `d4lgxe9bm8juw.cloudfront.net` (liberado em `next.config.ts`).

## 2. Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 15 (App Router, Server Components, Server Actions), React 19.1 |
| Linguagem | TypeScript |
| Estilo/UI | Tailwind CSS 4, shadcn/ui (Radix), lucide-react, sonner (toasts) |
| Formulários | React Hook Form + Zod 4 (`@hookform/resolvers`), `react-number-format` para máscaras |
| Estado servidor no cliente | TanStack React Query 5 |
| Banco / ORM | PostgreSQL + Drizzle ORM (`drizzle-orm/node-postgres`), drizzle-kit |
| Autenticação | Better Auth (e-mail/senha + Google OAuth), adapter Drizzle |
| Pagamento | Stripe Checkout (`stripe` no servidor) + webhook |
| Lint/format | ESLint (next + simple-import-sort), Prettier + plugin Tailwind |

Não há testes automatizados no projeto.

## 3. Como rodar

```bash
cp .env.example .env     # preencher credenciais
npm install
npm run db:push          # dev local: sincroniza schema direto no banco
npx tsx src/db/seed.ts   # popula categorias/produtos/variantes (APAGA os dados existentes)
npm run dev
```

Scripts (`package.json`): `dev`, `build`, `start`, `lint`, `db:migrate` (drizzle-kit migrate), `db:push` (drizzle-kit push). Não há script de seed.

### Variáveis de ambiente (`.env.example`)

| Variável | Uso |
|---|---|
| `DATABASE_URL` | Postgres. `src/db/index.ts` lança erro se ausente |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Better Auth |
| `NEXT_PUBLIC_APP_URL` | Base das URLs de sucesso/cancelamento do Stripe |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login com Google |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Chave pública Stripe (hoje não é usada no código; o redirect é pela URL da sessão) |
| `STRIPE_SECRET_KEY` | Criação de sessões de checkout e verificação do webhook |
| `STRIPE_WEBHOOK_SECRET` | Assinatura do `POST /api/stripe/webhook` |

Webhook local: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## 4. Estrutura

```text
src/
├── actions/<nome-da-action>/{index.ts,schema.ts}  # Server Actions ("use server")
├── app/                                            # Rotas (App Router)
│   ├── api/auth/[...all]/route.ts                  # handler do Better Auth
│   ├── api/stripe/webhook/route.ts                 # webhook Stripe (runtime nodejs)
│   ├── authentication/                             # login / cadastro (tabs)
│   ├── category/[slug]/                            # produtos por categoria
│   ├── product-variant/[slug]/                     # página de produto + seletor de variante
│   ├── cart/identification/                        # etapa 1: escolher/criar endereço
│   ├── cart/confirmation/                          # etapa 2: revisar e pagar
│   ├── checkout/success | checkout/cancel          # retorno do Stripe
│   └── page.tsx                                    # home (banners, listas, categorias)
├── components/common/   # header, footer, cart (Sheet), cart-item, product-list...
├── components/ui/       # shadcn/ui
├── db/                  # index.ts (client), schema.ts, seed.ts
├── helpers/money.ts     # formatCentsToBRL
├── hooks/queries/       # useCart, useShippingAddresses
├── hooks/mutations/     # increase/decrease/remove cart, finish order, address...
├── lib/                 # auth.ts (server), auth-client.ts (react), utils.ts (cn)
└── providers/react-query.tsx
drizzle/                 # migrations SQL (ver §8)
```

## 5. Convenções (de `.cursor/rules/general.mdc`)

- Pastas e arquivos em **kebab-case**; sempre TypeScript.
- **Não escrever comentários** no código. Nomes descritivos (`isLoading`, `hasError`).
- **Rodar `npm run dev`** (em background, reaproveitando se já estiver no ar) para conferir visualmente toda mudança de UI, além de `npx tsc --noEmit` e `npm run lint`. Isso substitui a regra antiga "nunca rode npm run dev" do `.cursor/rules/general.mdc` (decisão do usuário em 04/12/2026).
- Usar componentes **shadcn/ui** sempre que possível.
- UI segue o Figma (ver §11 e §12): cores via tokens do `globals.css`, Poppins/Anton, raios 24/12/full, gutter 20px mobile e 44px desktop.
- Formulários: **React Hook Form + Zod** com `components/ui/form.tsx` (modelo: `sign-in-form.tsx`, `sign-up-form.tsx`). Máscaras com `react-number-format`.
- Componente usado por uma só página fica em `app/<rota>/components/` (ex.: `cart/identification/components/addresses.tsx`).
- Server Action: pasta em `src/actions/` com `index.ts` + `schema.ts` (referência: `add-cart-product`). Validar com Zod, checar sessão com `auth.api.getSession({ headers: await headers() })` e checar posse do recurso (`userId`).
- Banco sempre via `db` de `src/db/index.ts` e tabelas de `src/db/schema.ts`.
- Client Components falam com Server Actions **só via hooks React Query customizados** (`hooks/queries`, `hooks/mutations`), com funções de chave exportadas (`getUseCartQueryKey()`, `get...MutationKey()`). Modelos: `use-cart.ts`, `use-increase-cart-product.ts`.
- Commits em Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`), PRs de `feat/*` → `develop` → `main`.

## 6. Modelo de dados (`src/db/schema.ts`)

- **Auth (Better Auth):** `user`, `session`, `account`, `verification`. `user.id` é `text`.
- **Catálogo:** `category` 1—N `product` 1—N `product_variant` (cor, imagem, preço, slug). O preço efetivo é o da **variante**.
- **Endereço:** `shipping_address` (N por usuário; inclui telefone, e-mail, CPF/CNPJ).
- **Carrinho:** `cart` (1 por usuário, `shipping_address_id` selecionado) 1—N `cart_item` (variante + quantidade). O carrinho é criado sob demanda por `getCart` / `addProductToCart`.
- **Pedido:** `order` guarda **cópia** do endereço, `total_price_in_cents`, `status` (`pending` | `paid` | `canceled`), e — novo — `cart_id` (unique, FK set null), `stripe_checkout_session_id` (unique), `stripe_payment_intent_id`, `paid_at`. `order_item` guarda variante, quantidade e **preço congelado**.

## 7. Fluxos principais

**Carrinho:** página de produto → `addProductToCart` (soma quantidade se a variante já existe) → `Cart` (Sheet no header) usa `useCart`; incrementar/decrementar/remover via mutations que invalidam `["cart"]`. Usuário não logado não tem carrinho (`getCart` retorna `null`).

**Checkout:**
1. `/cart/identification` (server): exige sessão e carrinho com itens; lista/cria endereços e seleciona um (`updateCartShippingAddress`).
2. `/cart/confirmation` (server): exige endereço; mostra resumo + `FinishOrderButton`.
3. `FinishOrderButton` → `finishOrder()` cria `order` + `order_item` em transação, vinculando `cartId` (ou **reaproveita** um pedido `pending` já existente para o mesmo carrinho) → `createCheckoutSession({ orderId })` valida dono e status, reaproveita a sessão Stripe se ainda estiver `open`, senão cria nova (BRL, cartão, `metadata.orderId`) e grava `stripeCheckoutSessionId` → `window.location.assign(url)`. Erros viram toast.
4. **Webhook `/api/stripe/webhook` é a fonte de verdade:**
   - `checkout.session.completed` / `async_payment_succeeded` com `payment_status === "paid"` → `order` vira `paid` (+ payment intent, `paidAt`) só se ainda `pending`; apaga o carrinho **apenas se** os itens ainda forem iguais aos do pedido.
   - `checkout.session.expired` / `async_payment_failed` → `order` vira `canceled` e solta `cartId`.
5. `/checkout/success` é só informativa ("estamos confirmando"); `/checkout/cancel` volta para `/cart/confirmation` com o carrinho preservado.

Frete é sempre **grátis** (hardcoded na UI).

## 8. Plano atual — trabalho em andamento (não commitado)

Objetivo: tornar o pagamento com Stripe **confiável e idempotente** (antes o carrinho era apagado ao criar o pedido, antes de pagar, e o status nunca mudava para `paid`).

Feito no working tree:
- [x] Colunas novas em `order` + migration `drizzle/0001_checkout_payment.sql`.
- [x] `finishOrder` não apaga mais o carrinho e reaproveita pedido pendente.
- [x] `createCheckoutSession` valida `NEXT_PUBLIC_APP_URL` e status, reaproveita sessão aberta, salva o id da sessão.
- [x] Webhook Stripe (pagamento, expiração, falha) com verificação de assinatura.
- [x] Páginas `/checkout/success` e `/checkout/cancel`.
- [x] Botão com estado de redirecionamento + toast de erro.
- [x] Scripts `db:migrate`/`db:push` e seção de pagamento no README.
- [x] `npx tsc --noEmit` passa.

Pendências / riscos a resolver antes do merge:
- [ ] **Pedido pendente desatualizado:** se o usuário cancelar o pagamento, alterar o carrinho e finalizar de novo, `finishOrder` devolve o pedido `pending` antigo (itens/total antigos) e a sessão Stripe aberta antiga. Precisa comparar itens/total e cancelar/recriar o pedido quando divergirem.
- [ ] **Migrations:** `drizzle/meta` só tem `_journal.json` (sem snapshot e sem migration base `0000`). `db:migrate` funciona num banco já criado via `push`, mas não cria um banco do zero, e um futuro `drizzle-kit generate` vai gerar diff do schema inteiro. Gerar baseline/snapshot ou documentar `db:push` como caminho oficial.
- [ ] **`.env.example` está ignorado** pelo `.gitignore` (`.env*`); adicionar `!.env.example` para ele ser versionado.
- [ ] `/checkout/success` não usa o `session_id` da URL (poderia mostrar o status real do pedido).
- [ ] Carrinho continua visível até o webhook chegar; após pagar, invalidar `["cart"]` no retorno.
- [ ] Testar ponta a ponta com `stripe listen` (pago, cancelado, expirado, pagamento duplo).

## 9. Dívida técnica conhecida

De `CODE_REVIEW.md` (16/02/2026, arquivo local e ignorado pelo git) — status atual:
- Resolvidos: typo `cartItemRealtions`, mutation key de increase, validação de `DATABASE_URL`, `Cart` usando `useCart`, imports/console.log nos forms. (O item "`z.email()` não existe" estava errado: existe no Zod 4.)
- Em aberto:
  - `add-to-cart-button.tsx` ainda usa `queryKey: ["cart"]` hardcoded (usar `getUseCartQueryKey()`).
  - Tipos com mesmo nome do schema (`addProductToCartSchema`) — padronizar como `CreateCheckoutSessionSchema` (PascalCase).
  - Sem limite de quantidade (`z.number().min(1)` sem `max`), sem rate limiting.
  - Erros genéricos (`throw new Error("Unauthorized")`) sem tipo/código.
  - `QueryClient` sem configuração (`staleTime` etc.); sem optimistic updates.
  - Home faz `findMany` sem limite e as duas listas ("Mais vendidos"/"Novos") usam praticamente a mesma query.
  - Comentários em português remanescentes em `add-cart-product` e `create-checkout-session` (regra: sem comentários).
  - Lógica de "buscar carrinho com itens + somar total" duplicada em `getCart`, `finishOrder`, `identification/page.tsx` e `confirmation/page.tsx`.
  - Sem página "Meus pedidos", sem error boundaries, sem testes.
  - `GOOGLE_CLIENT_ID/SECRET` usados com `as string` sem validação.

## 10. Roadmap (README)

- Rate limiting.
- Testes (unitários e E2E), começando pelo checkout.
- Acessibilidade (ARIA).
- Optimistic updates no carrinho.

## 11. Base visual (Figma)

Fonte de verdade do design: arquivo Figma `C7kqyxCHP45NY8mkDKL6z7` (página **desktop** `0:1`, 1440px; página **mobile** `1:1362`, 393px). O arquivo não tem variáveis/estilos publicados: os valores abaixo foram extraídos das camadas e devem virar tokens em `src/app/globals.css` (nunca hex solto nos componentes).

### 11.1 Cores

| Uso no Figma | Hex | Token alvo |
|---|---|---|
| Primária (botões cheios, links "Ver todos", radio ativo, login) | `#5131E8` | `--primary` (texto `--primary-foreground` branco) |
| Texto principal | `#000000` | `--foreground` |
| Texto secundário (descrições, valores no resumo, nav desktop) | `#656565` | `--muted-foreground` |
| Bordas de cards, inputs, seletores, botão outline | `#F1F1F1` (1.6px) | `--border` / `--input` |
| Fundo de imagem de produto (placeholder) | `#EFF1F3` | `--muted` |
| Caixa de categorias | `#F4EFFF` | `--accent` (ou token próprio `--category`) |
| Footer | `#F9F9F9` | `--secondary` |
| Botão fechar (x) de drawers | `rgba(241,241,241,0.95)` | `--secondary` |
| Banner hero 1 | gradiente vertical `#7459ED` (11%) → `#D4D7E4` | classe utilitária de banner |
| Botão sobre banner | branco 32% + borda branca 50% + `backdrop-blur` | variante de botão "glass" |
| Overlay de drawer (mobile) | preto 20% | overlay do `Sheet` |

Tema apenas claro (o `.dark` atual não é usado no design).

### 11.2 Tipografia

- **Poppins** (Google Fonts, pesos 400/500/600) para toda a UI — substitui Geist.
- **Anton** (400) só para o logotipo "BEWEAR®" e títulos display dos banners (caixa alta, `leading-[1.05]`). O logo atual (`public/logo.svg`) continua valendo.

| Papel | Tamanho / peso |
|---|---|
| Display banner | mobile ~86px, desktop ~160px, Anton, branco |
| Título de seção ("Mais vendidos", "Marcas parceiras", "Identificação") | 16px SemiBold |
| Nome do produto na página de produto / título de drawer | 18px SemiBold |
| Nome no card de produto / itens de resumo | 14px Medium (preço 14px SemiBold) |
| Descrição no card | 14px Medium `#656565` (12px em sacola/resumo) |
| Botões | 14px SemiBold (chips de categoria 12px SemiBold) |
| Nav de categorias desktop | 16px Medium `#656565` |
| Saudação header desktop ("Olá, Satoshi!") | 16px SemiBold |
| Footer | 12px Medium |
| Corpo (descrição longa) | 14px Regular |

### 11.3 Forma, espaçamento e layout

- **Raios:** 24px (banners, cards de produto, containers, cartões de marca, drawers), 12px (thumbs, inputs, seletores de tamanho, contador de quantidade, opções de endereço), `9999px` (todos os botões e chips).
- **Borda padrão:** 1.6px `#F1F1F1`; nenhum card usa sombra.
- **Gutter:** mobile 20px (banner 14px); desktop 44px com conteúdo de até 1352px (o app hoje usa `lg:px-20 xl:px-40` — deve migrar para o gutter do Figma).
- **Espaços recorrentes:** 12px entre cards de produto, 24px entre título de seção e conteúdo, 32–36px entre blocos, 60px antes do footer.
- **Botão primário:** `bg-primary`, texto branco, `rounded-full`, `px-10 py-5` (altura ~54px), largura total em formulários.
- **Botão secundário:** fundo branco, borda 1.6px `#F1F1F1`, mesmo tamanho.

### 11.4 Componentes base

| Componente | Figma | Especificação | Código atual |
|---|---|---|---|
| Header mobile | `1:2695` | logo à esquerda; à direita sacola + divisor vertical + menu (sem bordas nos botões), `px-5 py-6` | `header.tsx` usa botões `outline` |
| Header desktop | `1:1054` | 3 colunas: usuário (ícone + "Olá, nome!") / logo central 39px / busca + divisor + sacola; abaixo, nav de categorias em linha | não existe (desktop usa o header mobile) |
| Menu (drawer) | `1:2853`, `1:2994` | painel 350px à direita, raio 24px na esquerda, botão X circular cinza; "Olá. Faça seu login!" + botão primário "Login →"; links com ícone (Início, Meus Pedidos, Sacola); divisor; lista de categorias | `Sheet` simples só com login/logout |
| Sacola (drawer) | `1:4025` (mobile), `1:666` (desktop 440px) | ícone + "Sacola" 18px; item com thumb 86px r12, nome, descrição, contador com lixeira/+ em caixa bordada; subtotal; "Finalizar a compra" primário; "Continuar comprando" sublinhado | `cart.tsx` com subtotal/entrega/total |
| Card de produto | `1:2752` | imagem 200×260 r24 fundo `#EFF1F3`, nome / descrição / preço, gap 24 | `product-item.tsx` (próximo, ajustar medidas) |
| Lista horizontal | `1:2752` | carrossel com scroll; desktop com "Ver todos" + setas | `product-list.tsx` |
| Marcas parceiras | `1:2714` | cartão 80×80 (desktop 172×108) r24 borda + nome 14px Medium | não existe |
| Categorias | `1:2788` | caixa `#F4EFFF` r24, grade 2 colunas de chips brancos h40 | `category-selector.tsx` (próximo) |
| Banner hero | `1:2705` | gradiente + texto Anton + foto + botão "Comprar" glass | imagens SVG estáticas `banner01/02.svg` |
| Footer | `1:2849` | `#F9F9F9`, `px-[30px] py-8`, "© 2025 Copyright BEWEAR" + "Todos os direitos reservados." | `footer.tsx` usa `bg-accent` e "@" |
| Opção de endereço (radio) | `1:3403` | caixa bordada r12 `p-6`, radio 16px primário | `addresses.tsx` |
| Resumo do pedido | `1:3417` | card bordado r24: Subtotal, Transporte e Manuseio (Grátis), Taxa Estimada (—), Total + lista de itens | `cart-summary.tsx` |
| Seletor de tamanho/variante | `1:4066`, `1:4075` | thumbs 68px r12; botões de tamanho bordados r12 `py-5` | `variant-selector.tsx` |
| Contador de quantidade | `1:4092` | caixa bordada r12 com − / valor / + | `product-actions.tsx` |

## 12. Plano de implementação do design (por fases)

Objetivo: o mobile deve ficar igual às telas do Figma, e o desktop deve ser corrigido onde não segue o design. Cada fase entrega mobile + desktop da tela, valida com `npx tsc --noEmit` e `npm run lint` e é conferida visualmente contra o frame do Figma. Funcionalidades novas entram na fase da tela correspondente.

| Fase | Escopo | Frames mobile | Frames desktop | Funcionalidades novas |
|---|---|---|---|---|
| 1 | **Base visual**: tokens (§11.1), fontes Poppins/Anton, raios, gutter, variantes de botão; Header (mobile + desktop), Menu drawer, Footer | `1:2695`, `1:2853`, `1:2994`, `1:2849` | `1:1054` | navegação por categoria no header/menu |
| 2 | **Home**: banners, marcas parceiras, listas de produtos, categorias | `1:2694` | `1:1052` | seção de marcas (estática), "Ver todos" |
| 3 | **Produto**: galeria, variantes, tamanho, quantidade, "Adicionar à sacola"/"Comprar agora", "Você também pode gostar" | `1:3934` | `1:51` | seleção de tamanho, comprar agora |
| 4 | **Sacola** (drawer) | `1:4025` | `1:666` | — |
| 5 | **Checkout**: identificação (com/sem endereço), pagamento, revisão, concluído | `1:3369`, `1:3792`, `1:3462`, `1:3548` | `1:270`, `1:355`, `1:490`, `1:159`, `1:809` | stepper de etapas, tela de pedido concluído com status real |
| 6 | **Meus pedidos** | `1:3253` | `1:566` | página `/orders` com pedidos do usuário |
| 7 | **Login** e **busca/categoria** | `1:3145`, `1:3322` | — | busca de produtos |

Antes de implementar cada fase: ler o frame com `get_design_context`, reutilizar componentes shadcn/ui existentes, baixar imagens estáticas do design para `public/` (sem URLs temporárias do Figma) e manter imagens de produto vindas do banco.

### Status

- **Fase 1 — implementada (04/12/2026), aguardando conferência visual:**
  - Tokens do §11.1 em `globals.css` (hex), `--radius` 12px, token novo `surface` (`bg-surface`), fontes Poppins (`font-sans`) e Anton (`font-display`) em `layout.tsx`.
  - `Button`: todos `rounded-full`, sem sombra, `outline` com borda 1.6px, tamanho novo `xl` (54px, botão primário do Figma).
  - `Sheet`: overlay preto 20%, painel lateral 350px com raio 24px, botão fechar circular cinza.
  - `Header` responsivo (mobile: logo / sacola | menu; desktop ≥ `lg`: saudação / logo central / busca | sacola + nav de categorias).
  - `MenuSheet` (`components/common/menu-sheet.tsx`) nos estados logado e deslogado; o link "Sacola" abre o drawer do carrinho (`Cart` aceita `isOpen`/`onOpenChange`).
  - Categorias no cliente via `getCategories` + `useCategories`.
  - `Footer` no padrão do Figma.
  - Pendências que ficam para as próximas fases: o botão de busca ainda não faz nada (fase 7); "Meus Pedidos" aponta para `/orders`, que ainda não existe (fase 6); categorias saem na ordem de criação do seed (alfabética), não na ordem do Figma; as páginas ainda usam o gutter antigo `lg:px-20 xl:px-40` (corrigido em cada fase).

Notas:
- O frame desktop `Ckeckout` (`1:662`) está vazio no Figma.
- As fotos e textos de produto no Figma são ilustrativos; o conteúdo real vem do seed/banco.
- Tamanhos de roupa (P–GGGG) não existem no schema; a fase 3 precisa de decisão de modelagem (agente `db-drizzle`).
