const API_URL = "/api";

const params = new URLSearchParams(window.location.search);

let currentMatchId = params.get("matchId");
let currentUserId = null;
let matches = [];
let lastMessagesSignature = "";

const messagesContainer = document.getElementById("messages");
const messageForm = document.getElementById("messageForm");
const messageInput = document.getElementById("messageInput");
const chatTitle = document.getElementById("chatTitle");
const conversationList = document.querySelector(".conversation-list");

const token = localStorage.getItem("token");

// Initialize chat
async function initializeChat() {
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    // Get current user
    const userResponse = await fetch(`${API_URL}/protected`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!userResponse.ok) {
      throw new Error("Authentication failed.");
    }

    const user = await userResponse.json();
    currentUserId = user.userId;

    // Get all matches
    await loadConversations();
  } catch (error) {
    messagesContainer.textContent = error.message;
  }
}

// Load all conversations
async function loadConversations() {
  const response = await fetch(`${API_URL}/matches`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Could not load conversations.");
  }

  matches = await response.json();

  conversationList.innerHTML = "<h2>Conversations</h2>";

  if (matches.length === 0) {
    conversationList.innerHTML += "<p>No matches yet!</p>";
    chatTitle.textContent = "No conversations";
    messagesContainer.textContent = "Find a match to start chatting!";
    messageInput.disabled = true;
    messageForm.querySelector("button").disabled = true;
    return;
  }

  messageInput.disabled = false;
  messageForm.querySelector("button").disabled = false;

  // Create a button for every match
  matches.forEach((match) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "conversation";
    button.textContent = `🐶 ${match.name}'s Owner`;

    button.addEventListener("click", () => {
      selectConversation(match.id);
    });

    conversationList.appendChild(button);
  });

  // Select requested conversation or first match
  const selectedMatch = matches.find(
    (match) => String(match.id) === String(currentMatchId),
  );

  selectConversation(selectedMatch ? selectedMatch.id : matches[0].id);
}

// Switch conversations without reloading
async function selectConversation(matchId) {
  currentMatchId = String(matchId);
  lastMessagesSignature = "";

  const selectedMatch = matches.find(
    (match) => String(match.id) === currentMatchId,
  );

  if (!selectedMatch) return;

  chatTitle.textContent = `${selectedMatch.name}'s Owner`;

  // Update the URL without refreshing
  history.replaceState(null, "", `chat.html?matchId=${currentMatchId}`);

  // Highlight selected conversation
  document.querySelectorAll(".conversation").forEach((button, index) => {
    button.classList.toggle(
      "active",
      String(matches[index].id) === currentMatchId,
    );
  });

  await loadMessages();
}

// Load messages for selected conversation
async function loadMessages() {
  if (!currentMatchId) return;

  const requestedMatchId = currentMatchId;

  try {
    const response = await fetch(
      `${API_URL}/matches/${requestedMatchId}/messages`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error("Could not load messages.");
    }

    const messages = await response.json();

    // Ignore responses from conversations we already switched away from
    if (requestedMatchId !== currentMatchId) return;

    const signature = JSON.stringify(messages);

    // Only redraw if something changed
    if (signature !== lastMessagesSignature) {
      lastMessagesSignature = signature;
      displayMessages(messages);
    }
  } catch (error) {
    console.error(error);
  }
}

// Display messages
function displayMessages(messages) {
  messagesContainer.innerHTML = "";

  messages.forEach((message) => {
    const messageElement = document.createElement("p");

    messageElement.classList.add(
      Number(message.sender_user_id) === Number(currentUserId)
        ? "sent"
        : "received",
    );

    messageElement.textContent = message.text;
    messagesContainer.appendChild(messageElement);
  });

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Send a message
async function sendMessage(event) {
  event.preventDefault();

  const messageText = messageInput.value.trim();

  if (!messageText || !currentMatchId) return;

  try {
    const response = await fetch(
      `${API_URL}/matches/${currentMatchId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: messageText,
        }),
      },
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Could not send message.");
    }

    messageInput.value = "";
    await loadMessages();
  } catch (error) {
    alert(error.message);
  }
}

messageForm.addEventListener("submit", sendMessage);

// Check for incoming messages every second
setInterval(() => {
  if (currentUserId !== null && currentMatchId !== null) {
    loadMessages();
  }
}, 1000);

initializeChat();
