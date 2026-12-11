# Ecom 2026: Use Case Diagrams

One diagram per role. Rounded shapes are use cases; dotted arrows show «include» and «extend» relationships.

These diagrams describe the intended system scope; not every use case has a
frontend screen yet. The React app now authenticates against the FastAPI API
and loads catalog, order, stock, vendor, and staff data from it. The cart
remains browser-local. Admin payment verification/refunds and category/product
management are currently API-only. See [the current route map](ecom2026-navigation.md#current-frontend-routes)
and the [backend design and implementation notes](ecom2026-backend-design.md).

## Visitor

```mermaid
flowchart LR
    A["👤 Visitor"]
    subgraph S["Ecom 2026"]
        U0(["Browse catalogue"])
        U1(["Search and filter"])
        U2(["View product"])
        U3(["Manage cart"])
        U4(["Sign up"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U3
    A --- U4
```

## Shopper

A shopper can also do everything a visitor can.

```mermaid
flowchart LR
    A["👤 Shopper"]
    P["🏦 Payment provider"]
    subgraph S["Ecom 2026"]
        L(["Sign in"])
        M(["Manage account"])
        C(["Check out"])
        K(["Pay by bank card"])
        D(["Pay cash on delivery"])
        V(["Pay by bank transfer"])
        O(["View my orders"])
        T(["Track order"])
    end
    A --- M
    A --- C
    A --- O
    A --- T
    C -. "«include»" .-> L
    K -. "«extend»" .-> C
    D -. "«extend»" .-> C
    V -. "«extend»" .-> C
    K --- P
```

## Vendor

```mermaid
flowchart LR
    A["👤 Vendor"]
    subgraph S["Ecom 2026"]
        U0(["Sign in"])
        U1(["Manage account"])
        U2(["Add or edit product"])
        U3(["Remove product"])
        U4(["View incoming orders"])
        U5(["Mark items ready"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U3
    A --- U4
    A --- U5
```

## Warehouse keeper

```mermaid
flowchart LR
    A["👤 Warehouse keeper"]
    subgraph S["Ecom 2026"]
        U0(["Sign in"])
        U1(["View dashboard"])
        U2(["Manage orders"])
        U3(["Assign a driver"])
        U4(["Set delivery date"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U3
    A --- U4
```

## Stock manager

```mermaid
flowchart LR
    A["👤 Stock manager"]
    subgraph S["Ecom 2026"]
        U0(["Sign in"])
        U1(["View stock levels and alerts"])
        U2(["Record stock movement"])
        U3(["View movement history"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U3
```

## Driver

```mermaid
flowchart LR
    A["👤 Driver"]
    subgraph S["Ecom 2026"]
        U0(["Sign in"])
        U1(["Set availability"])
        U2(["View my deliveries"])
        U3(["View delivery details"])
        U4(["Update delivery status"])
        U5(["Record cash collected"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U3
    A --- U4
    A --- U5
```

## Admin

```mermaid
flowchart LR
    A["👤 Admin"]
    subgraph S["Ecom 2026"]
        U0(["Sign in"])
        U1(["View statistics"])
        U2(["Consult stock (read only)"])
        U3(["Track work"])
        U4(["View orders and sales"])
        U5(["Approve vendors and drivers"])
        U6(["Block accounts"])
        U7(["Remove products"])
        U8(["Manage categories"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U3
    A --- U4
    A --- U5
    A --- U6
    A --- U7
    A --- U8
```
