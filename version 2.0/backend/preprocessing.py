from io import BytesIO
import warnings
from PIL import Image
import cv2
import numpy as np

def validate_image(data):
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(data)) as image:
                if image.format not in {"PNG", "JPEG", "BMP"}:
                    raise ValueError("Unsupported image content")
                if image.width * image.height > 16000000:
                    raise ValueError("Image exceeds 16 million pixels")
                image.verify()
        return decode_image(data)
    except Exception as exc:
        raise ValueError("Invalid image or excessive image dimensions") from exc


def decode_image(data):
    if data:
        try:
            image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
            if image is not None:
                return image
        except cv2.error as exc:
            raise ValueError("Invalid image") from exc
    raise ValueError("Invalid image")


def crop_plate(image, bbox):
    x1, y1, x2, y2 = bbox
    height, width = image.shape[:2]
    if not (0 <= x1 < x2 <= width and 0 <= y1 < y2 <= height):
        return None
    # Include a narrow margin so edge characters aren't cut off.
    pad = round((y2 - y1) * 0.05)
    return image[max(0, y1-pad):y2+pad, max(0, x1-pad):x2+pad].copy()


def preprocess(crop):
    # Equal channels keep the OpenCV BGR input neutral under RGB conversion.
    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    if gray.shape[0] < 48:
        scale = min(4, 48 / gray.shape[0])
        gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)


