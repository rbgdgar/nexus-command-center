import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function CodeBlock({ children, ...props }) {
  const [copied, setCopied] = useState(false);
  const code = children?.props?.children;
  const language = /language-(\S+)/.exec(children?.props?.className || "")?.[1] || "code";

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(code ?? "").replace(/\n$/, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span>{language}</span>
        <button type="button" onClick={() => void copy()}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <pre {...props}>{children}</pre>
    </div>
  );
}

const COMPONENTS = {
  pre: ({ node: _node, ...props }) => <CodeBlock {...props} />,
  a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
  table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
};

// Model output is untrusted: raw HTML is not rendered (react-markdown's default), and
// unsafe URL schemes are stripped by its default urlTransform.
function Markdown({ children }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {children || ""}
      </ReactMarkdown>
    </div>
  );
}

export default Markdown;
