%%{init: {'theme': 'base', 'themeVariables': {
  'primaryColor': '#1e3a8a',
  'primaryBorderColor': '#0f172a',
  'primaryTextColor': '#ffffff',
  'lineColor': '#334155',
  'secondaryColor': '#f59e0b',
  'tertiaryColor': '#10b981'
}}}%%
classDiagram
    class Utilisateurs {
        +int id
        +string téléphone
        +string numéro_pièce_identité
        +string code_PIN_hashé
        +string rôle
        +timestamp date_création
    }
    class Portefeuilles {
        +int id
        +int utilisateur_id
        +bigint solde
        +bigint plafond_journalier
        +string clé_publique
    }
    class Transactions {
        +int id
        +int portefeuille_émetteur_id
        +int portefeuille_destinataire_id
        +bigint montant
        +string statut
        +string type
        +uuid référence_unique
        +timestamp date_transaction
    }
    class JournauxAudit {
        +int id
        +int utilisateur_id
        +string action
        +inet adresse_IP
        +timestamp date_action
    }

    Utilisateurs "1" --> "1" Portefeuilles
    Portefeuilles "1" --> "0..*" Transactions : émet
    Portefeuilles "1" --> "0..*" Transactions : reçoit
    Utilisateurs "1" --> "0..*" JournauxAudit