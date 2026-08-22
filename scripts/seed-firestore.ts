/**
 * Seed Firestore with catalog data. Requires Admin credentials.
 *   npm run seed
 */
async function main() {
  const { getAdminDb, isFirebaseAdminConfigured } = await import("../src/lib/firebase/admin");
  const seed = await import("../src/lib/data/seed");
  if (!isFirebaseAdminConfigured()) {
    throw new Error("Firebase Admin env vars are missing");
  }
  const db = getAdminDb()!;
  const batchWrite = async (col: string, docs: { id: string }[]) => {
    for (const doc of docs) {
      await db.collection(col).doc(doc.id).set(doc);
    }
  };
  await batchWrite("products", seed.seedProducts);
  await batchWrite("categories", seed.seedCategories);
  await batchWrite("banners", seed.seedBanners);
  await batchWrite("coupons", seed.seedCoupons);
  await batchWrite("reviews", seed.seedReviews);
  await batchWrite("users", seed.seedUsers);
  await db.collection("settings").doc("default").set(seed.defaultSettings);
  console.log("Seed complete");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
