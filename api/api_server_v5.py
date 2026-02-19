"""
API HTTP pour generation video (Wan2.1 T2V et I2V) et face swap (FaceFusion)
Port: 8888 - Version 5 avec Image-to-Video
"""
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
import subprocess
import threading
import uuid
import os
from datetime import datetime

app = FastAPI(title="Video Generation API", version="5.0")

# Storage des jobs (dict mutable)
jobs = {}

class GenerateRequest(BaseModel):
    prompt: str
    size: str = "480*832"

class I2VRequest(BaseModel):
    image_path: str
    prompt: str
    size: str = "480*832"

class VaceI2VRequest(BaseModel):
    image_path: str
    prompt: str
    size: str = "480*832"

class FaceSwapRequest(BaseModel):
    source_image: str
    target_video: str

def run_in_thread(fn):
    thread = threading.Thread(target=fn)
    thread.daemon = True
    thread.start()

@app.get("/")
async def root():
    return {
        "service": "Video Generation API",
        "version": "5.0",
        "gpu": "RTX 4090",
        "endpoints": {
            "POST /generate": "Generate video from prompt (Wan2.1 T2V)",
            "POST /i2v": "Generate video from image (Wan2.1 I2V)",
            "POST /faceswap": "Apply face swap (FaceFusion + CUDA GPU + Enhancer)",
            "POST /upload": "Upload image file",
            "GET /jobs": "List all jobs",
            "GET /jobs/{job_id}": "Get job status",
            "GET /download/{filename}": "Download output file",
            "GET /files": "List available files"
        }
    }

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    filename = f"{uuid.uuid4().hex[:8]}_{file.filename}"
    filepath = f"/workspace/inputs/{filename}"
    with open(filepath, "wb") as f:
        content = await file.read()
        f.write(content)
    return {"filename": filename, "path": filepath, "size": len(content)}

@app.post("/generate")
async def generate_video(req: GenerateRequest):
    """Text-to-Video generation with Wan2.1"""
    job_id = uuid.uuid4().hex[:8]
    output_file = f"/workspace/outputs/wan/{job_id}.mp4"

    jobs[job_id] = {
        "job_id": job_id,
        "status": "pending",
        "task": "generate",
        "output": output_file,
        "error": None,
        "created_at": datetime.now().isoformat(),
        "completed_at": None
    }

    def do_generate():
        jobs[job_id]["status"] = "running"
        try:
            cmd = [
                "python", "generate.py",
                "--task", "t2v-1.3B",
                "--ckpt_dir", "models/Wan2.1-T2V-1.3B",
                "--prompt", req.prompt,
                "--size", req.size,
                "--save_file", output_file
            ]
            print(f"[{job_id}] Running: {' '.join(cmd)}")
            result = subprocess.run(
                cmd,
                cwd="/workspace/Wan2.1",
                capture_output=True,
                text=True,
                timeout=600
            )
            print(f"[{job_id}] Return code: {result.returncode}")
            if result.returncode == 0 and os.path.exists(output_file):
                jobs[job_id]["status"] = "completed"
            else:
                jobs[job_id]["status"] = "failed"
                jobs[job_id]["error"] = result.stderr[-500:] if result.stderr else "Unknown error"
        except subprocess.TimeoutExpired:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = "Timeout (600s)"
        except Exception as e:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = str(e)
        jobs[job_id]["completed_at"] = datetime.now().isoformat()

    run_in_thread(do_generate)
    return {"job_id": job_id, "status": "pending", "output": output_file}

