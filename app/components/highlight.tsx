/** Text with one phrase picked out in colour. If the phrase is missing, the text is shown as is. */
export function Highlight({ text, mark }: { text: string; mark?: string }) {
  const at = mark ? text.indexOf(mark) : -1;
  if (!mark || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <strong className="text-highlight">{mark}</strong>
      {text.slice(at + mark.length)}
    </>
  );
}
