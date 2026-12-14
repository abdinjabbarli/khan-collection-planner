import { handleChat } from '../server/handlers';
import { realDeps } from '../server/deps';

// Served at /.netlify/functions/agent-chat. Super-admin only; see netlify/server/handlers.ts.
export default (req: Request) => handleChat(req, realDeps());
