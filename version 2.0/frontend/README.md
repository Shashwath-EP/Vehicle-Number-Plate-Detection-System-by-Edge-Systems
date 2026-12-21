# Edge Systems frontend

Responsive Next.js frontend for the separate FastAPI inference service.
Requires Node.js 20.9 or newer and npm. The tested project uses Next.js 16.5.3.

## Local setup

Start the Python backend from the repository root.

```powershell
$env:CORS_ORIGINS="http://localhost:3000"
.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8001 --workers 1
```

In a second terminal, enter frontend and configure the browser API address.

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. Set NEXT_PUBLIC_API_BASE_URL in .env.local to
the actual backend origin if its port differs. Restart Next.js after changes.
This variable is public and contains an address only, never a secret.

The upload field sent to POST /predict is image. Responses must include
results, annotated_image and processing_time_ms. Each plate includes
cropped_image, plate_text, detection_confidence, ocr_confidence and status.
Images are shown only after a real response. No sample recognition data is
embedded in the interface.

## Production check

```powershell
npm run build
npm start
```

Select a real image, verify its preview, then select Detect Number Plate.
Check the annotated image, plate crop, recognized text and both scores.
Also check a blank image, a blurred plate and an invalid image.
The upload limit is 12 MiB. Backend validation remains authoritative.
Requests time out after two minutes. Busy or unavailable backend responses
are displayed as errors and can be retried.

## Vercel deployment

1. Import the repository using the intended Vercel account and select the
   paddleocr-deployment branch. Set the project Root Directory to frontend.
2. Use the Next.js preset with npm run build and the default output settings.
3. Set NEXT_PUBLIC_API_BASE_URL to the separately hosted HTTPS backend origin
   for each applicable environment before building.
4. Add the exact Vercel frontend origin to the backend CORS_ORIGINS setting
   and restart the backend. Configure preview origins explicitly when needed.
5. After approval to publish, deploy and repeat the real upload checks.

NEXT_PUBLIC variables are embedded at build time. Changing the backend
address requires a fresh frontend build. A deployed frontend cannot use a
localhost backend address. The Python models and best.pt stay on the backend.
The frontend was deployed under shashwathep-2003 to GRID (grid-ed5e), project
vnds, at https://vnds-seven.vercel.app. Backend hosting is currently blocked
by Hugging Face's PRO requirement. See ../DEPLOYMENT.md for exact status.

The visual design uses Google Fonts with system-font fallbacks. No images
are uploaded to a font provider. The application sends images to the configured
inference API only.
