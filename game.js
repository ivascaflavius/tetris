// ==================== TETRIS GAME ==================== //

// Game Constants
const GRID_WIDTH = 10;
const GRID_HEIGHT = 20;
const BLOCK_SIZE = 30;

// Colors for pieces (matching CSS)
const COLORS = {
    I: '#FF6B6B', // Red
    O: '#4ECDC4', // Teal
    T: '#95E1D3', // Light Teal
    L: '#FFB347', // Orange
    J: '#98D8C8', // Mint
    S: '#F7DC6F', // Yellow
    Z: '#BB8FCE'  // Purple
};

// Piece Definitions (rotation states)
const PIECES = {
    I: [
        [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]],
        [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]]
    ],
    O: [
        [[1, 1], [1, 1]]
    ],
    T: [
        [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
        [[0, 1, 0], [0, 1, 1], [0, 1, 0]],
        [[0, 0, 0], [1, 1, 1], [0, 1, 0]],
        [[0, 1, 0], [1, 1, 0], [0, 1, 0]]
    ],
    L: [
        [[0, 1, 0], [0, 1, 0], [0, 1, 1]],
        [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
        [[1, 1, 0], [0, 1, 0], [0, 1, 0]],
        [[0, 0, 0], [1, 1, 1], [1, 0, 0]]
    ],
    J: [
        [[0, 1, 0], [0, 1, 0], [1, 1, 0]],
        [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
        [[0, 1, 1], [0, 1, 0], [0, 1, 0]],
        [[0, 0, 0], [1, 1, 1], [0, 0, 1]]
    ],
    S: [
        [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
        [[0, 1, 0], [0, 1, 1], [0, 0, 1]]
    ],
    Z: [
        [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
        [[0, 0, 1], [0, 1, 1], [0, 1, 0]]
    ]
};

// Game State
let gameBoard = [];
let currentPiece = null;
let nextPiece = null;
let gameRunning = false;
let gamePaused = false;
let score = 0;
let lines = 0;
let level = 1;
let piecesPlaced = 0;
let startTime = 0;
let pauseTime = 0;
let totalPausedTime = 0;

// DOM Elements
const gameCanvas = document.getElementById('gameCanvas');
const nextCanvas = document.getElementById('nextCanvas');
const gameCtx = gameCanvas.getContext('2d');
const nextCtx = nextCanvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const levelDisplay = document.getElementById('level');
const linesDisplay = document.getElementById('lines');
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartGameBtn = document.getElementById('restartGameBtn');
const gameOverOverlay = document.getElementById('gameOver');
const finalScoreDisplay = document.getElementById('finalScore');
const playAgainBtn = document.getElementById('playAgainBtn');
const piecesPlacedDisplay = document.getElementById('piecesPlaced');
const linesClearedDisplay = document.getElementById('linesCleared');
const timePlayed = document.getElementById('timePlayed');
const confirmDialog = document.getElementById('confirmDialog');
const confirmYesBtn = document.getElementById('confirmYesBtn');
const confirmNoBtn = document.getElementById('confirmNoBtn');
const confirmMessage = document.getElementById('confirmMessage');

// Audio Context and Sound Functions
let audioContext = null;

function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(frequency, duration, type = 'sine') {
    try {
        initAudioContext();
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }

        const now = audioContext.currentTime;
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = type;

        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);

        oscillator.start(now);
        oscillator.stop(now + duration);
    } catch (e) {
        // Audio not supported, continue silently
    }
}

function playMoveSound() {
    playSound(400, 0.05);
}

function playRotateSound() {
    playSound(600, 0.08);
}

function playDropSound() {
    playSound(200, 0.1);
}

function playLineSound() {
    playSound(800, 0.2);
}

function playGameOverSound() {
    playSound(200, 0.3);
}

// Game Loop
let dropInterval = null;
let timerInterval = null;

// ==================== Utility Functions ==================== //

function initializeBoard() {
    gameBoard = Array(GRID_HEIGHT).fill(null).map(() => Array(GRID_WIDTH).fill(null));
}

function getRandomPiece() {
    const pieces = Object.keys(PIECES);
    const randomPiece = pieces[Math.floor(Math.random() * pieces.length)];
    return {
        type: randomPiece,
        rotationIndex: 0,
        x: Math.floor((GRID_WIDTH - 3) / 2),
        y: 0
    };
}

function getPieceMatrix(piece) {
    const rotations = PIECES[piece.type];
    return rotations[piece.rotationIndex % rotations.length];
}

function canMovePiece(piece, newX, newY, newRotation = null) {
    const rotation = newRotation !== null ? newRotation : piece.rotationIndex;
    const rotations = PIECES[piece.type];
    const matrix = rotations[rotation % rotations.length];

    for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row].length; col++) {
            if (matrix[row][col]) {
                const boardX = newX + col;
                const boardY = newY + row;

                // Check boundaries
                if (boardX < 0 || boardX >= GRID_WIDTH || boardY >= GRID_HEIGHT) {
                    return false;
                }

                // Check collision with placed pieces
                if (boardY >= 0 && gameBoard[boardY][boardX] !== null) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placePiece(piece) {
    const matrix = getPieceMatrix(piece);
    for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row].length; col++) {
            if (matrix[row][col]) {
                const boardX = piece.x + col;
                const boardY = piece.y + row;
                if (boardY >= 0) {
                    gameBoard[boardY][boardX] = piece.type;
                }
            }
        }
    }
}

