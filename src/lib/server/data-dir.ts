import "server-only";
import { tmpdir } from "node:os";
import path from "node:path";

// Where the store (store.json) and admin uploads are saved until the database
// and object storage arrive.
// - Locally and on an ordinary server: .data in the project (git-ignored).
// - Serverless hosts (Vercel, Netlify, AWS Lambda): the app folder is
//   read-only there and only the temp folder can be written. That copy starts
//   from the seed on every new server instance and isn't shared between
//   instances, so admin changes and uploads don't last on those hosts.
const serverless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const DATA_DIR = serverless ? path.join(tmpdir(), "an-data") : path.join(process.cwd(), ".data");
