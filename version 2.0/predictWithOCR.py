"""Local YOLO plate detection and English PaddleOCR line recognition."""
import argparse
import json
import logging
import math
import os
from pathlib import Path
from threading import Lock

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
LOG = logging.getLogger(__name__)


from backend.preprocessing import decode_image, crop_plate, preprocess
from backend.ocr import recognize

class PlatePipeline:
    def __init__(self):
        weights = Path(os.getenv("PLATE_MODEL_PATH", ROOT / "best.pt")).resolve(strict=True)
        CACHE.mkdir(exist_ok=True)
        os.environ.setdefault("YOLO_CONFIG_DIR", str(CACHE))
        os.environ.setdefault("YOLO_OFFLINE", "true")
        os.environ.setdefault("PADDLE_PDX_CACHE_HOME", str(CACHE / "paddlex"))
        os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
        os.environ.setdefault("PADDLE_PDX_MODEL_SOURCE", "bos")

        # Import Torch via Ultralytics before Paddle on Windows.
        from ultralytics import YOLO
        self.detector = YOLO(str(weights), task="detect")
        if self.detector.names != {0: "LicensePlate"}:
            raise ValueError("Expected the single-class LicensePlate checkpoint")
        from paddleocr import TextRecognition
        self.reader = TextRecognition(
            model_name="en_PP-OCRv5_mobile_rec",
            model_dir=os.getenv("PLATE_OCR_DIR"),
            device="cpu", enable_mkldnn=False,
        )
        self.lock = Lock()

    def detect(self, image):
        result = self.detector.predict(
            image, imgsz=640, conf=0.5, iou=0.4, max_det=1000,
            device="cpu", save=False, verbose=False,
        )[0]
        for coords, score in zip(result.boxes.xyxy.tolist(), result.boxes.conf.tolist()):
            yield [round(v) for v in coords], score

    def predict(self, image):
        if (not isinstance(image, np.ndarray) or not image.size or image.ndim != 3
                or image.shape[2] != 3 or image.dtype != np.uint8):
            raise ValueError("Expected a non-empty 8-bit BGR image")
        annotated = image.copy()
        plates = []
        with self.lock:
            for bbox, confidence in self.detect(image):
                text, score, status = recognize(self.reader, crop_plate(image, bbox))
                plates.append(dict(plate_text=text, detection_confidence=confidence,
                                   ocr_confidence=score, bbox=bbox, status=status))
                x1, y1, x2, y2 = bbox
                color = (60, 220, 70) if text else (0, 170, 255)
                cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
                label = text or status
                pos = (x1, max(22, y1 - 8))
                for ink, thickness in [((0, 0, 0), 4), (color, 2)]:
                    cv2.putText(annotated, label, pos, cv2.FONT_HERSHEY_SIMPLEX,
                                0.75, ink, thickness, cv2.LINE_AA)
        return plates, annotated


def process_video(source, output):
    cap = cv2.VideoCapture(str(source))
    writer = None
    try:
        ok, frame = cap.read()
        if not ok:
            raise ValueError("Cannot decode video")
        pipeline = PlatePipeline()
        fps = cap.get(cv2.CAP_PROP_FPS) or 25
        writer = cv2.VideoWriter(str(output), cv2.VideoWriter_fourcc(*"mp4v"),
                                 fps, frame.shape[1::-1])
        if not writer.isOpened():
            raise OSError(f"Cannot write {output}")
        index = 0
        while ok:
            records, annotated = pipeline.predict(frame)
            writer.write(annotated)
            print(json.dumps({"frame": index, "results": records}))
            index += 1
            ok, frame = cap.read()
    finally:
        cap.release()
        if writer is not None:
            writer.release()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--video", action="store_true")
    args = parser.parse_args()
    if args.output is None:
        args.output = Path("outputs/annotated.mp4" if args.video else "outputs/annotated.jpg")
    if args.output.resolve() in {args.source.resolve(), (ROOT / "best.pt").resolve()}:
        parser.error("Choose a separate output file")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.video:
        process_video(args.source, args.output)
        raise SystemExit
    frame = decode_image(args.source.read_bytes())
    pipeline = PlatePipeline()
    records, output = pipeline.predict(frame)
    if not cv2.imwrite(str(args.output), output):
        raise OSError(f"Cannot write {args.output}")
    print(json.dumps(records, indent=2))
