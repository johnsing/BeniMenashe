"use client";

/* eslint-disable @next/next/no-img-element */

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: linkChildren }) => {
            const external = /^https?:\/\//i.test(href ?? "");
            return (
              <a
                href={href}
                {...(external
                  ? {
                      target: "_blank",
                      rel: "nofollow ugc noopener noreferrer",
                    }
                  : {})}
              >
                {linkChildren}
              </a>
            );
          },
          img: ({ src, alt }) => (
            <img src={src} alt={alt ?? ""} loading="lazy" />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