function clearLines() {
    let linesThisFrame = 0;
    for (let row = GRID_HEIGHT - 1; row >= 0; row--) {
        if (gameBoard[row].every(cell => cell !== null)) {
            gameBoard.splice(row, 1);
            gameBoard.unshift(Array(GRID_WIDTH).fill(null));
            linesThisFrame++;
        }
    }
    return linesThisFrame;
}

function updateScore(linesCleared) {
    const basePoints = [0, 100, 300, 500, 800];
    const points = basePoints[Math.min(linesCleared, 4)] * level;

    score += points;
    lines += linesCleared;

    // Level up every 10 lines
    const newLevel = Math.floor(lines / 10) + 1;
    if (newLevel > level) {
        level = newLevel;
        updateDropSpeed();
    }

    updateDisplay();
}

function updateDisplay() {
    scoreDisplay.textContent = score;
    levelDisplay.textContent = level;
    linesDisplay.textContent = lines;
    piecesPlacedDisplay.textContent = piecesPlaced;
    linesClearedDisplay.textContent = lines;
}

function updateDropSpeed() {
    if (dropInterval) clearInterval(dropInterval);
    const speed = Math.max(100, 600 - (level - 1) * 50);
    dropInterval = setInterval(() => {
        if (gameRunning && !gamePaused) {
            moveDown();
        }
    }, speed);
}

