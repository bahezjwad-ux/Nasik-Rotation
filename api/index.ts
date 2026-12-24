import express from "express";
import routes from "../artifacts/api-server/src/routes/index";

const app = express();
app.use(express.json());
app.use("/api", routes);

export default app;