/**
 * ISL Detector Module - Sign Language Detection Interface
 *
 * Handles all functionality for the sign language detector page including:
 * - Camera initialization and management
 * - Real-time detection display
 * - Word and sentence building UI
 * - User controls and keyboard shortcuts
 * - Progress indicators
 *
 * @author Course Project
 * @version 1.0
 */

/**
 * ISL Detector Class
 * Main class managing the sign language detection interface
 */
class ISLDetector {
  /**
   * Initialize the ISL Detector
   * Sets up DOM elements, event listeners, and initial state
   */
  constructor() {
    // Detection state
    this.isDetecting = false; // Whether detection is currently active
    this.detectionInterval = null; // Interval ID for polling detection results

    // Video elements
    this.canvas = document.getElementById("videoCanvas");
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.videoStream =
      document.getElementById("videoStream") ||
      (() => {
        const img = document.createElement("img");
        img.id = "videoStream";
        if (this.canvas?.parentNode) {
          this.canvas.parentNode.insertBefore(img, this.canvas);
        } else {
          document.body.appendChild(img);
        }
        return img;
      })();

    if (this.videoStream) {
      this.videoStream.style.display = "none";
      this.videoStream.style.width = "100%";
      this.videoStream.style.height = "100%";
      this.videoStream.style.objectFit = "cover";
      this.videoStream.style.borderRadius = "inherit";
    }

    // Detection data
    this.currentWord = ""; // Current word being built
    this.currentSentence = ""; // Accumulated sentence
    this.detectedLetter = ""; // Currently detected letter

    this.initializeElements();
    this.bindEvents();
    this.setDetectionState("idle"); // Initialize with idle state
  }

  /**
   * Initialize DOM element references
   * Gets references to all UI elements needed for the detector
   */
  initializeElements() {
    this.startBtn = document.getElementById("startBtn");
    this.stopBtn = document.getElementById("stopBtn");
    this.videoPlaceholder = document.getElementById("videoPlaceholder");
    this.letterProgressBar = document.getElementById("letterProgress");
    this.spaceProgressBar = document.getElementById("spaceProgress");
    this.letterProgressText = document.getElementById("letterProgressText");
    this.spaceProgressText = document.getElementById("spaceProgressText");
    this.spaceProgressContainer = document.getElementById(
      "spaceProgressContainer"
    );
    this.detectedLetterElement = document.getElementById("detectedLetter");
    this.currentWordElement = document.getElementById("currentWord");
    this.currentSentenceElement = document.getElementById("currentSentence");
    this.resetWordBtn = document.getElementById("resetWordBtn");
    this.resetSentenceBtn = document.getElementById("resetSentenceBtn");
    this.saveSentenceBtn = document.getElementById("saveSentenceBtn");
  }

