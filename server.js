const http = require("http");
const express = require("express");
const cors = require("cors");
const restRoutes = require("./rest");
const setupWebSocket = require("./ws");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/", restRoutes);

const server = http.createServer(app);
setupWebSocket(server);

const PORT = 8000;
server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});