# Live Context Visualizer

## Problem Statement
In immersive digital experiences, bridging the gap between spoken language and visual representation is a challenge. The **Live Context Visualizer** aims to solve this by creating a real-time system that listens to user speech, analyzes the context using on-device AI, and dynamically renders relevant 3D models or 2D imagery to match the conversation topic. This creates an interactive and responsive visual environment for presentations, storytelling, or accessibility tools.

## Tech Stack
- **Frontend**: HTML5, CSS3, JavaScript (ES6+ modules)
- **3D Rendering**: [Three.js](https://threejs.org/)
- **AI/ML**: [Transformers.js](https://xenova.github.io/transformers.js/) (running locally in the browser)
- **Speech Recognition**: Web Speech API
- **External APIs**:
    - [Pexels API](https://www.pexels.com/api/) (High-quality images)
    - [Poly Pizza API](https://poly.pizza/) (Low-poly 3D models)
- **LLM Used for Refactoring**: Google Gemini

## Architecture Diagram

```mermaid
graph TD
    User[User Speech] -->|Web Speech API| Text[Transcript]
    Text -->|Transformers.js| Embedding[Vector Embedding]
    Embedding -->|Cosine Similarity| Topic[Detected Topic]
    
    Topic -->|Search| Pexels[Pexels API]
    Topic -->|Search| Poly[Poly Pizza API]
    
    Pexels -->|2D Image| Visuals[Visual Display]
    Poly -->|3D GLB Model| ThreeJS[Three.js Scene]
    ThreeJS -->|Render| Visuals
```

## Setup Instructions

1.  **Clone the Repository** (or download the source code):
    ```bash
    git clone <repository-url>
    cd <repository-directory>
    ```

2.  **Serve the Project**:
    Because the project uses ES Modules (`import`), you must serve it over HTTP(S). You cannot open `index.html` directly from the file system.

    **Using Python:**
    ```bash
    # Python 3.x
    python -m http.server 8000
    ```

    **Using Node.js (http-server):**
    ```bash
    npx http-server .
    ```

    **Using VS Code Live Server:**
    - Install the "Live Server" extension.
    - Right-click `index.html` and select "Open with Live Server".

3.  **Run the Application**:
    - Open your browser and go to `http://localhost:8000` (or the port shown by your server).
    - Allow **Microphone Access** when prompted.
    - Click the **Start** button to begin listening.
    - Speak clearly into the microphone. The AI will detect keywords and fetch relevant visuals.

## Project Structure
```
.
├── index.html          # Main entry point
├── styles/
│   └── style.css       # Global styles and layout
├── scripts/
│   └── script.js       # Application logic, AI, and 3D rendering
├── README.md           # Project documentation
└── PROMPTS.md          # Record of prompts used
```
