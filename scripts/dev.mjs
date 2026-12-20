// Runs the backend (port 3001) and the frontend (port 3000) together.
import { spawn } from "node:child_process";

const children = ["backend", "frontend"].map((dir) => spawn(`npm --prefix ${dir} run dev`, { shell: true, stdio: "inherit" }));
for (const child of children) child.on("exit", (code) => process.exit(code ?? 0));
