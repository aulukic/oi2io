import katex from 'katex'

interface MathTexProps {
  tex: string
  className?: string
}

export function MathTex({ tex, className = '' }: MathTexProps) {
  const html = katex.renderToString(tex, {
    throwOnError: false,
    displayMode: false,
  })
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
