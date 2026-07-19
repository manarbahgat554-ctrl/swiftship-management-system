import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import usersRouter from "./routes/users.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/users", usersRouter);

app.listen(process.env.PORT, () => {
    console.log("Server Running");
});