  /**
   * Bind event listeners to UI controls
   * Sets up click handlers for all buttons
   */
  bindEvents() {
    if (this.startBtn) {
      this.startBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.startDetection();
      });
    }

    if (this.stopBtn) {
      this.stopBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.stopDetection();
      });
    }

    if (this.resetWordBtn) {
      this.resetWordBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.resetWord();
      });
    }

    if (this.resetSentenceBtn) {
      this.resetSentenceBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.resetSentence();
      });
    }

    if (this.saveSentenceBtn) {
      this.saveSentenceBtn.addEventListener("click", (e) => {
        e.preventDefault();
        this.saveSentence();
      });
    }
  }

  /**
   * Set the visual state of the detected letter display
   *
   * @param {string} state - One of: 'idle', 'detecting', 'no-hand'
   */
  setDetectionState(state) {
    if (this.detectedLetterElement) {
      this.detectedLetterElement.setAttribute("data-state", state);
    }
  }

  /**
   * Update the detected letter display with current detection
   *
   * @param {string} letter - The detected letter/number or '-' for no detection
   */
  updateDetectedLetter(letter) {
    const letterTextElement = this.detectedLetterElement?.querySelector(
      ".detector-page-letter-text"
    );

    if (letter && letter !== "-") {
      // Actively detecting a letter
      this.setDetectionState("detecting");
      if (letterTextElement) {
        letterTextElement.textContent = letter;
      } else if (this.detectedLetterElement) {
        this.detectedLetterElement.textContent = letter;
      }
    } else if (!letter || letter === "-") {
      // No hand detected
      this.setDetectionState("no-hand");
      if (letterTextElement) {
        letterTextElement.textContent = "-";
      } else if (this.detectedLetterElement) {
        this.detectedLetterElement.textContent = "-";
      }
    }
  }

  /**
   * Start the detection process
   * Initializes camera backend and begins video streaming
   *
   * @async
   * @returns {Promise<void>}
   */
  async startDetection() {
    try {
      // Show loading state
      this.startBtn.disabled = true;
      this.startBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Starting...';

      // Initialize camera on backend
      const response = await fetch("/start_detection");

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success") {
        this.isDetecting = true;
        this.startVideoStream();
        this.showVideoCanvas();
        this.startDetectionLoop();
        this.updateButtonStates();
        this.setDetectionState("idle"); // Set to idle when detection starts
        showStatus("Camera started successfully!", "success");
      } else {
        showStatus(result.message || "Failed to start camera", "error");
        this.resetStartButton();
      }
    } catch (error) {
      console.error("Error starting detection:", error);
      showStatus(`Error starting detection: ${error.message}`, "error");
      this.resetStartButton();
    }
  }

  /**
   * Stop the detection process
   * Stops camera backend, cleans up video stream, and resets UI
   *
   * @async
   * @returns {Promise<void>}
   */
  async stopDetection() {
    try {
      // Show loading state
      this.stopBtn.disabled = true;
      this.stopBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Stopping...';

      // Stop detection loop
      this.isDetecting = false;
      if (this.detectionInterval) {
        clearInterval(this.detectionInterval);
        this.detectionInterval = null;
      }

      // Stop camera on backend
      const response = await fetch("/stop_detection");
      const result = await response.json();

      this.stopVideoStream();
      this.hideVideoCanvas();
      this.updateButtonStates();
      this.resetProgressBars();
      this.setDetectionState("idle"); // Reset to idle state

      // Reset letter display
      const letterTextElement = this.detectedLetterElement?.querySelector(
        ".detector-page-letter-text"
      );
      if (letterTextElement) {
        letterTextElement.textContent = "-";
      } else if (this.detectedLetterElement) {
        this.detectedLetterElement.textContent = "-";
      }

      showStatus("Detection stopped", "success");
    } catch (error) {
      console.error("Error stopping detection:", error);
      showStatus("Error stopping detection", "error");
    }
  }

  /**
   * Start the detection polling loop
   * Continuously fetches detection results from backend every 100ms
   */
  startDetectionLoop() {
    if (!this.isDetecting) return;
    this.detectionInterval = setInterval(async () => {
      if (!this.isDetecting) return;
      try {
        const response = await fetch("/get_detection_meta");
        const data = await response.json();

        if (data.status === "success") {
          this.updateDisplay(data);
        } else {
          console.error("Detection error:", data.message);
        }
      } catch (error) {
        console.error("Error in detection loop:", error);
      }
    }, 100);
  }

  /**
   * Start the video stream from the backend
   * Sets the video source to the Flask streaming endpoint
   */
  startVideoStream() {
    if (this.videoStream) {
      this.videoStream.src = `/video_stream?ts=${Date.now()}`;
    }
  }

  /**
   * Stop the video stream
   * Clears the video source
   */
  stopVideoStream() {
    if (this.videoStream) {
      this.videoStream.src = "";
    }
  }

  /**
   * Update the UI display with detection results
   *
   * @param {Object} data - Detection data from backend
   * @param {string} data.detected_letter - Currently detected letter
   * @param {string} data.current_word - Word being built
   * @param {string} data.current_sentence - Accumulated sentence
   * @param {number} data.letter_progress - Progress towards adding letter (0-1)
   * @param {number} data.space_progress - Progress towards adding space (0-1)
   */
  updateDisplay(data) {
    // Update detected letter with state management
    this.detectedLetter = data.detected_letter || "";
    this.updateDetectedLetter(this.detectedLetter);

    // Update current word
    this.currentWord = data.current_word || "";
    if (this.currentWordElement) {
      if (this.currentWord) {
        this.currentWordElement.innerHTML = this.currentWord;
        this.currentWordElement.classList.remove(
          "detector-page-placeholder-text"
        );
      } else {
        this.currentWordElement.innerHTML =
          '<span class="detector-page-placeholder-text">Start signing to build words...</span>';
      }
    }

    // Update current sentence
    this.currentSentence = data.current_sentence || "";
    if (this.currentSentenceElement) {
      if (this.currentSentence.trim()) {
        this.currentSentenceElement.innerHTML = this.currentSentence;
        this.currentSentenceElement.classList.remove(
          "detector-page-placeholder-text"
        );
      } else {
        this.currentSentenceElement.innerHTML =
          '<span class="detector-page-placeholder-text">Words will appear here...</span>';
      }
    }

    // Update progress bars
    this.updateProgressBars(data);
  }

  /**
   * Update progress bars for letter and space detection
   *
   * @param {Object} data - Detection data containing progress values
   * @param {number} data.letter_progress - Letter hold progress (0-1)
   * @param {number} data.space_progress - Space delay progress (0-1)
   * @param {string} data.detected_letter - Currently detected letter
   */
  updateProgressBars(data) {
    // Letter progress
    const letterProgress = (data.letter_progress || 0) * 100;
    if (this.letterProgressBar) {
      this.letterProgressBar.style.width = `${letterProgress}%`;
    }

    if (this.letterProgressText) {
      if (letterProgress > 0 && data.detected_letter) {
        const remainingTime = ((1 - data.letter_progress) * 1.5).toFixed(1);
        this.letterProgressText.textContent = `Adding "${data.detected_letter}" in ${remainingTime}s`;
      } else {
        this.letterProgressText.textContent = "Hold gesture for 1.5s";
      }
    }

    // Space progress
    const spaceProgress = (data.space_progress || 0) * 100;
    if (this.spaceProgressBar) {
      this.spaceProgressBar.style.width = `${spaceProgress}%`;
    }

    if (this.spaceProgressContainer) {
      if (spaceProgress > 0 && this.currentWord) {
        this.spaceProgressContainer.style.display = "block";
        if (this.spaceProgressText) {
          const remainingTime = ((1 - data.space_progress) * 3.0).toFixed(1);
          this.spaceProgressText.textContent = `Adding space in ${remainingTime}s`;
        }
      } else {
        this.spaceProgressContainer.style.display = "none";
      }
    }
  }

  /**
   * Draw video frame on canvas (legacy method, kept for compatibility)
   *
   * @param {string} frameData - Base64 encoded frame data (unused in current implementation)
   */
  drawVideoFrame(frameData) {
    // Stream handled by <img>; keep as no-op for compatibility
  }

  /**
   * Show the video canvas and hide placeholder
   */
  showVideoCanvas() {
    if (this.videoPlaceholder) this.videoPlaceholder.style.display = "none";
    if (this.videoStream) this.videoStream.style.display = "block";
    if (this.canvas) this.canvas.style.display = "none";
  }

  /**
   * Hide the video canvas and show placeholder
   */
  hideVideoCanvas() {
    if (this.videoPlaceholder) this.videoPlaceholder.style.display = "flex";
    if (this.videoStream) this.videoStream.style.display = "none";
    if (this.canvas) this.canvas.style.display = "none";
  }

  /**
   * Update button states based on detection status
   * Shows/hides start/stop buttons appropriately
   */
  updateButtonStates() {
    if (this.isDetecting) {
      // Detection is running - show stop button, hide start button
      if (this.startBtn) {
        this.startBtn.style.display = "none";
      }
      if (this.stopBtn) {
        this.stopBtn.style.display = "inline-flex";
        this.stopBtn.disabled = false;
        this.stopBtn.innerHTML =
          '<i class="fas fa-stop"></i> Stop Detection (Enter)';
      }
    } else {
      // Detection is stopped - show start button, hide stop button
      if (this.stopBtn) {
        this.stopBtn.style.display = "none";
      }
      if (this.startBtn) {
        this.startBtn.style.display = "inline-flex";
        this.resetStartButton();
      }
    }
  }

  /**
   * Reset the start button to default state
   */
  resetStartButton() {
    if (this.startBtn) {
      this.startBtn.disabled = false;
      this.startBtn.innerHTML =
        '<i class="fas fa-play"></i> Start Detection (Enter)';
    }
  }

  /**
   * Reset all progress bars to zero state
   */
  resetProgressBars() {
    if (this.letterProgressBar) {
      this.letterProgressBar.style.width = "0%";
    }
    if (this.spaceProgressBar) {
      this.spaceProgressBar.style.width = "0%";
    }
    if (this.letterProgressText) {
      this.letterProgressText.textContent = "Hold gesture for 1.5s";
    }
    if (this.spaceProgressContainer) {
      this.spaceProgressContainer.style.display = "none";
    }
  }

  /**
   * Reset the current word being built
   * Sends request to backend to clear current word
   *
   * @async
   * @returns {Promise<void>}
   */
  async resetWord() {
    try {
      const response = await fetch("/reset_word", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const result = await response.json();

      if (result.status === "success") {
        showStatus("Word reset successfully", "success");
      } else {
        showStatus(result.message || "Failed to reset word", "error");
      }
    } catch (error) {
      console.error("Error resetting word:", error);
      showStatus("Error resetting word", "error");
    }
  }

  /**
   * Reset the entire sentence and word
   * Sends request to backend to clear all text
   *
   * @async
   * @returns {Promise<void>}
   */
  async resetSentence() {
    try {
      const response = await fetch("/reset_sentence", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const result = await response.json();

      if (result.status === "success") {
        showStatus("Sentence reset successfully", "success");
      } else {
        showStatus(result.message || "Failed to reset sentence", "error");
      }
    } catch (error) {
      console.error("Error resetting sentence:", error);
      showStatus("Error resetting sentence", "error");
    }
  }

  /**
   * Save the current sentence to a text file
   * Sends request to backend to save sentence with timestamp
   *
   * @async
   * @returns {Promise<void>}
   */
  async saveSentence() {
    try {
      // Show loading state
      const originalText = this.saveSentenceBtn.innerHTML;
      this.saveSentenceBtn.disabled = true;
      this.saveSentenceBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Saving...';

      const response = await fetch("/save_sentence", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const result = await response.json();

      if (result.status === "success") {
        showStatus("Sentence saved successfully!", "success");
      } else {
        showStatus(result.message || "Failed to save sentence", "error");
      }

      // Reset button state
      this.saveSentenceBtn.disabled = false;
      this.saveSentenceBtn.innerHTML = originalText;
    } catch (error) {
      console.error("Error saving sentence:", error);
      showStatus("Error saving sentence", "error");

      // Reset button state
      this.saveSentenceBtn.disabled = false;
      this.saveSentenceBtn.innerHTML =
        '<i class="fas fa-save"></i> Save Sentence (Space)';
    }
  }
}

/**
 * Initialize detector when DOM is fully loaded
 * Sets up the detector instance and keyboard shortcuts
 */
document.addEventListener("DOMContentLoaded", function () {
  // Only initialize if we're on the detector page
  if (document.getElementById("videoCanvas")) {
    const detector = new ISLDetector();
    window.detector = detector; // Make globally accessible for onclick handlers

    /**
     * Handle page unload - ensure detection is stopped
     */
    window.addEventListener("beforeunload", function () {
      if (detector.isDetecting) {
        detector.stopDetection();
      }
    });

    /**
     * Keyboard shortcuts handler
     * - Space: Save sentence
     * - R: Reset word
     * - S: Reset sentence
     * - Enter: Start/stop detection
     */
    document.addEventListener("keydown", function (event) {
      // Only handle shortcuts if not typing in an input
      if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA"
      ) {
        return;
      }

      switch (event.key.toLowerCase()) {
        case " ": // Space to save sentence
          event.preventDefault();
          detector.saveSentence();
          break;
        case "r": // R to reset word
          event.preventDefault();
          detector.resetWord();
          break;
        case "s": // S to reset sentence
          event.preventDefault();
          detector.resetSentence();
          break;
        case "enter": // Enter to start/stop detection
          event.preventDefault();
          if (detector.isDetecting) {
            detector.stopDetection();
          } else {
            detector.startDetection();
          }
          break;
      }
    });

    /**
     * Create and display keyboard shortcuts reference
     * Shows available keyboard shortcuts in floating box
     */
    const shortcutInfo = document.createElement("div");
    shortcutInfo.className = "keyboard-shortcuts";
    shortcutInfo.innerHTML = `
            <h4><i class="fas fa-keyboard"></i> Keyboard Shortcuts</h4>
            <div class="shortcut-list">
                <span><kbd>Enter</kbd> Start/Stop Detection</span>
                <span><kbd>Space</kbd> Save Sentence</span>
                <span><kbd>R</kbd> Reset Word</span>
                <span><kbd>S</kbd> Reset Sentence</span>
            </div>
        `;

    // Add CSS for keyboard shortcuts
    const style = document.createElement("style");
    style.textContent = `
            .keyboard-shortcuts {
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: rgba(255, 255, 255, 0.95);
                padding: 0.75rem;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                font-size: 0.75rem;
                z-index: 1000;
                backdrop-filter: blur(10px);
                max-width: 200px;
            }
            .keyboard-shortcuts h4 {
                margin: 0 0 0.5rem 0;
                color: #374151;
                display: flex;
                align-items: center;
                gap: 0.5rem;
                font-size: 0.875rem;
            }
            .keyboard-shortcuts h4 i {
                color: #10b981;
            }
            .shortcut-list {
                display: flex;
                flex-direction: column;
                gap: 0.25rem;
            }
            .shortcut-list span {
                color: #6b7280;
            }
            kbd {
                background: #f3f4f6;
                border-radius: 4px;
                padding: 2px 6px;
                font-family: monospace;
                font-size: 0.75rem;
                font-weight: 600;
                color: #374151;
                border: 1px solid #d1d5db;
                margin-right: 0.5rem;
            }
            @media (max-width: 768px) {
                .keyboard-shortcuts {
                    position: fixed;
                    bottom: 10px;
                    right: 10px;
                    left: auto;
                    font-size: 0.625rem;
                    padding: 0.5rem;
                    max-width: 150px;
                }
                .keyboard-shortcuts h4 {
                    font-size: 0.75rem;
                }
            }
        `;
    document.head.appendChild(style);
    document.body.appendChild(shortcutInfo);
  }
});
