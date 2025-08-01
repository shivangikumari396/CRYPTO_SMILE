import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
	title: 'Based Smiles',
	description: 'Smile and earn USDC on Base',
	openGraph: {
		title: 'Based Smiles',
		description: 'A fun app for sharing smiles and spreading joy.',
		url: 'https://basedsmiles.com',
		siteName: 'Based Smiles',
		images: [
			{
				url: 'https://basedsmiles.com/og.png',
				width: 1200,
				height: 630,
			},
		],
		locale: 'en-US',
		type: 'website',
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Based Smiles',
		description: 'A fun app for sharing smiles and spreading joy.',
		creator: '@basedsmiles',
		images: ['https://basedsmiles.com/og.png'],
	},
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<html lang="en">
			<body className={inter.className}>
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
