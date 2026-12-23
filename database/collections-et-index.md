# Collections & Index — Smart Water Tank (AquaSmart)

## Collections
- **users**: comptes utilisateurs (`email`, `passwordHash`, `role`, `createdAt`)
- **tanks**: réservoirs (`name`, `capacityLiters`, `heightCm`, `mode`, `pumpState`, `isOnline`, `lastSeenAt`)
- **measurements**: mesures capteurs (`tankId`, `levelPercent`, `distanceCm`, `temperature`, `createdAt`)
- **commands**: commandes pompe (`tankId`, `mode`, `state`, `source`, `createdAt`)
- **pumpcycles**: historique cycles pompe (`tankId`, `startedAt`, `endedAt`, `durationSec`, `reason`)
- **alerts**: alertes (`tankId`, `type`, `message`, `resolved`, `createdAt`)
- **settings**: seuils globaux (`minLevel`, `maxLevel`, `updatedAt`)
- **auditlogs**: journal actions admin (`userId`, `action`, `details`, `createdAt`)

## Index recommandés (MongoDB / Mongoose)
- `measurements`: `{ tankId: 1, createdAt: -1 }`
- `commands`: `{ tankId: 1, createdAt: -1 }`
- `alerts`: `{ tankId: 1, resolved: 1, createdAt: -1 }`
- `pumpcycles`: `{ tankId: 1, startedAt: -1 }`
- `auditlogs`: `{ userId: 1, createdAt: -1 }`
- `users`: `{ email: 1 }` (unique)