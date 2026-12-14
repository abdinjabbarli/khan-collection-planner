import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { PageShell } from '../pages/PageShell';
import { ROUTES } from '../routes';
import { ConsoleError, consoleApi } from './api';
import type { AgentsResponse, CommitResponse, ProposalResponse } from './api';

type Turn = { role: 'user' | 'assistant'; content: string };

function ErrorNote({ error }: { error: ConsoleError | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="field__error">
      {error.message}
      {error.missing.length > 0 && <> Not configured: {error.missing.join(', ')}.</>}
    </p>
  );
}

const asConsoleError = (e: unknown) => (e instanceof ConsoleError ? e : new ConsoleError(0, 'unknown', 'Something went wrong.'));

export function ConsolePage() {
  const auth = useAuth();
  const api = useMemo(() => consoleApi(auth.getAccessToken), [auth.getAccessToken]);
  const [info, setInfo] = useState<AgentsResponse | null>(null);
  const [loadError, setLoadError] = useState<ConsoleError | null>(null);
  const [agentId, setAgentId] = useState('');

  useEffect(() => {
    if (auth.status !== 'signedIn') return;
    let active = true;
    api.agents().then(
      (r) => {
        if (!active) return;
        setInfo(r);
        setAgentId((id) => id || (r.agents.find((a) => a.id === 'ux-designer') ?? r.agents[0])?.id || '');
      },
      (e) => active && setLoadError(asConsoleError(e)),
    );
    return () => {
      active = false;
    };
  }, [api, auth.status]);

  if (auth.status === 'loading') return <PageShell title="Agent Console"><p role="status">Checking sign-in…</p></PageShell>;
  if (auth.status !== 'signedIn')
    return (
      <PageShell title="Agent Console">
        <p>The Agent Console is for the project's super admin. <a href={ROUTES.account}>Sign in</a> first.</p>
      </PageShell>
    );
  if (loadError)
    return (
      <PageShell title="Agent Console">
        {loadError.status === 403 ? <p role="alert">This account is not a super admin. Access is checked on the server for every request.</p> : <ErrorNote error={loadError} />}
      </PageShell>
    );
  if (!info) return <PageShell title="Agent Console"><p role="status">Loading agents…</p></PageShell>;

  const agent = info.agents.find((a) => a.id === agentId);
  const s = info.status;
  return (
    <PageShell title="Agent Console">
      <p>
        Chat with the project's specialist agents and let them propose a change to one file, <code>{info.editablePath}</code> (the welcome
        text on the planner). Nothing is committed until you review the diff and approve it. Every request is checked on the server.
      </p>
      <section className="card stack" aria-labelledby="console-status">
        <h2 id="console-status">Server status</h2>
        <ul>
          <li>Sign-in and role checks: {s.auth ? 'configured' : 'unavailable'}</li>
          <li>Anthropic (chat and proposals): {s.anthropic ? 'configured' : 'unavailable'}</li>
          <li>GitHub (reading and committing the welcome file): {s.github ? 'configured' : 'unavailable'}</li>
          <li>Proposal storage (Netlify Blobs): {s.store ? 'available' : 'unavailable'}</li>
        </ul>
        {s.missing.length > 0 && <p>Missing server variables: {s.missing.join(', ')}. Those features stay unavailable; nothing is simulated.</p>}
        <p className="field__hint">“Configured” means the variable is set, not that the external service has been verified.</p>
      </section>

      <section className="card stack" aria-labelledby="console-agents">
        <h2 id="console-agents">Agents ({info.agents.length})</h2>
        <div className="field">
          <label className="field__label" htmlFor="console-agent">Talk to</label>
          <select id="console-agent" className="field__control" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
            {info.agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.firstName}: {a.role} ({a.apiModel ?? a.model})
              </option>
            ))}
          </select>
        </div>
        {agent && <p>{agent.description}</p>}
      </section>

      {agent && <ChatPanel key={`chat-${agent.id}`} agentId={agent.id} agentName={agent.firstName} api={api} maxChars={info.limits.chatMessageChars} enabled={s.anthropic && s.auth} />}
      {agent && (
        <ProposalPanel key={`prop-${agent.id}`} agentId={agent.id} agentName={agent.firstName} api={api} maxChars={info.limits.instructionChars}
          path={info.editablePath} enabled={s.anthropic && s.github && s.store && s.auth} />
      )}
    </PageShell>
  );
}

type Api = ReturnType<typeof consoleApi>;

