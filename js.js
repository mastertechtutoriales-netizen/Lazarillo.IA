const video = document.getElementById('webcam');
const canvas = document.getElementById('canvas');
const status = document.getElementById('status');
const startBtn = document.getElementById('start-btn');
const ctx = canvas.getContext('2d');

let model;
let voiceEnabled = false;

// 1. Configurar la cámara
async function setupCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }, // Usa la cámara trasera en móviles
        audio: false 
    });
    video.srcObject = stream;
    return new Promise((resolve) => {
        video.onloadedmetadata = () => resolve(video);
    });
}

// 2. Cargar el modelo de IA
async function loadModel() {
    status.innerText = "Cargando cerebro de IA...";
    model = await cocoSsd.load();
    status.innerText = "IA Lista. Esperando inicio...";
}

// 3. Detectar objetos y hablar
async function detectFrame() {
    const predictions = await model.detect(video);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    predictions.forEach(prediction => {
        // Dibujar caja en el canvas
        const [x, y, width, height] = prediction.bbox;
        ctx.strokeStyle = "#00ff88";
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, width, height);

        // Si la voz está activa, avisar obstáculos cercanos
        if (voiceEnabled && prediction.score > 0.6) {
            announceObject(prediction.class);
        }
    });

    requestAnimationFrame(detectFrame);
}

// 4. Narración por voz (evita repetir lo mismo cada milisegundo)
let lastAnnounced = "";
function announceObject(objectName) {
    if (objectName !== lastAnnounced) {
        const msg = new SpeechSynthesisUtterance(Obstáculo detectado: ${objectName});
        msg.lang = 'es-ES';
        window.speechSynthesis.speak(msg);
        lastAnnounced = objectName;
        
        // Resetear después de 3 segundos para volver a avisar si sigue ahí
        setTimeout(() => { lastAnnounced = ""; }, 3000);
    }
}

// Inicio
startBtn.addEventListener('click', async () => {
    try {
        voiceEnabled = true;
        startBtn.innerText = "Iniciando Cámara...";
        
        // Forzamos la solicitud de cámara al hacer clic
        await setupCamera(); 
        await loadModel();
        
        startBtn.innerText = "Guía Activa";
        startBtn.style.backgroundColor = "#ff4444";
        detectFrame();
    } catch (err) {
        status.innerText = "Error: No se pudo acceder a la cámara";
        console.error(err);
    }
});