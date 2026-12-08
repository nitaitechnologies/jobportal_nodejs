/**
 * Copy the Jobdeddy MongoDB database to a new cluster (for example production).
 *
 * Dump the database in .env (writes storage/backups/mongo-dump-*):
 *   npm run migrate:mongo -- dump
 *
 * Restore the newest dump into a URI you paste:
 *   npm run migrate:mongo -- restore
 *
 * Dump and restore in one step. Blank source keeps MONGODB_URI from .env:
 *   npm run migrate:mongo
 *
 * Non-interactive:
 *   npm run migrate:mongo -- copy --dest "mongodb+srv://..."
 *   npm run migrate:mongo -- restore --dest "mongodb+srv://..." --drop
 *
 * The destination is left untouched when it already has documents, unless you
 * pass --drop or type DROP at the prompt. Passwords are never written to the
 * backup manifest.
 */
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import dotenv from 'dotenv';
import { EJSON } from 'bson';
import { MongoClient, type Collection, type Db, type Document, type IndexDescription } from 'mongodb';

dotenv.config();

const BACKUP_ROOT = path.resolve(process.cwd(), 'storage', 'backups');
const BATCH = 500;

type Command = 'dump' | 'restore' | 'copy';

interface CollectionManifest {
  name: string;
  type: string;
  count: number;
  file?: string;
  options?: Record<string, unknown>;
  indexes: Document[];
}

interface Manifest {
  createdAt: string;
  source: string;
  database: string;
  collections: CollectionManifest[];
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function redact(uri: string): string {
  return uri.replace(/\/\/([^:/@]+):([^@]+)@/, '//$1:***@');
}

function databaseName(uri: string): string {
  const withoutScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
  const slash = withoutScheme.indexOf('/');
  if (slash === -1) return 'jobdeddy';
  const pathPart = withoutScheme.slice(slash + 1).split('?')[0]?.split('/')[0] ?? '';
  const name = decodeURIComponent(pathPart);
  return name || 'jobdeddy';
}

function flag(name: string): boolean {
  return process.argv.includes(name);
}

function option(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  const value = process.argv[index + 1];
  if (!value || value.startsWith('--')) return undefined;
  return value;
}

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function assertUri(uri: string, label: string): string {
  const trimmed = uri.trim();
  if (!/^mongodb(\+srv)?:\/\//.test(trimmed)) {
    throw new Error(`${label} must start with mongodb:// or mongodb+srv://`);
  }
  return trimmed;
}

async function connect(uri: string, label: string): Promise<MongoClient> {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });
  try {
    await client.connect();
    await client.db(databaseName(uri)).command({ ping: 1 });
    console.log(`Connected to ${label}: ${redact(uri)} (db ${databaseName(uri)})`);
    return client;
  } catch (error) {
    await client.close().catch(() => undefined);
    throw error;
  }
}

function indexSpecs(indexes: Document[]): IndexDescription[] {
  const fields = [
    'key',
    'name',
    'unique',
    'sparse',
    'expireAfterSeconds',
    'partialFilterExpression',
    'collation',
    'weights',
    'default_language',
    'language_override',
    'textIndexVersion',
    '2dsphereIndexVersion',
    'wildcardProjection',
    'hidden',
  ] as const;

  return indexes
    .filter((index) => index.name !== '_id_')
    .map((index) => {
      const spec: Record<string, unknown> = {};
      for (const field of fields) {
        if (index[field] !== undefined) spec[field] = index[field];
      }
      return spec as unknown as IndexDescription;
    });
}

