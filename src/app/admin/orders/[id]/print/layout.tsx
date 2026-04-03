export default function PrintLayout({ children }: { children: React.ReactNode }) {
  // IMPORTANT: This layout intentionally removes the admin sidebar/header.
  // It ensures the print page renders as a clean shipping label.
  return <>{children}</>;
}
