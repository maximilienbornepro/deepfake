# Video Generator + Face Swap

Application React + Node.js pour generer des videos IA avec face swap automatique.

## Architecture

- **Frontend** : React + TypeScript + Vite + CSS Modules + Socket.io-client (port 5173)
- **Backend** : Node.js + Express + TypeScript + Socket.io (port 3001)
- **Base de donnees** : PostgreSQL (Docker, port 5432)
- **GPU** : RunPod avec Wan2.1 + FaceFusion (connexion SSH)

## Installation

### 1. Demarrer PostgreSQL

```bash
cd app
docker-compose up -d
```

### 2. Installer les dependances backend

```bash
cd app/server
npm install
```

### 3. Installer les dependances frontend

```bash
cd app/client
npm install
```

## Demarrage

### Terminal 1 : Backend

```bash
cd app/server
npm run dev
```

### Terminal 2 : Frontend

```bash
cd app/client
npm run dev
```

L'application sera accessible sur http://localhost:5173

## Utilisation

1. **Creer un profil** : Cliquez sur "Profils" pour ajouter une photo de reference
2. **Generer une video** :
   - Entrez un prompt descriptif
   - Selectionnez un profil ou uploadez une image
   - Choisissez la taille de la video
   - Cliquez sur "Generer la video"
3. **Suivre la progression** : La progression s'affiche en temps reel
4. **Telecharger le resultat** : Une fois termine, visionnez ou telechargez la video

## API REST

### Jobs
- `POST /api/jobs` - Creer un job
- `GET /api/jobs` - Liste des jobs
- `GET /api/jobs/:id` - Detail d'un job
- `DELETE /api/jobs/:id` - Supprimer un job

### Profiles
- `POST /api/profiles` - Creer un profil
- `GET /api/profiles` - Liste des profils
- `DELETE /api/profiles/:id` - Supprimer un profil
- `GET /api/profiles/:id/image` - Image du profil

### Videos
- `GET /api/videos/:filename` - Servir une video

## Socket.io Events

### Server -> Client
- `job:created` - Job cree
- `job:progress` - Mise a jour progression
- `job:completed` - Job termine
- `job:failed` - Job echoue
- `job:updated` - Job mis a jour

### Client -> Server
- `job:subscribe` - S'abonner aux updates d'un job
- `job:unsubscribe` - Se desabonner
- `job:cancel` - Annuler un job

## Configuration

Le fichier `.env` dans `server/` contient :

```env
PORT=3001
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/videogen
RUNPOD_HOST=tuhn95busssjem-64411ea3@ssh.runpod.io
SSH_KEY_PATH=~/.ssh/id_ed25519
UPLOADS_DIR=./uploads
VIDEOS_DIR=./videos
```

## Structure

```
app/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── components/     # Composants React
│   │   ├── context/        # Socket.io Context
│   │   ├── hooks/          # Custom hooks
│   │   ├── pages/          # Pages
│   │   ├── services/       # API calls
│   │   └── types/          # TypeScript types
│   └── package.json
├── server/                 # Backend Node.js
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── controllers/    # Documentation API
│   │   ├── models/         # Models DB (Job, Profile)
│   │   ├── queue/          # Queue de jobs
│   │   ├── routes/         # Routes Express
│   │   ├── services/       # Services (SSH, Wan, FaceSwap)
│   │   └── socket/         # Socket.io handlers
│   └── package.json
├── docker-compose.yml      # PostgreSQL
├── init.sql                # Schema DB
└── README.md
```
