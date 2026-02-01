import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers';

// --- Config ---
const POLY_KEY = window.env.POLY_KEY;
const PEXELS_KEY = window.env.PEXELS_KEY;
const IGNORE_WORDS = new Set(["the", "a", "an", "is", "are", "was", "this", "that", "start", "stop", "hello", "okay", "hey", "i", "want", "see", "show", "me"]);

// --- State ---
env.allowLocalModels = false; env.useBrowserCache = true;
let extractor, recognition, isListening = false, latestTopic = null;
let lastProcessed = 0, modelGroup;

// --- Logging ---
const logDiv = document.getElementById('debug-log');
const log = (m) => { console.log(m); const d = document.createElement('div'); d.innerText = `> ${m}`; logDiv.prepend(d); };

// --- 3D Scene ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = null;

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1, 4);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 2;

const light = new THREE.HemisphereLight(0xffffff, 0x444444, 3);
const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(3, 10, 10);
scene.add(light, dirLight);

modelGroup = new THREE.Group();
scene.add(modelGroup);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

// --- AI Logic ---
async function initAI() {
    if (extractor) return;

    const badge = document.getElementById('ai-badge');
    const badgeText = document.getElementById('ai-status-text');

    badge.className = 'loading';
    badgeText.innerText = "Loading AI...";
    document.getElementById('transcript-box').innerText = "Loading Model...";

    try {
        extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
        log("AI Ready");

        badge.className = 'ready';
        badgeText.innerText = "AI Ready";
        document.getElementById('transcript-box').innerText = "AI Ready. Speak now.";
    } catch (e) {
        log(e);
        badgeText.innerText = "AI Error";
    }
}

async function analyze(text) {
    if (!extractor || !text) return null;
    const words = text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 2 && !IGNORE_WORDS.has(w));
    if (words.length === 0) return latestTopic;

    const sentEmb = await extractor(text, { pooling: 'mean', normalize: true });
    let bestWord = latestTopic, bestScore = -1;

    for (const word of words) {
        const wordEmb = await extractor(word, { pooling: 'mean', normalize: true });
        const score = sentEmb.data.reduce((a, b, i) => a + b * wordEmb.data[i], 0);
        if (score > bestScore) { bestScore = score; bestWord = word; }
    }
    return bestWord;
}

// --- Visual Logic (Race Condition Fix) ---
async function updateVisuals(topic) {
    if (topic === latestTopic || topic === "None") return;
    latestTopic = topic; // Update global topic immediately

    // UI Setup
    const formattedTopic = topic.charAt(0).toUpperCase() + topic.slice(1);
    document.getElementById('top').innerText = formattedTopic;
    const loader = document.getElementById('loader');
    const imgEl = document.getElementById('img-fallback');
    const canvasEl = document.getElementById('canvas-container');

    loader.innerText = `🔎 Finding ${formattedTopic}...`;
    loader.style.display = 'block';

    // Phase 1: Fetch Image Priority
    fetchImage(topic).then(url => {
        // RACE CHECK: If topic changed while fetching, abort
        if (latestTopic !== topic) return;

        if (url) {
            imgEl.src = url;
            imgEl.style.display = 'block';
            imgEl.style.opacity = '1';
            // Don't show canvas yet, waiting for 3D check
            canvasEl.classList.remove('active');
            loader.style.display = 'none';
            log(`Image loaded for ${topic}`);
        }
    });

    // Phase 2: Check 3D in Background
    find3DModel(topic).then(model => {
        // RACE CHECK: If topic changed while searching 3D, abort
        if (latestTopic !== topic) return;

        if (model) {
            log(`3D Model found for ${topic}, replacing image.`);
            modelGroup.clear(); // Clear old model
            modelGroup.add(model);

            // Switch Views
            canvasEl.classList.add('active'); // Fade in canvas
            imgEl.style.opacity = '0'; // Fade out image
            setTimeout(() => { if (latestTopic === topic) imgEl.style.display = 'none'; }, 500);
        } else {
            log(`No 3D model for ${topic}, keeping image.`);
        }
        loader.style.display = 'none';
    });
}

async function fetchImage(topic) {
    try {
        const res = await fetch(`https://api.pexels.com/v1/search?query=${topic}&per_page=1`, { headers: { 'Authorization': PEXELS_KEY } });
        const data = await res.json();
        if (data.photos?.length) return data.photos[0].src.large2x;
    } catch (e) { }
    return `https://placehold.co/800x600/1e293b/FFF?text=${topic}`;
}

async function find3DModel(topic) {
    try {
        // Search Poly
        const sUrl = `https://corsproxy.io/?${encodeURIComponent(`https://api.poly.pizza/v1.1/search/${topic}`)}`;
        const res = await fetch(sUrl, { headers: { 'X-Auth-Token': POLY_KEY } });
        const data = await res.json();

        if (data.results?.length > 0) {
            // Load GLB
            const glbUrl = `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(data.results[0].Download)}`;
            return new Promise((resolve) => {
                new GLTFLoader().load(glbUrl, (gltf) => {
                    const model = gltf.scene;
                    // Auto-fit
                    const box = new THREE.Box3().setFromObject(model);
                    const size = box.getSize(new THREE.Vector3()).length();
                    const scale = 3.5 / size;
                    model.scale.set(scale, scale, scale);
                    box.setFromObject(model);
                    model.position.sub(box.getCenter(new THREE.Vector3()));
                    resolve(model);
                }, undefined, () => resolve(null));
            });
        }
    } catch (e) { return null; }
    return null;
}

// --- Mic Control (State Fix) ---
window.toggleMic = async () => {
    const btn = document.getElementById('btn');
    const status = document.getElementById('transcript-box');

    if (!recognition) {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SR();
        recognition.continuous = true; recognition.interimResults = true;

        recognition.onresult = async (e) => {
            const transcript = e.results[e.results.length - 1][0].transcript;
            status.innerText = `"${transcript}"`;

            if (Date.now() - lastProcessed > 1000) {
                lastProcessed = Date.now();
                const topic = await analyze(transcript);
                if (topic) updateVisuals(topic);
            }
        };

        // Safe restart
        recognition.onend = () => {
            if (isListening) {
                try { recognition.start(); } catch (e) { /* ignore already started */ }
            }
        };
    }

    if (isListening) {
        isListening = false;
        recognition.stop();
        btn.classList.remove('active');
        btn.innerHTML = `<span id="icon">🎙️</span> Start`;
        status.innerText = "Mic Paused";
    } else {
        await initAI();
        isListening = true;
        try { recognition.start(); } catch (e) { /* ignore already started */ }
        btn.classList.add('active');
        btn.innerHTML = `<span id="icon">⏹</span> Stop`;
        status.innerText = "Listening...";
    }
};
