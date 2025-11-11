const express = require("express");

const cors = require("cors");



const app = express();

app.use(cors());

app.use(express.json());



// In-memory data (MVP). Sonra DB'ye taşırsın.

let users = {};        // { username: { password, id } }

let sessions = {};     // { sessionId: { userId, eggState, mediumCount, lowCount, active } }



let userIdCounter = 1;

let sessionIdCounter = 1;



// Root endpoint for testing

app.get("/", (req, res) => {

  res.json({ 

    message: "EggDrive API is running!",

    version: "1.0.0",

    endpoints: {

      "POST /auth/register": "Register a new user",

      "POST /auth/login": "Login and get token",

      "POST /drive/start": "Start a driving session",

      "POST /drive/event": "Send driving event",

      "POST /drive/finish": "Finish driving session"

    }

  });

});



// Basit auth (MVP, production için geliştir)

app.post("/auth/register", (req, res) => {

  const { username, password } = req.body;

  if (!username || !password) return res.status(400).json({ error: "username/password required" });

  if (users[username]) return res.status(400).json({ error: "user exists" });



  const id = userIdCounter++;

  users[username] = { id, password };

  return res.json({ ok: true });

});



app.post("/auth/login", (req, res) => {

  const { username, password } = req.body;

  const user = users[username];

  if (!user || user.password !== password) {

    return res.status(401).json({ error: "invalid credentials" });

  }

  // MVP: token = username. Gerçekte JWT vs. kullan.

  return res.json({ token: username, userId: user.id });

});



// Yeni sürüş oturumu başlat

app.post("/drive/start", (req, res) => {

  const { token } = req.body;

  if (!token || !users[token]) return res.status(401).json({ error: "invalid token" });



  const sessionId = sessionIdCounter++;

  sessions[sessionId] = {

    userId: users[token].id,

    eggState: "perfect",

    mediumCount: 0,

    lowCount: 0,

    active: true,

  };



  return res.json({ sessionId, eggState: "perfect" });

});



// Event gönder (frontend severity hesaplayıp gönderiyor: "very" | "medium" | "low")

app.post("/drive/event", (req, res) => {

  const { token, sessionId, severity } = req.body;

  if (!token || !users[token]) return res.status(401).json({ error: "invalid token" });



  const session = sessions[sessionId];

  if (!session || !session.active) {

    return res.status(400).json({ error: "invalid or inactive session" });

  }



  // Zaten kırılmışsa no-op, sadece state dön

  if (session.eggState === "broken") {

    return res.json({

      eggState: session.eggState,

      mediumCount: session.mediumCount,

      lowCount: session.lowCount,

    });

  }



  // Kurallar:

  // very: direkt kır

  // medium: 2 tane olursa kır; 1 tane olursa çatlat

  // low: 3 tane olursa kır; 1-2 tane olursa çatlat



  if (severity === "very") {

    session.eggState = "broken";

    session.mediumCount = 0;

    session.lowCount = 0;

  } else if (severity === "medium") {

    session.mediumCount += 1;

    if (session.mediumCount >= 2) {

      session.eggState = "broken";

    } else {

      if (session.eggState === "perfect") {

        session.eggState = "cracked";

      }

    }

  } else if (severity === "low") {

    session.lowCount += 1;

    if (session.lowCount >= 3) {

      session.eggState = "broken";

    } else {

      if (session.eggState === "perfect") {

        session.eggState = "cracked";

      }

    }

  }



  return res.json({

    eggState: session.eggState,

    mediumCount: session.mediumCount,

    lowCount: session.lowCount,

  });

});



// Sürüşü bitir

app.post("/drive/finish", (req, res) => {

  const { token, sessionId } = req.body;

  if (!token || !users[token]) return res.status(401).json({ error: "invalid token" });



  const session = sessions[sessionId];

  if (!session) return res.status(400).json({ error: "invalid session" });



  session.active = false;

  return res.json({ eggState: session.eggState });

});



const PORT = 4000;

app.listen(PORT, () => {

  console.log("EggDrive backend running on port", PORT);

});
