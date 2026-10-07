import { MDXRemote, type MDXRemoteProps } from "next-mdx-remote/rsc";

const components = {
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => <h2 className="mt-1.5 text-[26px] leading-[1.15] font-extrabold tracking-[-0.01em]" {...props} />,
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => <h3 className="mt-1 text-[19px] leading-[1.2] font-bold" {...props} />,
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => <p className="text-[15.5px] leading-[1.65] font-normal text-pretty text-ink" {...props} />,
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a className="text-redink underline underline-offset-[3px]" {...props} />,
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => <ul className="flex list-disc flex-col gap-1.5 pl-5" {...props} />,
  ol: (props: React.OlHTMLAttributes<HTMLOListElement>) => <ol className="flex list-decimal flex-col gap-1.5 pl-5" {...props} />,
  li: (props: React.HTMLAttributes<HTMLLIElement>) => <li className="text-[15.5px] leading-[1.6] font-normal" {...props} />,
  // Tailwind's reset strips the browser's default look from these, so give future MDX content a styled baseline.
  blockquote: (props: React.BlockquoteHTMLAttributes<HTMLQuoteElement>) => (
    <blockquote className="border-l-2 border-red pl-4 text-[15.5px] leading-[1.65] font-normal text-mute italic" {...props} />
  ),
  hr: (props: React.HTMLAttributes<HTMLHRElement>) => <hr className="border-line" {...props} />,
  code: (props: React.HTMLAttributes<HTMLElement>) => <code className="rounded-md bg-sunk px-1.5 py-0.5 font-mono text-[0.9em]" {...props} />,
};

export function CustomMDX(props: MDXRemoteProps) {
  return <MDXRemote {...props} components={{ ...components, ...(props.components ?? {}) }} />;
}