@app.post("/i2v")
async def image_to_video(req: I2VRequest):
    """Image-to-Video generation with Phantom (identity-preserving)"""
    job_id = uuid.uuid4().hex[:8]
    output_file = f"/workspace/outputs/{job_id}_phantom.mp4"

    if not os.path.exists(req.image_path):
        raise HTTPException(status_code=404, detail=f"Image not found: {req.image_path}")

    jobs[job_id] = {
        "job_id": job_id,
        "status": "pending",
        "task": "i2v",
        "output": output_file,
        "error": None,
        "created_at": datetime.now().isoformat(),
        "completed_at": None
    }

    def do_i2v():
        jobs[job_id]["status"] = "running"
        try:
            # Use Phantom for identity-preserving Image-to-Video
            # Note: Phantom 1.3B only supports 832*480 (landscape)
            cmd = [
                "python", "generate.py",
                "--task", "s2v-1.3B",
                "--size", "832*480",
                "--ckpt_dir", "/workspace/Wan2.1/models/Wan2.1-T2V-1.3B",
                "--phantom_ckpt", "./Phantom-Wan-Models/Phantom-Wan-1.3B.pth",
                "--ref_image", req.image_path,
                "--prompt", req.prompt,
                "--save_file", output_file,
                "--base_seed", "42"
            ]
            print(f"[{job_id}] Running Phantom I2V: {' '.join(cmd)}")
            result = subprocess.run(
                cmd,
                cwd="/workspace/Phantom",
                capture_output=True,
                text=True,
                timeout=600
            )
            print(f"[{job_id}] Return code: {result.returncode}")
            if result.returncode == 0 and os.path.exists(output_file):
                jobs[job_id]["status"] = "completed"
            else:
                jobs[job_id]["status"] = "failed"
                jobs[job_id]["error"] = result.stderr[-500:] if result.stderr else result.stdout[-500:] if result.stdout else "Unknown error"
        except subprocess.TimeoutExpired:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = "Timeout (600s)"
        except Exception as e:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = str(e)
        jobs[job_id]["completed_at"] = datetime.now().isoformat()

    run_in_thread(do_i2v)
    return {"job_id": job_id, "status": "pending", "output": output_file}

@app.post("/faceswap")
async def face_swap(req: FaceSwapRequest):
    """Face swap with FaceFusion"""
    job_id = uuid.uuid4().hex[:8]
    output_file = f"/workspace/outputs/{job_id}_swapped.mp4"

    if not os.path.exists(req.source_image):
        raise HTTPException(status_code=404, detail=f"Source image not found: {req.source_image}")
    if not os.path.exists(req.target_video):
        raise HTTPException(status_code=404, detail=f"Target video not found: {req.target_video}")

    jobs[job_id] = {
        "job_id": job_id,
        "status": "pending",
        "task": "faceswap",
        "output": output_file,
        "error": None,
        "created_at": datetime.now().isoformat(),
        "completed_at": None
    }

    def do_faceswap():
        jobs[job_id]["status"] = "running"
        try:
            cmd = [
                "python", "facefusion.py", "headless-run",
                "-s", req.source_image,
                "-t", req.target_video,
                "-o", output_file,
                "--face-detector-model", "retinaface",
                "--face-detector-score", "0.3",
                "--face-selector-mode", "reference",
                "--reference-face-distance", "0.8",
                "--face-mask-types", "box", "occlusion",
                "--processors", "face_swapper", "face_enhancer",
                "--face-swapper-model", "inswapper_128",
                "--face-swapper-pixel-boost", "512x512",
                "--face-enhancer-model", "gfpgan_1.4",
                "--face-enhancer-blend", "80",
                "--execution-providers", "cuda",
                "--output-video-encoder", "libx264",
                "--output-video-quality", "90"
            ]
            print(f"[{job_id}] Running: {' '.join(cmd)}")
            result = subprocess.run(
                cmd,
                cwd="/workspace/facefusion",
                capture_output=True,
                text=True,
                timeout=600
            )
            print(f"[{job_id}] Return code: {result.returncode}")
            if result.returncode == 0 and os.path.exists(output_file):
                jobs[job_id]["status"] = "completed"
            else:
                jobs[job_id]["status"] = "failed"
                jobs[job_id]["error"] = result.stderr[-500:] if result.stderr else result.stdout[-500:]
        except subprocess.TimeoutExpired:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = "Timeout (600s)"
        except Exception as e:
            jobs[job_id]["status"] = "failed"
            jobs[job_id]["error"] = str(e)
        jobs[job_id]["completed_at"] = datetime.now().isoformat()

    run_in_thread(do_faceswap)
    return {"job_id": job_id, "status": "pending", "output": output_file}

@app.get("/jobs")
async def list_jobs():
    return {"jobs": list(jobs.values())}

@app.get("/jobs/{job_id}")
async def get_job(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]

@app.get("/download/{filename:path}")
async def download_file(filename: str):
    for base_path in ["/workspace/outputs", "/workspace/outputs/wan"]:
        filepath = os.path.join(base_path, filename)
        if os.path.exists(filepath):
            return FileResponse(filepath, filename=os.path.basename(filename))
    raise HTTPException(status_code=404, detail="File not found")

@app.get("/files")
async def list_files():
    inputs = os.listdir("/workspace/inputs") if os.path.exists("/workspace/inputs") else []
    outputs = os.listdir("/workspace/outputs") if os.path.exists("/workspace/outputs") else []
    outputs_wan = os.listdir("/workspace/outputs/wan") if os.path.exists("/workspace/outputs/wan") else []
    return {"inputs": inputs, "outputs": outputs, "outputs_wan": outputs_wan}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8889)
