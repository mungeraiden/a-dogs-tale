const nav = document.getElementById("siteNav");
const isLoggedIn = !!localStorage.getItem("token");

const currentPage = window.location.pathname.split("/").pop() || "index.html";

const loggedInLinks = [
  { name: "Home", url: "index.html" },
  { name: "Browse Dogs", url: "browse.html" },
  { name: "My Profile", url: "profile.html" },
  { name: "My Matches", url: "matches.html" },
  { name: "Messages", url: "chat.html" },
];

const loggedOutLinks = [
  { name: "Home", url: "index.html" },
  { name: "Login", url: "login.html" },
  { name: "Create Account", url: "register.html" },
];

function logout() {
  localStorage.removeItem("token");
  window.location.href = "login.html";
}

function buildNavigation() {
  const links = isLoggedIn ? loggedInLinks : loggedOutLinks;

  nav.innerHTML = "";

  links.forEach((link) => {
    const anchor = document.createElement("a");
    anchor.href = link.url;
    anchor.textContent = link.name;

    if (currentPage === link.url) {
      anchor.classList.add("active");
      anchor.setAttribute("aria-current", "page");
    }

    nav.appendChild(anchor);
  });

  if (isLoggedIn) {
    const logoutLink = document.createElement("a");
    logoutLink.href = "#";
    logoutLink.textContent = "Logout";

    logoutLink.addEventListener("click", (event) => {
      event.preventDefault();
      logout();
    });

    nav.appendChild(logoutLink);
  }
}

buildNavigation();
