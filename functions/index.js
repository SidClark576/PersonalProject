const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { initializeApp } = require("firebase-admin/app");

initializeApp();
const db = getFirestore();

/**
 * Trigger: When a stock movement is created.
 * Updates the product's currentStock and isLowStock fields.
 * Creates a notification if the product goes below its threshold.
 */
exports.onStockMovementCreate = onDocumentCreated(
  "stockMovements/{movementId}",
  async (event) => {
    const movement = event.data.data();
    const { productId, type, quantity, storeId } = movement;

    if (!productId || !quantity) return;

    const productRef = db.collection("products").doc(productId);
    const productSnap = await productRef.get();

    if (!productSnap.exists) return;

    const product = productSnap.data();
    const delta = type === "stock-in" ? quantity : -quantity;
    const newStock = Math.max(0, (product.currentStock || 0) + delta);
    const isLowStock = newStock <= (product.lowStockThreshold || 10);
    const wasLowStock = product.isLowStock || false;

    await productRef.update({
      currentStock: newStock,
      isLowStock,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Create notification if stock just dropped below threshold
    if (isLowStock && !wasLowStock) {
      // Find the store owner
      const membersSnap = await db
        .collection("storeMembers")
        .where("storeId", "==", storeId)
        .where("role", "==", "owner")
        .get();

      for (const memberDoc of membersSnap.docs) {
        const member = memberDoc.data();
        await db.collection("notifications").add({
          userId: member.userId,
          storeId,
          type: "low-stock",
          message: `⚠️ "${product.name}" is low on stock (${newStock} remaining, threshold: ${product.lowStockThreshold || 10})`,
          read: false,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    }
  }
);

/**
 * Scheduled: Daily insights generation.
 * Analyzes stock movements and generates insights:
 * - Low-stock trend detection (products trending toward stock-out)
 * - Unusual stock-in anomaly detection (z-score based)
 */
exports.generateInsights = onSchedule("every day 06:00", async () => {
  const storesSnap = await db.collection("stores").get();

  for (const storeDoc of storesSnap.docs) {
    const storeId = storeDoc.id;

    // Get products and recent movements (last 14 days)
    const productsSnap = await db
      .collection("products")
      .where("storeId", "==", storeId)
      .get();

    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

    const movementsSnap = await db
      .collection("stockMovements")
      .where("storeId", "==", storeId)
      .where("createdAt", ">=", twoWeeksAgo)
      .get();

    const movements = movementsSnap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));

    // Clear old insights for this store
    const oldInsights = await db
      .collection("insights")
      .where("storeId", "==", storeId)
      .get();
    const batch = db.batch();
    oldInsights.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();

    for (const productDoc of productsSnap.docs) {
      const product = productDoc.data();
      const productMovements = movements.filter(
        (m) => m.productId === productDoc.id
      );

      // --- Low-stock trend detection ---
      const stockOutMovements = productMovements.filter(
        (m) => m.type === "stock-out"
      );
      if (stockOutMovements.length >= 3) {
        const totalOut = stockOutMovements.reduce(
          (s, m) => s + (m.quantity || 0),
          0
        );
        const avgDailyOut = totalOut / 14;
        if (avgDailyOut > 0) {
          const daysUntilStockout = Math.floor(
            (product.currentStock || 0) / avgDailyOut
          );
          if (daysUntilStockout <= 7 && daysUntilStockout > 0) {
            await db.collection("insights").add({
              storeId,
              productId: productDoc.id,
              type: "low-stock-trend",
              title: `${product.name} may run out in ${daysUntilStockout} day${daysUntilStockout !== 1 ? "s" : ""}`,
              description: `Based on the last 14 days of activity, "${product.name}" is being used at ~${avgDailyOut.toFixed(1)} units/day with ${product.currentStock} units remaining.`,
              createdAt: FieldValue.serverTimestamp(),
            });
          }
        }
      }

      // --- Unusual stock-in detection (z-score) ---
      const stockInMovements = productMovements.filter(
        (m) => m.type === "stock-in"
      );
      if (stockInMovements.length >= 3) {
        const quantities = stockInMovements.map((m) => m.quantity || 0);
        const mean =
          quantities.reduce((s, q) => s + q, 0) / quantities.length;
        const stdDev = Math.sqrt(
          quantities.reduce((s, q) => s + Math.pow(q - mean, 2), 0) /
            quantities.length
        );

        if (stdDev > 0) {
          for (const m of stockInMovements) {
            const zScore = (m.quantity - mean) / stdDev;
            if (zScore > 2) {
              await db.collection("insights").add({
                storeId,
                productId: productDoc.id,
                type: "anomaly",
                title: `Unusual stock-in for ${product.name}`,
                description: `A stock-in of ${m.quantity} units is significantly above the average of ${mean.toFixed(0)} units. This may indicate a bulk order or data entry error.`,
                createdAt: FieldValue.serverTimestamp(),
              });
              break; // One anomaly per product per run
            }
          }
        }
      }
    }
  }
});
