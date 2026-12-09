import { useState } from 'react';

function App() {
  const [mode, setMode] = useState('login');
  const [notice, setNotice] = useState('');
  const isCreatingAccount = mode === 'signup';

  function switchMode(nextMode) {
    setMode(nextMode);
    setNotice('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    setNotice('This is a demo form. Authentication is not connected yet.');
  }

  return (
    <main className="auth-page">
      <section className="auth-layout" aria-label="DemoApp account access">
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
                />
              </label>

              <button className="submit-button" type="submit">
                {isCreatingAccount ? 'Create account' : 'Sign in'}
                <span aria-hidden="true">→</span>
              </button>
              <p className="form-notice" role="status" aria-live="polite">{notice}</p>
            </form>

            <div className="form-switch">
              <span>{isCreatingAccount ? 'Already have an account?' : 'New to DemoApp?'}</span>
              <button
                type="button"
                onClick={() => switchMode(isCreatingAccount ? 'login' : 'signup')}
              >
                {isCreatingAccount ? 'Sign in' : 'Create an account'}
              </button>
            </div>
            <p className="security-note"><span aria-hidden="true">✳</span> Your next big idea is waiting.</p>
          </div>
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
