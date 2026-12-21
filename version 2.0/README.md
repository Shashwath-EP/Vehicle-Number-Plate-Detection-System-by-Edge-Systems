# Vehicle Number Plate Detection — Version 2.0

This folder contains the new ZeroGPU/Gradio integration and OCR improvements.
The original project files outside this folder are intentionally preserved.

## Structure

- `frontend/` — Next.js frontend adapted for the Gradio API.
- `app.py` — Hugging Face ZeroGPU Gradio entrypoint.
- `backend/` — enhanced OCR preprocessing and pipeline helpers.
- `predictWithOCR.py` — YOLOv8 + PaddleOCR pipeline.
- `best.pt` — existing detector checkpoint; unchanged.
- `ocr-assets/` — local PaddleOCR assets.
- `requirements.txt` — Space dependencies.

## Local frontend

```powershell
cd "version 2.0/frontend"
npm install
$env:NEXT_PUBLIC_API_BASE_URL="https://shashuep-vnds-free.hf.space"
npm run dev
```

The frontend calls the Gradio endpoint `/gradio_api/call/predict`.

## Deployment

Deploy `frontend/` as a separate Vercel project. The Hugging Face Space uses
`app.py`, `best.pt`, `predictWithOCR.py`, `backend/`, `ocr-assets/`, and
`requirements.txt` on public ZeroGPU hardware.

OCR text is shown with confidence and is never silently corrected. Format-based
normalization should remain a review candidate until validated against a labeled
dataset.
