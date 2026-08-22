export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-serif text-5xl text-maroon">Privacy</h1>
      <p className="mt-6 text-ink-soft leading-7">
        We store accounts, orders and addresses to fulfil purchases. Payment card data never touches our servers — Razorpay
        handles card and UPI collection. Firestore security rules deny client writes to payments and admin collections.
      </p>
    </article>
  );
}