function ChatPanel({ agentId, agentName, api, maxChars, enabled }: { agentId: string; agentName: string; api: Api; maxChars: number; enabled: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ConsoleError | null>(null);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const next = [...turns, { role: 'user' as const, content: text }].slice(-11);
    const trimmed = next[0]?.role === 'assistant' ? next.slice(1) : next;
    setTurns(trimmed);
    setDraft('');
    setBusy(true);
    setError(null);
    try {
      const r = await api.chat(agentId, trimmed);
      setTurns([...trimmed, { role: 'assistant', content: r.reply }]);
    } catch (err) {
      setError(asConsoleError(err));
      setTurns(turns);
      setDraft(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card stack" aria-labelledby="console-chat">
      <h2 id="console-chat">Chat with {agentName}</h2>
      {!enabled && <p>Chat is unavailable until the server's Anthropic configuration is set.</p>}
      <ol className="console-chat" aria-live="polite">
        {turns.map((t, i) => (
          <li key={i} className={`console-chat__turn console-chat__turn--${t.role}`}>
            <strong>{t.role === 'user' ? 'You' : agentName}:</strong> <span className="console-chat__text">{t.content}</span>
          </li>
        ))}
        {busy && <li className="console-chat__turn" role="status">{agentName} is thinking…</li>}
      </ol>
      <form className="stack" onSubmit={send}>
        <div className="field">
          <label className="field__label" htmlFor="console-message">Message</label>
          <textarea id="console-message" className="field__control" maxLength={maxChars} value={draft} onChange={(e) => setDraft(e.target.value)} disabled={!enabled} />
        </div>
        <div className="collection-detail__actions">
          <button type="submit" className="btn btn--primary" disabled={!enabled || busy || !draft.trim()}>Send</button>
          <button type="button" className="btn btn--ghost" onClick={() => setTurns([])} disabled={busy || turns.length === 0}>New chat</button>
        </div>
      </form>
      <ErrorNote error={error} />
    </section>
  );
}

function ProposalPanel(props: { agentId: string; agentName: string; api: Api; maxChars: number; path: string; enabled: boolean }) {
  const { agentId, agentName, api, maxChars, path, enabled } = props;
  const [instruction, setInstruction] = useState('');
  const [busy, setBusy] = useState<'propose' | 'approve' | null>(null);
  const [proposal, setProposal] = useState<ProposalResponse | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [commit, setCommit] = useState<CommitResponse | null>(null);
  const [error, setError] = useState<ConsoleError | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const focusResult = useCallback(() => requestAnimationFrame(() => resultRef.current?.focus()), []);

  const propose = async (e: FormEvent) => {
    e.preventDefault();
    setBusy('propose');
    setError(null);
    setProposal(null);
    setCommit(null);
    setReviewed(false);
    try {
      setProposal(await api.propose(agentId, instruction.trim()));
    } catch (err) {
      setError(asConsoleError(err));
    } finally {
      setBusy(null);
      focusResult();
    }
  };

  const approve = async () => {
    if (!proposal || !reviewed) return;
    if (!window.confirm(`Commit this change to ${proposal.path} on ${proposal.branch}? This cannot be undone from the Console.`)) return;
    setBusy('approve');
    setError(null);
    try {
      setCommit(await api.approve(proposal.proposalId, proposal.proposedHash));
      setProposal(null);
    } catch (err) {
      setError(asConsoleError(err));
      if (err instanceof ConsoleError && ['stale', 'expired', 'already_used', 'target_changed'].includes(err.code)) setProposal(null);
    } finally {
      setBusy(null);
      focusResult();
    }
  };

  return (
    <section className="card stack" aria-labelledby="console-propose">
      <h2 id="console-propose">Propose a change with {agentName}</h2>
      <p>
        Only <code>{path}</code> can be changed: a headline and a short message, plain text. Code, configuration, sign-in and agent instructions
        cannot be changed from here.
      </p>
      {!enabled && <p>Proposals are unavailable until the server's Anthropic, GitHub and storage configuration is set.</p>}
      <form className="stack" onSubmit={propose}>
        <div className="field">
          <label className="field__label" htmlFor="console-instruction">What should the welcome text say?</label>
          <textarea id="console-instruction" className="field__control" maxLength={maxChars} aria-describedby="console-instruction-hint"
            value={instruction} onChange={(e) => setInstruction(e.target.value)} disabled={!enabled} />
          <p id="console-instruction-hint" className="field__hint">Up to {maxChars} characters. Example: “Announce the winter drop.”</p>
        </div>
        <div>
          <button type="submit" className="btn btn--primary" disabled={!enabled || busy !== null || !instruction.trim()}>
            {busy === 'propose' ? 'Preparing proposal…' : 'Prepare proposal'}
          </button>
        </div>
      </form>
      <div ref={resultRef} tabIndex={-1} className="stack">
        <ErrorNote error={error} />
        {proposal && (
          <div className="stack">
            <h3>Review the proposed diff</h3>
            <p>
              File <code>{proposal.path}</code> on branch <code>{proposal.branch}</code> of <code>{proposal.repo}</code>, based on version{' '}
              <code>{proposal.originalSha.slice(0, 7)}</code>. Expires at {new Date(proposal.expiresAt).toLocaleTimeString()}.
            </p>
            <pre className="console-diff" aria-label="Proposed diff">
              {proposal.diff.map((l, i) => (
                <span key={i} className={`console-diff__line console-diff__line--${l.op === '+' ? 'add' : l.op === '-' ? 'del' : 'same'}`}>
                  {l.op === '+' ? '+ ' : l.op === '-' ? '- ' : '  '}
                  {l.text}
                  {'\n'}
                </span>
              ))}
            </pre>
            <label className="console-check">
              <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} /> I have reviewed this diff and want to commit it.
            </label>
            <div className="collection-detail__actions">
              <button type="button" className="btn btn--primary" onClick={approve} disabled={!reviewed || busy !== null}>
                {busy === 'approve' ? 'Committing…' : 'Approve and commit'}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setProposal(null)} disabled={busy !== null}>Discard</button>
            </div>
          </div>
        )}
        {commit && (
          <p role="status">
            {commit.commitSha ? <>Committed <code>{commit.commitSha.slice(0, 7)}</code> to {commit.branch}.</> : <>The change was committed to {commit.branch} (confirmed by re-reading the file).</>}{' '}
            {commit.commitUrl.startsWith('https://github.com/') && <a href={commit.commitUrl} target="_blank" rel="noopener noreferrer">View the commit on GitHub</a>} The live site updates
            after Netlify finishes the next deploy.
          </p>
        )}
      </div>
    </section>
  );
}
