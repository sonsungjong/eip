'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Code2, Eye, EyeOff, RotateCcw } from 'lucide-react';

const languageTitles = { c: 'C 언어', java: 'Java', python: 'Python', sql: 'SQL' };
const variantTitles = { practice_g: '기본 연습', practice_c: '응용 연습', original: '기출 원문', example: 'SQL 예제' };

function normalizeAnswer(value) {
  return value.replace(/\r\n/g, '\n').split('\n').map((line) => line.trimEnd()).join('\n').trim();
}

function questionCode(content, category) {
  if (category === 'sql') return content.split(/^\s*\[정답\]\s*$/m)[0].trim();
  let code = content;
  if (category === 'python') code = code.replace(/^[ \t]*#.*$/gm, '');
  else code = code.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, '').replace(/^[ \t]*\/\/.*$/gm, '');
  return code.replace(/\n\s*\n\s*\n/g, '\n\n').trim();
}

export default function TestRunner({ baseId, category, variants = [], answers = {}, problemImage }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [responses, setResponses] = useState({});
  const [revealed, setRevealed] = useState({});
  const [results, setResults] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const router = useRouter();
  const current = variants[stepIndex];
  if (!current) return <div className="empty-state">문제 파일을 찾을 수 없습니다.</div>;

  const isSql = category === 'sql';
  const language = languageTitles[category] || category;
  const response = responses[current.filename] || '';
  const showAnswer = Boolean(revealed[current.filename]);
  const result = results[current.filename];
  const embeddedAnswer = isSql ? current.content.split(/^\s*\[정답\]\s*$/m).slice(1).join('\n').trim() : '';
  const expectedAnswer = embeddedAnswer || answers[current.filename]?.trim();
  const code = questionCode(current.content, category);
  const reference = current.problemImage || problemImage;

  function checkAnswer() {
    if (!expectedAnswer) return;
    if (isSql) {
      setRevealed((previous) => ({ ...previous, [current.filename]: true }));
      return;
    }
    setResults((previous) => ({
      ...previous,
      [current.filename]: normalizeAnswer(response) === normalizeAnswer(expectedAnswer) ? 'correct' : 'retry',
    }));
  }

  function resetAnswer() {
    setResponses((previous) => ({ ...previous, [current.filename]: '' }));
    setResults((previous) => ({ ...previous, [current.filename]: null }));
    setRevealed((previous) => ({ ...previous, [current.filename]: false }));
  }

  async function completePractice() {
    setSaving(true);
    setSaveError('');
    try {
      const response = await fetch('/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId: `practice:${category}:${baseId}`, completed: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '학습 기록을 저장하지 못했습니다.');
      router.push(`/learn/${category}`);
      router.refresh();
    } catch (error) {
      setSaveError(error.message || '학습 기록을 저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="learning-lab">
      <div className="learning-heading">
        <div><p className="eyebrow">CODE LAB / {language}</p><h1 className="page-heading">{isSql ? 'SQL 쿼리 연습' : '실행 결과를 예측해 보세요'}</h1><p className="muted">{baseId.replaceAll('_', ' / ')}</p></div>
        <span className="learning-count">{stepIndex + 1} / {variants.length}</span>
      </div>
      <div className="learning-variant-tabs" role="group" aria-label="문제 단계">
        {variants.map((variant, index) => (
          <button key={variant.filename} type="button" aria-pressed={stepIndex === index} onClick={() => setStepIndex(index)}>
            {isSql ? `예제 ${index + 1}` : variantTitles[variant.type]}
            {results[variant.filename] === 'correct' && <Check size={14} />}
          </button>
        ))}
      </div>
      <div className="learning-workspace">
        <section className="learning-code-panel" aria-label="문제 코드">
          <div className="learning-panel-header"><span><Code2 size={16} /> {current.filename}</span><span>{language}</span></div>
          {reference && <div className="learning-reference"><img src={reference} alt="문제에 사용되는 데이터와 참조 표" /></div>}
          <pre className="learning-code code-no-ligatures"><code>{code}</code></pre>
        </section>
        <section className="learning-answer-panel" aria-label="답안 작성">
          <div className="learning-panel-header"><span>나의 답안</span><button className="learning-icon-button" type="button" title="답안 초기화" aria-label="답안 초기화" onClick={resetAnswer}><RotateCcw size={16} /></button></div>
          <div className="learning-answer-body">
            <label htmlFor="code-response">{isSql ? 'SQL 또는 실행 결과' : '출력 결과'}</label>
            <textarea id="code-response" value={response} onChange={(event) => {
              setResponses((previous) => ({ ...previous, [current.filename]: event.target.value }));
              setResults((previous) => ({ ...previous, [current.filename]: null }));
            }} spellCheck={false} placeholder={isSql ? '답안을 작성해 주세요.' : '각 출력 결과를 줄바꿈으로 구분해 주세요.'} />
            {result === 'correct' && <p className="learning-feedback success" role="status"><CheckCircle2 size={16} /> 정답입니다.</p>}
            {result === 'retry' && <p className="learning-feedback retry" role="status">아직 정답과 일치하지 않아요. 공백과 줄바꿈도 확인해 보세요.</p>}
            <div className="learning-answer-actions">
              <button className="btn btn-primary" type="button" onClick={checkAnswer} disabled={!expectedAnswer || !response.trim()}><Check size={16} /> {isSql ? '정답과 비교' : '답안 확인'}</button>
              <button className="btn btn-secondary" type="button" onClick={() => setRevealed((previous) => ({ ...previous, [current.filename]: !showAnswer }))} disabled={!expectedAnswer}>{showAnswer ? <EyeOff size={16} /> : <Eye size={16} />}{showAnswer ? '정답 숨기기' : '정답 보기'}</button>
            </div>
            {!expectedAnswer && <p className="muted learning-missing-answer">이 문제의 정답은 아직 등록되지 않았습니다.</p>}
            {showAnswer && expectedAnswer && <div className="learning-solution"><h2>정답</h2><pre><code>{expectedAnswer}</code></pre></div>}
          </div>
        </section>
      </div>
      <div className="learning-lab-footer">
        <button className="btn btn-secondary" type="button" onClick={() => setStepIndex((index) => index - 1)} disabled={stepIndex === 0}><ArrowLeft size={16} /> 이전 단계</button>
        {stepIndex < variants.length - 1 ? <button className="btn btn-primary" type="button" onClick={() => setStepIndex((index) => index + 1)}>다음 단계 <ArrowRight size={16} /></button> : <button className="btn btn-primary" type="button" onClick={completePractice} disabled={saving}>{saving ? '저장 중...' : '학습 완료'} <Check size={16} /></button>}
      </div>
      {saveError && <p className="learning-feedback retry" role="alert">{saveError}</p>}
    </div>
  );
}
