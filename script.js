const canvas = document.getElementById("portrait");
const ctx = canvas.getContext("2d");

let W, H;
let particles = [];
let startTime = 0;
let animationStarted = false;

const mouse = {
    x: 0,
    y: 0
};

const image = new Image();
image.src = "purva.png";

const settings = {
    spacing: 3,
    particleSize: 1.15,

    maxWidth: 430,
    maxHeight: 540,

    duration: 15000,

    gamma: 0.85,
    contrast: 1.08,

    mouseStrength: 2,
    floatingStrength: 0.25
};


// Canvas setup
function resizeCanvas() {

    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = W;
    canvas.height = H;

    if (image.complete && image.naturalWidth > 0) {
        createPortrait();
    }
}

window.addEventListener("resize", resizeCanvas);


// Mouse movement
window.addEventListener("mousemove", (e) => {

    mouse.x = (e.clientX / W - 0.5) * 2;
    mouse.y = (e.clientY / H - 0.5) * 2;

});


// Image brightness
function getGray(r, g, b) {

    return (
        0.299 * r +
        0.587 * g +
        0.114 * b
    );

}


// Contrast and gamma correction
function enhanceBrightness(value) {

    let normalized = value / 255;

    let corrected = Math.pow(
        normalized,
        settings.gamma
    );

    corrected = (
        corrected - 0.5
    ) * settings.contrast + 0.5;

    return Math.max(
        0,
        Math.min(1, corrected)
    );

}


// Create portrait particles
function createPortrait() {

    particles = [];

    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d", {
        willReadFrequently: true
    });

    // Calculate image size
    const scale = Math.min(
        settings.maxWidth / image.width,
        settings.maxHeight / image.height,
        (W * 0.85) / image.width,
        (H * 0.65) / image.height
    );

    const portraitWidth = Math.round(
        image.width * scale
    );

    const portraitHeight = Math.round(
        image.height * scale
    );

    offscreen.width = portraitWidth;
    offscreen.height = portraitHeight;

    // Draw transparent image
    octx.clearRect(
        0, 0,
        portraitWidth,
        portraitHeight
    );

    octx.drawImage(
        image,
        0,
        0,
        portraitWidth,
        portraitHeight
    );

    const pixels = octx.getImageData(
        0,
        0,
        portraitWidth,
        portraitHeight
    ).data;

    // Portrait position: upper 70% of screen
    const startX = (W - portraitWidth) / 2;

    const startY = (
        H * 0.70 - portraitHeight
    ) / 2 + 10;

    // Sample image
    for (
        let y = 0;
        y < portraitHeight;
        y += settings.spacing
    ) {

        for (
            let x = 0;
            x < portraitWidth;
            x += settings.spacing
        ) {

            const index = (
                Math.floor(y) * portraitWidth +
                Math.floor(x)
            ) * 4;

            const r = pixels[index];
            const g = pixels[index + 1];
            const b = pixels[index + 2];
            const imageAlpha = pixels[index + 3] / 255;

            // Ignore transparent pixels
            if (imageAlpha < 0.12) continue;

            // Convert to grayscale
            const gray = getGray(r, g, b);

            const light = enhanceBrightness(gray);

            // Soft fade near image boundary
            const nx = (x / portraitWidth - 0.5) / 0.52;
            const ny = (y / portraitHeight - 0.5) / 0.52;

            const distance = Math.sqrt(
                nx * nx + ny * ny
            );

            const vignette = Math.max(
                0,
                Math.min(
                    1,
                    (1.12 - distance) / 0.20
                )
            );

            const finalAlpha =
                imageAlpha * vignette;

            if (finalAlpha < 0.12) continue;

            particles.push({

                // Initial scattered position
                startX: Math.random() * W,
                startY: Math.random() * H,

                targetX: startX + x,
                targetY: startY + y,

                size:
                    settings.particleSize +
                    light * 0.55,

                alpha:
                    finalAlpha *
                    (0.22 + light * 0.70),

                phase: Math.random() * Math.PI * 2

            });

        }

    }

    console.log(
        "Version 5 particles:",
        particles.length
    );

}


// Animation
function animate() {

    ctx.fillStyle = "#030303";

    ctx.fillRect(
        0, 0, W, H
    );

    const elapsed =
        performance.now() - startTime;

    // Exactly 15-second formation
    const progress = Math.min(
        elapsed / settings.duration,
        1
    );

    // Smooth ease-out
    const eased =
        1 - Math.pow(1 - progress, 4);

    const time = performance.now() * 0.001;

    particles.forEach(p => {

        // Particle formation
        const x =
            p.startX +
            (p.targetX - p.startX) * eased;

        const y =
            p.startY +
            (p.targetY - p.startY) * eased;

        // Gentle movement after formation
        const floatX =
            Math.sin(time + p.phase) *
            settings.floatingStrength *
            progress;

        const floatY =
            Math.cos(time + p.phase) *
            settings.floatingStrength *
            progress;

        // Mouse parallax
        const offsetX =
            mouse.x *
            settings.mouseStrength *
            progress;

        const offsetY =
            mouse.y *
            settings.mouseStrength *
            progress;

        ctx.beginPath();

        ctx.arc(
            x + floatX + offsetX,
            y + floatY + offsetY,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            `rgba(255,255,255,${p.alpha})`;

        ctx.fill();

    });

    requestAnimationFrame(animate);

}


// Load image
image.onload = () => {

    resizeCanvas();

    if (!animationStarted) {

        animationStarted = true;

        startTime = performance.now();

        animate();

    }

};


// Error handling
image.onerror = () => {

    console.error(
        "Could not load purva.png. Check filename and location."
    );

};