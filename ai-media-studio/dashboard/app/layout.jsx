import "./globals.css";

export const metadata = {
  title: "ExempliQ | AI-Enabled Learning & Media",
  description: "ExempliQ creates meaningful content through AI-enabled learning, media and digital products."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
