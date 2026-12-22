import "./globals.css";

export const metadata = {
  title: "Media & Commerce Studio",
  description: "Operations dashboard for the media and digital-product pipelines."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
