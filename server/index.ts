import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
const app = createApp();

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirPath = path.dirname(currentFilePath);
const clientDirPath = path.resolve(currentDirPath, "../../client");
const clientIndexPath = path.join(clientDirPath, "index.html");

if (process.env.NODE_ENV !== "test") {
  app.use(express.static(clientDirPath));
  app.use((request, response, next) => {
    if (request.path.startsWith("/api")) {
      next();
      return;
    }

    response.sendFile(clientIndexPath, (error) => {
      if (error) {
        next();
      }
    });
  });

  app.listen(port, () => {
    console.log(`ICN Safety365+ Guard server listening on http://localhost:${port}`);
  });
}
