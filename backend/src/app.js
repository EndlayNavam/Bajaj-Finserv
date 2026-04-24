import cors from "cors";
import express from "express";
import bfhlRoute from "./routes/bfhlRoute.js";

export const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: true,
      methods: ["GET", "POST", "OPTIONS"]
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      status: "ok",
      service: "bfhl-backend",
      endpoints: {
        health: "/health",
        render_cron: "/health/render-cron",
        bfhl: "POST /bfhl"
      }
    });
  });

  app.get(["/health", "/health/render-cron"], (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(200).json({
      status: "ok",
      service: "bfhl-backend"
    });
  });

  app.use("/bfhl", bfhlRoute);

  app.use((err, _req, res, _next) => {
    const message =
      err instanceof Error && err.message ? err.message : "Unexpected server error.";
    const statusCode =
      typeof err?.statusCode === "number" && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : typeof err?.status === "number" && err.status >= 400 && err.status < 600
        ? err.status
        : 500;

    res.status(statusCode).json({
      error: message
    });
  });

  return app;
};

