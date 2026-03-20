🚗 Vehicle Number Plate Detection System (Edge AI)

An AI-powered real-time vehicle number plate detection and recognition system built using Computer Vision and Deep Learning. This project detects license plates from video/image streams and extracts text using OCR, enabling intelligent traffic monitoring and automation.

📌 Overview

This system uses a YOLO-based object detection model to identify vehicles and license plates, followed by OCR (PaddleOCR) to extract text from detected plates.

It is designed to handle real-world conditions such as:

Low lighting

Motion blur

Different plate formats

Varying camera angles

🚀 Features

- Real-time vehicle and number plate detection

- Deep learning-based object detection (YOLO)

- OCR-based text extraction (PaddleOCR)

- Optimized for near real-time performance

- Supports both video streams and images

- Designed for Indian traffic scenarios

🏗️ System Architecture

- Input video/image stream

- Frame extraction and preprocessing

- Vehicle & plate detection using YOLO

- Plate region cropping

- OCR for text extraction

- Output: Detected number plate text

🛠️ Tech Stack

Languages & Frameworks

Python

Libraries & Tools

OpenCV – Image & video processing

YOLO – Object detection

PaddleOCR – Text recognition

NumPy – Numerical operations

Matplotlib – Visualization

⚙️ Installation
# Clone the repository
git clone https://github.com/Shashwath-EP/Vehicle-Number-Plate-Detection-System-by-Edge-Systems.git

# Navigate to project directory
cd Vehicle-Number-Plate-Detection-System-by-Edge-Systems

# Install dependencies
pip install -r requirements.txt

▶️ Usage
python main.py

Upload or provide video/image input

The system will detect plates and display extracted text

##🧩 *Challenges & Solutions*

1. Real-world variability (lighting, motion blur)

Applied preprocessing techniques (contrast enhancement, noise reduction)

Used data augmentation to improve robustness

2. OCR inaccuracies

Improved plate cropping

Applied sharpening and filtering before OCR

3. Performance optimization

Reduced frame size

Implemented efficient frame processing

📊 Results

Achieved ~93% accuracy in real-world scenarios

Near real-time processing capability

Robust performance across varying environments
```
📁 Project Structure
Vehicle-Number-Plate-Detection-System-by-Edge-Systems
├── data/                # Input data (images/videos)
├── models/              # Trained models
├── scripts/             # Core processing scripts
├── outputs/             # Results
├── requirements.txt     # Dependencies
├── main.py              # Main execution file

```

 Applications

🚦 Traffic monitoring systems

🅿️ Smart parking systems

🛣️ Toll collection automation

🔐 Surveillance & security


Future Improvements

- Integration with database for vehicle tracking

- Deployment on edge devices (Raspberry Pi / Jetson)

- Integration with web dashboard (Streamlit/FastAPI)

- Improve OCR accuracy using custom-trained models