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
    const { breed, age, location, activity } = req.query;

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

    if (activity) {
      query += `
        AND EXISTS (
        SELECT 1
        FROM dog_preferences dp
        WHERE dp.dog_id = d.dog_id
        AND dp.activity = ?
        )
    `;
      params.push(activity);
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

// Delete the logged-in user's dog profile
router.delete("/my-profile", authenticateToken, async (req, res) => {
  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Find the user's dog
    const [dogs] = await connection.execute(
      "SELECT dog_id FROM dogs WHERE user_id = ? LIMIT 1",
      [req.userId],
    );

    if (dogs.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Dog profile not found.",
      });
    }

    const dogId = dogs[0].dog_id;

    // Find matches involving this dog
    const [matches] = await connection.execute(
      "SELECT match_id FROM matches WHERE dog1_id = ? OR dog2_id = ?",
      [dogId, dogId],
    );

    const matchIds = matches.map((match) => match.match_id);

    // Delete messages belonging to those matches
    if (matchIds.length > 0) {
      const placeholders = matchIds.map(() => "?").join(",");

      await connection.execute(
        `DELETE FROM messages WHERE match_id IN (${placeholders})`,
        matchIds,
      );

      await connection.execute(
        `DELETE FROM matches WHERE match_id IN (${placeholders})`,
        matchIds,
      );
    }

    // Delete likes, passes, and preferences
    await connection.execute(
      "DELETE FROM likes WHERE liking_dog_id = ? OR liked_dog_id = ?",
      [dogId, dogId],
    );

    await connection.execute(
      "DELETE FROM passes WHERE passing_dog_id = ? OR passed_dog_id = ?",
      [dogId, dogId],
    );

    await connection.execute("DELETE FROM dog_preferences WHERE dog_id = ?", [
      dogId,
    ]);

    // Finally, delete the dog profile
    await connection.execute(
      "DELETE FROM dogs WHERE dog_id = ? AND user_id = ?",
      [dogId, req.userId],
    );

    await connection.commit();

    res.json({
      message: "Dog profile deleted successfully!",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Profile deletion error:", error);
    res.status(500).json({
      message: "Could not delete your profile.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;
