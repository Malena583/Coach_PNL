function BlockHeading({ block }) {
  return (
    <>
      <h2 className="font-serif text-2xl font-semibold text-navy">{block.title}</h2>
      {block.source && (
        <p className="mt-2 text-sm text-navy/60">Fuente: {block.source}</p>
      )}
    </>
  );
}

function TextBlock({ block }) {
  return (
    <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <BlockHeading block={block} />
      <p className="mt-4 whitespace-pre-line leading-relaxed text-navy/80">
        {block.body}
      </p>
    </section>
  );
}

function StepsBlock({ block }) {
  return (
    <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <BlockHeading block={block} />
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-navy/80">
        {block.items.map((item, index) => (
          <li className="pl-1 leading-relaxed" key={`${index}-${item}`}>
            {item}
          </li>
        ))}
      </ol>
    </section>
  );
}

function ComparisonBlock({ block }) {
  return (
    <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <BlockHeading block={block} />
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {block.poles.map((pole, index) => (
          <article className="rounded-lg border border-soft bg-ivory/50 p-4" key={`${index}-${pole.name}`}>
            <h3 className="font-serif text-xl font-semibold text-navy">
              {pole.name}
            </h3>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-navy/80">
              {pole.description}
            </p>
            {pole.keywords.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {pole.keywords.map((keyword, keywordIndex) => (
                  <li
                    className="rounded-full bg-soft px-3 py-1 text-sm text-navy"
                    key={`${keywordIndex}-${keyword}`}
                  >
                    {keyword}
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function QuestionsBlock({ block }) {
  return (
    <section className="rounded-xl border border-soft bg-white p-6 shadow-sm sm:p-8">
      <BlockHeading block={block} />
      <ul className="mt-4 list-disc space-y-3 pl-5 text-navy/80">
        {block.items.map((item, index) => (
          <li className="pl-1 leading-relaxed" key={`${index}-${item}`}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

const blockComponents = {
  TEXT: TextBlock,
  STEPS: StepsBlock,
  COMPARISON: ComparisonBlock,
  QUESTIONS: QuestionsBlock,
};

function TechniqueBlocks({ blocks }) {
  return (
    <div className="mt-5 space-y-5">
      {blocks.map((block, index) => {
        const BlockComponent = blockComponents[block.type];
        return <BlockComponent block={block} key={`${block.type}-${index}`} />;
      })}
    </div>
  );
}

export default TechniqueBlocks;