async function dumpDatabase(sourceUri: string): Promise<string> {
  const client = await connect(sourceUri, 'source');
  const dbName = databaseName(sourceUri);
  const dir = path.join(BACKUP_ROOT, `mongo-dump-${stamp()}`);
  const dataDir = path.join(dir, 'collections');
  await fs.promises.mkdir(dataDir, { recursive: true });

  try {
    const db = client.db(dbName);
    const listed = await db.listCollections({}, { nameOnly: false }).toArray();
    const collections: CollectionManifest[] = [];

    for (const info of listed) {
      const name = info.name;
      if (name.startsWith('system.')) continue;
      const type = info.type ?? 'collection';
      const entry: CollectionManifest = {
        name,
        type,
        count: 0,
        options: (info.options as Record<string, unknown> | undefined) ?? {},
        indexes: [],
      };

      if (type === 'view') {
        collections.push(entry);
        console.log(`${name}: view (definition only)`);
        continue;
      }

      const collection = db.collection(name);
      entry.indexes = await collection.indexes();
      entry.count = await collection.estimatedDocumentCount();
      const fileName = `${name}.ndjson`;
      entry.file = `collections/${fileName}`;
      await writeCollection(collection, path.join(dataDir, fileName));
      collections.push(entry);
      console.log(`${name}: ${entry.count} documents`);
    }

    const manifest: Manifest = {
      createdAt: new Date().toISOString(),
      source: redact(sourceUri),
      database: dbName,
      collections,
    };
    await fs.promises.writeFile(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    await fs.promises.writeFile(path.join(BACKUP_ROOT, 'LATEST_MONGO_DUMP.txt'), dir, 'utf8');
    console.log(`Backup written to ${dir}`);
    return dir;
  } finally {
    await client.close();
  }
}

async function writeCollection(collection: Collection, filePath: string): Promise<void> {
  const stream = fs.createWriteStream(filePath, { encoding: 'utf8' });
  const cursor = collection.find({}, { batchSize: BATCH });
  try {
    for await (const doc of cursor) {
      if (!stream.write(`${EJSON.stringify(doc)}\n`)) {
        await new Promise<void>((resolve) => stream.once('drain', () => resolve()));
      }
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      stream.end(() => resolve());
      stream.on('error', reject);
    });
  }
}

function latestDump(): string {
  const fromFlag = option('--from');
  if (fromFlag) return path.resolve(fromFlag);
  const pointer = path.join(BACKUP_ROOT, 'LATEST_MONGO_DUMP.txt');
  if (!fs.existsSync(pointer)) {
    throw new Error('No backup found. Run: npm run migrate:mongo -- dump');
  }
  const dir = fs.readFileSync(pointer, 'utf8').trim();
  if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
    throw new Error(`Latest backup is missing a manifest: ${dir}`);
  }
  return dir;
}

async function loadManifest(dir: string): Promise<Manifest> {
  const raw = await fs.promises.readFile(path.join(dir, 'manifest.json'), 'utf8');
  return JSON.parse(raw) as Manifest;
}

async function destinationHasData(db: Db, names: string[]): Promise<string[]> {
  const occupied: string[] = [];
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((item) => item.name));
  for (const name of names) {
    if (!existing.has(name)) continue;
    const count = await db.collection(name).estimatedDocumentCount();
    if (count > 0) occupied.push(`${name} (${count})`);
  }
  return occupied;
}

async function restoreDatabase(destUri: string, dir: string, drop: boolean): Promise<void> {
  const manifest = await loadManifest(dir);
  const client = await connect(destUri, 'destination');
  const db = client.db(databaseName(destUri));
  const dataCollections = manifest.collections.filter((item) => item.type !== 'view');

  try {
    const occupied = await destinationHasData(
      db,
      dataCollections.map((item) => item.name),
    );
    if (occupied.length && !drop) {
      throw new Error(
        `Destination already has data: ${occupied.join(', ')}. Re-run with --drop to replace those collections.`,
      );
    }

    for (const item of dataCollections) {
      if (drop) {
        await db.collection(item.name).drop().catch((error: { codeName?: string }) => {
          if (error.codeName !== 'NamespaceNotFound') throw error;
        });
      }
      const exists = (await db.listCollections({ name: item.name }).toArray()).length > 0;
      if (!exists) {
        const options = item.options ?? {};
        const createOptions: Document = {};
        if (options.capped === true) {
          createOptions.capped = true;
          createOptions.size = options.size;
          if (options.max !== undefined) createOptions.max = options.max;
        }
        await db.createCollection(item.name, createOptions);
      }
      const specs = indexSpecs(item.indexes);
      if (specs.length) await db.collection(item.name).createIndexes(specs);
      const inserted = item.file ? await insertNdjson(db.collection(item.name), path.join(dir, item.file)) : 0;
      console.log(`${item.name}: restored ${inserted} documents`);
    }

    for (const view of manifest.collections.filter((item) => item.type === 'view')) {
      const options = view.options ?? {};
      const viewOn = options.viewOn;
      const pipeline = options.pipeline;
      if (typeof viewOn !== 'string' || !Array.isArray(pipeline)) {
        console.log(`${view.name}: skipped view (missing definition)`);
        continue;
      }
      const exists = (await db.listCollections({ name: view.name }).toArray()).length > 0;
      if (exists && drop) await db.collection(view.name).drop();
      if (!exists || drop) {
        await db.createCollection(view.name, { viewOn, pipeline });
        console.log(`${view.name}: restored view`);
      }
    }

    console.log(`Restore finished into ${redact(destUri)} (db ${databaseName(destUri)})`);
    console.log('Update MONGODB_URI in .env when you want the API to use this database.');
  } finally {
    await client.close();
  }
}

