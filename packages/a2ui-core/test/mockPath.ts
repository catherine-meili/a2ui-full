import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const testDir = dirname(fileURLToPath(import.meta.url));

export function mockPath(filename: string): string {
  return join(testDir, '../mock', filename);
}
