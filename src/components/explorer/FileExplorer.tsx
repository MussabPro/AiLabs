import { useMemo, useState } from 'react';
import type { CatalogFileNode, CatalogNode } from '../../types/models';
import { fileIconForExt, Icon } from '../ui/Icon';

interface FileExplorerProps {
  tree: CatalogNode[];
  selectedPath: string | null;
  onSelectFile: (file: CatalogFileNode) => void;
  onCollapse?: () => void;
  onCloseDrawer?: () => void;
}

function nodeMatchesQuery(node: CatalogNode, q: string): boolean {
  if (!q) return true;
  if (node.type === 'file') {
    return node.name.toLowerCase().includes(q) || node.path.toLowerCase().includes(q);
  }
  return node.children.some((ch) => nodeMatchesQuery(ch, q));
}

export function FileExplorer({
  tree,
  selectedPath,
  onSelectFile,
  onCollapse,
  onCloseDrawer,
}: FileExplorerProps) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const root of tree) {
      init[root.path] = true;
    }
    return init;
  });

  const q = query.trim().toLowerCase();

  const toggleDir = (path: string) => {
    setExpanded((prev) => ({ ...prev, [path]: !(prev[path] ?? false) }));
  };

  const rendered = useMemo(() => {
    const renderNodes = (nodes: CatalogNode[], depth: number): React.ReactNode[] => {
      const items: React.ReactNode[] = [];
      for (const node of nodes) {
        if (!nodeMatchesQuery(node, q)) continue;
        const indent = 8 + depth * 14;
        if (node.type === 'dir') {
          const isOpen = q ? true : Boolean(expanded[node.path] ?? depth === 0);
          items.push(
            <div key={node.path}>
              <button
                type="button"
                className="tree-btn"
                style={{ paddingLeft: indent }}
                aria-expanded={isOpen}
                onClick={() => toggleDir(node.path)}
              >
                <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={12} />
                <Icon name={isOpen ? 'folder-open' : 'folder'} size={14} />
                <span className="tree-label">{node.name}</span>
              </button>
              {isOpen && <div>{renderNodes(node.children, depth + 1)}</div>}
            </div>,
          );
        } else {
          const isSelected = selectedPath === node.path;
          items.push(
            <button
              key={node.path}
              type="button"
              className="tree-btn"
              style={{ paddingLeft: indent + 18 }}
              aria-current={isSelected ? 'true' : undefined}
              onClick={() => onSelectFile(node)}
            >
              <Icon name={fileIconForExt(node.ext)} size={14} />
              <span className="tree-label">{node.name}</span>
            </button>,
          );
        }
      }
      return items;
    };
    return renderNodes(tree, 0);
  }, [tree, q, expanded, selectedPath, onSelectFile]);

  return (
    <>
      <div className="explorer-toolbar">
        <span className="explorer-heading">Explorer</span>
        {onCollapse && (
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            style={{ width: 26, minHeight: 26 }}
            aria-label="Hide explorer"
            onClick={onCollapse}
          >
            <Icon name="sidebar" size={14} />
          </button>
        )}
        {onCloseDrawer && (
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            style={{ width: 28, minHeight: 28 }}
            aria-label="Close explorer"
            autoFocus
            onClick={onCloseDrawer}
          >
            <Icon name="close" size={14} />
          </button>
        )}
      </div>
      <search className="explorer-filter">
        <label htmlFor="explorer-filter-input" className="visually-hidden">
          Filter files
        </label>
        <input
          id="explorer-filter-input"
          type="search"
          className="input"
          placeholder="Filter files"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </search>
      <div className="explorer-scroll" role="tree" aria-label="Course files">
        {rendered.length > 0 ? (
          rendered
        ) : (
          <p style={{ padding: '8px 12px', color: 'var(--fg-muted)', fontSize: 'var(--text-sm)' }}>
            No matching files.
          </p>
        )}
      </div>
    </>
  );
}
