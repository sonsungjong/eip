import './globals.css';

export const metadata = {
  title: { default: '이음 | 정보처리기사 학습실', template: '%s | 이음 학습실' },
  description: '손성종 선생님과 함께하는 정보처리기사 필기와 실기 학습실',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return <html lang="ko"><body>{children}</body></html>;
}
