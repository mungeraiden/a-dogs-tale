const express = require("express");
const router = express.Router();
const db = require("../config/database");
const authenticateToken = require("../middleware/auth");

// Check whether the logged-in user belongs to a match
async function verifyMatch(matchId, userId) {
  const [rows] = await db.execute(
    `SELECT m.match_id
         FROM matches m
         JOIN dogs d1 ON m.dog1_id = d1.dog_id
         JOIN dogs d2 ON m.dog2_id = d2.dog_id
         WHERE m.match_id = ?
         AND (d1.user_id = ? OR d2.user_id = ?)`,
    [matchId, userId, userId],
  );

  return rows.length > 0;
}

// Retrieve all matches belonging to the logged-in user
router.get("/", authenticateToken, async (req, res) => {
  try {
    const [matches] = await db.execute(
      `SELECT
                m.match_id AS id,
                other.dog_id AS dogId,
                other.name,
                other.breed,
                other.age,
                other.photo_url
             FROM matches m
             JOIN dogs d1 ON m.dog1_id = d1.dog_id
             JOIN dogs d2 ON m.dog2_id = d2.dog_id
             JOIN dogs other ON other.dog_id =
                CASE
                    WHEN d1.user_id = ? THEN d2.dog_id
                    ELSE d1.dog_id
                END
             WHERE d1.user_id = ? OR d2.user_id = ?
             ORDER BY m.matched_at DESC`,
      [req.userId, req.userId, req.userId],
    );

    for (const match of matches) {
      const [messages] = await db.execute(
        `SELECT message_id, sender_user_id,
                        message_text AS text, sent_at AS sentAt
                 FROM messages
                 WHERE match_id = ?
                 ORDER BY sent_at ASC`,
        [match.id],
      );

      match.messages = messages;
    }

    res.json(matches);
  } catch (error) {
    console.error("Match retrieval error:", error);
    res.status(500).json({
      message: "Could not retrieve matches.",
    });
  }
});

// Retrieve messages from a conversation
router.get("/:matchId/messages", authenticateToken, async (req, res) => {
  try {
    const matchId = Number(req.params.matchId);

    if (!Number.isInteger(matchId) || matchId <= 0) {
      return res.status(400).json({
        message: "Invalid match ID.",
      });
    }

    const authorized = await verifyMatch(matchId, req.userId);

    if (!authorized) {
      return res.status(404).json({
        message: "Match not found.",
      });
    }

    const [messages] = await db.execute(
      `SELECT message_id, sender_user_id,
                    message_text AS text, sent_at AS sentAt
             FROM messages
             WHERE match_id = ?
             ORDER BY sent_at ASC`,
      [matchId],
    );

    res.json(messages);
  } catch (error) {
    console.error("Message retrieval error:", error);
    res.status(500).json({
      message: "Could not retrieve messages.",
    });
  }
});

// Send a message
router.post("/:matchId/messages", authenticateToken, async (req, res) => {
  try {
    const matchId = Number(req.params.matchId);
    const messageText = req.body.message;

    if (!Number.isInteger(matchId) || matchId <= 0) {
      return res.status(400).json({
        message: "Invalid match ID.",
      });
    }

    if (typeof messageText !== "string" || !messageText.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty.",
      });
    }

    const authorized = await verifyMatch(matchId, req.userId);

    if (!authorized) {
      return res.status(404).json({
        message: "Match not found.",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO messages (match_id, sender_user_id, message_text)
             VALUES (?, ?, ?)`,
      [matchId, req.userId, messageText.trim()],
    );

    res.status(201).json({
      message: "Message sent!",
      messageId: result.insertId,
    });
  } catch (error) {
    console.error("Message sending error:", error);
    res.status(500).json({
      message: "Could not send message.",
    });
  }
});

module.exports = router;
