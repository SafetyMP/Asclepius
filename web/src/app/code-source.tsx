import type { ReactNode } from 'react';
import { repositoryUrl } from '@/lib/site-metadata';

export function CodeSource({ path, children }: { path?: string; children: ReactNode }) {
  return (
    <a
      href={path ? `${repositoryUrl}/blob/main/${path}` : repositoryUrl}
      target="_blank"
      rel="noopener noreferrer"
      title="Open on GitHub in a new tab"
    >
      {children}
    </a>
  );
}
