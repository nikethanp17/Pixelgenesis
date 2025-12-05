import './globals.css'

export const metadata = {
  title: 'PixelGenesis - Universal Digital Vault',
  description: 'Your Internet Passport & Lockbox - Secure, Private, Self-Sovereign Identity',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  )
}