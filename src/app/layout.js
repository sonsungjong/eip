import './globals.css';

export const metadata = {
  title: { default: '정처기 | 정보처리기사 학습실', template: '%s | 정처기 학습실' },
  description: '정보처리기사 필기와 실기 학습실',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return <html lang="ko"><body>{children}</body></html>;
}
