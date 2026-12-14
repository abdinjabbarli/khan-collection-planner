import { handleApprove } from '../server/handlers';
import { realDeps } from '../server/deps';

// Served at /.netlify/functions/agent-approve. Super-admin only; see netlify/server/handlers.ts.
export default (req: Request) => handleApprove(req, realDeps());
