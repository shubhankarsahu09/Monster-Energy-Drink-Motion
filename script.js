// Configuration
const TOTAL_FRAMES = 120;
const FRAME_PATH = 'sequence/zero-ultra/frame_';
const FRAME_EXTENSION = '.webp';

// State
let images = [];
let loadedCount = 0;
let currentFrame = 0;
let targetFrame = 0;
let scrollProgress = 0;
let targetScrollProgress = 0;

// Elements
const canvas = document.getElementById('monster-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');
const loaderLine = document.getElementById('loader-line');
const loaderText = document.getElementById('loader-text');
const progressBar = document.getElementById('progress-bar-fill');
const beats = document.querySelectorAll('.beat');
const cta = document.getElementById('cta-container');

// Preload Images
function preloadImages() {
    return new Promise((resolve) => {
        for (let i = 0; i < TOTAL_FRAMES; i++) {
            const img = new Image();
            img.src = `${FRAME_PATH}${i}${FRAME_EXTENSION}`;
            img.onload = () => {
                loadedCount++;
                const percentage = Math.round((loadedCount / TOTAL_FRAMES) * 100);
                loaderLine.style.width = `${percentage}%`;
                loaderText.innerText = `ULTRA LOADING ${percentage}%`;

                if (loadedCount === TOTAL_FRAMES) {
                    setTimeout(() => {
                        loader.style.opacity = '0';
                        setTimeout(() => {
                            loader.style.display = 'none';
                            resolve();
                        }, 800);
                    }, 500);
                }
            };
            images[i] = img;
        }
    });
}

// Canvas Setup
let resizeTimeout;
function resizeCanvas() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap DPR at 2 for performance
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        render(currentFrame);
    }, 100);
}

function render(index) {
    // Clamp index to available images range
    const frameIndex = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(index)));
    const img = images[frameIndex];
    if (!img || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dynamic Contain: Handle mobile portrait vs desktop landscape
    const canvasAspect = canvas.width / canvas.height;
    const imgAspect = img.width / img.height;
    
    let scale;
    if (canvasAspect > imgAspect) {
        // Wider than image: Fit height
        scale = (canvas.height / img.height) * 0.9;
    } else {
        // Taller than image: Fit width
        scale = (canvas.width / img.width) * 0.9;
    }

    const x = (canvas.width / 2) - (img.width / 2) * scale;
    const y = (canvas.height / 2) - (img.height / 2) * scale;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium'; // Balance performance and quality
    ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
}

// Scroll Handling
function updateScroll() {
    const sequenceContainer = document.getElementById('sequence-container');
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    
    // Calculate progress relative to the sequence container offset
    const containerOffset = sequenceContainer.offsetTop;
    const containerHeight = sequenceContainer.offsetHeight;
    const viewHeight = window.innerHeight;
    
    const progress = (scrollTop - containerOffset) / (containerHeight - viewHeight);
    
    // Optimized clamping for mobile overscroll
    targetScrollProgress = Math.max(-0.05, Math.min(1.05, progress));
    
    // Smooth Progress Bar
    const docHeight = document.documentElement.scrollHeight;
    const scrollable = docHeight - viewHeight;
    const globalProgress = scrollable > 0 ? (scrollTop / scrollable) : 0;
    progressBar.style.transform = `scaleX(${globalProgress})`;
}

// Animation Loop (Lerp for smoothness)
function animate() {
    // Lerp speeds adjusted for mobile (0.1 is fine, but can be 0.08 for more cinematic feel)
    const lerpSpeed = window.innerWidth < 768 ? 0.08 : 0.1;
    
    scrollProgress += (targetScrollProgress - scrollProgress) * lerpSpeed;
    
    // Bound frame mapping
    targetFrame = scrollProgress * (TOTAL_FRAMES - 1);
    currentFrame += (targetFrame - currentFrame) * lerpSpeed;

    render(currentFrame);

    // Update Beats
    beats.forEach((beat) => {
        const start = parseFloat(beat.getAttribute('data-start'));
        const end = parseFloat(beat.getAttribute('data-end'));
        const fadeInStart = Math.max(0, start - 0.05);
        const fadeOutEnd = Math.min(1.05, end + 0.05);

        if (scrollProgress >= fadeInStart && scrollProgress <= fadeOutEnd) {
            let opacity = 0;
            let translateY = 20;

            if (scrollProgress < start) {
                opacity = (scrollProgress - fadeInStart) / (start - fadeInStart);
                translateY = 20 - (opacity * 20);
            } else if (scrollProgress > end) {
                opacity = 1 - (scrollProgress - end) / (fadeOutEnd - end);
                translateY = (1 - opacity) * -20;
            } else {
                opacity = 1;
                translateY = 0;
            }

            beat.style.opacity = opacity;
            beat.style.transform = `translateY(${translateY}px)`;
            beat.style.visibility = 'visible';
        } else {
            beat.style.opacity = '0';
            beat.style.visibility = 'hidden';
        }
    });

    // Show CTA near bottom
    if (scrollProgress > 0.85) {
        cta.style.opacity = '1';
        cta.style.pointerEvents = 'auto';
        cta.style.transform = 'translateX(-50%) translateY(0)';
    } else {
        cta.style.opacity = '0';
        cta.style.pointerEvents = 'none';
        cta.style.transform = 'translateX(-50%) translateY(20px)';
    }

    requestAnimationFrame(animate);
}

// Scroll to Specs Section
function scrollToSpecs() {
    document.getElementById('specs-section').scrollIntoView({ behavior: 'smooth' });
}

// Reveal Animations on Scroll
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
        }
    });
}, { threshold: 0.1 });

// Initialization
async function init() {
    window.addEventListener('scroll', updateScroll);
    window.addEventListener('resize', resizeCanvas);
    
    // Attach observer to reveal elements
    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
    
    await preloadImages();
    resizeCanvas();
    updateScroll();
    animate();
}

init();
