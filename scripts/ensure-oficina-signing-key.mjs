/**
 * Create a local ES256 signing key when supabase/signing_keys.json is absent.
 * The Supabase CLI refuses to generate a key until that file already exists.
 * The file stays gitignored: it is a throwaway local demo key, not a production secret.
 */
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

const path = "supabase/signing_keys.json";
if (existsSync(path)) process.exit(0);

const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const jwk = privateKey.export({ format: "jwk" });
const key = {
  kty: "EC",
  kid: randomUUID(),
  use: "sig",
  key_ops: ["sign", "verify"],
  alg: "ES256",
  ext: true,
  d: jwk.d,
  crv: "P-256",
  x: jwk.x,
  y: jwk.y,
};
writeFileSync(path, `${JSON.stringify([key], null, 2)}\n`);
