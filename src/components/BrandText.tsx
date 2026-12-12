export default function BrandText({ text }: { text: string }) {
  return <>{text.split(/(\bZOVAC\b)/g).map((part, i) => part === 'ZOVAC'
    ? <span className="brand-word" key={i}>ZOVAC<span className="brand-period" aria-hidden="true" /></span>
    : part)}</>;
}
