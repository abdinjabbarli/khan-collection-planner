import { handleAgents } from '../server/handlers';
import { realDeps } from '../server/deps';

// Served at /.netlify/functions/agents. Super-admin only; see netlify/server/handlers.ts.
export default (req: Request) => handleAgents(req, realDeps());
