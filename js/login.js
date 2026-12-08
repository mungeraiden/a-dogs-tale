const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      loginMessage.textContent = result.message;
      return;
    }

    // Save authentication token
    localStorage.setItem("token", result.token);

    // Redirect after successful login
    window.location.href = "browse.html";
  } catch (error) {
    console.error("Login error:", error);
    loginMessage.textContent = "Unable to connect to the server.";
  }
});
