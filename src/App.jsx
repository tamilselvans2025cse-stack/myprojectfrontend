import { useEffect, useState } from 'react';
import {
  authenticatedRequest,
  AUTH_SESSION_EXPIRED_EVENT,
} from './api.js';
import { getSupabaseConfigError, supabase } from './supabase.js';

function TodoList({ user, onSignOut }) {
  const [tasks, setTasks] = useState([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [pendingTaskIds, setPendingTaskIds] = useState(() => new Set());
  const [taskError, setTaskError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const completedCount = tasks.filter((task) => task.completed).length;

  useEffect(() => {
    let isMounted = true;

    async function loadTasks() {
      setIsLoadingTasks(true);
      setTaskError('');
      setLoadFailed(false);
      try {
        const result = await authenticatedRequest('/api/tasks');
        if (!Array.isArray(result)) {
          throw new Error('The backend returned an invalid todo list.');
        }
        if (isMounted) setTasks(result);
      } catch (error) {
        if (isMounted) {
          setTaskError(error.message);
          setLoadFailed(true);
        }
      } finally {
        if (isMounted) setIsLoadingTasks(false);
      }
    }

    loadTasks();
    return () => {
      isMounted = false;
    };
  }, [loadAttempt]);

  async function handleCreateTask(event) {
    event.preventDefault();
    if (isCreatingTask) return;

    const form = event.currentTarget;
    const title = new FormData(form).get('title').trim();
    if (!title) return;

    setIsCreatingTask(true);
    setTaskError('');
    try {
      const task = await authenticatedRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title }),
      });
      setTasks((currentTasks) => [task, ...currentTasks]);
      form.reset();
    } catch (error) {
      setTaskError(error.message);
    } finally {
      setIsCreatingTask(false);
    }
  }

  async function toggleTask(task) {
    setPendingTaskIds((currentIds) => new Set(currentIds).add(task.id));
    setTaskError('');
    try {
      const updatedTask = await authenticatedRequest(`/api/tasks/${encodeURIComponent(task.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ completed: !task.completed }),
      });
      setTasks((currentTasks) => currentTasks.map((item) => (
        item.id === task.id ? updatedTask : item
      )));
    } catch (error) {
      setTaskError(error.message);
    } finally {
      setPendingTaskIds((currentIds) => {
        const nextIds = new Set(currentIds);
        nextIds.delete(task.id);
        return nextIds;
      });
    }
  }

  async function deleteTask(task) {
    setPendingTaskIds((currentIds) => new Set(currentIds).add(task.id));
    setTaskError('');
    try {
      await authenticatedRequest(`/api/tasks/${encodeURIComponent(task.id)}`, {
        method: 'DELETE',
      });
      setTasks((currentTasks) => currentTasks.filter((item) => item.id !== task.id));
    } catch (error) {
      setTaskError(error.message);
    } finally {
      setPendingTaskIds((currentIds) => {
        const nextIds = new Set(currentIds);
        nextIds.delete(task.id);
        return nextIds;
      });
    }
  }

  return (
    <div className="form-wrap todo-panel">
      <div className="todo-header">
        <div>
          <span className="form-eyebrow">YOUR SPACE</span>
          <h2 id="form-title">My todos</h2>
          <p>
            {user.user_metadata?.full_name
              ? `Welcome back, ${user.user_metadata.full_name}.`
              : 'A little progress goes a long way.'}
          </p>
        </div>
        <button className="sign-out-link" type="button" onClick={onSignOut}>Sign out</button>
      </div>

      <div className="todo-progress" aria-live="polite">
        <span>{completedCount} of {tasks.length} completed</span>
        <span className="todo-progress-track" aria-hidden="true">
          <span style={{ width: tasks.length ? `${(completedCount / tasks.length) * 100}%` : '0%' }} />
        </span>
      </div>

      <form className="todo-create-form" onSubmit={handleCreateTask}>
        <label className="visually-hidden" htmlFor="new-todo">New todo</label>
        <input
          id="new-todo"
          name="title"
          type="text"
          placeholder="What needs to get done?"
          maxLength={200}
          required
          disabled={isCreatingTask}
        />
        <button type="submit" disabled={isCreatingTask} aria-busy={isCreatingTask}>
          {isCreatingTask ? 'Adding…' : 'Add todo'}
        </button>
      </form>

      {taskError && (
        <div className="todo-error" role="alert">
          <span>{taskError}</span>
          {loadFailed && (
            <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
              Retry
            </button>
          )}
        </div>
      )}

      {isLoadingTasks ? (
        <p className="todo-empty" role="status">Loading your todos…</p>
      ) : loadFailed ? (
        <p className="todo-empty">Your todos couldn&apos;t be loaded.</p>
      ) : tasks.length ? (
        <ul className="todo-list">
          {tasks.map((task) => {
            const isPending = pendingTaskIds.has(task.id);
            return (
              <li className={`todo-item${task.completed ? ' todo-item--completed' : ''}`} key={task.id}>
                <label className="todo-task">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    disabled={isPending}
                    onChange={() => toggleTask(task)}
                    aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                  />
                  <span>{task.title}</span>
                </label>
                <button
                  className="todo-delete"
                  type="button"
                  disabled={isPending}
                  onClick={() => deleteTask(task)}
                  aria-label={`Delete ${task.title}`}
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="todo-empty">
          <span aria-hidden="true">✦</span>
          <p>No todos yet. Add one above to get started.</p>
        </div>
      )}

      <p className="todo-account">{user.email}</p>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState('login');
  const [notice, setNotice] = useState(null);
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const isCreatingAccount = mode === 'signup';

  useEffect(() => {
    if (!supabase) {
      setNotice({ type: 'error', message: getSupabaseConfigError() });
      setIsCheckingSession(false);
      return undefined;
    }

    let isMounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;
      if (error) setNotice({ type: 'error', message: error.message });
      setSession(data.session);
      setIsCheckingSession(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsCheckingSession(false);
      if (nextSession) {
        window.history.replaceState({}, '', '/dashboard');
      } else if (window.location.pathname === '/dashboard') {
        window.history.replaceState({}, '', '/');
      }
    });

    function handleExpiredSession() {
      setSession(null);
      setMode('login');
      setNotice({ type: 'error', message: 'Your session expired. Please sign in again.' });
    }
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleExpiredSession);
    return () => {
      isMounted = false;
      subscription.unsubscribe();
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleExpiredSession);
    };
  }, []);

  function switchMode(nextMode) {
    setMode(nextMode);
    setNotice(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) return;

    const formData = new FormData(event.currentTarget);
    const credentials = {
      email: formData.get('email').trim(),
      password: formData.get('password'),
    };

    setIsLoading(true);
    setNotice(null);
    try {
      if (!supabase) throw new Error(getSupabaseConfigError());
      if (isCreatingAccount) {
        const { data, error } = await supabase.auth.signUp({
          ...credentials,
          options: { data: { full_name: formData.get('name').trim() } },
        });
        if (error) throw error;
        if (data.session) {
          setSession(data.session);
          window.history.replaceState({}, '', '/dashboard');
        } else {
          setMode('login');
          setNotice({
            type: 'success',
            message: 'Account created. Check your email to confirm your address, then sign in.',
          });
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword(credentials);
        if (error) throw error;
        setSession(data.session);
        window.history.replaceState({}, '', '/dashboard');
      }
    } catch (error) {
      setNotice({ type: 'error', message: error.message });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setNotice({ type: 'error', message: error.message });
    else {
      setMode('login');
      setNotice({ type: 'success', message: 'You have signed out.' });
    }
  }

  return (
    <main className="auth-page">
      <section
        className={`auth-layout${session && !isCheckingSession ? ' auth-layout--todos' : ''}`}
        aria-label="DemoApp account access"
      >
        <aside className="welcome-panel">
          <a className="brand" href="/" aria-label="DemoApp home">
            <span className="brand-mark" aria-hidden="true">d</span>
            <span>DemoApp</span>
          </a>
          <div className="welcome-copy">
            <span className="welcome-eyebrow"><span /> YOUR NEXT CHAPTER STARTS HERE</span>
            <h1>A little space<br />for big <span>ideas.</span></h1>
            <p>Pick up where inspiration finds you. Your next great thing is just around the corner.</p>
          </div>
          <div className="artwork" aria-hidden="true">
            <div className="art-sun" />
            <div className="art-star star-one">✦</div>
            <div className="art-star star-two">✧</div>
            <div className="art-star star-three">✳</div>
            <div className="art-hill art-hill-back" />
            <div className="art-hill art-hill-front" />
            <div className="art-note"><span>✦</span> Make room for what&apos;s next</div>
          </div>
          <span className="panel-caption">A fresh start, full of possibilities.</span>
        </aside>

        <section className="form-panel" aria-labelledby="form-title">
          {isCheckingSession ? (
            <div className="form-wrap session-loading" role="status">Checking your session…</div>
          ) : session ? (
            <TodoList user={session.user} onSignOut={handleSignOut} />
          ) : (
            <div className="form-wrap">
              <div className="mobile-brand">
                <span className="brand-mark" aria-hidden="true">d</span>
                <span>DemoApp</span>
              </div>
              <div className="form-heading">
                <span className="form-eyebrow">{isCreatingAccount ? 'GET STARTED' : 'WELCOME BACK'}</span>
                <h2 id="form-title">{isCreatingAccount ? 'Create your account' : 'Sign in to DemoApp'}</h2>
                <p>{isCreatingAccount ? 'A great place to start something new.' : 'Good to see you again. Let’s get you in.'}</p>
              </div>

              <form className="auth-form" onSubmit={handleSubmit} key={mode}>
                {isCreatingAccount && (
                  <label className="field">
                    <span>Your name</span>
                    <input
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="e.g. Alex Morgan"
                      required
                      disabled={isLoading}
                    />
                  </label>
                )}
                <label className="field">
                  <span>Email address</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    disabled={isLoading}
                  />
                </label>
                <label className="field">
                  <span>Password</span>
                  <input
                    type="password"
                    name="password"
                    autoComplete={isCreatingAccount ? 'new-password' : 'current-password'}
                    placeholder={isCreatingAccount ? 'At least 8 characters' : 'Enter your password'}
                    minLength={isCreatingAccount ? 8 : undefined}
                    required
                    disabled={isLoading}
                  />
                </label>

                <button className="submit-button" type="submit" disabled={isLoading} aria-busy={isLoading}>
                  {isLoading
                    ? (isCreatingAccount ? 'Creating account…' : 'Signing in…')
                    : (isCreatingAccount ? 'Create account' : 'Sign in')}
                  <span aria-hidden="true">{isLoading ? '…' : '→'}</span>
                </button>
                <p className={`form-notice${notice ? ` form-notice--${notice.type}` : ''}`} role="status" aria-live="polite">
                  {notice?.message}
                </p>
              </form>

              <div className="form-switch">
                <span>{isCreatingAccount ? 'Already have an account?' : 'New to DemoApp?'}</span>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => switchMode(isCreatingAccount ? 'login' : 'signup')}
                >
                  {isCreatingAccount ? 'Sign in' : 'Create an account'}
                </button>
              </div>
              <p className="security-note"><span aria-hidden="true">✳</span> Your next big idea is waiting.</p>
            </div>
          )}
        </section>
      </section>
      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} DemoApp</span>
        <span>Made with a little optimism <span aria-hidden="true">♥</span></span>
      </footer>
    </main>
  );
}

export default App;
