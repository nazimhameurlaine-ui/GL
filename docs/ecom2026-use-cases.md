# Ecom 2026: Use Case Diagrams

One diagram per role, to keep each one readable. Rounded shapes are use cases; dotted arrows show «include» and «extend» relationships.

## Visitor

```mermaid
flowchart LR
    A["👤 Visitor"]
    subgraph S["Ecom 2026"]
        U1(["Browse products"])
        U2(["Search and filter"])
        U3(["View product"])
        U4(["Sign up"])
    end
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
        U0(["Manage account"])
        U1(["Manage cart"])
        U2(["Check out"])
        U3(["Pay by card"])
        U4(["Choose cash on delivery"])
        U5(["View my orders"])
        U6(["Track order"])
    end
    A --- U0
    A --- U1
    A --- U2
    A --- U5
    A --- U6
    U2 -. "«include»" .-> L
    U3 -. "«extend»" .-> U2
    U4 -. "«extend»" .-> U2
    U3 --- P
```

## Vendor

```mermaid
flowchart LR
    A["👤 Vendor"]
    subgraph S["Ecom 2026"]
        U1(["Sign in"])
        U2(["Manage account"])
        U3(["Add or edit product"])
        U4(["Remove product"])
        U5(["View incoming orders"])
        U6(["Mark items ready"])
    end
    A --- U1
    A --- U2
    A --- U3
    A --- U4
    A --- U5
    A --- U6
```

## Driver

```mermaid
flowchart LR
    A["👤 Driver"]
    subgraph S["Ecom 2026"]
        U1(["Sign in"])
        U2(["Manage account"])
        U3(["Set availability"])
        U4(["View assigned deliveries"])
        U5(["View pickup and drop-off addresses"])
        U6(["Update delivery status"])
        U7(["Record cash collected"])
    end
    A --- U1
    A --- U2
    A --- U3
    A --- U4
    A --- U5
    A --- U6
    A --- U7
```

## Admin

```mermaid
flowchart LR
    A["👤 Admin"]
    subgraph S["Ecom 2026"]
        U1(["Sign in"])
        U2(["Approve vendors and drivers"])
        U3(["Block accounts"])
        U4(["Remove products"])
        U5(["Manage categories"])
        U6(["View orders and sales"])
    end
    A --- U1
    A --- U2
    A --- U3
    A --- U4
    A --- U5
    A --- U6
```