async function insertNdjson(collection: Collection, filePath: string): Promise<number> {
  if (!fs.existsSync(filePath)) return 0;
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });
  let batch: Document[] = [];
  let inserted = 0;
  const flush = async () => {
    if (!batch.length) return;
    await collection.insertMany(batch, { ordered: true });
    inserted += batch.length;
    batch = [];
  };
  for await (const line of rl) {
    if (!line.trim()) continue;
    batch.push(EJSON.parse(line) as Document);
    if (batch.length >= BATCH) await flush();
  }
  await flush();
  return inserted;
}

async function resolveUris(command: Command): Promise<{ source?: string; dest?: string }> {
  const sourceFlag = option('--source') ?? process.env.SOURCE_MONGODB_URI;
  const destFlag = option('--dest') ?? option('--to') ?? process.env.DEST_MONGODB_URI;
  let source = sourceFlag;
  let dest = destFlag;

  if (command !== 'restore' && !source) {
    if (process.stdin.isTTY) {
      const typed = await ask('Source URI (press Enter to use MONGODB_URI from .env): ');
      source = typed || process.env.MONGODB_URI;
    } else {
      source = process.env.MONGODB_URI;
    }
  }
  if (command !== 'dump' && !dest) {
    if (!process.stdin.isTTY) {
      throw new Error('Pass the production URI with --dest "mongodb+srv://..."');
    }
    dest = await ask('Destination URI: ');
  }

  if (command !== 'restore') {
    if (!source) throw new Error('MONGODB_URI is missing from .env and no --source was given.');
    source = assertUri(source, 'Source URI');
  }
  if (command !== 'dump') {
    if (!dest) throw new Error('Destination URI is required.');
    dest = assertUri(dest, 'Destination URI');
  }
  if (source && dest && source === dest) {
    throw new Error('Source and destination URIs are the same.');
  }
  return { source, dest };
}

async function confirmCopy(source: string | undefined, dest: string, drop: boolean): Promise<boolean> {
  console.log('');
  if (source) console.log(`Source:      ${redact(source)}  db=${databaseName(source)}`);
  console.log(`Destination: ${redact(dest)}  db=${databaseName(dest)}`);
  if (drop) console.log('Existing destination collections will be dropped before import.');
  if (!process.stdin.isTTY || flag('--yes')) return true;
  const answer = await ask('Type YES to continue: ');
  return answer === 'YES';
}

async function main(): Promise<void> {
  const head = process.argv[2];
  const command: Command = head === 'dump' || head === 'restore' || head === 'copy' ? head : 'copy';
  const { source, dest } = await resolveUris(command);

  if (command === 'dump') {
    if (!source) throw new Error('Source URI is required.');
    await dumpDatabase(source);
    return;
  }

  if (!dest) throw new Error('Destination URI is required.');
  let drop = flag('--drop');
  if (!(await confirmCopy(source, dest, drop))) {
    console.log('Cancelled.');
    return;
  }

  const dir = command === 'restore' ? latestDump() : await dumpDatabase(source!);
  if (!drop && process.stdin.isTTY && !flag('--yes')) {
    const client = await connect(dest, 'destination');
    try {
      const manifest = await loadManifest(dir);
      const occupied = await destinationHasData(
        client.db(databaseName(dest)),
        manifest.collections.filter((item) => item.type !== 'view').map((item) => item.name),
      );
      if (occupied.length) {
        console.log(`Destination already has data: ${occupied.join(', ')}`);
        const answer = await ask('Type DROP to replace those collections, or anything else to cancel: ');
        if (answer !== 'DROP') {
          console.log('Cancelled. Backup was still saved.');
          return;
        }
        drop = true;
      }
    } finally {
      await client.close();
    }
  }

  await restoreDatabase(dest, dir, drop);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
