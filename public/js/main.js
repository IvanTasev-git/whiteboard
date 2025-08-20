// socket setup
const socket = io();

// object setup
const usernameInput = document.getElementById('username');
const roomSelect = document.getElementById('room');
const enterBtn = document.getElementById('enterBtn');
const clearBtn = document.getElementById('clearBtn');
const leaveBtn = document.getElementById('leaveBtn');
const bgColorSelect = document.getElementById('bgColor');
const lineColorSelect = document.getElementById('lineColor');
const lineWidthInput = document.getElementById('lineWidth');
const chatHistory = document.getElementById('history');
const chatInput = document.getElementById('chatMessage');

// bgColorSelect.disabled = true;
// clearBtn.disabled = true;

let username = '';
let room = '';

enterBtn.addEventListener('click', () => {
    username = usernameInput.value.trim();
    room = roomSelect.value;

    if(username && room) { socket.emit('joinRoom', { username, room }); }
});

socket.on('joinRoom', data => {
    if(data === 'userExists') {
        document.getElementById('userExists').innerHTML = 'User already exists!';
    } else if(data === 'success') {
        document.getElementById('join').style.display = 'none';
    }
});

socket.on('loadMessages', messages => {
    messages.forEach(msg => { chatHistory.innerHTML += `<p>${msg}</p>`; });
});

socket.on('loadCanvas', ({ strokes, background }) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(stroke => { drawStroke(stroke); });
    bgColorSelect.value = background;
    canvas.style.backgroundColor = background;
});

// host settings
bgColorSelect.addEventListener('change', () => {
    const color = bgColorSelect.value;
    socket.emit('changeBgColor', { color, room });
});

clearBtn.addEventListener('click', () => { socket.emit('clearBoard', room); })

socket.on('changeBgColor', color => {
    bgColorSelect.value = color;
    canvas.style.backgroundColor = color;
})

socket.on('clearBoard', () => { ctx.clearRect(0, 0, canvas.width, canvas.height); });

// client settings
lineColorSelect.addEventListener('change', () => { drawColor = lineColorSelect.value; document.getElementsByClassName('square')[0].style.background = drawColor; });
lineWidthInput.addEventListener('change', () => { lineWidth = parseInt(lineWidthInput.value, 10); })

leaveBtn.addEventListener('click', () => { location.reload(); });

socket.on('sendMessage', msg => { chatHistory.innerHTML += `<p>${msg}</p>`; });
socket.on('updateBgColor', color => { canvas.style.backgroundColor = color; });
socket.on('draw', stroke => { drawStroke(stroke); });

// canvas setup
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let isDrawing = false;
let drawColor = 'black';
let lineWidth = 2;

let lastX, lastY;

canvas.addEventListener('mousedown', start, false);
canvas.addEventListener('mousemove', draw, false);
canvas.addEventListener('mouseup', stop, false);
canvas.addEventListener('mouseleave', stop, false);

// window.addEventListener('resize', redrawCanvas);
resizeCanvas();

// functions
function drawStroke(stroke) {
    ctx.beginPath();
    ctx.moveTo(stroke.startX, stroke.startY);
    ctx.lineTo(stroke.endX, stroke.endY);
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.closePath();
    ctx.stroke();
}

function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

// let currentStroke = [];
function start(e) {
    isDrawing = true;

    const pos = getMousePos(e);
    lastX = pos.x;
    lastY = pos.y;
    
    // currentStroke = [];
    e.preventDefault();
}

function draw(e) {
    if (!isDrawing) { return; }

    const pos = getMousePos(e);

    const stroke = {
        startX: lastX,
        startY: lastY,
        endX: pos.x,
        endY: pos.y,
        color: drawColor,
        lineWidth: lineWidth
    };

    // currentStroke.push(stroke);
    socket.emit('draw', { room, stroke });

    lastX = pos.x;
    lastY = pos.y;

    e.preventDefault();
}

function stop(e) {
    if (!isDrawing) { return; }
    isDrawing = false;

    // socket.emit('saveStroke', { room, currentStroke });
    // currentStroke = [];
    e.preventDefault();
}

function resizeCanvas() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
}

function matchStroke(a, b) {
    return (
        a.startX === b.startX &&
        a.startY === b.startY &&
        a.endX === b.endX &&
        a.endY === b.endY &&
        a.color === b.color &&
        a.lineWidth === b.lineWidth
    );
}

function chat(e) {
    if(event.key === 'Enter') {
        const str = e.value;
        socket.emit('sendMessage', { room, str });
        chatInput.value = "";
    }
}

window.addEventListener('keydown', e => {
    if(e.ctrlKey && e.key === 'z') { socket.emit('undoStroke', { room }); }
    if(e.ctrlKey && e.key === 'y') { socket.emit('redoStroke', { room }); }
});

// undo/redo test
/*
function undoLastStroke() {
    if(myStrokes.length === 0) { return; }

    let redo = [];
    myStrokes.pop().forEach(stroke => {
        allStrokes = allStrokes.filter(s => !matchStroke(s, stroke))
        socket.emit('undoStroke', stroke);
        redo.push(stroke);
    });

    redrawCanvas();
    redoStrokes.push(redo);
}

function redoLastStroke() {
    if(redoStrokes.length === 0) { return; }

    let undo = [];
    redoStrokes.pop().forEach(stroke => {
        undo.push(stroke);
        socket.emit('draw', stroke);
    });

    myStrokes.push(undo);
}

function redrawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for(let stroke of allStrokes) {
        drawStroke(stroke);
    }
}

window.addEventListener('keydown', e => {
    if(e.ctrlKey && e.key === 'z') { undoLastStroke(); }
    if(e.ctrlKey && e.key === 'y') { redoLastStroke(); }
});
*/