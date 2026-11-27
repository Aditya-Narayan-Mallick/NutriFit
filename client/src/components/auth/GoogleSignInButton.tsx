import React from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

interface GoogleSignInButtonProps {
  onSuccess: (credential: string) => void;
  onError: (errorMsg: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  disabled?: boolean;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSuccess,
  onError,
  text = 'continue_with',
  disabled = false,
}) => {
  const clientId = ((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID as string) || '';

  if (clientId) {
    return (
      <div className="w-full flex justify-center py-1">
        <GoogleOAuthProvider clientId={clientId}>
          <GoogleLogin
            onSuccess={(credentialResponse) => {
              if (credentialResponse.credential) {
                onSuccess(credentialResponse.credential);
              } else {
                onError('Google did not return a valid credential token.');
              }
            }}
            onError={() => {
              onError('Google Sign-In failed or was cancelled.');
            }}
            theme="filled_black"
            shape="rectangular"
            size="large"
            text={text}
            width="100%"
          />
        </GoogleOAuthProvider>
      </div>
    );
  }

  // Graceful fallback when Google Client ID is not configured
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        onError('Google Sign-In requires VITE_GOOGLE_CLIENT_ID to be set in client/.env');
      }}
      className="w-full flex items-center justify-center space-x-3 py-2.5 px-4 rounded-xl bg-slate-900/80 hover:bg-slate-850 border border-slate-750 text-slate-200 text-sm font-medium transition-all duration-200 shadow-sm hover:border-slate-650 cursor-pointer active:scale-[0.99] disabled:opacity-50"
      title="Google Sign-In"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>
      <span>Continue with Google</span>
    </button>
  );
};
