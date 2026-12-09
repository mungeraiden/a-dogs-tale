const API_URL = "/api";

const dogForm = document.getElementById("dogForm");
const profileOutput = document.getElementById("profileOutput");
const submitButton = dogForm.querySelector('button[type="submit"]');

let editingProfile = false;
let currentDog = null;

const token = localStorage.getItem("token");

// Redirect if the user isn't logged in
if (!token) {
  window.location.href = "login.html";
}

// Load the user's existing profile
async function loadProfile() {
  try {
    const response = await fetch(`${API_URL}/dogs/my-profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message);
    }

    currentDog = result.dog;

    if (currentDog) {
      displayProfile(currentDog);
    } else {
      profileOutput.textContent = "You haven't created a dog profile yet.";
    }
  } catch (error) {
    console.error("Profile loading error:", error);
    profileOutput.textContent = "Could not load your profile.";
  }
}

// Display the saved profile
function displayProfile(dog) {
  profileOutput.innerHTML = "";

  const card = document.createElement("div");
  card.className = "card dog-card";

  const heading = document.createElement("h2");
  heading.textContent = `🐶 ${dog.name}'s Profile`;
  card.appendChild(heading);

  const details = [
    `Breed: ${dog.breed || "Not specified"}`,
    `Age: ${dog.age ?? "Not specified"}`,
    `Gender: ${dog.gender}`,
    `Location: ${dog.location || "Not specified"}`,
    `Bio: ${dog.bio || "No bio provided"}`,
    `Activities: ${(dog.activities || []).join(", ") || "None selected"}`,
  ];

  details.forEach((detail) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = detail;
    card.appendChild(paragraph);
  });

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "Edit Profile";

  editButton.addEventListener("click", editProfile);

  card.appendChild(editButton);

  // Delete profile button
  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "Delete Profile";

  deleteButton.addEventListener("click", deleteProfile);

  card.appendChild(deleteButton);
  profileOutput.appendChild(card);
}

// Fill the form with existing profile information
function editProfile() {
  document.getElementById("name").value = currentDog.name;
  document.getElementById("breed").value = currentDog.breed || "";
  document.getElementById("age").value = currentDog.age ?? "";
  document.getElementById("gender").value = currentDog.gender;
  document.getElementById("location").value = currentDog.location || "";
  document.getElementById("bio").value = currentDog.bio || "";

  // Restore previously selected activities
  const selectedActivities = currentDog.activities || [];

  dogForm.querySelectorAll('input[name="activities"]').forEach((checkbox) => {
    checkbox.checked = selectedActivities.includes(checkbox.value);
  });

  editingProfile = true;
  submitButton.textContent = "Save Changes";

  dogForm.scrollIntoView({ behavior: "smooth" });
}

async function deleteProfile() {
  const confirmed = confirm(
    "Are you sure you want to delete your dog profile? This cannot be undone.",
  );

  if (!confirmed) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/dogs/my-profile`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Could not delete your profile.");
      return;
    }

    alert(result.message);

    currentDog = null;
    editingProfile = false;
    dogForm.reset();
    submitButton.textContent = "Create Profile";

    await loadProfile();
  } catch (error) {
    console.error("Profile deletion error:", error);
    alert("Unable to connect to the server.");
  }
}

// Submit a new profile or update the existing one
dogForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const dog = {
    name: document.getElementById("name").value.trim(),
    breed: document.getElementById("breed").value.trim(),
    age: document.getElementById("age").value || null,
    gender: document.getElementById("gender").value,
    location: document.getElementById("location").value.trim(),
    bio: document.getElementById("bio").value.trim(),
    activities: Array.from(
      dogForm.querySelectorAll('input[name="activities"]:checked'),
    ).map((checkbox) => checkbox.value),
  };

  console.log("Submitting dog profile:", dog);

  const url = editingProfile ? `${API_URL}/dogs/my-profile` : `${API_URL}/dogs`;

  const method = editingProfile ? "PUT" : "POST";

  try {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dog),
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Something went wrong.");
      return;
    }

    alert(result.message);

    editingProfile = false;
    submitButton.textContent = "Create Profile";

    dogForm.reset();
    await loadProfile();
  } catch (error) {
    console.error("Profile submission error:", error);
    alert("Unable to connect to the server.");
  }
});

// Load profile when the page opens
loadProfile();
