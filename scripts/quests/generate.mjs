import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = new URL('../../', import.meta.url);
const destination = new URL('docs/quests/QUEST-LIBRARY.md', root);
const server = await createServer({
  root: fileURLToPath(root),
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
try {
  const { questRoutes } = await server.ssrLoadModule('/scripts/quests/routes.ts');
  const { renderQuestLibrary } = await server.ssrLoadModule('/scripts/quests/library.ts');
  const document = renderQuestLibrary();
  for (const route of questRoutes) {
    for (const source of route.sources) {
      if (!source.startsWith('src/') || !existsSync(new URL(source, root))) {
        throw new Error(`Quest library source ${source} is missing for ${route.id}.`);
      }
    }
  }

  if (process.argv.includes('--check')) {
    if (!existsSync(destination) || readFileSync(destination, 'utf8') !== document) {
      throw new Error('The quest library is stale. Run npm run quest:library.');
    }
  } else {
    writeFileSync(destination, document);
  }
} finally {
  await server.close();
}
