# Indian Sign Language (ISL) Translator

## Project Overview

This is a real-time Indian Sign Language (ISL) detection and translation web application built with Flask, OpenCV, MediaPipe, and TensorFlow. The application enables users to communicate using sign language gestures that are automatically translated into text.

## Features

- **Real-time Detection**: Instant sign language gesture recognition using webcam
- **Word Building**: Automatically builds words from detected letters
- **Sentence Formation**: Intelligently creates sentences with ASL 'H' gesture for spacing
- **Auto-Correction**: Intelligent spell-checking using multiple strategies (pyspellchecker, Yandex API, and frequency-based corrections)
- **High Accuracy**: 95%+ accuracy rate with 35 supported signs (numbers 1-9 and letters A-Z)
- **Save Functionality**: Export translated sentences to text files
- **Cross-platform**: Works on Windows, macOS, and Linux with optimized performance

## Technology Stack

### Backend

- **Flask**: Python web framework for API and routing
- **TensorFlow/Keras**: Deep learning model for gesture classification
- **MediaPipe**: Hand tracking and landmark detection
- **OpenCV**: Computer vision and video processing
- **NumPy**: Numerical computations
- **pyspellchecker**: Offline spell-checking library
- **Yandex SpellService**: Online spell-checking API
- **wordfreq**: Word frequency analysis for intelligent corrections

### Frontend

- **HTML/CSS**: Responsive UI design
- **JavaScript**: Interactive client-side functionality
- **Jinja2**: Template engine for dynamic content

## Project Structure

```
IVP/
├── app.py                  # Main Flask application
├── model.h5                # Pre-trained Keras model for gesture classification
├── requirements.txt        # Python dependencies
├── README.md              # Project documentation
├── templates/             # HTML templates
│   ├── base.html          # Base template with navigation
│   ├── index.html         # Home page
│   ├── detector.html      # Main detector interface
│   └── about.html         # About page
├── static/                # Static assets
│   ├── css/              # Stylesheets
│   │   ├── base.css
│   │   ├── index.css
│   │   ├── detector.css
│   │   └── about.css
│   └── js/               # JavaScript files
│       ├── main.js       # Common functionality
│       └── detector.js   # Detector page logic
├── saved_sentences/       # Directory for saved sentence files
```

## Installation

### Prerequisites

- Python 3.8 or higher
- Webcam/Camera
- pip package manager

### Setup Instructions

1. **Create the virtual env and activate it**

   ```bash
   conda create -p venv python==3.11 -y

   Then activate the env using the command shown in terminal given like
    $ conda activate "D:\Downloads\IVP 2\IVP\venv"
   ```

2. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

3. **Run the application**

   ```bash
   python app.py
   ```

4. **Access the application**
   - Open your browser and navigate to: `http://127.0.0.1:5001/`

## Usage Guide

### Starting Detection

1. Navigate to the **Detector** page
2. Click the **"Start Detection"** button or press **Enter**
3. Allow camera permissions when prompted
4. Position your hand clearly in front of the camera

### Making Gestures

1. **Form a sign** with your hand (A-Z or 1-9)
2. **Hold the gesture steady** for 1.5 seconds
3. The letter will be added to your current word
4. **Make the ASL 'H' gesture** (index and middle fingers extended and close together, ring and pinky folded) and hold for 1.5 seconds to add a space between words
5. **Auto-correction** automatically applies when a word is completed and a space is added

### Keyboard Shortcuts

- **Enter**: Start/Stop detection
- **Space**: Save sentence to file
- **R**: Reset current word
- **S**: Reset entire sentence

### Controls

- **Reset Word**: Clear the current word being built
- **Reset Sentence**: Clear the entire sentence
- **Save Sentence**: Export the sentence to a timestamped text file

## How It Works

### Detection Pipeline

1. **Hand Detection**: MediaPipe identifies hand landmarks (21 key points)
2. **Feature Extraction**: Landmarks are normalized and converted to feature vectors
3. **Classification**: Neural network classifies the gesture into one of 43 signs
4. **Word Building**: Detected letters are combined using timing logic
5. **Space Detection**: ASL 'H' gesture detection using landmark geometry analysis
6. **Auto-Correction**: Multi-strategy spell-checking when words are completed
   - **pyspellchecker**: Fast offline correction with edit distance 1-2
   - **Yandex API**: Online spell-checking service (English language)
   - **Frequency-based**: Uses word frequency data to prefer common words
   - **Case Preservation**: Maintains original capitalization pattern

### Architecture Components

#### Backend Processing

- **Capture Thread**: Continuously grabs frames from camera
- **Processing Thread**: Processes frames for hand detection and classification
- **Threading Synchronization**: Uses locks to safely share data between threads

#### Detection Logic

- **Hold Time**: 1.5 seconds to confirm letter addition
- **ASL 'H' Space Gesture**: 1.5 seconds hold to trigger space between words
- **Frame Rate Control**: Optimized processing intervals for performance
- **Auto-Correction Pipeline**:
  1. Offline spell-check using pyspellchecker (distance=1, then distance=2)
  2. Online Yandex API correction if offline fails
  3. Frequency-based fallback using edit distance algorithms
  4. Local dictionary matching with difflib

## Model Information

The application uses a pre-trained neural network (`model.h5`) that:

- Accepts normalized hand landmark coordinates (42 values)
- Outputs probabilities for 43 classes (1-9, A-Z)
- Trained on thousands of sign language gesture samples
- Achieves 95%+ accuracy on test data

## Performance Optimization

### OS-Specific Settings

- **Windows**: More aggressive optimization for better performance

  - Lower resolution processing
  - Frame skipping
  - Disabled landmark drawing
  - DirectShow camera backend

- **macOS/Linux**: Balanced performance and quality
  - Higher resolution processing
  - Full frame processing
  - Landmark visualization enabled

### Configuration Variables

All performance settings can be adjusted in `app.py`:

- `FRAME_WIDTH`, `FRAME_HEIGHT`: Camera capture resolution
- `PROCESSING_WIDTH`, `PROCESSING_HEIGHT`: Processing frame size
- `JPEG_QUALITY`: Video stream compression quality
- `PROCESS_EVERY_N_FRAMES`: Frame processing frequency

## API Endpoints

### GET Routes

- `/` - Home page
- `/detector` - Detector interface page
- `/about` - About page
- `/start_detection` - Initialize camera and start detection
- `/stop_detection` - Stop detection and release resources
- `/get_detection_meta` - Get detection results (without video frame)
- `/get_detection` - Get detection results with video frame and autocorrect metadata
- `/video_stream` - Motion JPEG video stream

### POST Routes

- `/save_sentence` - Save current sentence to file
- `/reset_word` - Reset current word
- `/reset_sentence` - Reset entire sentence
- `/autocorrect_word` - Check and correct spelling of a word (returns original and corrected versions)

## File Saving

Sentences are automatically saved to the `saved_sentences/` directory with:

- Timestamp in filename: `sentence_YYYYMMDD_HHMMSS.txt`
- Formatted content with date and separator
- UTF-8 encoding

---

**Note**: This application requires a webcam and runs best on desktop/laptop computers with good lighting conditions.
