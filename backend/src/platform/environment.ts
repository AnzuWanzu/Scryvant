import { config } from "dotenv";
import { join } from "path";

export function loadEnvironment(
  processEnv: NodeJS.ProcessEnv = process.env,
  directory = process.cwd(),
) {
  return config({
    path: [join(directory, ".env.local"), join(directory, ".env")],
    processEnv,
    quiet: true,
  });
}
