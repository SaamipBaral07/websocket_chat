const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();


const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 9000;

const users = new Map();
const messages = [];
const MAX_MESSAGES = 100;

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const broadcastUsers = () => {
  io.emit('users:update', Array.from(users.values()));
};

io.on('connection', (socket) => {
  socket.on('user:join', (name, ack) => {
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    if (!trimmedName) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Name is required.' });
      }
      return;
    }

    const user = { id: socket.id, name: trimmedName.slice(0, 24) };
    users.set(socket.id, user);

    socket.emit('chat:history', messages);
    io.emit('system:message', {
      id: createId(),
      text: `${user.name} joined the room.`,
      ts: Date.now(),
    });
    broadcastUsers();

    if (typeof ack === 'function') {
      ack({ ok: true, user });
    }
  });

  socket.on('chat:message', (text, ack) => {
    const user = users.get(socket.id);
    const messageText = typeof text === 'string' ? text.trim() : '';

    if (!user || !messageText) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Message cannot be empty.' });
      }
      return;
    }

    const message = {
      id: createId(),
      userId: user.id,
      userName: user.name,
      text: messageText.slice(0, 500),
      ts: Date.now(),
    };

    messages.push(message);
    if (messages.length > MAX_MESSAGES) {
      messages.shift();
    }

    io.emit('chat:message', message);
    if (typeof ack === 'function') {
      ack({ ok: true });
    }
  });

  socket.on('user:typing', (isTyping) => {
    const user = users.get(socket.id);
    if (!user) {
      return;
    }

    socket.broadcast.emit('user:typing', {
      id: user.id,
      name: user.name,
      typing: Boolean(isTyping),
    });
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (!user) {
      return;
    }

    users.delete(socket.id);
    io.emit('system:message', {
      id: createId(),
      text: `${user.name} left the room.`,
      ts: Date.now(),
    });
    broadcastUsers();
    socket.broadcast.emit('user:typing', {
      id: user.id,
      name: user.name,
      typing: false,
    });
  });
});


app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
