const express = require("express");
const db = require("../config/database");
const authenticateToken = require("../middleware/auth");

const router = express.Router();

// Create a new dog profile
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { name, breed, age, gender, location, bio, photo_url } = req.body;

    if (!name || !gender) {
      return res.status(400).json({
        message: "Dog name and gender are required.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO dogs
            (user_id, name, breed, age, gender, location, bio, photo_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.userId,
        name,
        breed || null,
        age ?? null,
        gender,
        location || null,
        bio || null,
        photo_url || null,
      ],
    );

    res.status(201).json({
      message: "Dog profile created successfully!",
      dog: {
        dog_id: result.insertId,
        user_id: req.userId,
        name,
        breed,
        age,
        gender,
        location,
        bio,
        photo_url,
      },
    });
  } catch (error) {
    console.error("Dog creation error:", error);

    res.status(500).json({
      message: "Something went wrong while creating the dog profile.",
    });
  }
});

// Get all dog profiles with optional filters
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { breed, age, location } = req.query;

    let query = `
        SELECT d.dog_id, d.user_id, d.name, d.breed, d.age,
            d.gender, d.location, d.bio, d.photo_url, d.created_at
        FROM dogs d
        WHERE d.user_id != ?
        AND NOT EXISTS (
            SELECT 1
            FROM passes p
            JOIN dogs myDog ON myDog.dog_id = p.passing_dog_id
            WHERE myDog.user_id = ?
            AND p.passed_dog_id = d.dog_id
        )
    `;

    const params = [req.userId, req.userId];

    if (breed) {
      query += " AND breed LIKE ?";
      params.push(`%${breed}%`);
    }

    if (location) {
      query += " AND location LIKE ?";
      params.push(`%${location}%`);
    }

    if (age !== undefined) {
      const parsedAge = Number(age);

      if (!Number.isInteger(parsedAge) || parsedAge < 0) {
        return res.status(400).json({
          message: "Age must be a valid non-negative number.",
        });
      }

      query += " AND age = ?";
      params.push(parsedAge);
    }

    query += " ORDER BY created_at DESC";

    const [dogs] = await db.execute(query, params);

    res.json({
      message: "Dog profiles retrieved successfully!",
      dogs,
    });
  } catch (error) {
    console.error("Dog retrieval error:", error);

    res.status(500).json({
      message: "Something went wrong while retrieving dog profiles.",
    });
  }
});

// Get the logged-in user's dog profile
router.get("/my-profile", authenticateToken, async (req, res) => {
  try {
    const [dogs] = await db.execute("SELECT * FROM dogs WHERE user_id = ?", [
      req.userId,
    ]);

    res.json({ dog: dogs[0] || null });
  } catch (error) {
    console.error("Profile retrieval error:", error);
    res.status(500).json({ message: "Could not retrieve your profile." });
  }
});

// Get a specific dog profile
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const [dogs] = await db.execute(
      `SELECT dog_id, user_id, name, breed, age,
                    gender, location, bio, photo_url, created_at
             FROM dogs
             WHERE dog_id = ?`,
      [req.params.id],
    );

    if (dogs.length === 0) {
      return res.status(404).json({
        message: "Dog profile not found.",
      });
    }

    res.json({
      message: "Dog profile retrieved successfully!",
      dog: dogs[0],
    });
  } catch (error) {
    console.error("Dog retrieval error:", error);

    res.status(500).json({
      message: "Something went wrong while retrieving the dog profile.",
    });
  }
});

// Update the logged-in user's dog profile
router.put("/my-profile", authenticateToken, async (req, res) => {
  try {
    const { name, breed, age, gender, location, bio, photo_url } = req.body;

    if (!name || !gender) {
      return res.status(400).json({
        message: "Dog name and gender are required.",
      });
    }

    const [result] = await db.execute(
      `UPDATE dogs
             SET name = ?, breed = ?, age = ?, gender = ?,
                 location = ?, bio = ?, photo_url = ?
             WHERE user_id = ?`,
      [
        name,
        breed || null,
        age ?? null,
        gender,
        location || null,
        bio || null,
        photo_url || null,
        req.userId,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Dog profile not found.",
      });
    }

    res.json({ message: "Dog profile updated successfully!" });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({
      message: "Could not update your profile.",
    });
  }
});

module.exports = router;
