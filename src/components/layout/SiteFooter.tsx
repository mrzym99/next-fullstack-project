// src/components/layout/SiteFooter.tsx
export default function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-muted-foreground">
        © {new Date().getFullYear()} full-stack-project
      </div>
    </footer>
  );
}
