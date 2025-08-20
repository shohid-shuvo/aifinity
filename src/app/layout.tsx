// app/layout.tsx
import "./globals.css";

export const metadata = {
  title: "AIfinity — Multi‑AI Compare",
  description: "Query multiple AIs, compare, and pick the best answer.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-neutral-50 text-neutral-900">
        {children}
      </body>
    </html>
  );
}