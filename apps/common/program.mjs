import { spawn } from "node:child_process";

export const TERMINAL = { paths: [["m7 11 2-2-2-2M11 13h4M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "#9FB0BD"]], line: true }; // Lucide (ISC)

// Runs a shell script and returns how to write to it; null ends it.
export function start(script, heard, ended) {
  const program = spawn("/bin/sh", ["-c", script], { stdio: ["pipe", "pipe", "ignore"], detached: true }); // or it is killed with the terminal, for all who use it
  program.stdout.setEncoding("utf8").on("data", heard);
  program.stdin.on("error", () => {}); // it is gone; "exit" tells
  program.on("error", ended).on("exit", ended);
  return (text) => (text === null ? program.stdin.end() : program.stdin.write(text));
}

// The name of the terminal this runs in, as macOS has it.
export function terminal() {
  const { TERM_PROGRAM: name = "", __CFBundleIdentifier: bundle = "" } = process.env;
  const own = name && name !== "tmux" ? name.replace(/\.app$/, "") : bundle.split(".").pop();
  return { Apple_Terminal: "Terminal", vscode: "Code", VSCode: "Code" }[own] || own || "Terminal";
}
