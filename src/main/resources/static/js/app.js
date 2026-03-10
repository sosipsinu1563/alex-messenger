let stompClient = null;
let username = null;

function connect() {
    const name = document.getElementById('nameInput').value.trim();
    if (!name) return;

    username = name;

    const socket = new SockJS('/ws');
    stompClient = Stomp.over(socket);
    stompClient.debug = null; // silence console logs

    stompClient.connect({}, onConnected, onError);
}

function onConnected() {
    stompClient.subscribe('/topic/public', onMessageReceived);

    const joinMsg = {
        sender: username,
        type: 'JOIN',
        time: getCurrentTime()
    };
    stompClient.send('/app/chat.addUser', {}, JSON.stringify(joinMsg));

    // Switch screens
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('app-screen').classList.add('active');

    document.getElementById('messageInput').focus();
}

function onError(error) {
    console.error('WebSocket error:', error);
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const content = input.value.trim();
    if (!content || !stompClient) return;

    const msg = {
        sender: username,
        content: content,
        type: 'CHAT',
        time: getCurrentTime(),
        messageId: generateId()
    };

    stompClient.send('/app/chat.sendMessage', {}, JSON.stringify(msg));
    input.value = '';
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

function onMessageReceived(payload) {
    const message = JSON.parse(payload.body);
    const area = document.getElementById('message-area');

    if (message.type === 'JOIN') {
        const div = document.createElement('div');
        div.className = 'message system';
        div.innerHTML = `<div class="message-content">${escapeHtml(message.sender)} joined the chat</div>`;
        area.appendChild(div);
    } else if (message.type === 'LEAVE') {
        const div = document.createElement('div');
        div.className = 'message system';
        div.innerHTML = `<div class="message-content">${escapeHtml(message.sender)} left the chat</div>`;
        area.appendChild(div);
    } else if (message.type === 'CHAT') {
        const isSelf = message.sender === username;
        const div = document.createElement('div');
        div.className = `message ${isSelf ? 'self' : 'other'}`;
        div.innerHTML = `
            <div class="message-header">
                <span class="message-sender">${escapeHtml(message.sender)}</span>
                <span class="message-time">${message.time || ''}</span>
            </div>
            <div class="message-content">${escapeHtml(message.content)}</div>
        `;
        area.appendChild(div);
    }

    area.scrollTop = area.scrollHeight;
}

function switchTab(tab) {
    // Update buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Update panels
    document.querySelectorAll('.main-panel').forEach(p => p.classList.remove('active'));
    if (tab === 'chat') {
        document.getElementById('chat-panel').classList.add('active');
    } else {
        document.getElementById('devdiary-panel').classList.add('active');
    }
}

function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Enter key on login
document.getElementById('nameInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') connect();
});
