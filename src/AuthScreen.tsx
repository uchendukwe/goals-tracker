import React, { useState } from 'react';
import { api } from './api';

const inputClass = 'w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent';

const Field = ({ id, label, ...input }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <input id={id} className={inputClass} required {...input} />
  </div>
);

/** Sign in or create an account. Calls onSignedIn with the token and user. */
const AuthScreen = ({ onSignedIn, notice }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const bind = (name) => ({
    id: name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value })
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { email, password } = form;
      onSignedIn(await (isRegistering ? api.register(form) : api.login({ email, password })));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow max-w-md w-full p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">2026 Goal Tracker</h1>
        <p className="text-gray-600 mb-6">{isRegistering ? 'Create your account' : 'Sign in to see your goals'}</p>

        {notice && !error && <p className="mb-4 text-sm text-blue-800 bg-blue-50 rounded-lg p-3">{notice}</p>}
        {error && <p role="alert" className="mb-4 text-sm text-red-700 bg-red-50 rounded-lg p-3">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegistering && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="First name" autoComplete="given-name" maxLength={100} {...bind('firstName')} />
              <Field label="Last name" autoComplete="family-name" maxLength={100} {...bind('lastName')} />
            </div>
          )}
          <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
          <Field
            label={isRegistering ? 'Password (at least 8 characters)' : 'Password'}
            type="password"
            autoComplete={isRegistering ? 'new-password' : 'current-password'}
            minLength={isRegistering ? 8 : undefined}
            {...bind('password')}
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            {saving ? 'Please wait...' : isRegistering ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
          className="mt-4 text-sm text-blue-600 hover:underline"
        >
          {isRegistering ? 'I already have an account' : 'Create an account'}
        </button>
      </div>
    </div>
  );
};

export default AuthScreen;
