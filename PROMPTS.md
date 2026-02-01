# Prompt Log

This document records the key prompts used during the development of the Live Context Visualizer.

## Refactoring Phase

**Prompt 1: Project Restructuring**
> "I have a project contained within a single HTML file. I need you to refactor this into a clean, modular project structure that meets professional hackathon standards. Settings requirements: Code Splitting, Repository Readiness, Prompt Documentation, and Optimization."

*Outcome*: The single `index.html` was split into `index.html`, `styles/style.css`, and `scripts/script.js`. A `README.md` and this `PROMPTS.md` were created.

## Development Phase (Context)

*Note: These prompts reflect the logic likely used to generate the original code features.*

**Prompt: 3D Scene Setup**
> "Create a Three.js scene with a transparent background, orbit controls, and a hemisphere light. It should be able to load GLTF models dynamically."

**Prompt: AI Integration**
> "Implement feature extraction using Transformers.js in the browser to analyze speech text and find the best matching topic from a list of keywords using cosine similarity."

**Prompt: Visual Logic**
> "Write a function that takes a topic string, fetches a relevant image from Pexels as a placeholder, and then attempts to find and load a 3D model from Poly Pizza. If the 3D model loads, replace the image with the 3D scene."