function updateTimer() {
    if (gameRunning && !gamePaused) {
        const elapsed = Math.floor((Date.now() - startTime - totalPausedTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        timePlayed.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
}

function moveDown() {
    const newY = currentPiece.y + 1;
    if (canMovePiece(currentPiece, currentPiece.x, newY)) {
        currentPiece.y = newY;
    } else {
        // Place the piece
        placePiece(currentPiece);
        piecesPlaced++;

        // Clear lines
        const clearedLines = clearLines();
        if (clearedLines > 0) {
            playLineSound();
            updateScore(clearedLines);
        }

        // Next piece
        currentPiece = nextPiece;
        nextPiece = getRandomPiece();

        // Check for game over
        if (!canMovePiece(currentPiece, currentPiece.x, currentPiece.y)) {
            endGame();
            return;
        }
    }
    draw();
}

function moveLeft() {
    if (canMovePiece(currentPiece, currentPiece.x - 1, currentPiece.y)) {
        currentPiece.x--;
        playMoveSound();
        draw();
    }
}

function moveRight() {
    if (canMovePiece(currentPiece, currentPiece.x + 1, currentPiece.y)) {
        currentPiece.x++;
        playMoveSound();
        draw();
    }
}

function rotate() {
    const newRotation = (currentPiece.rotationIndex + 1) % PIECES[currentPiece.type].length;
    if (canMovePiece(currentPiece, currentPiece.x, currentPiece.y, newRotation)) {
        currentPiece.rotationIndex = newRotation;
        playRotateSound();
        draw();
    }
}

function hardDrop() {
    playDropSound();
    while (canMovePiece(currentPiece, currentPiece.x, currentPiece.y + 1)) {
        currentPiece.y++;
    }
    moveDown();
}

// ==================== Drawing Functions ==================== //

function draw() {
    // Clear canvas
    gameCtx.fillStyle = '#0a0a0a';
    gameCtx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

    // Draw grid with gray lines
    gameCtx.strokeStyle = 'rgba(100, 100, 100, 0.3)';
    gameCtx.lineWidth = 1;
    for (let i = 0; i <= GRID_WIDTH; i++) {
        gameCtx.beginPath();
        gameCtx.moveTo(i * BLOCK_SIZE, 0);
        gameCtx.lineTo(i * BLOCK_SIZE, gameCanvas.height);
        gameCtx.stroke();
    }
    for (let i = 0; i <= GRID_HEIGHT; i++) {
        gameCtx.beginPath();
        gameCtx.moveTo(0, i * BLOCK_SIZE);
        gameCtx.lineTo(gameCanvas.width, i * BLOCK_SIZE);
        gameCtx.stroke();
    }

    // Draw placed pieces
    for (let row = 0; row < GRID_HEIGHT; row++) {
        for (let col = 0; col < GRID_WIDTH; col++) {
            if (gameBoard[row][col] !== null) {
                drawBlock(col, row, gameBoard[row][col], gameCtx);
            }
        }
    }

    // Draw current piece
    if (currentPiece) {
        const matrix = getPieceMatrix(currentPiece);
        for (let row = 0; row < matrix.length; row++) {
            for (let col = 0; col < matrix[row].length; col++) {
                if (matrix[row][col]) {
                    drawBlock(currentPiece.x + col, currentPiece.y + row, currentPiece.type, gameCtx);
                }
            }
        }
    }
}

function drawBlock(x, y, type, ctx) {
    const blockX = x * BLOCK_SIZE;
    const blockY = y * BLOCK_SIZE;

    // Main block
    ctx.fillStyle = COLORS[type];
    ctx.fillRect(blockX + 1, blockY + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);

    // Highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(blockX + 2, blockY + 2, BLOCK_SIZE - 6, 3);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(blockX + 2, blockY + BLOCK_SIZE - 5, BLOCK_SIZE - 4, 3);

    // Border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(blockX + 1, blockY + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
}

function drawNextPiece() {
    nextCtx.fillStyle = '#0a0a0a';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (nextPiece) {
        const matrix = getPieceMatrix(nextPiece);
        const offsetX = (4 - matrix[0].length) / 2;
        const offsetY = (4 - matrix.length) / 2;

        for (let row = 0; row < matrix.length; row++) {
            for (let col = 0; col < matrix[row].length; col++) {
                if (matrix[row][col]) {
                    const x = (offsetX + col) * 30;
                    const y = (offsetY + row) * 30;
                    nextCtx.fillStyle = COLORS[nextPiece.type];
                    nextCtx.fillRect(x + 3, y + 3, 24, 24);

                    // Highlight
                    nextCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                    nextCtx.fillRect(x + 4, y + 4, 20, 3);

                    // Border
                    nextCtx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
                    nextCtx.lineWidth = 1;
                    nextCtx.strokeRect(x + 3, y + 3, 24, 24);
                }
            }
        }
    }
}

// ==================== Game Control Functions ==================== //

function startGame() {
    if (gameRunning) return;

    gameRunning = true;
    gamePaused = false;
    gameOverOverlay.style.display = 'none';

    initializeBoard();
    score = 0;
    lines = 0;
    level = 1;
    piecesPlaced = 0;
    startTime = Date.now();
    totalPausedTime = 0;

    currentPiece = getRandomPiece();
    nextPiece = getRandomPiece();

    updateDisplay();
    playBtn.disabled = true;
    pauseBtn.disabled = false;
    restartGameBtn.disabled = false;

    updateDropSpeed();
    timerInterval = setInterval(updateTimer, 100);
    draw();
    drawNextPiece();
}

function pauseGame() {
    if (!gameRunning) return;

    gamePaused = !gamePaused;
    if (gamePaused) {
        pauseTime = Date.now();
        pauseBtn.textContent = 'RESUME';
        clearInterval(dropInterval);
    } else {
        totalPausedTime += Date.now() - pauseTime;
        pauseBtn.textContent = 'PAUSE';
        updateDropSpeed();
    }
}

function resetGame() {
    gameRunning = false;
    gamePaused = false;
    if (dropInterval) clearInterval(dropInterval);
    if (timerInterval) clearInterval(timerInterval);

    score = 0;
    lines = 0;
    level = 1;
    piecesPlaced = 0;
    totalPausedTime = 0;
    timePlayed.textContent = '00:00';

    initializeBoard();
    currentPiece = null;
    nextPiece = null;

    gameOverOverlay.style.display = 'none';
    playBtn.disabled = false;
    pauseBtn.disabled = true;
    restartGameBtn.disabled = false;

    updateDisplay();
    gameCtx.fillStyle = '#0a0a0a';
    gameCtx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    nextCtx.fillStyle = '#0a0a0a';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
}

function endGame() {
    gameRunning = false;
    gamePaused = false;
    playGameOverSound();
    if (dropInterval) clearInterval(dropInterval);
    if (timerInterval) clearInterval(timerInterval);

    finalScoreDisplay.textContent = score;
    gameOverOverlay.style.display = 'flex';
    playBtn.disabled = false;
    pauseBtn.disabled = true;
    restartGameBtn.disabled = false;
}

// ==================== Dialog Functions ==================== //

function showConfirmDialog(message, action) {
    confirmMessage.textContent = message;
    confirmDialog.style.display = 'flex';

    const handleConfirm = () => {
        action();
        hideConfirmDialog();
    };

    const handleCancel = () => {
        hideConfirmDialog();
    };

    confirmYesBtn.onclick = handleConfirm;
    confirmNoBtn.onclick = handleCancel;
}

function hideConfirmDialog() {
    confirmDialog.style.display = 'none';
    confirmYesBtn.onclick = null;
    confirmNoBtn.onclick = null;
}

// ==================== Event Listeners ==================== //

playBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', pauseGame);
restartGameBtn.addEventListener('click', () => {
    showConfirmDialog('Are you sure you want to restart the game?', () => {
        resetGame();
        startGame();
    });
});
playAgainBtn.addEventListener('click', () => {
    resetGame();
    startGame();
});

document.addEventListener('keydown', (e) => {
    // Allow pause/resume anytime during game
    if (e.key.toLowerCase() === 'p' && gameRunning) {
        e.preventDefault();
        pauseGame();
        return;
    }

    // Other controls only work when not paused
    if (!gameRunning || gamePaused) return;

    switch (e.key) {
        case 'ArrowLeft':
            e.preventDefault();
            moveLeft();
            break;
        case 'ArrowRight':
            e.preventDefault();
            moveRight();
            break;
        case 'ArrowDown':
            e.preventDefault();
            moveDown();
            break;
        case 'ArrowUp':
            e.preventDefault();
            rotate();
            break;
        case ' ':
            e.preventDefault();
            hardDrop();
            break;
    }
});

// Initialize
resetGame();






