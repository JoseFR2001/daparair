export function redirectSystemPath({
  path,
  initial: _initial,
}: {
  path: string;
  initial: boolean;
}): string {
  if (!path || path === '/') {
    return '/';
  }

  if (path.startsWith('/?incoming=')) {
    return path;
  }

  return `/?incoming=${encodeURIComponent(path)}`;
}
