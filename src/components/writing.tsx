import { StackSection } from './stack-section'

/**
 * Writing stack scaffold — real posts can land in a follow-up PR.
 * Keep the section so homepage stacking matches Work / Software / Elsewhere.
 */
const WritingList = () => {
  return (
    <StackSection id="writing-label" title="Writing">
      <ul className="stack-list" aria-label="Writing" />
    </StackSection>
  )
}

export default WritingList
