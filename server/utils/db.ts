// Neon Database Client (server-side only)
// Always import sql explicitly in handlers: `import { sql } from '../../utils/db';`
import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);
