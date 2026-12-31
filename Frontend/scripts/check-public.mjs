import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Fail deployment if a raw source file, credential file or private export slips into dist.
for (const name of readdirSync('dist', { recursive: true })) {
  const path = name.replaceAll('\\', '/');
  if (/(^|\/)(private-exports|player|src|\.git|\.env[^/]*)(\/|$)|\.(map|jsx|tsx?|zip|pem|key|sql)$/i.test(path))
    throw new Error('Private file in public build: ' + path);
  if (/\.(js|css)$/.test(path) && /[#@]\s*sourceMappingURL=/.test(readFileSync(join('dist',name),'utf8')))
    throw new Error('Source map reference in ' + path);
}
