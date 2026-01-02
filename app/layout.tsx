export const metadata = {
  title: "TX Grocery Compare (Real Prices)",
  description: "Compare real grocery prices near your Texas ZIP across supported stores."
};

import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
