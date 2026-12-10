# Ecom 2026: Navigation

Based on the French wireframes (22 pages). Solid arrows are links between pages; dotted arrows need a sign-in or pass work to another role.

## Public, sign-in and shopper

```mermaid
flowchart LR
    P1["P1 Accueil"] --> P2["P2 Résultats"]
    P1 --> P3["P3 Produit"]
    P1 --> P4["P4 Panier"]
    P1 --> P5["P5 Connexion"]
    P2 --> P3
    P3 --> P4
    P4 --> P5
    P4 --> P7["P7 Validation"]
    P5 <--> P6["P6 Inscription"]
    P5 -.-> P1
    P7 --> P4
    P7 --> P8["P8 Paiement"]
    P8 --> P9["P9 Confirmation"]
    P9 --> P1
    P9 --> P10["P10 Mes commandes"]
    P10 <--> P11["P11 Suivi"]
```

## Staff and drivers

```mermaid
flowchart LR
    P5["P5 Connexion"] -.-> P12["P12 Tableau magasinier"]
    P5 -.-> P15["P15 Stock"]
    P5 -.-> P18["P18 Tableau admin"]
    P5 -.-> P21["P21 Mes livraisons"]
    P12 --> P13["P13 Commandes"]
    P13 --> P14["P14 Organisation livraison"]
    P14 -.-> P21
    P15 --> P16["P16 Mise à jour"]
    P15 --> P17["P17 Historique"]
    P16 --> P17
    P17 --> P15
    P18 <--> P19["P19 Consultation stock"]
    P18 <--> P20["P20 Suivi du travail"]
    P21 <--> P22["P22 Détail livraison"]
```

## Main paths

| Who | Path |
|---|---|
| Shopper | P1 → P2 → P3 → P4 → P7 → P8 → P9 → P10 → P11 |
| Warehouse keeper | P5 → P12 → P13 → P14 |
| Stock manager | P5 → P15 → P16 → P17 |
| Admin | P5 → P18 → P19 or P20 |
| Driver | P5 → P21 → P22 |

A shopper who isn't signed in goes through P5 before P7.

## Gaps to fix in the wireframes

- No vendor pages and no "My account" page.
- No target is shown for the "Continuer" button on P4 (probably P1).
- No target is shown for "Déconnexion" (probably P5).
- Staff pages have limited ways back, for example from P13 to P12.
