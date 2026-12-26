import { useCallback, useEffect, useRef, useState } from 'react';
import { FileExplorer } from '../../components/explorer/FileExplorer';
import { WorkspaceViewer } from '../../components/viewer/WorkspaceViewer';
import type { CatalogFileNode, CatalogNode } from '../../types/models';

function findFirstFile(nodes: CatalogNode[]): CatalogFileNode | null {
  for (const n of nodes) {
    if (n.type === 'file' && n.name.toLowerCase() === 'readme.md') return n;
  }
  for (const n of nodes) {
    if (n.type === 'file') return n;
    const found = findFirstFile(n.children);
    if (found) return found;
  }
  return null;
}

function findFileByPath(nodes: CatalogNode[], path: string): CatalogFileNode | null {
  const norm = path.replace(/^\/+/, '');
  for (const n of nodes) {
    if (n.type === 'file' && n.path.toLowerCase() === norm.toLowerCase()) return n;
    if (n.type === 'dir') {
      const f = findFileByPath(n.children, norm);
      if (f) return f;
    }
  }
  return null;
}

interface CourseWorkspaceProps {
  requestedPath?: string | null;
  onConsumedRequestedPath?: () => void;
}

export function CourseWorkspace({
  requestedPath = null,
  onConsumedRequestedPath,
}: CourseWorkspaceProps) {
  const [tree, setTree] = useState<CatalogNode[]>([]);
  const [activeFile, setActiveFile] = useState<CatalogFileNode | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(264);
  const [collapsed, setCollapsed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drawerRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    fetch('data/catalog.json')
      .then((r) => r.json())
      .then((data: CatalogNode[]) => {
        setTree(data);
        const preferred =
          (requestedPath ? findFileByPath(data, requestedPath) : null) ??
          findFileByPath(data, 'tasks/README.md') ??
          findFirstFile(data);
        setActiveFile(preferred);
        if (requestedPath && onConsumedRequestedPath) {
          onConsumedRequestedPath();
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!requestedPath || tree.length === 0) return;
    const found = findFileByPath(tree, requestedPath);
    if (found) setActiveFile(found);
    if (onConsumedRequestedPath) onConsumedRequestedPath();
  }, [requestedPath, tree, onConsumedRequestedPath]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const next = Math.min(480, Math.max(180, e.clientX));
      setSidebarWidth(next);
    };
    const onUp = () => setDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragging]);

  const handleSelectFile = useCallback((file: CatalogFileNode) => {
    setActiveFile(file);
    if (drawerRef.current?.open) {
      drawerRef.current.close();
    }
  }, []);

  const handleOpenRelativePath = useCallback(
    (relPath: string) => {
      const found = findFileByPath(tree, relPath);
      if (found) setActiveFile(found);
    },
    [tree],
  );

  return (
    <div className="workspace">
      {!collapsed && (
        <>
          <aside
            className="explorer-pane desktop-only"
            style={{ width: sidebarWidth }}
            aria-label="Course file explorer"
          >
            <FileExplorer
              tree={tree}
              selectedPath={activeFile?.path ?? null}
              onSelectFile={handleSelectFile}
              onCollapse={() => setCollapsed(true)}
            />
          </aside>
          <div
            className={`resizer desktop-only ${dragging ? 'resizer--dragging' : ''}`}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize explorer"
            tabIndex={0}
            onMouseDown={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setSidebarWidth((w) => Math.max(180, w - 16));
              if (e.key === 'ArrowRight') setSidebarWidth((w) => Math.min(480, w + 16));
            }}
          />
        </>
      )}

      {/* Mobile Drawer Dialog */}
      <dialog
        ref={drawerRef}
        className="drawer-dialog"
        aria-label="Course file explorer"
        onClick={(e) => {
          if (e.target === drawerRef.current) {
            drawerRef.current.close();
          }
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <FileExplorer
            tree={tree}
            selectedPath={activeFile?.path ?? null}
            onSelectFile={handleSelectFile}
            onCloseDrawer={() => drawerRef.current?.close()}
          />
        </div>
      </dialog>

      <WorkspaceViewer
        file={activeFile}
        explorerCollapsed={collapsed}
        onExpandExplorer={() => setCollapsed(false)}
        onOpenMobileDrawer={() => drawerRef.current?.showModal()}
        onOpenRelativePath={handleOpenRelativePath}
      />
    </div>
  );
}
