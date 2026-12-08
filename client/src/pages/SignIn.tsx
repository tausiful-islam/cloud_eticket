import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../services/auth';
import type { User } from '../services/types';
import { ErrorState, Loading } from '../components/States';

export default function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [users, setUsers] = useState<User[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Only allow same-site relative redirects.
  const next = params.get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';

  useEffect(() => {
    api.demoUsers().then(setUsers).catch((e) => setError(e.message));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (selected === null) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(selected);
      navigate(target, { replace: true });
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="container narrow">
      <form className="card signin" onSubmit={submit}>
        <h1>Sign in</h1>
        <p className="muted">Choose a demo identity to continue.</p>
        <p className="notice">Demo only: there are no passwords or real accounts. Selecting a name simply signs you in as that seeded user.</p>

        {!users && !error && <Loading />}
        {error && <ErrorState message={error} />}
        {users && (
          <fieldset className="identity-list">
            <legend className="sr-only">Demo identities</legend>
            {users.map((u) => (
              <label key={u.id} className={`identity ${selected === u.id ? 'identity-active' : ''}`}>
                <input type="radio" name="demo-user" value={u.id} checked={selected === u.id} onChange={() => setSelected(u.id)} />
                <span className="avatar" aria-hidden="true">{u.displayName.charAt(0)}</span>
                <span>{u.displayName}</span>
              </label>
            ))}
          </fieldset>
        )}

        <button className="btn btn-primary btn-block" type="submit" disabled={selected === null || busy}>
          {busy ? 'Signing in…' : 'Continue as Demo User'}
        </button>
      </form>
    </div>
  );
}
