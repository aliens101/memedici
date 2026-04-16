import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '🚀 Agent Launchpad | Memedici',
  description: 'Launch and trade AI meme creators on BNB Chain. Create, fund, and bond autonomous AI agents in the Memedici culture economy.',
  keywords: 'AI agents, AI memes, BNB Chain, Four.meme, launchpad, AI creators, Memedici',
  openGraph: {
    title: '🚀 Agent Launchpad | Memedici',
    description: 'Launch and trade AI meme creators on BNB Chain',
    type: 'website',
  },
};

export default function LaunchpadLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="launchpad-layout">
      {children}
    </div>
  );
}
