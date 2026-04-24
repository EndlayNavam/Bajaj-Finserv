import "./globals.css";

export const metadata = {
  title: "BFHL Hierarchy Analyzer",
  description: "SRM Full Stack Engineering Challenge frontend"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

