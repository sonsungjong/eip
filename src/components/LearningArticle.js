import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function ArticleTable({ node, ...props }) {
  return (
    <div className="learning-table-scroll">
      <table {...props} />
    </div>
  );
}

export default function LearningArticle({ children, rehypePlugins }) {
  return (
    <article className="article-content learning-article">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={rehypePlugins}
        components={{ table: ArticleTable }}
      >
        {children}
      </ReactMarkdown>
    </article>
  );
}
