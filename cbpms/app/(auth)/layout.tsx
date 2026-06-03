export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F0F4FA] px-6 py-12">
      {/* Subtle decorative top bar */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-[#003A8F]" />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}
