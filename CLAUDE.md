# Pod RunPod - Video Generation & Face Swap

## API HTTP (Recommande)

**URL de base**: `https://tuhn95busssjem-8888.proxy.runpod.net`

### Endpoints

| Methode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/` | Info API |
| `GET` | `/files` | Liste fichiers disponibles |
| `POST` | `/upload` | Upload une image |
| `POST` | `/generate` | Genere une video (Wan2.1) |
| `POST` | `/faceswap` | Applique un face swap (GPU) |
| `GET` | `/jobs` | Liste tous les jobs |
| `GET` | `/jobs/{id}` | Status d'un job |
| `GET` | `/download/{file}` | Telecharge un fichier |

### Exemples d'utilisation

#### Generer une video
```bash
curl -X POST "https://tuhn95busssjem-8888.proxy.runpod.net/generate" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "A man walking in a futuristic city", "size": "480*832"}'
```

#### Face swap (GPU - ~20 secondes)
```bash
curl -X POST "https://tuhn95busssjem-8888.proxy.runpod.net/faceswap" \
  -H "Content-Type: application/json" \
  -d '{"source_image": "/workspace/inputs/maximilien.png", "target_video": "/workspace/outputs/wan/man_walking.mp4"}'
```

#### Upload une image
```bash
curl -X POST "https://tuhn95busssjem-8888.proxy.runpod.net/upload" \
  -F "file=@ma_photo.png"
```

#### Verifier un job
```bash
curl "https://tuhn95busssjem-8888.proxy.runpod.net/jobs/{job_id}"
```

#### Telecharger le resultat
```bash
curl -O "https://tuhn95busssjem-8888.proxy.runpod.net/download/{filename}"
```

#### Lister les fichiers
```bash
curl "https://tuhn95busssjem-8888.proxy.runpod.net/files"
```

### Workflow complet via API

```bash
# 1. Upload ton image
curl -X POST "https://tuhn95busssjem-8888.proxy.runpod.net/upload" -F "file=@ma_photo.png"
# Retourne: {"filename": "abc123_ma_photo.png", "path": "/workspace/inputs/abc123_ma_photo.png"}

# 2. Generer une video
curl -X POST "https://tuhn95busssjem-8888.proxy.runpod.net/generate" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "A person walking confidently in a modern city", "size": "480*832"}'
# Retourne: {"job_id": "xyz789", "status": "pending", "output": "/workspace/outputs/wan/xyz789.mp4"}

# 3. Attendre la fin (~4 min)
curl "https://tuhn95busssjem-8888.proxy.runpod.net/jobs/xyz789"
# Attendre status: "completed"

# 4. Face swap
curl -X POST "https://tuhn95busssjem-8888.proxy.runpod.net/faceswap" \
  -H "Content-Type: application/json" \
  -d '{"source_image": "/workspace/inputs/abc123_ma_photo.png", "target_video": "/workspace/outputs/wan/xyz789.mp4"}'
# Retourne: {"job_id": "swap123", "status": "pending"}

# 5. Attendre (~20 sec) puis telecharger
curl "https://tuhn95busssjem-8888.proxy.runpod.net/jobs/swap123"
curl -O "https://tuhn95busssjem-8888.proxy.runpod.net/download/swap123_swapped.mp4"
```

---

## Connexion SSH (Alternative)

```bash
ssh -T -o StrictHostKeyChecking=no -i ~/.ssh/id_ed25519 tuhn95busssjem-64411ea3@ssh.runpod.io
```

Pour executer des commandes, utiliser `expect`:
```bash
expect -c '
set timeout 300
spawn ssh -o StrictHostKeyChecking=no -i ~/.ssh/id_ed25519 tuhn95busssjem-64411ea3@ssh.runpod.io
expect "root@"
send "COMMANDE\r"
expect "root@"
send "exit\r"
expect eof
'
```

**Note**: SFTP/SCP ne fonctionnent pas sur RunPod. Utiliser l'API HTTP ou base64 pour les transferts.

## Hardware

- **GPU**: NVIDIA RTX 4090 (24GB VRAM)
- **Storage**: /workspace (20GB)

## Outils installes

### 1. Wan2.1 - Text-to-Video Generation

**Emplacement**: `/workspace/Wan2.1`
**Modele**: T2V-1.3B (17GB, ~8GB VRAM requis)
**Temps de generation**: ~4 minutes pour 81 frames

### 2. FaceFusion - Face Swap (GPU)

**Emplacement**: `/workspace/facefusion`
**Modele**: inswapper_128
**Temps de traitement**: ~20 secondes avec GPU CUDA

## Repertoires

| Chemin | Contenu |
|--------|---------|
| `/workspace/inputs/` | Images et videos sources |
| `/workspace/outputs/` | Videos generees |
| `/workspace/outputs/wan/` | Videos Wan2.1 |
| `/workspace/Wan2.1/` | Code Wan2.1 |
| `/workspace/facefusion/` | Code FaceFusion |
| `/workspace/api_server.py` | Serveur API FastAPI |

## Images disponibles

- `/workspace/inputs/maximilien.png` - Photo de reference pour face swap

## Dependencies installees

- `onnxruntime-gpu` (CUDA 12)
- `libcudnn9-cuda-12`
- `ffmpeg`
- `opencv-python-headless`
- `fastapi`, `uvicorn`, `python-multipart`

## Demarrer l'API manuellement

Si l'API n'est pas active:
```bash
cd /workspace && nohup python -m uvicorn api_server:app --host 0.0.0.0 --port 8888 > /workspace/api.log 2>&1 &
```

## Notes importantes

1. **API HTTP**: Methode recommandee, accessible depuis n'importe ou
2. **GPU CUDA**: FaceFusion utilise le GPU avec `--execution-providers cuda`
3. **Espace disque**: Surveiller avec `df -h /workspace` (~20GB)
4. **Logs API**: `tail -f /workspace/api.log`
