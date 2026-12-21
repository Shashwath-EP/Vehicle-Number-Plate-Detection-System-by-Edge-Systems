import json
import base64
import cv2

import gradio as gr
import spaces

from predictWithOCR import PlatePipeline
from backend.preprocessing import crop_plate

PIPELINE = PlatePipeline()


@spaces.GPU
def predict(image):
    if image is None:
        return None, None, "No image supplied."
    try:
        results, annotated = PIPELINE.predict(image)
        safe = []
        first_crop = None
        for index, row in enumerate(results):
            crop = crop_plate(image, row["bbox"])
            crop_data = None
            if crop is not None and crop.size:
                if first_crop is None:
                    first_crop = crop
                ok, encoded = cv2.imencode(".png", crop)
                if ok:
                    crop_data = "data:image/png;base64," + base64.b64encode(encoded).decode("ascii")
            safe.append({**row, "cropped_image": crop_data})
        return annotated, first_crop, json.dumps({"success": True, "results": safe}, indent=2)
    except Exception:
        return None, None, "Inference failed. Please try another image."


demo = gr.Interface(
    fn=predict,
    inputs=gr.Image(type="numpy", label="Vehicle image"),
    outputs=[gr.Image(label="Annotated image"), gr.Image(label="Cropped plate"), gr.Code(label="Recognition results", language="json")],
    title="Vehicle Number Plate Detection",
    description="YOLOv8 plate detection with PaddleOCR recognition. ZeroGPU inference may queue during busy periods.",
)

if __name__ == "__main__":
    demo.launch()
