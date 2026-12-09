/**
 * Recréé à chaque navigation (contrairement au layout) : sert de rideau de
 * transition entre deux pages.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
