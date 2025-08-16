import os
import uuid
import torch
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import FileResponse
from TTS.api import TTS
from TTS.tts.configs.xtts_config import XttsConfig
from TTS.tts.models.xtts import XttsAudioConfig, XttsArgs
from TTS.config.shared_configs import BaseDatasetConfig

torch.serialization.add_safe_globals(
    [XttsConfig, XttsAudioConfig, BaseDatasetConfig, XttsArgs]
)

TEMP_DIR = "temp_files"
os.makedirs(TEMP_DIR, exist_ok=True)

device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Using device: {device}")

tts_model = None

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def load_model():
    global tts_model
    print("Loading XTTS model...")
    try:

        tts_model = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(device)
        print("XTTS model loaded successfully.")
    except Exception as e:
        print(f"Error loading TTS model: {e}")

        raise RuntimeError(
            "Could not load TTS model. The application cannot start."
        ) from e


@app.get("/")
def read_root():
    return {"status": "XTTS FastAPI server is running"}


@app.post("/synthesize/")
async def synthesize_speech(text: str = Form(...), audio_file: UploadFile = File(...)):
    global tts_model
    if not tts_model:
        raise HTTPException(
            status_code=503,
            detail="TTS model is not loaded yet. Please try again in a moment.",
        )

    try:

        speaker_wav_path = os.path.join(TEMP_DIR, f"speaker_{uuid.uuid4()}.wav")
        with open(speaker_wav_path, "wb") as f:
            content = await audio_file.read()
            f.write(content)

        output_wav_path = os.path.join(TEMP_DIR, f"output_{uuid.uuid4()}.wav")

        print(f"Synthesizing text: '{text}'")
        tts_model.tts_to_file(
            text=text,
            speaker_wav=speaker_wav_path,
            language="hi",
            file_path=output_wav_path,
        )
        print(f"Audio generated successfully at {output_wav_path}")

        return FileResponse(
            path=output_wav_path,
            media_type="audio/wav",
            filename="generated_hindi_speech.wav",
        )

    except Exception as e:
        print(f"An error occurred during synthesis: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:

        if "speaker_wav_path" in locals() and os.path.exists(speaker_wav_path):
            os.remove(speaker_wav_path)
