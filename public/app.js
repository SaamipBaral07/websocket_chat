/* global io */

const socket = io();

const connectionStatus = document.getElementById('connectionStatus');
const joinModal = document.getElementById('joinModal');
const joinForm = document.getElementById('joinForm');
const nameInput = document.getElementById('nameInput');
const joinError = document.getElementById('joinError');
const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const messageList = document.getElementById('messageList');
const userList = document.getElementById('userList');
const typingIndicator = document.getElementById('typingIndicator');

let currentUser = null;
let typingTimeout = null;
const typingUsers = new Map();

const setStatus = (text) => {
  connectionStatus.textContent = text;
};

const formatTime = (timestamp) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

const scrollToBottom = () => {
  messageList.scrollTop = messageList.scrollHeight;
};

const renderSystemMessage = (payload) => {
  const item = document.createElement('div');
  item.className = 'message message--system';
  item.textContent = payload.text;
  messageList.appendChild(item);
  scrollToBottom();
};

const renderChatMessage = (payload) => {
  const item = document.createElement('div');
  item.className = 'message';

  if (payload.userId === currentUser?.id) {
    item.classList.add('message--self');
  }

  const meta = document.createElement('div');
  meta.className = 'message__meta';

  const name = document.createElement('span');
  name.className = 'message__name';
  name.textContent = payload.userName;

  const time = document.createElement('span');
  time.textContent = formatTime(payload.ts);

  meta.append(name, time);

  const bubble = document.createElement('div');
  bubble.className = 'message__bubble';
  bubble.textContent = payload.text;

  item.append(meta, bubble);
  messageList.appendChild(item);
  scrollToBottom();
};

const renderUsers = (users) => {
  userList.innerHTML = '';
  users.forEach((user) => {
    const item = document.createElement('li');
    item.textContent = user.name;
    userList.appendChild(item);
  });
};

const updateTypingIndicator = () => {
  const names = Array.from(typingUsers.values());
  if (names.length === 0) {
    typingIndicator.textContent = '';
    return;
  }

  const label = names.length === 1 ? 'is typing' : 'are typing';
  typingIndicator.textContent = `${names.join(', ')} ${label}...`;
};

const setChatEnabled = (enabled) => {
  messageInput.disabled = !enabled;
  sendButton.disabled = !enabled;
};

socket.on('connect', () => {
  setStatus('Connected');
});

socket.on('disconnect', () => {
  setStatus('Disconnected');
  setChatEnabled(false);
});

socket.on('connect_error', () => {
  setStatus('Connection error');
});

socket.on('chat:history', (history) => {
  messageList.innerHTML = '';
  history.forEach(renderChatMessage);
  scrollToBottom();
});

socket.on('chat:message', renderChatMessage);

socket.on('system:message', renderSystemMessage);

socket.on('users:update', renderUsers);

socket.on('user:typing', (payload) => {
  if (!payload?.name) {
    return;
  }

  if (payload.typing) {
    typingUsers.set(payload.id, payload.name);
  } else {
    typingUsers.delete(payload.id);
  }

  updateTypingIndicator();
});

joinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();

  joinError.textContent = '';

  socket.emit('user:join', name, (response) => {
    if (!response?.ok) {
      joinError.textContent = response?.error || 'Unable to join.';
      return;
    }

    currentUser = response.user;
    joinModal.setAttribute('aria-hidden', 'true');
    setChatEnabled(true);
    messageInput.focus();
  });
});

chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();

  if (!text) {
    return;
  }

  socket.emit('chat:message', text, (response) => {
    if (!response?.ok) {
      renderSystemMessage({ text: response?.error || 'Message failed.' });
      return;
    }

    messageInput.value = '';
  });

  socket.emit('user:typing', false);
});

messageInput.addEventListener('input', () => {
  if (!currentUser) {
    return;
  }

  socket.emit('user:typing', true);

  if (typingTimeout) {
    clearTimeout(typingTimeout);
  }

  typingTimeout = setTimeout(() => {
    socket.emit('user:typing', false);
  }, 900);
});

messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});
