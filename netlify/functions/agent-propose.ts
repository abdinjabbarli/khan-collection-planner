import { handlePropose } from '../server/handlers';
import { realDeps } from '../server/deps';

// Served at /.netlify/functions/agent-propose. Super-admin only; see netlify/server/handlers.ts.
export default (req: Request) => handlePropose(req, realDeps());
