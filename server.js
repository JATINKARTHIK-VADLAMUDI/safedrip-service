const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ---------------- USERS ----------------
const users = {
  doctor1: { pass: "doc123", role: "doctor" },
  nurse1: { pass: "1234", role: "nurse" },
  nurse2: { pass: "2222", role: "nurse" }
};

// ---------------- DYNAMIC BED ASSIGNMENTS ----------------
let assignments = {
  nurse1: ["BED_01"],
  nurse2: ["BED_02"]
};

// ---------------- RELAY STATE ----------------
let relayState = {};
let sessions = {};

// ---------------- HOME PAGE FIX ----------------
app.get("/", (req, res) => {
  res.send("🏥 SafeDrip ICU Server Running Successfully");
});

// ---------------- LOGIN ----------------
app.post("/login", (req, res) => {
  const { user, pass } = req.body;

  if (users[user] && users[user].pass === pass) {
    sessions[user] = true;

    return res.json({
      success: true,
      user,
      role: users[user].role,
      beds: assignments[user] || []
    });
  }

  res.json({ success: false });
});

// ---------------- DOCTOR ASSIGN BEDS ----------------
app.post("/assign", (req, res) => {
  const { doctor, nurse, beds } = req.body;

  if (!users[doctor] || users[doctor].role !== "doctor") {
    return res.json({ error: "Only doctor can assign beds" });
  }

  if (!users[nurse]) {
    return res.json({ error: "Invalid nurse" });
  }

  assignments[nurse] = beds;

  console.log(`DOCTOR ASSIGNED: ${nurse} → ${beds.join(", ")}`);

  res.json({ ok: true, assignments });
});

// ---------------- PERMISSION CHECK ----------------
function canControl(user, bed) {
  if (users[user]?.role === "doctor") return true;
  return (assignments[user] || []).includes(bed);
}

// ---------------- RELAY CONTROL ----------------
app.post("/relay", (req, res) => {
  const { user, bed, state } = req.body;

  if (!sessions[user]) {
    return res.json({ error: "Not logged in" });
  }

  if (!canControl(user, bed)) {
    return res.json({ error: "No permission for this bed" });
  }

  relayState[bed] = state;

  console.log(`${user} → ${bed} → ${state}`);

  res.json({ ok: true });
});

// ---------------- RECEIVER POLLING ----------------
app.get("/relay", (req, res) => {
  const bed = req.query.bed;

  res.json({
    state: relayState[bed] || "AUTO"
  });
});

// ---------------- START ----------------
app.listen(3000, () => {
  console.log("🏥 ICU SYSTEM RUNNING ON PORT 3000");
});