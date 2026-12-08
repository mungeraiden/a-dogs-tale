const express = require("express");
const router = express.Router();
const db = require("../config/database");
const authenticateToken = require("../middleware/auth");

// Like another dog's profile
router.post("/:dogId/like", authenticateToken, async (req, res) => {
  try {
    const dogId = Number(req.params.dogId);

    if (!Number.isInteger(dogId) || dogId <= 0) {
      return res.status(400).json({ message: "Invalid dog ID." });
    }

    // Find the logged-in user's dog
    const [myDogs] = await db.execute(
      "SELECT dog_id FROM dogs WHERE user_id = ?",
      [req.userId],
    );

    if (myDogs.length === 0) {
      return res.status(400).json({
        message: "Create your dog profile before liking other dogs.",
      });
    }

    const myDogId = myDogs[0].dog_id;

    if (myDogId === dogId) {
      return res.status(400).json({
        message: "You cannot like your own dog.",
      });
    }

    // Check that the other dog exists
    const [otherDogs] = await db.execute(
      "SELECT dog_id FROM dogs WHERE dog_id = ?",
      [dogId],
    );

    if (otherDogs.length === 0) {
      return res.status(404).json({
        message: "Dog profile not found.",
      });
    }

    // Save the like (ignore an existing like)
    await db.execute(
      `INSERT IGNORE INTO likes (liking_dog_id, liked_dog_id)
             VALUES (?, ?)`,
      [myDogId, dogId],
    );

    // Check whether the other dog already liked yours
    const [reciprocalLikes] = await db.execute(
      `SELECT like_id FROM likes
             WHERE liking_dog_id = ? AND liked_dog_id = ?`,
      [dogId, myDogId],
    );

    if (reciprocalLikes.length > 0) {
      // Store the match using the smaller dog ID first
      const dog1Id = Math.min(myDogId, dogId);
      const dog2Id = Math.max(myDogId, dogId);

      await db.execute(
        `INSERT IGNORE INTO matches (dog1_id, dog2_id)
                 VALUES (?, ?)`,
        [dog1Id, dog2Id],
      );

      return res.json({
        message: "It's a match!",
        matched: true,
      });
    }

    res.json({
      message: "Like recorded!",
      matched: false,
    });
  } catch (error) {
    console.error("Like error:", error);
    res.status(500).json({
      message: "Something went wrong while liking this dog.",
    });
  }
});

// Pass on another dog's profile
router.post("/:dogId/pass", authenticateToken, async (req, res) => {
  try {
    const dogId = Number(req.params.dogId);

    if (!Number.isInteger(dogId) || dogId <= 0) {
      return res.status(400).json({
        message: "Invalid dog ID.",
      });
    }

    // Find the logged-in user's dog
    const [myDogs] = await db.execute(
      "SELECT dog_id FROM dogs WHERE user_id = ?",
      [req.userId],
    );

    if (myDogs.length === 0) {
      return res.status(400).json({
        message: "Create your dog profile before passing other dogs.",
      });
    }

    const myDogId = myDogs[0].dog_id;

    if (myDogId === dogId) {
      return res.status(400).json({
        message: "You cannot pass your own dog.",
      });
    }

    // Save the pass in MySQL
    await db.execute(
      `INSERT IGNORE INTO passes (passing_dog_id, passed_dog_id)
             VALUES (?, ?)`,
      [myDogId, dogId],
    );

    res.json({
      message: "Pass recorded!",
    });
  } catch (error) {
    console.error("Pass error:", error);
    res.status(500).json({
      message: "Something went wrong while passing this dog.",
    });
  }
});

module.exports = router;
