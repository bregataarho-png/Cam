const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let detectedHands = [];


// ======================================
// MEDIAPIPE
// ======================================

const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.65
});

hands.onResults((results) => {
    detectedHands = results.multiHandLandmarks || [];
});


// ======================================
// POINT
// ======================================

function point(landmark) {
    return {
        x: landmark.x * canvas.width,
        y: landmark.y * canvas.height
    };
}


// ======================================
// NORMALIZE VECTOR
// ======================================

function normalize(x, y) {

    const length = Math.hypot(x, y);

    if (length === 0) {
        return { x: 0, y: 0 };
    }

    return {
        x: x / length,
        y: y / length
    };
}


// ======================================
// CEK ✌️
// ======================================

function isPeace(hand) {

    // Telunjuk
    const indexUp =
        hand[8].y < hand[6].y;

    // Jari tengah
    const middleUp =
        hand[12].y < hand[10].y;

    // Jari manis
    const ringDown =
        hand[16].y > hand[14].y;

    // Kelingking
    const pinkyDown =
        hand[20].y > hand[18].y;

    return (
        indexUp &&
        middleUp &&
        ringDown &&
        pinkyDown
    );
}


// ======================================
// FILTER 4 TITIK
// ======================================

function drawFourPointFilter() {

    // Harus ada 2 tangan
    if (detectedHands.length !== 2) {
        return;
    }

    const leftHand = detectedHands[0];
    const rightHand = detectedHands[1];


    // ----------------------------------
    // TITIK ATAS
    // ----------------------------------

    // Ujung telunjuk masing-masing tangan
    const topLeft = point(leftHand[8]);
    const topRight = point(rightHand[8]);


    // ----------------------------------
    // ARAH JARI KIRI
    // ----------------------------------

    const leftBase = point(leftHand[5]);

    const leftDirection = normalize(
        topLeft.x - leftBase.x,
        topLeft.y - leftBase.y
    );


    // ----------------------------------
    // ARAH JARI KANAN
    // ----------------------------------

    const rightBase = point(rightHand[5]);

    const rightDirection = normalize(
        topRight.x - rightBase.x,
        topRight.y - rightBase.y
    );


    // ----------------------------------
    // JARAK 2 JARI
    // ----------------------------------

    const width = Math.hypot(
        topRight.x - topLeft.x,
        topRight.y - topLeft.y
    );

    if (width < 70) {
        return;
    }


    // ----------------------------------
    // KEDALAMAN FRAME
    // ----------------------------------

    const depth = width * 0.75;


    // ==================================
    // 4 TITIK
    // ==================================

    /*
        A = atas kiri
        B = atas kanan
        C = bawah kiri
        D = bawah kanan

        C mengikuti arah jari kiri.
        D mengikuti arah jari kanan.
    */

    const bottomLeft = {
        x: topLeft.x + leftDirection.x * depth,
        y: topLeft.y + leftDirection.y * depth
    };

    const bottomRight = {
        x: topRight.x + rightDirection.x * depth,
        y: topRight.y + rightDirection.y * depth
    };


    // ==================================
    // CLIP POLYGON
    // ==================================

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(
        topLeft.x,
        topLeft.y
    );

    ctx.lineTo(
        topRight.x,
        topRight.y
    );

    ctx.lineTo(
        bottomRight.x,
        bottomRight.y
    );

    ctx.lineTo(
        bottomLeft.x,
        bottomLeft.y
    );

    ctx.closePath();

    ctx.clip();


    // ==================================
    // FILTER TENGAH
    // ==================================

    ctx.filter = `
        contrast(1.35)
        saturate(1.8)
        hue-rotate(40deg)
        brightness(1.08)
    `;

    ctx.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.restore();
}


// ======================================
// RENDER
// ======================================

function render() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    // ----------------------------------
    // ✌️ = BLUR FULL SCREEN
    // ----------------------------------

    const peaceDetected =
        detectedHands.some(hand => isPeace(hand));


    if (peaceDetected) {

        // Kamera full blur
        video.style.filter = "blur(15px)";

        // Jangan ada overlay lain
        ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

    } else {

        // Balikin normal
        video.style.filter = "none";

        // 2 tangan = filter tengah
        drawFourPointFilter();
    }


    requestAnimationFrame(render);
}


// ======================================
// DETEKSI TANGAN
// ======================================

async function detectHands() {

    if (video.readyState >= 2) {

        await hands.send({
            image: video
        });
    }

    requestAnimationFrame(detectHands);
}


// ======================================
// START CAMERA
// ======================================

async function startCamera() {

    try {

        const stream =
            await navigator.mediaDevices.getUserMedia({

                video: {
                    facingMode: "user",
                    width: {
                        ideal: 1280
                    },
                    height: {
                        ideal: 720
                    }
                },

                audio: false
            });


        video.srcObject = stream;

        await video.play();


        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;


        render();
        detectHands();


    } catch (error) {

        console.error(
            "Kamera tidak bisa dibuka:",
            error
        );

    }
}


// ======================================
// MULAI
// ======================================

startCamera();
