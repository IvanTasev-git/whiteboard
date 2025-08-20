const path = require('path');

const express = require('express');
const app = express();
const http = require('http').Server(app);
const io = require('socket.io')(http);

let rooms = {};

// init
app.use(express.static(path.join(__dirname, "/public")));

app.get('/', function(req, res) {
    res.sendFile('index.html');
});

// functions
function getTime() {
    return String(new Date().getUTCHours()).padStart(2, '0') + ':' + String(new Date().getUTCMinutes()).padStart(2, '0');
}
    
function emitMessage(room, str) {
    if(!rooms[room]) { return; }
    rooms[room].messages.push(str);
    io.to(room).emit('sendMessage', str);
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

// events
io.on('connection', (socket) => {
    socket.on('joinRoom', (data) => {
        if(!rooms[data.room]) {
            rooms[data.room] = {
                users: {},
                messages: [],
                strokes: [],
                background: 'white'
            }
        }

        if(rooms[data.room].users) {
            for(let [k, v] of Object.entries(rooms[data.room])) {
                for(let [id, info] of Object.entries(v)) {
                    if(data.username === info.user) {
                        socket.emit('joinRoom', 'userExists');
                        return;
                    }
                }
            }
        }

        rooms[data.room].users[socket.id] = { user: data.username, strokes: [], redo: [], host: true }
        socket.join(data.room);
        socket.emit('joinRoom', 'success');

        socket.emit('loadMessages', rooms[data.room].messages);
        socket.emit('loadCanvas', { strokes: rooms[data.room].strokes, background: rooms[data.room].background });
        emitMessage(data.room, getTime() + ` [SERVER]: User '${data.username}' connected!`)
    });

    // socket.emit('loadStrokes', globalStrokes);

    socket.on('sendMessage', data => {
        if(!rooms[data.room]) { return; }
        if(data.str) { emitMessage(data.room, getTime() + ` [${rooms[data.room].users[socket.id].user}]: ${data.str}`); }
    });

    socket.on('changeBgColor', data => {
        if(!rooms[data.room]) { return; }
        rooms[data.room].background = data.color;
        io.to(data.room).emit('changeBgColor', data.color);
    });

    socket.on('draw', data => {
        if(!rooms[data.room]) { return; }
        rooms[data.room].strokes.push(data.stroke);
        io.to(data.room).emit('draw', data.stroke);
    });

    socket.on('clearBoard', room => {
        if(!rooms[room]) { return; }
        rooms[room].strokes = [];
        io.to(room).emit('clearBoard');
    });

    /*
    socket.on('saveStroke', data => {
        if(!rooms[data.room]) { return; }
        rooms[data.room].users[socket.id].strokes.push(data.currentStroke);
    })
    */

    /*
    socket.on('undoStroke', data => {
        if(!rooms[data.room]) { return; }
        if(rooms[data.room].users[socket.id].strokes.length === 0) { return; }

        let redo = [];
        rooms[data.room].users[socket.id].strokes.pop().forEach(stroke => {
            rooms[data.room].strokes = rooms[data.room].strokes.filter(s => !matchStroke(s, stroke));
        });
        
        io.to(data.room).emit('loadCanvas', rooms[data.room].strokes)
    });
    */

    socket.on('disconnecting', () => {
        const room = Array.from(socket.rooms)[1];
        if(!rooms[room]) { return; }

        const user = rooms[room].users[socket.id].user;
        delete rooms[room].users[socket.id];
        emitMessage(room, getTime() + ` [SERVER]: User '${user}' disconnected!`)
    });
});

const PORT = 3000

http.listen(PORT, () => {
    console.log('Listening on localhost:' + PORT)
})