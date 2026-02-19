# RunPod MimicMotion - Notes

## Connexion SSH
```bash
./runpod-ssh.sh "commande"
```

## Lancer une generation (en arriere-plan sur le pod)
```bash
# Se connecter et lancer avec nohup pour que ca survive a la deconnexion
./runpod-ssh.sh "cd /workspace/MimicMotion && nohup python inference.py --inference_config configs/maximilien.yaml --output_dir outputs/ > generation.log 2>&1 &"
```

## Verifier la progression
```bash
./runpod-ssh.sh "tail -3 /workspace/MimicMotion/generation.log | strings | tail -1"
./runpod-ssh.sh "nvidia-smi | grep python"
./runpod-ssh.sh "ls -lah /workspace/MimicMotion/outputs/*.mp4 2>/dev/null"
```

## Dependances requises
- PyAV : `pip install av` (pour encoder les videos)

## Config type (configs/maximilien.yaml)
```yaml
base_model_path: stabilityai/stable-video-diffusion-img2vid-xt-1-1
ckpt_path: models/MimicMotion_1-1.pth

test_case:
  - ref_video_path: inputs/reference_30s.mp4
    ref_image_path: inputs/maximilien.jpg
    num_frames: 72
    resolution: 576
    frames_overlap: 6
    num_inference_steps: 25
    noise_aug_strength: 0
    guidance_scale: 2.0
    sample_stride: 2
    fps: 15
    seed: 42
```

## Temps de generation
- ~15 minutes pour 72 frames sur RTX 4090
- 175 iterations de diffusion (~5s/iteration)
