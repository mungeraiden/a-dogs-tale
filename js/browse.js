const API_URL = "/api";

let dogs = [];

const dogsContainer = document.getElementById("dogsContainer");
const breedFilter = document.getElementById("breedFilter");
const activityFilter = document.getElementById("activityFilter");
const sortFilter = document.getElementById("sortFilter");

function getToken() {
  return localStorage.getItem("token");
}

// Check authentication
async function checkAuthentication() {
  const token = getToken();

  if (!token) {
    window.location.href = "login.html";
    return false;
  }

  try {
    const response = await fetch(`${API_URL}/protected`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      localStorage.removeItem("token");
      window.location.href = "login.html";
      return false;
    }

    return true;
  } catch (error) {
    console.error("Authentication error:", error);
    alert("Unable to connect to the server.");
    return false;
  }
}

// Retrieve dogs from MySQL

async function loadDogs() {
  try {
    const params = new URLSearchParams();

    if (breedFilter.value !== "all") {
      params.append("breed", breedFilter.value);
    }

    if (activityFilter.value !== "all") {
      params.append("activity", activityFilter.value);
    }

    const url = `${API_URL}/dogs?${params.toString()}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Could not retrieve dogs.");
      return;
    }

    dogs = result.dogs;
    displayDogs(dogs);
  } catch (error) {
    console.error("Error loading dogs:", error);
    dogsContainer.textContent = "Unable to load dog profiles.";
  }
}

function sortDogs(dogsToSort) {
  const sorted = [...dogsToSort];

  switch (sortFilter.value) {
    case "breed":
      sorted.sort((a, b) => (a.breed || "").localeCompare(b.breed || ""));
      break;

    case "age":
      sorted.sort((a, b) => (a.age ?? Infinity) - (b.age ?? Infinity));
      break;

    case "location":
      sorted.sort((a, b) => (a.location || "").localeCompare(b.location || ""));
      break;
  }

  return sorted;
}

// Display database results
function displayDogs(dogsToDisplay) {
  dogsContainer.innerHTML = "";

  if (dogsToDisplay.length === 0) {
    dogsContainer.textContent = "No dogs found. Check back later!";
    return;
  }

  sortDogs(dogsToDisplay).forEach((dog) => {
    const card = document.createElement("div");
    card.className = "card dog-card";

    const heading = document.createElement("h2");
    heading.textContent = `🐶 ${dog.name}`;
    card.appendChild(heading);

    if (dog.photo_url) {
      const image = document.createElement("img");
      image.src = dog.photo_url;
      image.alt = dog.name;
      image.className = "dog-photo";
      card.appendChild(image);
    }

    const details = [
      `Breed: ${dog.breed || "Not specified"}`,
      `Age: ${dog.age ?? "Not specified"}`,
      `Gender: ${dog.gender}`,
      `Location: ${dog.location || "Not specified"}`,
    ];

    details.forEach((detail) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = detail;
      card.appendChild(paragraph);
    });

    if (dog.bio) {
      const bio = document.createElement("p");
      bio.textContent = dog.bio;
      card.appendChild(bio);
    }

    const likeButton = document.createElement("button");
    likeButton.textContent = "❤️ Like";
    likeButton.addEventListener("click", () => likeDog(dog.dog_id));

    const passButton = document.createElement("button");
    passButton.textContent = "❌ Pass";
    passButton.addEventListener("click", () => passDog(dog.dog_id));

    card.appendChild(likeButton);
    card.appendChild(passButton);

    dogsContainer.appendChild(card);
  });
}

// Initialize browse page
async function initializeBrowsePage() {
  const authenticated = await checkAuthentication();

  if (!authenticated) return;

  await loadDogs();
}

initializeBrowsePage();

// Filter dogs by breed
breedFilter.addEventListener("change", loadDogs);
activityFilter.addEventListener("change", loadDogs);
sortFilter.addEventListener("change", () => displayDogs(dogs));

// Like a dog
async function likeDog(id) {
  try {
    const response = await fetch(`${API_URL}/interactions/${id}/like`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message);
      return;
    }

    alert(result.message);
    removeDog(id);
  } catch (error) {
    console.error("Error liking dog:", error);
    alert("Could not connect to the server.");
  }
}

// Pass on a dog
async function passDog(id) {
  const dog = dogs.find((dog) => dog.dog_id === id);

  try {
    const response = await fetch(`${API_URL}/interactions/${id}/pass`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getToken()}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message);
      return;
    }

    alert(`You passed on ${dog?.name || "this dog"}.`);
    removeDog(id);
  } catch (error) {
    console.error("Error passing dog:", error);
    alert("Could not connect to the server.");
  }
}

// Remove dog from current display
function removeDog(id) {
  dogs = dogs.filter((dog) => dog.dog_id !== id);
  displayDogs(dogs);
}
