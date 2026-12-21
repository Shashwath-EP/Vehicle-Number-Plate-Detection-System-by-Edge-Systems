import logging
import math
import cv2
import numpy as np
from .preprocessing import preprocess
LOG = logging.getLogger(__name__)

def recognize(reader, crop):
    if crop is None or not crop.size:
        return "", None, "empty_crop"
    try:
        variants = [preprocess(crop)]
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        scale = max(2.0, min(4.0, 160.0 / max(1, gray.shape[0])))
        enlarged = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(enlarged)
        sharp = cv2.addWeighted(clahe, 1.5, cv2.GaussianBlur(clahe, (0, 0), 1), -0.5, 0)
        threshold = cv2.adaptiveThreshold(sharp, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                          cv2.THRESH_BINARY, 31, 7)
        variants.extend(cv2.cvtColor(x, cv2.COLOR_GRAY2BGR) for x in (clahe, sharp, threshold))
        candidates = []
        for variant in variants:
            result = next(iter(reader.predict(variant)), None)
            if result is None:
                continue
            text = " ".join(str(result["rec_text"]).split())
            score = float(result["rec_score"])
            if math.isfinite(score) and 0 <= score <= 1 and any(c.isalnum() for c in text):
                candidates.append((text, score))
        if not candidates:
            return "", None, "unreadable"
        text, score = max(candidates, key=lambda item: item[1])
        if score < 0.5:
            return text, score, "low_confidence"
        return text, score, "ok"
    except Exception:
        LOG.exception("PaddleOCR failed on one crop")
        return "", None, "ocr_error"


