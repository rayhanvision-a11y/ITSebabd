import io
from typing import Optional

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from PIL import Image, ImageEnhance, ImageOps
from rembg import remove

app = FastAPI(title="Revus Studio AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "revus-ai-api"}


@app.post("/api/remove-bg")
async def remove_background(
    file: UploadFile = File(...),
    bg_color: Optional[str] = Form(default=None),
):
    raw_bytes = await file.read()
    input_image = Image.open(io.BytesIO(raw_bytes)).convert("RGBA")
    cutout = remove(input_image)

    if bg_color:
        bg = Image.new("RGBA", cutout.size, bg_color)
        bg.paste(cutout, (0, 0), cutout)
        output_image = bg.convert("RGB")
    else:
        output_image = cutout

    buf = io.BytesIO()
    output_image.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")


@app.post("/api/enhance-document")
async def enhance_document(
    file: UploadFile = File(...),
    mode: str = Form(default="bw"),
):
    raw_bytes = await file.read()
    img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")

    if mode == "bw":
        gray = ImageOps.grayscale(img)
        enhanced = ImageEnhance.Contrast(gray).enhance(2.0)
        output = enhanced.convert("RGB")
    else:
        enhanced = ImageEnhance.Contrast(img).enhance(1.4)
        output = ImageEnhance.Sharpness(enhanced).enhance(1.5)

    buf = io.BytesIO()
    output.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")
