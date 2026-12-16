import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI not set");
  process.exit(1);
}

await mongoose.connect(uri, {
  dbName: process.env.MONGODB_DB_NAME ?? "bookora_db",
  serverSelectionTimeoutMS: Number(
    process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS ?? 10000,
  ),
});

const db = mongoose.connection.db;
if (!db) throw new Error("No db handle");

console.log("db:", mongoose.connection.name);

await db.admin().ping();
console.log("ping: ok");

const COLL = "phase07_probe";

try {
  const cols = await db.listCollections({}, { nameOnly: true }).toArray();
  console.log("collections:", cols.map((c) => c.name).join(", ") || "(none)");
} catch (err) {
  console.log("listCollections FAILED:", (err as Error).message);
}

try {
  await db.createCollection(COLL);
  console.log("createCollection: ok");
} catch (err) {
  const e = err as { message?: string; code?: number };
  console.log("createCollection FAILED:", e.message, "| code:", e.code);
}

try {
  const r = await db.collection(COLL).insertOne({ marker: "probe", at: new Date() });
  console.log("insert: ok", r.insertedId.toString());
} catch (err) {
  const e = err as { message?: string; code?: number };
  console.log("insert FAILED:", e.message, "| code:", e.code);
}

let txnOk = false;
const session = await mongoose.startSession();
try {
  session.startTransaction();
  await db.collection(COLL).insertOne({ marker: "txn-commit" }, { session });
  await session.commitTransaction();
  txnOk = true;
  console.log("txn commit: ok");
} catch (err) {
  const e = err as { message?: string; code?: number };
  console.log("txn commit FAILED:", e.message, "| code:", e.code);
  await session.abortTransaction().catch(() => undefined);
} finally {
  await session.endSession();
}

const session2 = await mongoose.startSession();
try {
  session2.startTransaction();
  await db.collection(COLL).insertOne({ marker: "txn-rollback" }, { session: session2 });
  throw new Error("force-rollback");
} catch {
  await session2.abortTransaction().catch(() => undefined);
} finally {
  await session2.endSession();
}
console.log("txn rollback attempted");

const found = await db
  .collection(COLL)
  .find({ marker: { $in: ["txn-commit", "txn-rollback"] } })
  .toArray();
console.log(
  "txn markers present:",
  found.map((d) => d.marker).join(", ") || "(none)",
  "| commit persisted:",
  found.some((d) => d.marker === "txn-commit"),
  "| rollback absent:",
  !found.some((d) => d.marker === "txn-rollback"),
);
void txnOk;

const deleted = await db.collection(COLL).deleteMany({});
console.log("cleanup: deleted", deleted.deletedCount, "docs");

try {
  await db.dropCollection(COLL);
  console.log("cleanup: collection dropped");
} catch (err) {
  console.log("cleanup drop note:", (err as Error).message);
}

await mongoose.disconnect();
console.log("done");
