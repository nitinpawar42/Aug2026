export default function ForgotPage() {
  return (
    <article className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="font-serif text-4xl text-maroon">Forgot password</h1>
      <p className="mt-4 text-ink-soft">
        When Firebase Authentication is connected, password resets are sent with the Firebase email reset flow. In demo
        mode, use the published demo passwords on the login page.
      </p>
    </article>
  );
}
