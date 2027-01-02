import { constants, open } from 'node:fs/promises';

// A non-executable, private credential file. Never surface its contents or path.
export async function credential(path, pattern) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = await file.stat();
    if (!info.isFile() || info.uid !== process.getuid() || (info.mode & 0o777) !== 0o600 || info.size > 4096) return;
    return (await file.readFile('utf8')).match(pattern)?.[1];
  } finally { await file.close(); }
}
