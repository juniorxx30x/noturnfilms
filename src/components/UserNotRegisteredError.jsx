import React from 'react';
import { ShieldAlert } from 'lucide-react';

const UserNotRegisteredError = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-16">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-7">
        <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-warning/15 text-warning">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <h1 className="font-heading text-2xl font-semibold tracking-[-0.02em]">Access Restricted</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          You are not registered to use this application. Please contact the app administrator to request access.
        </p>
        <div className="mt-6 rounded-lg border border-border bg-surface p-4 text-sm text-muted-foreground">
          <p>If you believe this is an error, you can:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Verify you are logged in with the correct account</li>
            <li>Contact the app administrator for access</li>
            <li>Try logging out and back in again</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default UserNotRegisteredError;