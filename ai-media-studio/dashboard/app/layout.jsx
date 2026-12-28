import "./globals.css";

export const metadata = {
  title: "ExempliQ | Media & Commerce",
  description: "ExempliQ operations dashboard for media and digital-product workflows."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
